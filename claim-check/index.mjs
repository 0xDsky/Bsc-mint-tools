#!/usr/bin/env node
// claim-check — read-only. Given a wallet, reports which of its NFTs have
// claimable tokens, using the registry of known claim models plus a generic
// probe for any other contract. Never signs, never sends a transaction.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { ethers } from "ethers";

const __dirname = dirname(fileURLToPath(import.meta.url));
const REGISTRY = JSON.parse(readFileSync(join(__dirname, "registry.json"), "utf8"));

const DEFAULT_RPC = "https://bsc-dataseed.binance.org";
const ERC721_ABI = [
  "function balanceOf(address owner) view returns (uint256)",
  "function ownerOf(uint256 tokenId) view returns (address)",
  "function tokenOfOwnerByIndex(address owner, uint256 index) view returns (uint256)",
  "function supportsInterface(bytes4 interfaceId) view returns (bool)",
  "function totalSupply() view returns (uint256)",
];
const ERC20_ABI = [
  "function balanceOf(address owner) view returns (uint256)",
  "function decimals() view returns (uint8)",
  "function symbol() view returns (string)",
];
// Read functions commonly used by NFT -> token claim models. Each is probed
// individually; a missing function just reports as absent.
const PROBE_FNS = [
  "function claimable(address owner) view returns (uint256)",
  "function canClaim(address owner) view returns (bool)",
  "function pendingRewards(address owner) view returns (uint256)",
  "function earned(address owner) view returns (uint256)",
  "function totalMinted() view returns (uint256)",
  "function maxSupply() view returns (uint256)",
  "function isOpen() view returns (bool)",
  "function claimOpen() view returns (bool)",
  "function isClaimOpen() view returns (bool)",
];

function parseArgs(argv) {
  const args = { contracts: [], tokenIds: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--contract") args.contracts.push(argv[++i]);
    else if (a === "--token-id") args.tokenIds.push(argv[++i]);
    else if (a === "--rpc") args.rpc = argv[++i];
    else if (a === "--bscscan-key") args.bscscanKey = argv[++i];
    else if (!a.startsWith("--") && !args.wallet) args.wallet = a;
  }
  return args;
}

async function tryCall(fn) {
  try {
    const v = await fn();
    return { ok: true, value: v };
  } catch {
    return { ok: false };
  }
}

async function enumerateTokenIds(nft, wallet, provider, bscscanKey) {
  // ERC721Enumerable first (only if the contract says it supports it).
  const enumerable = await tryCall(() =>
    nft.supportsInterface("0x780e9d63"),
  );
  if (enumerable.ok && enumerable.value) {
    const bal = await nft.balanceOf(wallet);
    const ids = [];
    const n = Number(bal);
    for (let i = 0; i < Math.min(n, 50); i++) {
      const r = await tryCall(() => nft.tokenOfOwnerByIndex(wallet, i));
      if (r.ok) ids.push(r.value.toString());
      else break;
    }
    if (ids.length) return { ids, method: "enumerable" };
  }
  // BscScan NFT-transfer history (needs a free BscScan API key).
  if (bscscanKey) {
    try {
      const addr = await nft.getAddress();
      const url =
        `https://api.bscscan.com/api?module=account&action=tokennfttx` +
        `&contractaddress=${addr}&address=${wallet}&startblock=0&endblock=99999999&sort=asc&apikey=${bscscanKey}`;
      const res = await fetch(url);
      const j = await res.json();
      if (j.status === "1" && Array.isArray(j.result)) {
        const ids = [...new Set(j.result.map((t) => t.tokenID))];
        if (ids.length) return { ids, method: "bscscan" };
      }
    } catch {
      // fall through to unavailable
    }
  }
  // NOTE: Transfer-log scanning is deliberately NOT here. Free BSC RPCs
  // reject eth_getLogs ("limit exceeded" / rate-limited), so a log scan
  // cannot work in a keyless public tool. Pass --token-id instead.
  return { ids: [], method: "unavailable" };
}

async function probeContract(address, wallet, provider) {
  const c = new ethers.Contract(address, PROBE_FNS, provider);
  const out = {};
  for (const frag of PROBE_FNS) {
    const name = frag.match(/function (\w+)/)[1];
    const r = await tryCall(() => c[name](wallet));
    if (r.ok) out[name] = r.value.toString();
  }
  // No-arg probes.
  for (const name of ["totalMinted", "maxSupply", "isOpen", "claimOpen", "isClaimOpen"]) {
    if (out[name] !== undefined) continue;
    const r = await tryCall(() => c[name]());
    if (r.ok) out[name] = r.value.toString();
  }
  return out;
}

async function checkEntry(entry, wallet, provider, extraTokenIds, extraBscscanKey) {
  // Sale/booking contracts are not NFTs — check the booking, not a balance.
  if (entry.model === "sale-booking") {
    const row = { name: entry.name, contract: entry.contract, held: "n/a", status: "unknown", detail: "" };
    const sale = new ethers.Contract(entry.contract, entry.abi, provider);
    const booked = await tryCall(() => sale[entry.bookedFn](wallet));
    const openedAt = await tryCall(() => sale.openedAt());
    const sold = await tryCall(() => sale.openingSold());
    const target = entry.openTarget ?? 10000;
    if (booked.ok && BigInt(booked.value) > 0n) {
      const opened = openedAt.ok && BigInt(openedAt.value) > 0n;
      const human = ethers.formatUnits(booked.value, 18);
      row.status = opened ? "collectable" : "booked-waiting-pool";
      row.detail = `booked ${human} ${entry.tokenSymbol}; pool ${sold.ok ? sold.value : "?"} / ${target}; ${opened ? "pool open — collectable" : "pool not open yet"}`;
    } else if (booked.ok) {
      row.status = "none-booked";
      row.detail = "no free share booked";
    } else {
      row.status = "unknown";
      row.detail = "booking read failed";
    }
    return row;
  }

  const nft = new ethers.Contract(entry.contract, ERC721_ABI, provider);
  const row = { name: entry.name, contract: entry.contract, held: "n/a", status: "unknown", detail: "" };

  // Some claim contracts are not ERC-721 (no balanceOf) — date/probe only.
  if (!entry.noBalance) {
    const bal = await tryCall(() => nft.balanceOf(wallet));
    if (!bal.ok) {
      row.detail = "balanceOf call failed (not an ERC-721?)";
      return row;
    }
    row.held = Number(bal.value);
    if (row.held === 0) {
      row.status = "none-held";
      row.detail = "wallet holds 0";
      return row;
    }
  }

  // Token-level models need token ids.
  let ids = extraTokenIds.map(String);
  let method = "given";
  if (!ids.length) {
    const e = await enumerateTokenIds(nft, wallet, provider, extraBscscanKey);
    ids = e.ids;
    method = e.method;
  }
  const probe = await probeContract(entry.contract, wallet, provider);

  if (entry.model === "per-token-claim") {
    const claimAbi = ["function claimed(uint256 tokenId) view returns (bool)"];
    const c = new ethers.Contract(entry.contract, claimAbi, provider);
    const per = [];
    for (const id of ids) {
      const r = await tryCall(() => c.claimed(id));
      per.push({ id, claimed: r.ok ? r.value : null });
    }
    const unclaimed = per.filter((p) => p.claimed === false);
    if (!ids.length) {
      row.status = "held-unverified";
      row.detail = `holds ${row.held} but token ids could not be enumerated (${method}); re-run with --token-id <id> or --bscscan-key <key>`;
    } else if (unclaimed.length) {
      row.status = "claimable";
      row.detail = `${unclaimed.length} unclaimed token(s): ${unclaimed.map((p) => `#${p.id}`).join(", ")} — ~${entry.amountPerToken} ${entry.tokenSymbol} each`;
    } else {
      row.status = "already-claimed";
      row.detail = `all ${per.length} checked token(s) already claimed`;
    }
    return row;
  }

  if (entry.model === "threshold-claim") {
    const minted = probe.totalMinted !== undefined ? BigInt(probe.totalMinted) : null;
    const open =
      probe.claimOpen !== undefined ? probe.claimOpen === "true"
      : probe.isClaimOpen !== undefined ? probe.isClaimOpen === "true"
      : probe.isOpen !== undefined ? probe.isOpen === "true"
      : null;
    if (open === true) {
      row.status = "claim-open";
      row.detail = `claim is open; held ${row.held} (claim burns the NFT — check terms first)`;
    } else if (minted !== null && entry.openAtMinted && minted < BigInt(entry.openAtMinted)) {
      row.status = "not-open-yet";
      row.detail = `claim opens at ${entry.openAtMinted} mints; now at ${minted}`;
    } else {
      row.status = "unknown";
      row.detail = `holds ${row.held}; claim status could not be read (probe: ${JSON.stringify(probe) || "none"})`;
    }
    return row;
  }

  if (entry.model === "timed-claim") {
    const now = Math.floor(Date.now() / 1000);
    const opensAt = entry.opensAtUnix ?? 0;
    if (now < opensAt) {
      row.status = "not-open-yet";
      row.detail = `claim opens ${new Date(opensAt * 1000).toISOString().slice(0, 10)}; holds ${row.held}`;
    } else {
      row.status = "claim-open?";
      row.detail = `opens date passed; holds ${row.held}; verify on the project page before claiming (probe: ${JSON.stringify(probe) || "none"})`;
    }
    return row;
  }

  row.detail = `holds ${row.held}; probe: ${JSON.stringify(probe) || "none"}`;
  return row;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (!args.wallet || !ethers.isAddress(args.wallet)) {
    console.error("Usage: node claim-check/index.mjs <wallet> [--contract 0x...] [--token-id N] [--bscscan-key KEY] [--rpc URL]");
    process.exit(2);
  }
  const provider = new ethers.JsonRpcProvider(args.rpc || DEFAULT_RPC);
  const entries = [...REGISTRY];
  for (const addr of args.contracts) {
    if (!ethers.isAddress(addr)) {
      console.error(`skip invalid address: ${addr}`);
      continue;
    }
    entries.push({ name: `custom ${addr.slice(0, 10)}…`, contract: addr, model: "generic" });
  }

  console.log(`wallet: ${args.wallet}\n`);
  for (const entry of entries) {
    try {
      const row = await checkEntry(entry, args.wallet, provider, args.tokenIds, args.bscscanKey);
      console.log(`- ${row.name} (${row.contract})`);
      console.log(`  held: ${row.held} | status: ${row.status}`);
      console.log(`  ${row.detail}`);
    } catch (e) {
      console.log(`- ${entry.name} (${entry.contract})`);
      console.log(`  error: ${e.message?.slice(0, 120) || e}`);
    }
  }
  console.log("\nRead-only. Nothing here mints, claims, or sends anything.");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});

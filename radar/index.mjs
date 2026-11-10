#!/usr/bin/env node
// radar — read-only. Scores BSC tokens by on-chain market signal using the
// public DexScreener API. No keys, no signing, no transactions.
//
// Two modes:
//   node radar/index.mjs                 latest BSC token profiles + scores
//   node radar/index.mjs <token|pair>    score one specific token or pair
//
// Honest limits:
// - The "latest" feed is chain-mixed, so BSC entries are sparse. This is a
//   signal list, not a complete feed of everything new on BSC.
// - On-chain log discovery (new pairs / new NFT mints via eth_getLogs) is
//   NOT in v1: free BSC RPCs reject those queries ("limit exceeded"). That
//   needs a paid indexer (e.g. BscScan API key). Off-chain tips (Telegram,
//   X) still surface most early free mints first.
import { ethers } from "ethers";

const DEXSCREENER_LATEST = "https://api.dexscreener.com/token-profiles/latest/v1";

function parseArgs(argv) {
  const args = { limit: 10, target: null };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--limit") args.limit = parseInt(argv[++i], 10) || 10;
    else if (!a.startsWith("--") && ethers.isAddress(a)) args.target = a;
  }
  return args;
}

function scorePair(p) {
  const liq = p.liquidity?.usd ?? 0;
  const vol = p.volume?.h24 ?? 0;
  const txns = (p.txns?.h24?.buys ?? 0) + (p.txns?.h24?.sells ?? 0);
  let score = 0;
  if (liq > 0) score += 1;
  if (liq >= 1000) score += 1;
  if (vol >= 100) score += 1;
  if (txns >= 10) score += 1;
  if (p.pairCreatedAt && Date.now() - p.pairCreatedAt < 7 * 24 * 3600 * 1000) score += 1;
  return { score, liq, vol, txns };
}

function printPair(p) {
  const s = scorePair(p);
  const ageH = p.pairCreatedAt ? Math.round((Date.now() - p.pairCreatedAt) / 3600000) : null;
  console.log(`- ${p.baseToken?.name || "?"} (${p.baseToken?.symbol || "?"} — ${p.baseToken?.address || "?"})`);
  console.log(`  pair: ${p.dexId} ${p.pairAddress} | age: ${ageH === null ? "?" : ageH + "h"} | liq $${Math.round(s.liq)} | vol24 $${Math.round(s.vol)} | txns24 ${s.txns}`);
  console.log(`  score: ${s.score}/5 — ${s.score >= 3 ? "WATCH" : s.score >= 1 ? "weak signal" : "NO MARKET — skip"}`);
}

async function fetchJson(url) {
  const res = await fetch(url, { headers: { accept: "application/json" } });
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  return res.json();
}

async function latestBsc(limit) {
  const profiles = await fetchJson(DEXSCREENER_LATEST);
  const bsc = profiles.filter((p) => p.chainId === "bsc");
  const out = [];
  for (const p of bsc) {
    try {
      const j = await fetchJson(`https://api.dexscreener.com/latest/dex/tokens/${p.tokenAddress}`);
      const pairs = (j.pairs || []).filter((x) => x.chainId === "bsc");
      if (!pairs.length) {
        out.push({ tokenAddress: p.tokenAddress, name: p.name || p.tokenAddress, pair: null });
        continue;
      }
      pairs.sort((a, b) => (b.liquidity?.usd ?? 0) - (a.liquidity?.usd ?? 0));
      out.push({ tokenAddress: p.tokenAddress, name: pairs[0].baseToken?.name || p.tokenAddress, pair: pairs[0] });
    } catch {
      // one bad token must not kill the run
    }
    if (out.length >= limit) break;
  }
  return out;
}

async function scoreTarget(target) {
  // Try as a pair address first, then as a token address.
  try {
    const j = await fetchJson(`https://api.dexscreener.com/latest/dex/pairs/bsc/${target}`);
    const pairs = (j.pairs || []).filter((x) => x.chainId === "bsc");
    if (pairs.length) return pairs;
  } catch {
    // fall through to token lookup
  }
  const j = await fetchJson(`https://api.dexscreener.com/latest/dex/tokens/${target}`);
  return (j.pairs || []).filter((x) => x.chainId === "bsc");
}

async function main() {
  const args = parseArgs(process.argv.slice(2));

  if (args.target) {
    console.log(`== Scoring ${args.target} ==\n`);
    let pairs = [];
    try {
      pairs = await scoreTarget(args.target);
    } catch (e) {
      console.log(`Lookup failed: ${e.message}`);
      process.exit(1);
    }
    if (!pairs.length) {
      console.log("No BSC pair found on DexScreener — NO MARKET. Skip by the market rule.");
      return;
    }
    pairs.sort((a, b) => (b.liquidity?.usd ?? 0) - (a.liquidity?.usd ?? 0));
    for (const p of pairs.slice(0, 3)) printPair(p);
    console.log("\nRead-only. A good score is a signal, not a mint decision — verify the mint is free before acting.");
    return;
  }

  console.log("== BSC radar — latest tokens with market signal ==\n");
  let list = [];
  try {
    list = await latestBsc(args.limit);
  } catch (e) {
    console.log(`DexScreener check failed: ${e.message}`);
    process.exit(1);
  }
  if (!list.length) {
    console.log("No BSC entries in the latest-profiles feed right now (the feed is chain-mixed and BSC is sparse).");
    console.log("Score a specific token instead: node radar/index.mjs <token-or-pair-address>");
    return;
  }
  for (const t of list) {
    if (!t.pair) {
      console.log(`- ${t.name} (${t.tokenAddress})`);
      console.log(`  market: NONE — no BSC pair on DexScreener (skip by the market rule)`);
      continue;
    }
    printPair(t.pair);
  }
  console.log("\nRead-only. Radar is a signal, not a mint decision — verify the mint is free and the market is real before acting.");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});

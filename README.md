# bsc-mint-tools

Two small, read-only CLI tools for BSC free-mint hunters. No keys, no signing, no transactions — they only read public on-chain data and public APIs.

## Tools

| Tool | What it does |
| --- | --- |
| `claim-check` | Given a wallet address, lists the NFTs it holds from a registry of known mint projects and reports which ones have claimable tokens, how much, and whether the claim is open. Also probes any contract you give it. |
| `radar` | Lists the latest BSC tokens (DexScreener) and scores each by market signal (liquidity, volume, transactions, age). Also scores any token or pair address you give it. |

## Requirements

- Node.js 18+
- No API keys. BSC reads use public RPC endpoints; pair data uses the public DexScreener API.

## Install

```sh
git clone https://github.com/0xDsky/bsc-mint-tools.git
cd bsc-mint-tools
npm install
```

## Usage

```sh
# Which of my NFTs can claim tokens right now?
node claim-check/index.mjs 0xYourWalletAddress

# Check one extra contract not in the registry
node claim-check/index.mjs 0xYourWalletAddress --contract 0xContractAddress

# Check a specific token id, or use a free BscScan API key so the tool can
# list your token ids itself (free BSC RPCs reject log queries, so without a
# key it can only enumerate ERC721Enumerable contracts)
node claim-check/index.mjs 0xYourWalletAddress --token-id 4176
node claim-check/index.mjs 0xYourWalletAddress --bscscan-key YOUR_KEY

# What just launched on BSC?
node radar/index.mjs
node radar/index.mjs --limit 20

# Score one specific token or pair
node radar/index.mjs 0xTokenOrPairAddress
```

## What these tools cannot do

- They cannot mint, claim, buy, or sell anything. They are read-only.
- `radar` catches on-chain signals (new pairs, new mints). It does not see off-chain tips (Telegram, X) — those are where most early mints surface first. On-chain log discovery is out of scope for v1 because free BSC RPCs reject `eth_getLogs` queries.
- `claim-check` only knows the claim models in `claim-check/registry.json`. Unknown projects report as `unknown` — check them manually. Token-id enumeration works for ERC721Enumerable contracts, or with a free BscScan API key (`--bscscan-key`); free BSC RPCs reject `eth_getLogs`, so keyless enumeration of non-enumerable contracts is not possible.

## Contributing

PRs welcome. Keep the tools read-only: no private keys, no signing, no transaction broadcasting.

## License

MIT

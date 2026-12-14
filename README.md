# Collateral monitor for tokenized stocks

**Entry for Long Tail, the CoinGecko API × Superteam hackathon. Track: Trading & Financial Markets.**

**Live: [notes.markets/monitor](https://notes.markets/monitor/)** · **Demo video: [youtube.com/watch?v=RJF-UgOpjTk](https://www.youtube.com/watch?v=RJF-UgOpjTk)**

A stock token can have a quoted price and still be hard to sell. [notes.markets](https://notes.markets) issues
structured notes backed by stock tokens; if a note defaults, that collateral has to be sold or handed to holders. The
monitor checks every Solana stock token CoinGecko lists and flags the ones a note could not unwind: shallow pools,
almost no trading, a few accounts holding nearly all of it, a price nobody has updated.

It is for an issuer choosing collateral, and for an investor deciding whether a note's collateral is worth anything
in a default. A flag means "review this first". No flag is not an approval.

![The monitor: Solana stock tokens with their pool liquidity, trading, estimated loss on a sale and holder share](docs/hackathon/long-tail/list.png)

What it found on 13 December 2026, from live CoinGecko data:

- CoinGecko lists **497 stock tokens on Solana**. **403 of them have under $1,000 in Solana pools**: a quoted price
  and no market.
- **94** have at least $1,000 in pools, **43** at least $100,000, **10** at least $1 million.
- Sized against a $10,000 sale, **9 tokens raise no flag**. Sized against $250,000, none do.
- The token's own rules matter too. Read from Solana, the TSLAx mint lets its issuer freeze an account, move or burn
  any balance, and pause all transfers.

## How to run

Needs Node 20 or later and a CoinGecko API key (a free Demo key is enough).

```bash
npm install
cp .env.example .env        # then put your key in COINGECKO_API_KEY
npm run monitor             # http://localhost:8788/monitor/
```

The first pass takes about two minutes: the token lists and quotes, then pool figures for every token. Holder
snapshots follow, about 20 a minute, for the tokens that have pools. The state is kept in `services/monitor/.cache/`,
so a restart does not spend the day's calls again.

```bash
npm -w services/monitor run test        # the rules and the refresh loop, 16 tests, no network
npm -w services/monitor run typecheck
```

The same code runs inside the notes.markets Worker (`web/worker.ts`): the page at `/monitor/`, the API at
`/api/monitor`, state in D1, refreshed by the one-minute cron. It needs the secret `COINGECKO_API_KEY`
(`npx wrangler secret put COINGECKO_API_KEY`, in `web/`).

## What it checks

| Flag | Rule | Data |
|---|---|---|
| No usable pool | Under $1,000 in all its Solana pools, or none tracked | CoinGecko onchain token data |
| Thin liquidity | Selling the chosen amount is estimated to lose more than 2% | Pool liquidity, CoinGecko |
| Sparse trading | Under 10 swaps in its main pool, or under $5,000 traded on Solana, in 24 hours | Pool trades and volume, CoinGecko |
| Concentrated | The ten largest accounts hold 80% of the supply or more | Holder snapshot, CoinGecko |
| Price gap | The pool price is more than 2% from the quoted price | Onchain price against the quote, CoinGecko |
| Stale price | The quote had not been updated for over an hour when read | `last_updated`, CoinGecko |

The amount to sell is the user's choice on the page ($1k to $250k, or any figure). A check that could not be made,
or whose data is out of date, is shown in amber as not checked. It is never shown as clear.

Opening a token shows why it was flagged, the largest sale estimated to stay within 2%, every pool CoinGecko tracks
for it, and what the issuer can do to the token, read from Solana.

![A token opened: why it is flagged, its pools, and the issuer's powers over the mint](docs/hackathon/long-tail/flagged.png)

## How CoinGecko API is used

Every market figure on the page comes from CoinGecko. The client is `services/monitor/src/coingecko.ts`.

| Step | Endpoint | What the monitor takes from it |
|---|---|---|
| Discover | `/coins/markets?category=tokenized-stock` and `xstocks-ecosystem` | The stock tokens, quoted price, 24-hour volume, time of the last update |
| Match | `/coins/list?include_platform=true` | Each coin's Solana mint |
| Liquidity | `/onchain/networks/solana/tokens/multi/{mints}?include=top_pools` | Liquidity in its Solana pools, pool price, 24-hour volume, swaps and traders in the main pool; 30 mints a call |
| Holders | `/onchain/networks/solana/tokens/{mint}/info` | Holder count and the share held by the top 10, 11 to 20, 21 to 40 and the rest |
| Token view | `/onchain/networks/solana/tokens/{mint}/pools` | Every pool of one token, with its DEX and liquidity |

It runs on a **Demo key**. That key allows about 10,000 calls a month, so the monitor spends a fixed 300 a day
(`services/monitor/src/snapshot.ts`): quotes every 3 hours, pools every 4 hours, and holder snapshots every 4 days
for tokens with at least $1,000 in pools, most liquid first. The page shows how many calls were used and how many
tokens have been read. The paid-only endpoints (top holders, holder history) are not used.

CoinGecko is credited on the page, next to the data.

## How Solana is used

Every monitored asset is an SPL token on Solana mainnet, identified by its mint, and every liquidity and holder
figure is Solana state for that mint.

The token view also reads Solana directly over JSON-RPC (`services/monitor/src/solana.ts`):

- **The mint account** (`getAccountInfo`): supply, the mint and freeze authorities, and for Token-2022 mints the
  extensions that give the issuer power over a holder's tokens: permanent delegate (move or burn any balance),
  pausable (stop all transfers, and whether it is paused now), transfer hook, and the scaled-balance multiplier used
  for splits and dividends. A collateral taker needs these and no price feed shows them.
- **The main pool's holdings** (`getTokenAccountsByOwner`): the stock tokens actually sitting in the pool, which is
  the most that pool can absorb or supply.

## Limits

- The loss on a sale is an estimate. It treats a token's pools as one constant-product pool with half the liquidity
  on each side. Concentrated-liquidity pools lose less near the current price and more beyond it.
- Holder shares count token accounts. A pool, a custodian or an exchange wallet appears as one large holder, so most
  stock tokens look concentrated. The monitor does not label which accounts are pools.
- Only Solana DEX liquidity is counted, not issuer redemption or centralized exchanges.
- The thresholds are judgment calls (`DEFAULTS` in `services/monitor/src/assess.ts`), not calibrated on defaults.
- The public Solana RPC refuses `getTokenLargestAccounts`, so holder shares come from CoinGecko only and are not
  cross-checked on chain.
- The monitor is not yet wired into the note-issuing wizard: it is a page and an API beside it.

## What was built from 1 December 2026

The monitor is the entry, and all of it was written on 13 December 2026:

- `services/monitor/`: the rules, the CoinGecko client, the Solana reads, the budgeted refresh loop, the HTTP API,
  the local server, and tests
- `landing/public/monitor/index.html`: the page
- `web/worker.ts` and `web/migrations/0006_monitor.sql`: the monitor inside the notes.markets Worker

`git diff pre-long-tail..HEAD` shows exactly this, plus this README and `docs/hackathon/`. Everything else in the repository is notes.markets as it stood
before (tag `pre-long-tail`): structured notes on Base Sepolia, Robinhood Chain testnet, BNB Chain testnet and Solana
devnet. It is context for the monitor and not part of the entry. Its README follows.

---

# notes.markets

Structured notes on stocks, crypto, forex and commodities that anyone can issue and sell, collateralised by tokenized
stocks, with **Chainlink CRE** as the calculation and paying agent. Testnet only; the contracts are not audited.

A note lives on one **home chain**: issuance, subscriptions, its ERC-20 units, the escrow, coupons, redemption, default
and every CRE report happen there. The issuer raises the home chain's dollar against collateral valued by Chainlink
after a haircut, and funds each payment before it falls due; if a payment is missed, the note defaults on-chain and
holders are paid what they are owed from the collateral ([docs/NOTE-ECONOMICS.md](docs/NOTE-ECONOMICS.md)).

| Network | Role | Cash | Stock tokens |
|---|---|---|---|
| Robinhood Chain testnet (46630) | home chain | Paxos USDG | Robinhood's TSLA, AMZN, AMD, PLTR |
| Base Sepolia (84532) | home chain; hub for sales to Solana | Circle USDC | stand-ins for Coinbase's B20 tokens (TSLAc, AMZNc, NVDAc, AAPLc, MSFTc, METAc) |
| BNB Chain testnet (97) | home chain | a test USDT | stand-ins for Binance's bStocks (TSLAB, NVDAB, AAPLB, MSFTB, AMZNB, GOOGLB, METAB) |
| Solana devnet | collateral, and investors | Circle's devnet USDC | a test copy of TSLAx (xStocks) |

- **Collateral on any chain.** A stock token is pledged into the note on its own chain, or stays locked on another
  chain and is carried by **Chainlink CCIP** as a receipt: nothing is bridged and no wrapped token can be traded
  ([docs/CROSS-CHAIN.md](docs/CROSS-CHAIN.md), [docs/SOLANA.md](docs/SOLANA.md)).
- **Delivery in the stock.** Below the knock-in barrier a physically settled note delivers the stock token itself
  where its chain has one; everything else settles in cash.
- **Investors on another chain.** A Solana wallet buys a Base note with USDC and is paid on Solana, in cash or, after
  a default, in the collateral ([docs/HUB-AND-SPOKES.md](docs/HUB-AND-SPOKES.md)).
- **Prices.** Any of the 141 USD feeds in the Chainlink catalogue can be an underlying
  ([docs/UNDERLYINGS.md](docs/UNDERLYINGS.md)). Notes on Binance's stock tokens are priced by Atlas and written only
  when CoinMarketCap agrees ([docs/ATLAS-CMC.md](docs/ATLAS-CMC.md)).
- **Stand-ins.** Where a testnet has no stock token, notes.markets deploys a labelled test copy with the real token's
  symbol, decimals and multiplier, so moving to mainnet is a change of addresses
  ([docs/BASE-STOCKS.md](docs/BASE-STOCKS.md), [docs/BNB-CHAIN.md](docs/BNB-CHAIN.md)).

**What is deployed and what has run on each network: [docs/STATUS.md](docs/STATUS.md).** Where the collateral and the
investors of a note can be, as an interactive page: https://notes.markets/reach/

- Site: https://notes.markets · App: https://notes.markets/app · Deck: https://notes.markets/pitch
- Overview: [docs/OVERVIEW.md](docs/OVERVIEW.md) · Demo: [docs/DEMO.md](docs/DEMO.md) · Deploy: [docs/DEPLOY.md](docs/DEPLOY.md)
- Submissions: Base (https://github.com/adappterxyz/StratosNotes-Base) · BNB Hack Bangkok 2026, top 5
  (https://github.com/adappterxyz/StratosNotes-BNB)

| Path | What it is |
|---|---|
| `packages/core` | BPMN, compiler (EVM definition bytes), products and reference payoffs, templates, AI pipeline, keeper decisions |
| `packages/evm-engine` | `FlowEngine.sol`, `NotesLens.sol`, the cross-chain contracts (HomeGateway, RemoteVault, RemoteReceipt; `v3`: HomeGatewayV3 for Solana), the hub (`NoteHub`, `CcipTokenRoute`), the B20 stock stand-ins (`src/base-stocks`: B20StandIn, B20StockFaucet, B20MultiplierFeed), Foundry tests, deploy scripts (the retired test tokens and faucet stay only for local tests) |
| `packages/sdk` | chain adapter (viem), events and the read model |
| `cre/notes-keeper-evm` | the Chainlink CRE workflow: reports on every home chain, flushes each home gateway, checks every vault |
| `services/indexer`, `services/api` | Postgres read model and the REST/SSE API (`services/edge`: the same on D1 in the Worker) |
| `services/keeper-fallback` | the same keeper logic for chains without CRE (off by default) |
| `scripts/issuer-bot.ts` | the issuer's side, automated for demos and tests: funds payments as they fall due (or leaves one unfunded); pushes payouts only for notes that opt in (`PUSH=1` for all); withdraws and pushes cross-chain receipts. One instance per chain |
| `solana` | the Solana programs (`notes_vault`: collateral; `notes_access`: buying and claiming a Base note) and their scripts and bots |
| `scripts/hub.ts`, `scripts/demo` | the issuer's commands at the hub; scripted recordings of issuing and buying in the live app |
| `app`, `landing`, `web` | the app, the landing page, and the Cloudflare Worker that serves both |

```bash
npm install && npm run typecheck && npm test        # unit tests
npm run test:evm                                    # Foundry (fetch lib/ first: packages/evm-engine/README.md)
bash scripts/e2e-cre-evm.sh                         # CRE simulator + fallback keeper on a local Robinhood Chain testnet fork
REHEARSAL=1 HOME_CHAIN=base-sepolia ASSET_CHAIN=robinhood-testnet bash scripts/deploy-crosschain.sh   # a cross-chain pair on anvil forks
REHEARSAL=1 EXTEND_PAIR=1 bash scripts/deploy-base-stocks.sh             # the B20 stand-ins on an anvil fork of Base Sepolia
E2E=1 bash scripts/dev-local.sh                     # the whole stack locally, driven by a headless browser
```

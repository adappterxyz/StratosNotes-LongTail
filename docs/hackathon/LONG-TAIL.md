# Long Tail (CoinGecko API × Superteam)

This repository is the notes.markets entry for the Long Tail hackathon, track
[Trading & Financial Markets](https://superteam.fun/earn/listing/long-tail-trading-and-financial-markets-with-coingecko-data/).

## The entry

A collateral monitor for tokenized stocks on Solana. Before a stock token is used as collateral for a structured
note, the monitor flags thin liquidity, concentrated ownership and stale prices, from CoinGecko data:

1. **Discover** Solana stock tokens from CoinGecko's tokenized-stock and xStocks categories.
2. **Match** each token by its Solana mint and read its quoted price and 24-hour volume.
3. **Onchain health**: pool liquidity and holder concentration per mint, from CoinGecko's onchain endpoints.
4. **Flag** thin liquidity, concentrated ownership, or both. Stale or missing data is shown as such, never as clear.

The flags help an issuer decide what to review. They do not approve collateral.

Built on 13 December 2026 and run against live CoinGecko data: see the [README](../../README.md). It is live at
[notes.markets/monitor](https://notes.markets/monitor/) since 14 December 2026. Submitted through Superteam Earn on 14 December 2026, with a
[demo video](https://www.youtube.com/watch?v=RJF-UgOpjTk).

## What is new and what is not

The rules let an existing project enter only with a new, clearly separate feature built from 1 December 2026.

- The tag `pre-long-tail` marks notes.markets as it stood before the monitor: structured notes on Base Sepolia,
  Robinhood Chain testnet, BNB Chain testnet and Solana devnet. None of that is the entry.
- The monitor is everything after the tag, other than this file: `git log pre-long-tail..HEAD`.

## What a submission needs

From the track listing, read on 13 December 2026. Submission is through Superteam Earn; other listings give the
deadline as 15 December 2026, 23:59 UTC, and winners are announced on 22 December.

- A live app or demo link, a public GitHub repo, and a demo video of at most 3 minutes.
- A README with setup steps and an `.env.example` (no real keys), a "How CoinGecko API is used" section, a "How
  Solana is used" section, 2 to 4 screenshots or GIFs, and what was built from 1 December onward.
- CoinGecko data attributed wherever it is shown.
- CoinGecko data must be core to the product, and the project must use Solana.
- Leaked API keys or fabricated results disqualify an entry. So do mock-ups without a working build.

Judging: usefulness, CoinGecko data at work, execution (a judge can run it from the README), Solana integration,
design and demo.

## Submission sheet

Text for the Superteam Earn form. The figures are the monitor's reading on 14 December 2026; check them against
the live page on the day.

| Field | Value |
|---|---|
| Project | Collateral monitor for tokenized stocks (notes.markets) |
| Live link | https://notes.markets/monitor/ |
| Repository | https://github.com/adappterxyz/StratosNotes-LongTail |
| Demo video | https://www.youtube.com/watch?v=RJF-UgOpjTk |
| Track | Trading & Financial Markets |

**One line.** Checks every Solana stock token CoinGecko lists and flags the ones that could not be sold if a note
backed by them defaulted.

**Description.** A stock token can have a quoted price and still be hard to sell. notes.markets issues structured
notes backed by stock tokens; when a note defaults, the collateral is sold or handed to holders. The monitor reads
all 497 Solana stock tokens from CoinGecko and sizes each against a sale the user chooses: pool liquidity, trading in
the last 24 hours, the share held by the ten largest accounts, the gap between pool price and quoted price, and the
age of the quote. 403 of the 497 have under $1,000 in Solana pools. Against a $10,000 sale, 9 raise no flag;
against $250,000, none do. Opening a token also shows what its issuer can do to it, read from the mint on Solana:
freeze an account, move or burn a balance, pause transfers.

**How CoinGecko API is used.** Five endpoints on a free Demo key: the tokenized-stock and xStocks categories for
discovery and quotes, the coin list for Solana mints, onchain token data for pool liquidity and trades (30 mints a
call), token info for holder distribution, and token pools for the detail view. A fixed budget of 300 calls a day
keeps it inside the key's allowance.

**How Solana is used.** Every token is a Solana mint and every market figure is from Solana pools. The token view
reads the mint account over Solana RPC (SPL Token and Token-2022 extensions) and the main pool's inventory.

**What is new.** Everything after the tag `pre-long-tail`, built 13 and 14 December 2026. notes.markets itself
(the note engine and its apps) existed before and is not the entry.

**Limits to state if asked.** Estimated sale loss uses a constant-product approximation from total pool liquidity,
not a routed quote. Holder figures come from CoinGecko snapshots refreshed every four days, most liquid tokens
first, so some tokens show "not checked". The monitor is not yet wired into the note issue screens.

## Demo video: shot list (3 minutes at most)

| Time | On screen | Say |
|---|---|---|
| 0:00–0:20 | notes.markets/monitor/, top of the page | The problem: a stock token used as collateral must be sellable in a default. A price alone does not show that. |
| 0:20–0:50 | The summary line and the table at $10k | 497 Solana stock tokens from CoinGecko. 403 have under $1,000 in pools. 9 raise no flag at $10,000. |
| 0:50–1:15 | Click $250k, then $1k | The sale size is the user's choice. At $250,000 nothing is clear. |
| 1:15–1:55 | Open TSLAx | Why it is or is not flagged, the largest sale within 2%, every pool CoinGecko tracks, and the issuer's powers read from Solana: freeze, move or burn, pause. |
| 1:55–2:20 | Open a flagged token with a shallow pool; filter "Not checked" | Each flag names its rule. Missing or old data is amber, never shown as clear. |
| 2:20–2:45 | README sections, then a terminal: `npm run monitor` | The five CoinGecko endpoints, the 300-calls-a-day budget on a free key, one command to run it. |
| 2:45–3:00 | Back to the page | What is next: the check inside the note issue screen. Attribution: data by CoinGecko. |

# Token Radar: The Protocol Alpha Index

[![make.fun · token-radar-01](https://make.fun/badge/token-radar-01.svg)](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![rank](https://make.fun/badge/token-radar-01/piaoshuweb3/makefun-token-radar/rank.svg)](https://make.fun/bounty/token-radar-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![reward](https://make.fun/badge/token-radar-01/piaoshuweb3/makefun-token-radar/reward.svg)](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)

Token Radar is a deterministic, AI-driven discovery engine for DeFi protocols that have yet to launch a token. By analyzing raw on-chain data and TVL metrics, it calculates a mathematical "Implied Token Value" to help yield farmers and airdrop hunters prioritize their activities.

## How it works

1.  **Data Extraction**: The system ingests a sealed snapshot of DeFiLlama metrics (TVL, 7-day growth, and protocol age).
2.  **Valuation Modeling**: Every protocol is scored using a standardized formula that weights capital (TVL), momentum (Growth), and longevity (Maturity). No manual bias or special casing is allowed.
3.  **Alpha Ranking**: Protocols are ranked by their implied value. High-TVL protocols without tokens are prioritized on the "Watchlist", while emerging opportunities are surfaced in the "Early Radar".
4.  **Actionable Intelligence**: For every protocol, the radar generates a programmatic 6-step farming plan designed to maximize qualifying activity while managing gas costs.

## Usage

Run the data processor to generate the dashboard:

```bash
node main.ts
```

This reads from `/input/snapshot.json` and generates the static site in `/output/`.

---
Made for [make.fun](https://make.fun) · token-radar-01

# Token Radar 01 - Concrete 5-Point Plan

1. Implied Value Computation
- Formula: implied = max(1, round(base * growthMult * maturityMult))
- Base Value: tvl_usd * base_multiple (base_multiple = 0.25).
- Growth Multiplier: 1 + (clamp(change_7d, -60, 120) / 100) * growth_weight (growth_weight = 0.5).
- Maturity Multiplier: maturity_floor + (min(age_days, 1095) / 1095) * maturity_range (maturity_floor = 0.6, maturity_range = 0.4, maturity_days = 1095, unknown_age_days = 365).
- Inputs derive entirely from DefiLlama snapshot data (TVL, 7d TVL change, and listing date).

2. Board Ranking
- Scope: Covers 100 to 4,000 rows. Must include every protocol on the snapshot's watchlist (floor >= $50M TVL, no token recorded).
- Early Radar: Appends top pre-token protocols below the watchlist floor by TVL (up to 160 early rows). Live-token protocols are separated into a dedicated live view.
- Ordering & Ranks: Sorted descending by implied value (ties broken alphabetically by slug). Ranks assigned 1 to N uniquely. Implied value is non-increasing as rank ascends.

3. Detail View
- Interaction: Clicking any protocol row or visiting the URL hash (#p=<slug>) opens a detail modal/drawer.
- Content: Displays full protocol metadata (rank, name, category, chains, TVL, 7d growth, age), detailed valuation formula breakdown with exact multiplier figures, and the generated 6-step farm plan. Includes a close button and Esc-key support.

4. Filter
- Controls: Real-time search input matching name, slug, category, or chains; category dropdown selector; and token status tab toggle ("Pre-token" vs "Live token").
- Table Headers: Clickable column headers supporting multi-directional sorting by rank/implied value, name, TVL, 7d growth, and age. Empty states provide a clear button to reset filters.

5. Farming Steps Per Row
- Structure: Exactly 6 concrete, programmatic steps (complying with the 3 to 12 steps and 20–600 character length constraints).
- Derivation: Automatically generated from protocol attributes (category, chains, TVL, age) without hardcoding protocol names.
- Steps:
  1. Fresh wallet setup and initial gas estimation (under $3).
  2. Protocol-specific core action based on category (lend, dex, bridge, staking, perpetuals, etc.) with TVL-scaled capital ($50–$250) and gas estimate.
  3. Weekly recurring qualifying action (deposit, borrow, swap, or vote).
  4. Position holding period (30–60 days scaled by protocol age).
  5. Official rewards/points page verification and safe claiming instructions.
  6. Comprehensive farm logging and record keeping.

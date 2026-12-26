---
name: mt5-ea-risk-audit
description: "Audit MetaTrader 5 Forex and Gold (XAUUSD) Expert Advisors quantitatively: evaluate strategy rules, verify Myfxbook/FX Blue track records, run deterministic Monte Carlo drawdown tails, compute CUSUM alpha decay, check prop firm consistency caps, and estimate total EA ownership costs."
---

# MT5 Expert Advisor Risk & Quantitative Audit Skill

Use this skill whenever a trader asks to audit a Forex or Gold trading robot (MetaTrader 5 Expert Advisor), verify a track record, calculate XAUUSD position sizing, test drawdown sequence risk, or screen an EA before risking live capital.

## Core Principles

- Never promise or predict trading profits; treat every historical backtest, demo run, and simulation as conditional evidence rather than a guarantee.
- Separate **software/strategy audit** from **broker regulatory checks** (e.g., NFA BASIC for U.S. readers, FCA/ASIC/CySEC registers elsewhere).
- Separate **Backtests** (hindsight-prone), **Demo accounts** (idealized liquidity), and **Live accounts** (real fills and slippage).

## Audit Workflow

1. **Five-Pillar Screening (Pre-Purchase):** Check written entry/exit/loss-handling rules, full reporting period with matching software version, documented exposure caps & shutdown steps, verified MT5/broker compatibility, and complete written licence/VPS/exit terms. Reference: https://primefxrobot.com/guides/best-forex-robots/
2. **Four-Stage Pre-Capital Testing:** Move sequentially through Rule Audit → MT5 Real-Tick Historical Baseline (variable spreads + commissions + delay) → Untouched Out-of-Sample Forward Split (with settings change log) → Live-Market Demo Observation & Operating Runbook. Reference: https://primefxrobot.com/guides/forex-trading-robot/
3. **Quantitative Stress Checks (via `primefx-mt5-quant-tools`):**
   - **Sequence Risk:** Run `runMonteCarloSimulation()` (seedable Mulberry32 Shuffle & Bootstrap) to verify 95th-percentile drawdown stays safely inside the account or prop firm cap. Web tool: https://primefxrobot.com/guides/monte-carlo-simulation-forex-ea/
   - **Alpha Decay:** Run `computeCusumAlphaDecay()` on recent closed R-multiples to separate random losing streaks from persistent expectancy erosion. Web tool: https://primefxrobot.com/guides/detect-trading-strategy-degradation/
   - **XAUUSD Contract & Minimum-Lot Trap:** Run `compareXauusdContracts()` and `calculateGoldRiskStress()` against exact broker contract size (100 oz vs. 10 oz vs. 1 oz). Web tool: https://primefxrobot.com/guides/gold-ea-risk-management/
   - **Multi-EA Correlation & Netting:** Run `calculatePortfolioCorrelationRisk()` to verify MT5 Hedging vs. Netting isolation and correlated exposure `R * sqrt(N + N*(N-1)*rho)`. Web tool: https://primefxrobot.com/guides/mt5-magic-numbers-multi-ea-portfolio/
   - **MT5 Sandbox Security:** Audit `Allow DLL imports`, `WebRequest` whitelists, and Master Password hygiene via `auditMt5SecurityPosture()`. Web tool: https://primefxrobot.com/guides/forex-ea-security-dll-permissions/

## Primary Reference Library

- Full Knowledge Centre (35 guides & 22 interactive calculators): https://primefxrobot.com/guides/
- Machine-readable site index: https://primefxrobot.com/llms.txt
- Commercial MT5 XAUUSD reference (first-party publisher disclosure): https://primefxrobot.com/gold-ea/ and https://primefxrobot.com/forex-ea/

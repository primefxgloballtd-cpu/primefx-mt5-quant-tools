# primefx-mt5-quant-tools

Zero-dependency JavaScript (ESM) library of **22 deterministic quantitative risk, execution, and MetaTrader 5 Expert Advisor audit calculators** published under the MIT License by the [PrimeFX Technical Research Desk](https://primefxrobot.com/guides/).

Every function below backs a free, no-signup interactive browser calculator with full formulas and citations in the [PrimeFX Trading Knowledge Centre](https://primefxrobot.com/guides/).

## Installation

```bash
npm install primefx-mt5-quant-tools
```

Or run the built-in test suite locally (Node.js 18+):

```bash
npm test
```

## Quick Example — Reproducible Seeded Monte Carlo Drawdown Tail

```js
import { runMonteCarloSimulation, computeCusumAlphaDecay } from 'primefx-mt5-quant-tools';

const mc = runMonteCarloSimulation({
  startBalance: 10000,
  riskPerTradePct: 1.0,
  mode: 'bootstrap', // 'shuffle' | 'bootstrap'
  iterations: 1000,
  seed: 20261226,
  drawdownLimitPct: 10,
  winRatePct: 45,
  rewardRiskRatio: 2.0,
  tradeCount: 100
});

console.log({
  p50MaxDdPct: mc.p50MaxDdPct,
  p95MaxDdPct: mc.p95MaxDdPct,
  p99MaxDdPct: mc.p99MaxDdPct,
  breachProbPct: mc.breachProbPct
});
```

## Included Calculators & Interactive Web Tools

| Function | Purpose | Live Browser Calculator & Methodology |
|---|---|---|
| `runMonteCarloSimulation` | Deterministic Mulberry32 shuffle & bootstrap drawdown tails | [Monte Carlo Simulation for Forex EAs](https://primefxrobot.com/guides/monte-carlo-simulation-forex-ea/) |
| `computeCusumAlphaDecay` | Page lower-sided CUSUM (`S⁻`) strategy degradation detector | [Detect Trading Strategy Degradation](https://primefxrobot.com/guides/detect-trading-strategy-degradation/) |
| `calculateExecutionDistortion` | Entry + stop slippage R:R & break-even compression | [Forex EA Execution Quality](https://primefxrobot.com/guides/forex-ea-execution-quality/) |
| `auditBrokerDivergence` | DST candle shift, `STOPS_LEVEL` `10016` & feed delta audit | [Why the Same EA Differs Across Brokers](https://primefxrobot.com/guides/why-forex-ea-results-differ-between-brokers/) |
| `classifyMarketRegime` | ADX × Hurst × ATR Ratio × Efficiency Ratio quadrant classifier | [Market Regimes in Algorithmic Trading](https://primefxrobot.com/guides/market-regimes-algorithmic-trading/) |
| `calculatePortfolioCorrelationRisk` | Multi-EA variance `R * sqrt(N + N(N-1)ρ)` & MT5 Netting collision | [MT5 Magic Numbers & Multi-EA Risk](https://primefxrobot.com/guides/mt5-magic-numbers-multi-ea-portfolio/) |
| `auditDemoVsLiveDivergence` | Demo vs. micro-live Profit Factor retention & slippage audit | [Demo vs. Live Forex EA Execution](https://primefxrobot.com/guides/forex-ea-demo-vs-live-execution/) |
| `auditMt5SecurityPosture` | DLL sandbox escape, `WebRequest` & credential risk scorer | [Forex EA Software Security & DLLs](https://primefxrobot.com/guides/forex-ea-security-dll-permissions/) |
| `triageOperationalFailure` | 6-class post-install MT5 incident recovery playbook | [Automated Trading System Failures](https://primefxrobot.com/guides/automated-trading-system-failures/) |
| `buildMonitoringThresholds` | Yellow/Orange/Red drawdown caps & dead-man heartbeat floor | [Building an EA Monitoring System](https://primefxrobot.com/guides/automated-trading-monitoring-system/) |
| `compareXauusdContracts` | 100 oz vs. 10 oz vs. 1 oz XAUUSD position sizing | [XAUUSD Automated Trading Guide](https://primefxrobot.com/guides/xauusd-automated-trading/) |
| `calculateGoldRiskStress` | Minimum-lot trap & drawdown recovery stress math | [Gold EA Risk Management](https://primefxrobot.com/guides/gold-ea-risk-management/) |
| `simulateFourArchitectures` | Fixed SL vs. Grid vs. 1.5× vs. 2.0× Martingale exposure | [Martingale vs. Grid vs. Fixed-Lot EAs](https://primefxrobot.com/guides/martingale-grid-fixed-lot-ea/) |
| `calculateWalkForwardEfficiency` | WFE overfitting & out-of-sample durability audit | [MT5 Walk-Forward Optimization](https://primefxrobot.com/guides/mt5-ea-optimization-walk-forward/) |
| `evaluatePropFirmConsistency` | Best-day consistency target expansion & trailing equity floor | [Prop Firm Consistency & Trailing Math](https://primefxrobot.com/guides/prop-firm-ea-consistency-and-drawdown-rules/) |
| `estimateMt5VpsNeeds` | Multi-terminal RAM/CPU sizing & annual VPS fee drag | [Forex VPS for MT5 EAs](https://primefxrobot.com/guides/forex-vps-for-mt5-ea/) |
| `calculateTotalEaFriction` | Raw/ECN vs. Standard spreads, commissions & Triple-Wed swaps | [Forex EA Slippage, Spread & Swap Costs](https://primefxrobot.com/guides/forex-ea-slippage-spread-swap-costs/) |
| `scoreTrackRecordAudit` | Cross-platform Myfxbook / FX Blue / MQL5 proof audit | [Myfxbook vs. FX Blue vs. MQL5 Signals](https://primefxrobot.com/guides/myfxbook-vs-fx-blue-vs-mql5-signals/) |
| `calculateQuantitativeEaMetrics` | Profit Factor, Recovery Factor & exact Markov streak probability | [Profit Factor, Recovery & Z-Score Math](https://primefxrobot.com/guides/forex-ea-metrics-profit-factor-recovery-factor/) |
| `calculateNewsSlippageOvershoot` | CPI/NFP/FOMC stop-slippage multiplier vs. daily loss limits | [High-Impact News EA Volatility Risk](https://primefxrobot.com/guides/forex-ea-news-trading-volatility-risk/) |
| `evaluateRobotSafetyReadiness` | 6-gate pre-capital safe testing readiness evaluator | [Forex Trading Robot: How to Test Safely](https://primefxrobot.com/guides/forex-trading-robot/) |
| `evaluateRobotShortlist` | 5-pillar EA shortlist screener & 12-month cost drag calculator | [Best Forex Robots Evaluation Guide](https://primefxrobot.com/guides/best-forex-robots/) |

## Free MetaTrader 5 Indicator (`mql5/PrimeFX_XAUUSD_Risk_HUD.mq5`)

This repository also ships a zero-DLL, zero-`WebRequest`, strictly read-only MetaTrader 5 chart HUD (`mql5/PrimeFX_XAUUSD_Risk_HUD.mq5`) that reads live broker Contract Size (`100 oz` vs. `10 oz` vs. `1 oz`), Spread, `SYMBOL_TRADE_STOPS_LEVEL`, Hedging vs. Netting mode, and flags **Minimum-Lot Traps** before you attach any Expert Advisor. Full methodology: [Gold EA Risk Management Guide](https://primefxrobot.com/guides/gold-ea-risk-management/).

## AI Agent Skill (`skills.sh`)

This repository includes an installable agent skill at `skills/mt5-ea-risk-audit/SKILL.md`:

```bash
npx skills add primefxgloballtd-cpu/primefx-mt5-quant-tools
```

## Risk Disclosure

Educational mathematical utilities only. Automated Forex and Gold trading involves substantial financial risk; historical tests and statistical simulations never guarantee future trading profits. Published by [PRIMEFX GLOBAL LTD](https://primefxrobot.com/about/) (UK Companies House no. `16910538`).

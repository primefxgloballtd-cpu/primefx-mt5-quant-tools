/**
 * PrimeFX Project Knowledge Authority — Phase 2 Quantitative & Operational Tools (Pure ESM, Zero Deps)
 * Exports 10 deterministic calculation, simulation, and diagnostic functions unit-tested in
 * tests/phase2-knowledge-authority.test.mjs.
 */

function r2(n) {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

function r3(n) {
  return Math.round((n + Number.EPSILON) * 1000) / 1000;
}

/** Deterministic Mulberry32 PRNG for 100% reproducible Monte Carlo simulations */
export function createSeededRng(seed = 20261226) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * P2-01. Broker Execution Quality — Slippage & Realized R:R Distortion Calculator
 * Demonstrates how entry + stop slippage compress planned R:R and lift break-even win rate.
 */
export function calculateExecutionDistortion({
  plannedStopPips = 20,
  plannedTargetPips = 40,
  entrySlippagePips = 1.2,
  stopSlippagePips = 1.8,
  targetSlippagePips = 0.0,
  winRatePct = 42,
  tradesPerMonth = 40,
  pipValuePerTrade = 1.0
} = {}) {
  if (
    plannedStopPips <= 0 ||
    plannedTargetPips <= 0 ||
    winRatePct <= 0 ||
    winRatePct >= 100 ||
    tradesPerMonth < 1 ||
    pipValuePerTrade <= 0
  ) {
    return { valid: false, error: 'Stop, target, pip value, and trades must be positive; win rate must be between 0% and 100%.' };
  }

  const plannedRR = r2(plannedTargetPips / plannedStopPips);
  const plannedBreakEvenPct = r2((1 / (1 + plannedRR)) * 100);

  // Positive entrySlippagePips = worse entry price (shrinks remaining reward, widens realized loss)
  // Positive stopSlippagePips = worse stop fill; negative targetSlippagePips = positive limit slippage
  const realizedLossPips = Math.max(0.1, plannedStopPips + entrySlippagePips + stopSlippagePips);
  const realizedWinPips = Math.max(0.1, plannedTargetPips - entrySlippagePips - targetSlippagePips);
  const realizedRR = r2(realizedWinPips / realizedLossPips);
  const realizedBreakEvenPct = r2((1 / (1 + realizedRR)) * 100);

  const p = winRatePct / 100;
  const q = 1 - p;
  const plannedExpPips = r2(p * plannedTargetPips - q * plannedStopPips);
  const realizedExpPips = r2(p * realizedWinPips - q * realizedLossPips);
  const monthlySlippageDragUsd = r2((plannedExpPips - realizedExpPips) * pipValuePerTrade * tradesPerMonth);
  const edgeErosionPct = plannedExpPips > 0 ? r2(((plannedExpPips - realizedExpPips) / plannedExpPips) * 100) : 0;

  return {
    valid: true,
    plannedRR,
    realizedRR,
    plannedBreakEvenPct,
    realizedBreakEvenPct,
    realizedLossPips: r2(realizedLossPips),
    realizedWinPips: r2(realizedWinPips),
    plannedExpPips,
    realizedExpPips,
    monthlySlippageDragUsd,
    edgeErosionPct
  };
}

/**
 * P2-02. Cross-Broker Divergence & Candle-Alignment Auditor
 */
export function auditBrokerDivergence({
  brokerAOffset = 'gmt2-dst',
  brokerBOffset = 'gmt0-static',
  spreadDiffPips = 0.8,
  stopLevelA = 0,
  stopLevelB = 20,
  eaMinStopPoints = 15,
  avgFeedTickDiffPips = 0.4,
  tradesPerMonth = 50
} = {}) {
  if (spreadDiffPips < 0 || stopLevelA < 0 || stopLevelB < 0 || eaMinStopPoints < 0 || avgFeedTickDiffPips < 0 || tradesPerMonth < 1) {
    return { valid: false, error: 'All numerical parameters must be non-negative (trades >= 1).' };
  }

  const findings = [];
  let severityScore = 0;

  if (brokerAOffset !== brokerBOffset) {
    severityScore += 35;
    findings.push('Server-clock / DST mismatch: H4 and Daily candle closes stamp different OHLC values and may inject 6th Sunday bars.');
  }
  if (stopLevelB > eaMinStopPoints || stopLevelA > eaMinStopPoints) {
    severityScore += 30;
    findings.push('Stops-level conflict: One broker’s minimum stop distance exceeds the EA’s stop/breakeven buffer, causing MT5 retcode 10016 rejections.');
  }
  if (spreadDiffPips >= 0.5) {
    severityScore += 20;
    findings.push(`Spread delta of ${spreadDiffPips} pips shifts Ask-side stop fills and limit triggers across ${tradesPerMonth} trades/month.`);
  }
  if (avgFeedTickDiffPips >= 0.3) {
    severityScore += 15;
    findings.push(`Liquidity-pool quote variance (${avgFeedTickDiffPips} pips) causes borderline breakout/stop levels to fill on one feed and miss on the other.`);
  }

  const riskTier = severityScore >= 60 ? 'HIGH DIVERGENCE LIKELY' : severityScore >= 30 ? 'MODERATE DIVERGENCE' : 'LOW STRUCTURAL DIVERGENCE';
  return { valid: true, severityScore: Math.min(100, severityScore), riskTier, findings };
}

/**
 * P2-03. Four-Quadrant Market Regime Classifier (Direction × Volatility + Hysteresis Check)
 */
export function classifyMarketRegime({
  adx = 28,
  hurst = 0.58,
  currentAtr = 24,
  baselineAtr = 18,
  efficiencyRatio = 0.48
} = {}) {
  if (adx < 0 || adx > 100 || hurst <= 0 || hurst >= 1 || currentAtr <= 0 || baselineAtr <= 0 || efficiencyRatio < 0 || efficiencyRatio > 1) {
    return { valid: false, error: 'Check bounds: ADX 0–100, Hurst 0.01–0.99, ATR > 0, Efficiency Ratio 0–1.' };
  }

  const volRatio = r2(currentAtr / baselineAtr);
  const volatilityState = volRatio >= 1.35 ? 'HIGH VOLATILITY' : volRatio <= 0.75 ? 'LOW VOLATILITY (COMPRESSION)' : 'NORMAL VOLATILITY';

  let directionalState = 'TRANSITIONAL / MIXED';
  let hysteresisWarning = false;
  if (adx >= 25 && hurst >= 0.55 && efficiencyRatio >= 0.35) {
    directionalState = 'PERSISTENT TRENDING';
  } else if (adx <= 20 && hurst <= 0.45 && efficiencyRatio <= 0.3) {
    directionalState = 'MEAN-REVERTING RANGE';
  } else if ((adx > 20 && adx < 25) || (hurst > 0.45 && hurst < 0.55)) {
    hysteresisWarning = true;
  }

  let primaryRegime = `${directionalState} · ${volatilityState}`;
  let strategyImplication = 'Mixed boundary zone — avoid toggling strategies rapidly without a hysteresis buffer or minimum bar lock.';
  if (directionalState === 'PERSISTENT TRENDING' && volatilityState !== 'HIGH VOLATILITY') {
    strategyImplication = 'Structurally favorable for trend-following and structured 1:2 R:R breakout EAs; hazardous for uncapped fading grids.';
  } else if (directionalState === 'PERSISTENT TRENDING' && volatilityState === 'HIGH VOLATILITY') {
    strategyImplication = 'High-momentum directional expansion: requires wider ATR-calibrated stops or reduced lot size to absorb wide intraday swings.';
  } else if (directionalState === 'MEAN-REVERTING RANGE') {
    strategyImplication = 'Breakout and trend EAs experience elevated false-breakout chop; mean-reversion setups align better until volatility expands.';
  } else if (volatilityState === 'HIGH VOLATILITY') {
    strategyImplication = 'Turbulent whipsaw state: high slippage and stop-run risk across both trend and range architectures.';
  }

  return {
    valid: true,
    volRatio,
    volatilityState,
    directionalState,
    primaryRegime,
    hysteresisWarning,
    strategyImplication
  };
}

/**
 * P2-04. CUSUM Alpha-Decay & Rolling Expectancy Strategy Degradation Detector
 */
export function computeCusumAlphaDecay({
  baselineMeanR = 0.25,
  baselineStdR = 1.25,
  slackK = 0.5,
  alarmThresholdH = 4.0,
  tradeRList = [-1, 2, -1, -1, -1, 1.5, -1, -1, -1, -1, 0.5, -1, -1, -1, -1, -1, 1.2, -1, -1, -1]
} = {}) {
  const trades = Array.isArray(tradeRList) ? tradeRList.filter((v) => Number.isFinite(v)) : [];
  if (baselineStdR <= 0 || slackK < 0 || alarmThresholdH <= 0 || trades.length < 5) {
    return { valid: false, error: 'Provide at least 5 numeric trade R-multiples and positive baseline std dev / threshold.' };
  }

  let sNeg = 0;
  let maxSNeg = 0;
  let alarmTradeIndex = null;
  let sumR = 0;
  const series = [];

  for (let i = 0; i < trades.length; i++) {
    const x = trades[i];
    sumR += x;
    const z = (x - baselineMeanR) / baselineStdR;
    // Lower-sided CUSUM tracking downward mean shift
    sNeg = Math.max(0, -z - slackK + sNeg);
    if (sNeg > maxSNeg) maxSNeg = sNeg;
    if (alarmTradeIndex === null && sNeg >= alarmThresholdH) {
      alarmTradeIndex = i + 1;
    }
    series.push({ trade: i + 1, r: r2(x), z: r2(z), cusumNeg: r2(sNeg) });
  }

  const realizedMeanR = r3(sumR / trades.length);
  const rollingWindow = Math.min(10, trades.length);
  const recentSlice = trades.slice(-rollingWindow);
  const recentMeanR = r3(recentSlice.reduce((a, b) => a + b, 0) / rollingWindow);
  const sampleSe = baselineStdR / Math.sqrt(trades.length);
  const driftZScore = r2((realizedMeanR - baselineMeanR) / sampleSe);

  let status = 'NORMAL STATISTICAL VARIANCE';
  let guidance = 'Current deviation stays within expected random noise around baseline expectancy; avoid premature intervention.';
  if (sNeg >= alarmThresholdH) {
    status = 'ALARM — SUSTAINED DOWNWARD DRIFT (HALT & AUDIT)';
    guidance = `Lower CUSUM reached ${r2(sNeg)} (>= threshold ${alarmThresholdH}). Pause live scaling, verify broker execution/slippage first, then test for regime vs. structural decay.`;
  } else if (sNeg >= alarmThresholdH * 0.65) {
    status = 'WARNING — ELEVATED DRIFT (REDUCE SIZE / INSPECT)';
    guidance = `Lower CUSUM at ${r2(sNeg)} is approaching threshold ${alarmThresholdH}. Audit live spreads, slippage, and regime classification before risking full size.`;
  }

  return {
    valid: true,
    tradeCount: trades.length,
    realizedMeanR,
    recentMeanR,
    currentCusumNeg: r2(sNeg),
    maxCusumNeg: r2(maxSNeg),
    alarmTradeIndex,
    driftZScore,
    status,
    guidance,
    series
  };
}

/**
 * P2-05. Reproducible Seeded Monte Carlo Trade-Sequence & Bootstrap Simulator
 */
export function runMonteCarloSimulation({
  startBalance = 10000,
  riskPerTradePct = 1.0,
  mode = 'shuffle', // 'shuffle' (permutation without replacement) | 'bootstrap' (with replacement)
  iterations = 1000,
  seed = 20261226,
  drawdownLimitPct = 10.0,
  customRValues = null, // optional array of R-multiples
  winRatePct = 45,
  rewardRiskRatio = 2.0,
  tradeCount = 100
} = {}) {
  if (
    startBalance <= 0 ||
    riskPerTradePct <= 0 ||
    riskPerTradePct >= 50 ||
    iterations < 50 ||
    iterations > 5000 ||
    drawdownLimitPct <= 0
  ) {
    return { valid: false, error: 'Check valid balance, risk (0–50%), iterations (50–5000), and drawdown cap.' };
  }

  let sampleR = [];
  if (Array.isArray(customRValues) && customRValues.length >= 10) {
    sampleR = customRValues.filter((v) => Number.isFinite(v));
  } else {
    if (winRatePct <= 0 || winRatePct >= 100 || rewardRiskRatio <= 0 || tradeCount < 10 || tradeCount > 1000) {
      return { valid: false, error: 'Provide win rate (1–99%), positive R:R, and 10–1000 trades.' };
    }
    const wins = Math.round((tradeCount * winRatePct) / 100);
    const losses = tradeCount - wins;
    for (let i = 0; i < wins; i++) sampleR.push(rewardRiskRatio);
    for (let i = 0; i < losses; i++) sampleR.push(-1.0);
  }

  const rng = createSeededRng(seed);
  const n = sampleR.length;
  const maxDds = [];
  const finalBalances = [];
  const longestStreaks = [];
  let breachCount = 0;

  for (let iter = 0; iter < iterations; iter++) {
    let seq;
    if (mode === 'bootstrap') {
      seq = new Array(n);
      for (let i = 0; i < n; i++) {
        seq[i] = sampleR[Math.floor(rng() * n)];
      }
    } else {
      seq = sampleR.slice();
      for (let i = n - 1; i > 0; i--) {
        const j = Math.floor(rng() * (i + 1));
        const tmp = seq[i];
        seq[i] = seq[j];
        seq[j] = tmp;
      }
    }

    let eq = startBalance;
    let peak = startBalance;
    let maxDd = 0;
    let curLossStreak = 0;
    let maxLossStreak = 0;

    for (let i = 0; i < n; i++) {
      const riskUsd = eq * (riskPerTradePct / 100);
      eq = Math.max(0, eq + riskUsd * seq[i]);
      if (eq > peak) peak = eq;
      const dd = peak > 0 ? ((peak - eq) / peak) * 100 : 100;
      if (dd > maxDd) maxDd = dd;
      if (seq[i] < 0) {
        curLossStreak++;
        if (curLossStreak > maxLossStreak) maxLossStreak = curLossStreak;
      } else {
        curLossStreak = 0;
      }
    }

    maxDds.push(maxDd);
    finalBalances.push(eq);
    longestStreaks.push(maxLossStreak);
    if (maxDd >= drawdownLimitPct) breachCount++;
  }

  const sortNum = (arr) => arr.slice().sort((a, b) => a - b);
  const pct = (sorted, q) => sorted[Math.min(sorted.length - 1, Math.floor((sorted.length - 1) * q))];

  const sDd = sortNum(maxDds);
  const sBal = sortNum(finalBalances);
  const sStr = sortNum(longestStreaks);

  return {
    valid: true,
    mode,
    iterations,
    seed,
    sampleSize: n,
    p50MaxDdPct: r2(pct(sDd, 0.5)),
    p95MaxDdPct: r2(pct(sDd, 0.95)),
    p99MaxDdPct: r2(pct(sDd, 0.99)),
    p05FinalBalance: r2(pct(sBal, 0.05)),
    p50FinalBalance: r2(pct(sBal, 0.5)),
    p95FinalBalance: r2(pct(sBal, 0.95)),
    p95LongestLossStreak: pct(sStr, 0.95),
    breachProbPct: r2((breachCount / iterations) * 100)
  };
}

/**
 * P2-06. Post-Install Operational Failure-Mode Triage Engine
 */
export function triageOperationalFailure(symptomKey = 'zombie-terminal') {
  const catalog = {
    'zombie-terminal': {
      category: 'Process Deadlock / UI Hang',
      severity: 'CRITICAL',
      immediateSafety: 'Open your broker MT5 mobile app first (bypasses frozen VPS) to verify live open positions and confirm server-side SL/TP orders are active. If using virtual stops, place hard SL via mobile immediately.',
      diagnosticCheck: 'Open Task Manager (Ctrl+Shift+Esc) → Details → terminal64.exe. Sustained 0% CPU + static RAM for 3+ minutes confirms a hung/zombie process; rising RAM indicates history/indicator rebuild.',
      recoverySequence: 'End terminal64.exe cleanly via Task Manager (do not spam window close), inspect MQL5/Logs for infinite loops or blocking WebRequest/DLL calls, relaunch MT5, verify live quotes, then re-enable Algo Trading.'
    },
    'stale-quotes': {
      category: 'Market Data Feed Stall',
      severity: 'HIGH',
      immediateSafety: 'Do not assume quiet charts mean no market movement—cross-check XAUUSD/FX live ticks on mobile MT5 or a secondary broker feed immediately.',
      diagnosticCheck: 'Check Market Watch timestamp column and bottom-right network status bar (kb/s traffic). Verify whether a broker server failover switched access points or whether symbol trading session is in daily rollover.',
      recoverySequence: 'Click bottom-right network bar → Rescan servers → pick lowest-ping active access point; right-click Market Watch → Show All; restart MT5 if ticks remain frozen.'
    },
    'disconnect-loop': {
      category: 'Connectivity / Broker Failover Loop',
      severity: 'HIGH',
      immediateSafety: 'Confirm server-side SL/TP protection on open trades via mobile app; check broker status page for weekend or emergency maintenance.',
      diagnosticCheck: 'Inspect Terminal Journal for recurring "Connection lost", "No connection", or TRADE_RETCODE_CONNECTION (10031) entries alongside VPS network uptime logs.',
      recoverySequence: 'Verify VPS NIC/DNS reachability, confirm your login password has not expired, rescan broker access points, and verify your EA implements retry backoff rather than flooding OrderSend().'
    },
    'orphaned-position': {
      category: 'Post-Crash State Desynchronization',
      severity: 'CRITICAL',
      immediateSafety: 'Inspect Trade tab immediately upon restart: confirm every open position carries a broker-side stop-loss and matches expected lot volume.',
      diagnosticCheck: 'Compare open ticket Magic Numbers and comments against EA input settings; verify whether an unexpected reboot wiped in-memory global variables (GlobalVariables / MQL5/Files state).',
      recoverySequence: 'If an EA tracks multi-step state solely in RAM, leave Algo Trading disabled until you reconcile or close orphaned positions manually, then audit vendor crash-recovery persistence.'
    },
    'build-update-break': {
      category: 'MT5 Auto-Update / Binary Compatibility Failure',
      severity: 'MEDIUM',
      immediateSafety: 'No new automated entries will open while initialization fails; check existing open trades via Trade tab.',
      diagnosticCheck: 'Open Experts tab for "EX5 loading failed", "old version", or invalid DLL ABI messages immediately following a MetaQuotes client terminal build update.',
      recoverySequence: 'Check Terminal Journal for build number change, contact your EA vendor via official support (never download cracked patches), install the updated signed .ex5 build, and verify OnInit() succeeds on demo first.'
    },
    'resource-exhaustion': {
      category: 'VPS Memory / Disk Exhaustion',
      severity: 'HIGH',
      immediateSafety: 'Verify open trades via mobile app; low disk space stops MT5 from writing logs and configuration updates cleanly.',
      diagnosticCheck: 'Inspect VPS Task Manager RAM (>85% sustained) and free disk space on C:\\ (check bloated bases\\<Broker>\\ticks and MQL5\\Logs gigabyte folders).',
      recoverySequence: 'Lower MT5 Tools → Options → Charts → Max bars in chart to 50,000, purge archived multi-gigabyte tester caches/old logs, close unused charts, or upgrade VPS RAM/NVMe.'
    }
  };

  const entry = catalog[symptomKey];
  if (!entry) return { valid: false, error: 'Unknown operational failure symptom.' };
  return { valid: true, symptomKey, ...entry };
}

/**
 * P2-07. Professional EA Monitoring & Alert-Threshold Configurator
 */
export function buildMonitoringThresholds({
  accountBalance = 10000,
  maxTolerableDdPct = 15,
  normalTradeRiskPct = 1.0,
  heartbeatIntervalMin = 15,
  isPropAccount = false
} = {}) {
  if (accountBalance <= 0 || maxTolerableDdPct <= 0 || maxTolerableDdPct >= 90 || normalTradeRiskPct <= 0 || heartbeatIntervalMin < 1) {
    return { valid: false, error: 'Provide positive balance, drawdown cap (<90%), trade risk %, and heartbeat interval.' };
  }

  const yellowDdPct = r2(maxTolerableDdPct * 0.4);
  const orangeDdPct = r2(maxTolerableDdPct * 0.7);
  const redDdPct = r2(maxTolerableDdPct * 0.9);

  const yellowUsd = r2((accountBalance * yellowDdPct) / 100);
  const orangeUsd = r2((accountBalance * orangeDdPct) / 100);
  const redUsd = r2((accountBalance * redDdPct) / 100);

  const deadManTimeoutMin = Math.max(heartbeatIntervalMin * 2 + 5, 15);
  const marginAlertPct = isPropAccount ? 500 : 300;
  const maxSlippageAlertR = 0.25;

  return {
    valid: true,
    yellowDdPct,
    orangeDdPct,
    redDdPct,
    yellowUsd,
    orangeUsd,
    redUsd,
    deadManTimeoutMin,
    marginAlertPct,
    maxSlippageAlertR,
    dailyReviewNote: isPropAccount
      ? 'Prop account mode: enforce daily floating-equity alert at 60% of daily loss limit plus external VPS heartbeat monitor.'
      : 'Personal account mode: audit equity curve, MT5 Experts logs, and execution slippage weekly; use external heartbeat watchdog for VPS death detection.'
  };
}

/**
 * P2-08. Multi-EA Portfolio Correlation & Combined Risk Calculator
 * Uses exact portfolio variance formula for N equal-risk EAs with pairwise correlation rho:
 *   Portfolio Risk StdDev = R * sqrt( N + N*(N-1)*rho )
 */
export function calculatePortfolioCorrelationRisk({
  accountBalance = 10000,
  eaCount = 3,
  riskPerEaPct = 1.0,
  pairwiseCorrelation = 0.8,
  accountMode = 'hedging',
  sameSymbolOverlap = true
} = {}) {
  if (
    accountBalance <= 0 ||
    eaCount < 1 ||
    eaCount > 20 ||
    riskPerEaPct <= 0 ||
    riskPerEaPct >= 50 ||
    pairwiseCorrelation < -0.5 ||
    pairwiseCorrelation > 1
  ) {
    return { valid: false, error: 'Check valid balance, 1–20 EAs, risk %, and correlation between -0.5 and +1.0.' };
  }

  const singleEaRiskUsd = r2((accountBalance * riskPerEaPct) / 100);
  const worstCaseSimultaneousPct = r2(eaCount * riskPerEaPct);
  const worstCaseSimultaneousUsd = r2(eaCount * singleEaRiskUsd);

  // Portfolio standard deviation of 1-unit losses under pairwise correlation rho
  const varianceFactor = Math.max(0.01, eaCount + eaCount * (eaCount - 1) * pairwiseCorrelation);
  const effectiveStdRiskPct = r2(riskPerEaPct * Math.sqrt(varianceFactor));
  const independentStdRiskPct = r2(riskPerEaPct * Math.sqrt(eaCount));
  const diversificationBenefitPct = r2((1 - Math.sqrt(varianceFactor) / eaCount) * 100);

  const nettingCollision = accountMode === 'netting' && sameSymbolOverlap && eaCount > 1;

  let verdict = 'BALANCED MULTI-EA ALLOCATION';
  if (nettingCollision) {
    verdict = 'CRITICAL NETTING COLLISION — SAME SYMBOL OVERLAP';
  } else if (pairwiseCorrelation >= 0.7 && eaCount > 1) {
    verdict = 'HIGH CORRELATION CONCENTRATION (ILLUSION OF DIVERSIFICATION)';
  } else if (worstCaseSimultaneousPct > 5) {
    verdict = 'HIGH SIMULTANEOUS TAIL EXPOSURE (> 5% COMBINED)';
  }

  return {
    valid: true,
    singleEaRiskUsd,
    worstCaseSimultaneousPct,
    worstCaseSimultaneousUsd,
    effectiveStdRiskPct,
    independentStdRiskPct,
    diversificationBenefitPct,
    nettingCollision,
    verdict
  };
}

/**
 * P2-09. Demo-to-Live Execution Divergence & Graduation Auditor
 */
export function auditDemoVsLiveDivergence({
  demoTrades = 80,
  liveTrades = 40,
  demoProfitFactor = 1.65,
  liveProfitFactor = 1.32,
  demoAvgSlippagePips = 0.1,
  liveAvgSlippagePips = 0.9,
  demoPingMs = 2,
  livePingMs = 18
} = {}) {
  if (
    demoTrades < 1 ||
    liveTrades < 1 ||
    demoProfitFactor <= 0 ||
    liveProfitFactor <= 0 ||
    demoAvgSlippagePips < 0 ||
    liveAvgSlippagePips < 0 ||
    demoPingMs < 0 ||
    livePingMs < 0
  ) {
    return { valid: false, error: 'All inputs must be valid positive trade counts / ratios and non-negative latency or slippage.' };
  }

  const pfRetentionPct = r2((liveProfitFactor / demoProfitFactor) * 100);
  const slippageIncreasePips = r2(liveAvgSlippagePips - demoAvgSlippagePips);
  const latencyDeltaMs = r2(livePingMs - demoPingMs);

  let status = 'GRADUATION READY (SCALE GRADUALLY)';
  const notes = [];
  if (liveProfitFactor < 1.05 || pfRetentionPct < 60) {
    status = 'HOLD — SEVERE LIVE EDGE EROSION';
    notes.push(`Live Profit Factor (${liveProfitFactor}) retained only ${pfRetentionPct}% of demo PF (${demoProfitFactor}).`);
  } else if (pfRetentionPct < 80 || slippageIncreasePips > 0.6) {
    status = 'CAUTION — AUDIT BROKER EXECUTION & LATENCY';
    notes.push(`Noticeable live friction (+${slippageIncreasePips} pips extra slippage; ${pfRetentionPct}% PF retention).`);
  } else {
    notes.push(`Live execution retained ${pfRetentionPct}% of demo Profit Factor with controlled slippage delta.`);
  }

  if (liveTrades < 30) {
    notes.push(`Micro-live sample (${liveTrades} trades) is still small; complete at least 30–50 live trades before scaling full lots.`);
  }
  if (latencyDeltaMs > 15) {
    notes.push(`Live ping is +${latencyDeltaMs} ms slower than demo server — verify VPS datacenter alignment.`);
  }

  return {
    valid: true,
    pfRetentionPct,
    slippageIncreasePips,
    latencyDeltaMs,
    status,
    notes
  };
}

/**
 * P2-10. MT5 EA Software Security & Permission Risk Auditor
 */
export function auditMt5SecurityPosture(flags = {}) {
  let riskPoints = 0;
  const alerts = [];

  if (flags.globalDllEnabled) {
    riskPoints += 35;
    alerts.push('CRITICAL: Global "Allow DLL imports" enabled — any unverified EA can escape the MQL5 sandbox and execute arbitrary Windows API commands.');
  }
  if (flags.unknownDllBinary) {
    riskPoints += 25;
    alerts.push('CRITICAL: Unaudited third-party .dll files installed in MQL5/Libraries carry severe malware & credential-theft risk.');
  }
  if (flags.broadWebRequest) {
    riskPoints += 15;
    alerts.push('HIGH: Unvetted domains whitelisted in Allow WebRequest permit account-data exfiltration.');
  }
  if (flags.runsOnPersonalPc) {
    riskPoints += 15;
    alerts.push('MODERATE: Running third-party binaries on a primary personal machine exposes banking, browser sessions, and personal files.');
  }
  if (flags.sharedMasterPassword) {
    riskPoints += 25;
    alerts.push('CRITICAL: Never share your MT5 Master Password with any EA vendor, Telegram agent, or signal group.');
  }
  if (flags.unverifiedCrackedEx5) {
    riskPoints += 35;
    alerts.push('CRITICAL: Cracked or pirated .ex5 files are a primary vector for Trojan loaders and hidden account drainers.');
  }

  const boundedScore = Math.min(100, riskPoints);
  const posture =
    boundedScore >= 50 ? 'CRITICAL SECURITY EXPOSURE' : boundedScore >= 20 ? 'ELEVATED RISK — HARDEN TERMINAL' : 'HARDENED MT5 SANDBOX POSTURE';

  return { valid: true, riskScore: boundedScore, posture, alerts };
}

/**
 * P2-11. Pre-Capital Forex Trading Robot Safe-Testing Readiness Evaluator
 * Evaluates all 6 sequential safety gates before a trader considers risking real money.
 */
export function evaluateRobotSafetyReadiness(checks = {}) {
  const gates = [
    { key: 'rulesDocumented', label: 'Strategy rules (entry, exit, exposure limits, failure handling) verified in writing' },
    { key: 'providerChecked', label: 'Provider, broker registration (e.g. NFA BASIC for U.S. readers), and total written fees checked' },
    { key: 'historicalBaseline', label: 'Realistic MT5 real-tick historical baseline run across mixed market regimes with spreads/commissions' },
    { key: 'untouchedForward', label: 'Untouched out-of-sample forward period tested with a disciplined settings change log (no post-loss retuning)' },
    { key: 'demoObserved', label: 'Live-market demo account observed to confirm entries, exits, lot sizes, and MT5 logs match written rules' },
    { key: 'opsChecklist', label: 'Operating checklist ready (approved version locked, monitoring cadence, stop-new-orders & disconnect procedure)' }
  ];

  const completed = gates.filter((g) => Boolean(checks[g.key]));
  const missing = gates.filter((g) => !checks[g.key]).map((g) => g.label);
  const pct = Math.round((completed.length / gates.length) * 100);

  let stage = 'STOP — DO NOT RISK LIVE FUNDS YET';
  let guidance = 'Complete rule inspection, provider due diligence, and realistic historical testing before running automated orders.';
  if (completed.length === gates.length) {
    stage = 'OPERATIONAL PRE-CHECKS COMPLETE (STILL NO PROFIT GUARANTEE)';
    guidance = 'All 6 testing and operational discipline gates are checked. If you proceed live, start small with risk capital only and pre-written stop rules.';
  } else if (checks.rulesDocumented && checks.providerChecked && checks.historicalBaseline && checks.untouchedForward) {
    stage = 'READY FOR DEMO & OPERATING OBSERVATION';
    guidance = 'Offline testing checks are in place. Observe real-time order behavior on a demo account and finalize your interruption runbook before live funds.';
  }

  return {
    valid: true,
    completedCount: completed.length,
    totalCount: gates.length,
    readinessPct: pct,
    stage,
    guidance,
    missing
  };
}

/**
 * P2-12. Best Forex Robots Shortlist Screening & Total Ownership Cost Evaluator
 * Enforces hard disqualifier logic (missing loss-handling explanation cannot be offset by price)
 * and computes 12-month total ownership + trading-friction drag as % of account balance.
 */
export function evaluateRobotShortlist({
  evidenceTier = 'backtest', // 'screenshots' | 'backtest' | 'demo' | 'live'
  hasStrategyLossRules = true,
  hasFullPeriodSettings = false,
  hasRiskControls = true,
  hasCompatibilityDocs = true,
  hasWrittenExitTerms = false,
  accountBalance = 5000,
  annualSoftwareUsd = 299,
  monthlyVpsUsd = 20,
  tradesPerMonth = 40,
  frictionPerTradeUsd = 1.5
} = {}) {
  if (accountBalance <= 0 || annualSoftwareUsd < 0 || monthlyVpsUsd < 0 || tradesPerMonth < 0 || frictionPerTradeUsd < 0) {
    return { valid: false, error: 'Account balance must be positive and cost inputs must be zero or greater.' };
  }

  const pauseReasons = [];
  if (!hasStrategyLossRules) {
    pauseReasons.push('Missing plain-language loss handling / exit rules (hard pause — cannot be offset by price or support).');
  }
  if (evidenceTier === 'screenshots') {
    pauseReasons.push('Evidence relies only on static screenshots — label performance unverified.');
  }
  if (!hasFullPeriodSettings) {
    pauseReasons.push('Missing full reporting period, open-trade visibility, or comparable software version/settings.');
  }
  if (!hasRiskControls) {
    pauseReasons.push('Unclear exposure limits, sizing caps, or emergency shutdown behavior.');
  }
  if (!hasCompatibilityDocs) {
    pauseReasons.push('Platform, instrument, and broker compatibility assumed rather than documented.');
  }
  if (!hasWrittenExitTerms) {
    pauseReasons.push('Licence renewals, hosting dependencies, or refund/cancellation terms are not confirmed in writing.');
  }

  const annualVpsUsd = r2(monthlyVpsUsd * 12);
  const annualFrictionUsd = r2(tradesPerMonth * 12 * frictionPerTradeUsd);
  const totalFixedOwnershipUsd = r2(annualSoftwareUsd + annualVpsUsd);
  const totalAllInAnnualUsd = r2(totalFixedOwnershipUsd + annualFrictionUsd);
  const fixedDragPct = r2((totalFixedOwnershipUsd / accountBalance) * 100);
  const allInDragPct = r2((totalAllInAnnualUsd / accountBalance) * 100);

  let verdict = 'PAUSE — RESOLVE MISSING EVIDENCE BEFORE PAYING';
  if (pauseReasons.length === 0 && (evidenceTier === 'live' || evidenceTier === 'demo')) {
    verdict = evidenceTier === 'live'
      ? 'SHORTLIST QUALIFIED — PROCEED TO INDEPENDENT TESTING'
      : 'CONDITIONAL SHORTLIST — VERIFY LIVE EXECUTION GAP ON MICRO-LIVE';
  } else if (pauseReasons.length === 0 && evidenceTier === 'backtest') {
    verdict = 'HISTORICAL ONLY — DEMAND FORWARD / DEMO PROOF BEFORE BUYING';
  }

  return {
    valid: true,
    evidenceTier,
    pauseReasons,
    annualVpsUsd,
    annualFrictionUsd,
    totalFixedOwnershipUsd,
    totalAllInAnnualUsd,
    fixedDragPct,
    allInDragPct,
    highCostWarning: fixedDragPct >= 10,
    verdict
  };
}

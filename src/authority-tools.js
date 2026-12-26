/**
 * PrimeFX Authority Quantitative Tools Library (Zero Dependencies, Pure ESM)
 * Exported pure functions power all 10 interactive tools in the PrimeFX Trading
 * Knowledge Centre and are unit-tested in tests/topical-dominance.test.mjs.
 */

function round2(n) {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

function round3(n) {
  return Math.round((n + Number.EPSILON) * 1000) / 1000;
}

function floorLot(rawLot, step = 0.01) {
  if (!Number.isFinite(rawLot) || rawLot <= 0) return 0;
  return Math.floor((rawLot + 1e-12) / step) * step;
}

/**
 * 01. XAUUSD Broker Contract & Tick-Value Comparator
 * Compares 100 oz (Standard), 10 oz (Mini/Micro-CFD), and 1 oz (Spot Unit) XAUUSD specs.
 */
export function compareXauusdContracts({
  balance = 5000,
  riskPct = 1.0,
  stopUsd = 10,
  priceMoveUsd = 15,
  lotStep = 0.01
} = {}) {
  if (balance <= 0 || riskPct <= 0 || stopUsd <= 0 || priceMoveUsd <= 0) {
    return { valid: false, error: 'All numerical inputs must be greater than zero.' };
  }
  const riskBudgetUsd = round2((balance * riskPct) / 100);
  const specs = [
    { label: 'Standard MT5 XAUUSD (100 oz / lot)', contractOz: 100 },
    { label: 'Mini Gold CFD (10 oz / lot)', contractOz: 10 },
    { label: 'Unit Gold CFD (1 oz / lot)', contractOz: 1 }
  ];

  const rows = specs.map((spec) => {
    const valuePerDollarPerLot = spec.contractOz;
    const rawLot = riskBudgetUsd / (stopUsd * spec.contractOz);
    const roundedLot = round2(floorLot(rawLot, lotStep));
    const minLotCashRisk = round2(lotStep * stopUsd * spec.contractOz);
    const minLotExceedsBudget = minLotCashRisk > riskBudgetUsd;
    const actualRiskUsd = round2((roundedLot > 0 ? roundedLot : lotStep) * stopUsd * spec.contractOz);
    const sameLotMoveUsd = round2(0.10 * priceMoveUsd * spec.contractOz);
    return {
      label: spec.label,
      contractOz: spec.contractOz,
      valuePerDollarPerLot,
      rawLot: round3(rawLot),
      safeLot: roundedLot,
      minLotCashRisk,
      minLotExceedsBudget,
      actualRiskUsd,
      sameLotMoveUsd
    };
  });

  return { valid: true, riskBudgetUsd, stopUsd, priceMoveUsd, rows };
}

/**
 * 02. Gold EA Risk, Minimum-Lot Trap & Consecutive-Loss Stress Calculator
 */
export function calculateGoldRiskStress({
  balance = 2000,
  riskPct = 1.0,
  stopUsd = 12,
  contractSize = 100,
  entryPrice = 2650,
  leverage = 100,
  minLot = 0.01,
  losingStreak = 6
} = {}) {
  if (
    balance <= 0 ||
    riskPct <= 0 ||
    riskPct >= 100 ||
    stopUsd <= 0 ||
    contractSize <= 0 ||
    entryPrice <= 0 ||
    leverage <= 0 ||
    minLot <= 0 ||
    losingStreak < 1
  ) {
    return { valid: false, error: 'Enter positive values (risk % below 100%, streak >= 1).' };
  }

  const targetRiskUsd = round2((balance * riskPct) / 100);
  const rawLot = targetRiskUsd / (stopUsd * contractSize);
  const flooredLot = round2(floorLot(rawLot, minLot));
  const minLotRiskUsd = round2(minLot * stopUsd * contractSize);
  const minLotRiskPct = round2((minLotRiskUsd / balance) * 100);
  const minLotTrap = minLotRiskUsd > targetRiskUsd;
  const effectiveLot = minLotTrap ? minLot : flooredLot;
  const effectiveRiskUsd = round2(effectiveLot * stopUsd * contractSize);
  const effectiveRiskPct = round2((effectiveRiskUsd / balance) * 100);
  const requiredMarginUsd = round2((effectiveLot * contractSize * entryPrice) / leverage);
  const marginUsedPct = round2((requiredMarginUsd / balance) * 100);

  // Fixed-lot losing streak vs Fixed-fractional losing streak
  const fixedStreakLossUsd = round2(effectiveRiskUsd * losingStreak);
  const fixedRemainingUsd = round2(Math.max(0, balance - fixedStreakLossUsd));
  const fixedDrawdownPct = round2(Math.min(100, (fixedStreakLossUsd / balance) * 100));
  const fixedRecoveryGainPct =
    fixedDrawdownPct >= 100 ? Infinity : round2((fixedDrawdownPct / (100 - fixedDrawdownPct)) * 100);

  const fracRemainingUsd = round2(balance * Math.pow(1 - effectiveRiskPct / 100, losingStreak));
  const fracDrawdownPct = round2(((balance - fracRemainingUsd) / balance) * 100);
  const fracRecoveryGainPct =
    fracDrawdownPct >= 100 ? Infinity : round2((fracDrawdownPct / (100 - fracDrawdownPct)) * 100);

  return {
    valid: true,
    targetRiskUsd,
    rawLot: round3(rawLot),
    effectiveLot,
    effectiveRiskUsd,
    effectiveRiskPct,
    minLotRiskUsd,
    minLotRiskPct,
    minLotTrap,
    requiredMarginUsd,
    marginUsedPct,
    fixedRemainingUsd,
    fixedDrawdownPct,
    fixedRecoveryGainPct,
    fracRemainingUsd,
    fracDrawdownPct,
    fracRecoveryGainPct
  };
}

/**
 * 03. Four-Architecture Adverse-Move Path Simulator
 * Compares Fixed-Lot Single Position (stopped out at 1 step), Equal-Lot Grid,
 * 1.5x Soft Martingale, and 2.0x Classic Martingale over an identical adverse run.
 */
export function simulateFourArchitectures({
  balance = 5000,
  baseLot = 0.01,
  stepPips = 25,
  pipValuePerLot = 10,
  levels = 8,
  softMult = 1.5,
  classicMult = 2.0,
  leverage = 100,
  contractNotionalPerLot = 100000
} = {}) {
  if (
    balance <= 0 ||
    baseLot <= 0 ||
    stepPips <= 0 ||
    pipValuePerLot <= 0 ||
    levels < 2 ||
    levels > 12 ||
    softMult <= 1 ||
    classicMult <= 1 ||
    leverage <= 0
  ) {
    return { valid: false, error: 'Check positive values (levels between 2 and 12, multipliers > 1).' };
  }

  function simulateBasket(multiplier) {
    const entries = [];
    let stopOutLevel = null;
    const rows = [];
    for (let k = 1; k <= levels; k++) {
      const lot = k === 1 ? baseLot : round2(Math.max(0.01, baseLot * Math.pow(multiplier, k - 1)));
      const entryMovePips = (k - 1) * stepPips;
      entries.push({ lot, entryMovePips });
      const currentMovePips = k * stepPips; // adverse move at end of step k
      let floatingLoss = 0;
      let totalLots = 0;
      for (const e of entries) {
        totalLots += e.lot;
        floatingLoss += (currentMovePips - e.entryMovePips) * pipValuePerLot * e.lot;
      }
      const reqMargin = (totalLots * contractNotionalPerLot) / leverage;
      const equity = balance - floatingLoss;
      const marginLevelPct = reqMargin > 0 ? (equity / reqMargin) * 100 : Infinity;
      if (stopOutLevel === null && (equity <= 0 || marginLevelPct <= 50)) {
        stopOutLevel = k;
      }
      rows.push({
        level: k,
        adversePips: currentMovePips,
        newLot: round2(lot),
        totalLots: round2(totalLots),
        floatingLossUsd: round2(floatingLoss),
        requiredMarginUsd: round2(reqMargin),
        equityUsd: round2(equity),
        marginLevelPct: Number.isFinite(marginLevelPct) ? round2(marginLevelPct) : 0
      });
    }
    return { rows, stopOutLevel };
  }

  const equalGrid = simulateBasket(1.0);
  const softMartingale = simulateBasket(softMult);
  const classicMartingale = simulateBasket(classicMult);

  // Single-position fixed-lot with hard SL = 1 * stepPips
  const singleTradeSlLossUsd = round2(baseLot * stepPips * pipValuePerLot);
  const fixedRows = [];
  for (let k = 1; k <= levels; k++) {
    fixedRows.push({
      level: k,
      adversePips: k * stepPips,
      totalLots: round2(baseLot),
      closedLossUsd: singleTradeSlLossUsd,
      equityUsd: round2(Math.max(0, balance - singleTradeSlLossUsd))
    });
  }

  return {
    valid: true,
    singleTradeSlLossUsd,
    fixedRows,
    equalGrid,
    softMartingale,
    classicMartingale
  };
}

/**
 * 04. Walk-Forward Efficiency (WFE) & Overfitting Audit Calculator
 */
export function calculateWalkForwardEfficiency({
  isAnnualReturnPct = 42,
  oosAnnualReturnPct = 24,
  isTrades = 220,
  oosTrades = 80,
  parameterCount = 4,
  isDrawdownPct = 10,
  oosDrawdownPct = 14
} = {}) {
  if (isAnnualReturnPct <= 0 || isTrades <= 0 || oosTrades <= 0 || parameterCount < 1 || isDrawdownPct <= 0 || oosDrawdownPct <= 0) {
    return { valid: false, error: 'In-sample return, trade counts, parameters, and drawdowns must be positive.' };
  }

  const wfePct = round2((oosAnnualReturnPct / isAnnualReturnPct) * 100);
  const drawdownExpansionRatio = round2(oosDrawdownPct / isDrawdownPct);
  const tradesPerParameter = round2(isTrades / parameterCount);

  let classification = 'ROBUST CANDIDATE';
  let notes = [];
  if (oosAnnualReturnPct <= 0 || wfePct < 30) {
    classification = 'LIKELY OVERFIT';
    notes.push('Out-of-sample annualized performance collapsed below 30% of in-sample return.');
  } else if (wfePct < 50) {
    classification = 'CAUTION — MODERATE DECAY';
    notes.push('WFE between 30% and 50% signals noticeable parameter decay on unseen data.');
  } else {
    notes.push('WFE at or above 50% is consistent with a non-trivial out-of-sample retention.');
  }

  if (tradesPerParameter < 30) {
    if (classification === 'ROBUST CANDIDATE') classification = 'CAUTION — LOW SAMPLE PER PARAMETER';
    notes.push(`Only ${tradesPerParameter} IS trades per optimized parameter (target >= 30 to reduce curve-fitting).`);
  }
  if (drawdownExpansionRatio > 1.75) {
    if (classification === 'ROBUST CANDIDATE') classification = 'CAUTION — DRAWDOWN EXPANSION';
    notes.push(`OOS drawdown expanded ${drawdownExpansionRatio}x versus in-sample drawdown.`);
  }
  if (oosTrades < 30) {
    notes.push('OOS sample has fewer than 30 trades; statistical variance remains wide.');
  }

  return {
    valid: true,
    wfePct,
    drawdownExpansionRatio,
    tradesPerParameter,
    classification,
    notes
  };
}

/**
 * 05. Prop Firm Consistency Rule & Target-Expansion Calculator
 */
export function evaluatePropFirmConsistency({
  accountSize = 100000,
  profitTargetPct = 8,
  consistencyCapPct = 30,
  bestDayProfitUsd = 3600,
  totalProfitUsd = 8000,
  maxDdPct = 8,
  peakEquityUsd = 104500
} = {}) {
  if (
    accountSize <= 0 ||
    profitTargetPct <= 0 ||
    consistencyCapPct <= 0 ||
    consistencyCapPct >= 100 ||
    bestDayProfitUsd < 0 ||
    totalProfitUsd <= 0 ||
    maxDdPct <= 0 ||
    peakEquityUsd < accountSize
  ) {
    return { valid: false, error: 'Enter valid positive figures (peak equity >= starting account size).' };
  }

  const baseTargetUsd = round2((accountSize * profitTargetPct) / 100);
  const currentBestDayPct = round2((bestDayProfitUsd / totalProfitUsd) * 100);
  const violated = currentBestDayPct > consistencyCapPct;
  const requiredTotalProfitUsd = round2(Math.max(baseTargetUsd, bestDayProfitUsd / (consistencyCapPct / 100)));
  const extraProfitNeededUsd = round2(Math.max(0, requiredTotalProfitUsd - totalProfitUsd));
  const safeDailyProfitCapUsd = round2(baseTargetUsd * (consistencyCapPct / 100) * 0.9); // 10% safety buffer below cap

  const maxDdUsd = round2((accountSize * maxDdPct) / 100);
  const staticFloorUsd = round2(accountSize - maxDdUsd);
  const intradayTrailingFloorUsd = round2(Math.min(accountSize, peakEquityUsd - maxDdUsd));
  const trailingLockGapUsd = round2(intradayTrailingFloorUsd - staticFloorUsd);

  return {
    valid: true,
    baseTargetUsd,
    currentBestDayPct,
    violated,
    requiredTotalProfitUsd,
    extraProfitNeededUsd,
    safeDailyProfitCapUsd,
    staticFloorUsd,
    intradayTrailingFloorUsd,
    trailingLockGapUsd
  };
}

/**
 * 06. MT5 VPS Sizing, Latency & Cost-Drag Estimator
 */
export function estimateMt5VpsNeeds({
  terminalCount = 1,
  chartCount = 4,
  accountBalance = 2500,
  monthlyVpsUsd = 20,
  brokerPingMs = 2.0,
  usesDll = false
} = {}) {
  if (terminalCount < 1 || chartCount < 1 || accountBalance <= 0 || monthlyVpsUsd < 0 || brokerPingMs < 0) {
    return { valid: false, error: 'Enter valid terminal count, charts, balance, fee, and ping values.' };
  }

  const recommendedRamGb = Math.max(2, Math.ceil((1.2 + terminalCount * 0.85 + chartCount * 0.08) / 2) * 2);
  const recommendedVcpu = Math.max(2, Math.min(8, Math.ceil(terminalCount * 1.2 + chartCount / 12)));
  const recommendedNvmeGb = Math.max(40, 30 + terminalCount * 15);

  const annualVpsUsd = round2(monthlyVpsUsd * 12);
  const annualFeeDragPct = round2((annualVpsUsd / accountBalance) * 100);

  let pingTier = 'CO-LOCATED / INSTITUTIONAL (< 2 ms)';
  if (brokerPingMs > 25) pingTier = 'HIGH LATENCY (> 25 ms) — MOVE CLOSER TO BROKER DC';
  else if (brokerPingMs > 10) pingTier = 'MODERATE (10–25 ms) — ACCEPTABLE FOR SWING, SLOW FOR SCALPING';
  else if (brokerPingMs >= 2) pingTier = 'LOW LATENCY (2–10 ms) — STRONG FOR MOST MT5 EAs';

  const hostingType = usesDll
    ? 'Dedicated Windows Server Forex VPS (Required: MQL5 Virtual Hosting blocks DLLs)'
    : 'Dedicated Windows Server Forex VPS (Full RDP control) or MQL5 Virtual Hosting (native .ex5 only)';

  const feeWarning = annualFeeDragPct > 8;

  return {
    valid: true,
    recommendedVcpu,
    recommendedRamGb,
    recommendedNvmeGb,
    annualVpsUsd,
    annualFeeDragPct,
    pingTier,
    hostingType,
    feeWarning
  };
}

/**
 * 07. EA Total Execution Cost & Overnight Swap Calculator (Raw/ECN vs Standard)
 */
export function calculateTotalEaFriction({
  tradesCount = 100,
  lotSize = 0.10,
  rawSpreadPips = 1.4,
  rawCommissionPerLotRT = 7.0,
  stdSpreadPips = 2.6,
  slippagePipsPerTrade = 0.4,
  pipValuePerLot = 10,
  avgHoldNights = 1,
  includesTripleWed = true,
  swapPerLotNightUsd = -12.5
} = {}) {
  if (
    tradesCount < 1 ||
    lotSize <= 0 ||
    rawSpreadPips < 0 ||
    rawCommissionPerLotRT < 0 ||
    stdSpreadPips < 0 ||
    slippagePipsPerTrade < 0 ||
    pipValuePerLot <= 0 ||
    avgHoldNights < 0
  ) {
    return { valid: false, error: 'Check all cost inputs are non-negative (trades >= 1, lot & pip value > 0).' };
  }

  const effectiveSwapNights = avgHoldNights === 0 ? 0 : includesTripleWed ? avgHoldNights + 2 : avgHoldNights;
  const swapCostPerTradeUsd = round2(Math.abs(Math.min(0, swapPerLotNightUsd)) * lotSize * effectiveSwapNights);
  const swapCreditPerTradeUsd = round2(Math.max(0, swapPerLotNightUsd) * lotSize * effectiveSwapNights);
  const netSwapPerTradeUsd = round2(swapPerLotNightUsd * lotSize * effectiveSwapNights);

  const rawSpreadUsd = rawSpreadPips * pipValuePerLot * lotSize;
  const rawCommUsd = rawCommissionPerLotRT * lotSize;
  const slipUsd = slippagePipsPerTrade * pipValuePerLot * lotSize;
  const rawPerTradeUsd = round2(rawSpreadUsd + rawCommUsd + slipUsd + swapCostPerTradeUsd - swapCreditPerTradeUsd);

  const stdSpreadUsd = stdSpreadPips * pipValuePerLot * lotSize;
  const stdPerTradeUsd = round2(stdSpreadUsd + slipUsd + swapCostPerTradeUsd - swapCreditPerTradeUsd);

  const rawTotalUsd = round2(rawPerTradeUsd * tradesCount);
  const stdTotalUsd = round2(stdPerTradeUsd * tradesCount);
  const savingsUsd = round2(Math.abs(stdTotalUsd - rawTotalUsd));
  const cheaperModel = rawTotalUsd <= stdTotalUsd ? 'Raw / ECN + Commission' : 'Standard All-In Spread';

  return {
    valid: true,
    effectiveSwapNights,
    netSwapPerTradeUsd,
    rawPerTradeUsd,
    stdPerTradeUsd,
    rawTotalUsd,
    stdTotalUsd,
    savingsUsd,
    cheaperModel
  };
}

/**
 * 08. Cross-Platform Track-Record Audit Checklist Scorer (Myfxbook / FX Blue / MQL5)
 */
export function scoreTrackRecordAudit(checks = {}) {
  const criteria = [
    { key: 'realAccount', weight: 15, label: 'Verified Real Money Account (Not Demo/Contest)', critical: true },
    { key: 'privilegesVerified', weight: 15, label: 'Track Record & Trading Privileges Verified', critical: true },
    { key: 'historyVisible', weight: 15, label: 'Full Trade History & Open Trades Publicly Visible', critical: true },
    { key: 'duration6m', weight: 10, label: 'At Least 6 Months & 100+ Closed Trades', critical: false },
    { key: 'equityCurveClean', weight: 15, label: 'Equity Tracks Balance Closely (No Chronic Floating Gap)', critical: true },
    { key: 'drawdownAcceptable', weight: 10, label: 'Max Drawdown Documented & Matches Strategy Architecture', critical: false },
    { key: 'depositTransparency', weight: 10, label: 'No Suspicious Deposits Made During Drawdowns', critical: false },
    { key: 'brokerNamed', weight: 10, label: 'Regulated/Named Broker & Execution Specs Disclosed', critical: false }
  ];

  let score = 0;
  const redFlags = [];
  for (const c of criteria) {
    if (checks[c.key]) {
      score += c.weight;
    } else if (c.critical) {
      redFlags.push(`Missing critical proof: ${c.label}`);
    }
  }

  let verdict = 'HIGH TRANSPARENCY EVIDENCE';
  if (redFlags.length >= 2 || score < 50) verdict = 'UNVERIFIED / HIGH CAUTION';
  else if (redFlags.length === 1 || score < 80) verdict = 'PARTIAL EVIDENCE — REQUEST MISSING PROOF';

  return { valid: true, score, maxScore: 100, redFlags, verdict };
}

/**
 * Exact probability of experiencing >= 1 consecutive losing streak of length k
 * in N independent Bernoulli trials with loss probability q = 1 - p.
 * Uses exact dynamic programming on run-length states (O(N * k), zero approximation).
 */
export function exactLosingStreakProbability(totalTrades, lossProb, streakLen) {
  if (streakLen <= 0) return 1;
  if (totalTrades < streakLen || lossProb <= 0) return 0;
  if (lossProb >= 1) return 1;

  // dp[r] = probability of currently having a trailing run of r losses without ever reaching streakLen
  let dp = new Array(streakLen).fill(0);
  dp[0] = 1;
  const winProb = 1 - lossProb;

  for (let t = 0; t < totalTrades; t++) {
    const next = new Array(streakLen).fill(0);
    let totalAlive = 0;
    for (let r = 0; r < streakLen; r++) {
      totalAlive += dp[r];
    }
    // A win resets trailing loss run to 0
    next[0] = totalAlive * winProb;
    // A loss increments run length r -> r+1 (runs reaching streakLen are absorbed/removed)
    for (let r = 0; r < streakLen - 1; r++) {
      next[r + 1] = dp[r] * lossProb;
    }
    dp = next;
  }

  const probNoStreak = dp.reduce((a, b) => a + b, 0);
  return Math.max(0, Math.min(1, 1 - probNoStreak));
}

/**
 * 09. Quantitative EA Metrics & Losing-Streak Probability Calculator
 */
export function calculateQuantitativeEaMetrics({
  grossProfit = 14800,
  grossLoss = 8200,
  maxDrawdownUsd = 2200,
  totalTrades = 200,
  winningTrades = 94,
  streakLength = 8
} = {}) {
  if (
    grossProfit < 0 ||
    grossLoss <= 0 ||
    maxDrawdownUsd <= 0 ||
    totalTrades < 1 ||
    winningTrades < 0 ||
    winningTrades > totalTrades ||
    streakLength < 1
  ) {
    return { valid: false, error: 'Verify inputs: grossLoss & maxDrawdown > 0, 0 <= winningTrades <= totalTrades.' };
  }

  const losingTrades = totalTrades - winningTrades;
  const netProfitUsd = round2(grossProfit - grossLoss);
  const profitFactor = round2(grossProfit / grossLoss);
  const recoveryFactor = round2(netProfitUsd / maxDrawdownUsd);
  const winRatePct = round2((winningTrades / totalTrades) * 100);
  const avgWinUsd = winningTrades > 0 ? round2(grossProfit / winningTrades) : 0;
  const avgLossUsd = losingTrades > 0 ? round2(grossLoss / losingTrades) : 0;
  const payoffRatio = avgLossUsd > 0 ? round2(avgWinUsd / avgLossUsd) : 0;
  const breakEvenWinRatePct = payoffRatio > 0 ? round2((1 / (1 + payoffRatio)) * 100) : 100;
  const expectedPayoffUsd = round2(netProfitUsd / totalTrades);

  const lossProb = 1 - winningTrades / totalTrades;
  const streakProbPct = round2(exactLosingStreakProbability(totalTrades, lossProb, streakLength) * 100);

  let sampleWarning = null;
  if (totalTrades < 100) {
    sampleWarning = `Only ${totalTrades} closed trades — Profit Factor and Recovery Factor carry high statistical noise under 100 trades.`;
  }

  return {
    valid: true,
    netProfitUsd,
    profitFactor,
    recoveryFactor,
    winRatePct,
    avgWinUsd,
    avgLossUsd,
    payoffRatio,
    breakEvenWinRatePct,
    expectedPayoffUsd,
    streakProbPct,
    sampleWarning
  };
}

/**
 * 10. High-Impact News Slippage & Stop-Loss Overshoot Calculator
 */
export function calculateNewsSlippageOvershoot({
  balance = 10000,
  intendedRiskPct = 1.0,
  stopDistanceUsd = 8.0,
  slippageUsd = 6.5,
  spreadBlowoutUsd = 1.5,
  contractSize = 100,
  dailyLimitPct = 5.0
} = {}) {
  if (
    balance <= 0 ||
    intendedRiskPct <= 0 ||
    stopDistanceUsd <= 0 ||
    slippageUsd < 0 ||
    spreadBlowoutUsd < 0 ||
    contractSize <= 0 ||
    dailyLimitPct <= 0
  ) {
    return { valid: false, error: 'Balance, risk %, stop distance, contract size, and daily limit must be > 0.' };
  }

  const intendedBudgetUsd = (balance * intendedRiskPct) / 100;
  const lotSize = round2(Math.max(0.01, floorLot(intendedBudgetUsd / (stopDistanceUsd * contractSize), 0.01)));
  const plannedLossUsd = round2(lotSize * stopDistanceUsd * contractSize);
  const plannedLossPct = round2((plannedLossUsd / balance) * 100);

  const totalAdverseMoveUsd = stopDistanceUsd + slippageUsd + spreadBlowoutUsd;
  const actualLossUsd = round2(lotSize * totalAdverseMoveUsd * contractSize);
  const actualLossPct = round2((actualLossUsd / balance) * 100);
  const riskMultiplier = round2(actualLossUsd / plannedLossUsd);
  const breachesDailyLimit = actualLossPct >= dailyLimitPct;

  return {
    valid: true,
    lotSize,
    plannedLossUsd,
    plannedLossPct,
    actualLossUsd,
    actualLossPct,
    riskMultiplier,
    breachesDailyLimit
  };
}

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  compareXauusdContracts,
  simulateFourArchitectures,
  evaluatePropFirmConsistency,
  calculateExecutionDistortion,
  computeCusumAlphaDecay,
  runMonteCarloSimulation,
  calculatePortfolioCorrelationRisk,
  evaluateRobotSafetyReadiness,
  evaluateRobotShortlist
} from '../src/index.js';

test('XAUUSD contract sizing (100 oz / 10 oz / 1 oz)', () => {
  const res = compareXauusdContracts({ balance: 5000, riskPct: 1, stopUsd: 10, priceMoveUsd: 15 });
  assert.equal(res.valid, true);
  assert.equal(res.rows[0].safeLot, 0.05);
});

test('Four-architecture risk simulator detects 2x martingale stop-out', () => {
  const sim = simulateFourArchitectures({ balance: 2000, baseLot: 0.01, stepPips: 25, levels: 9, leverage: 100 });
  assert.equal(sim.classicMartingale.stopOutLevel, 8);
});

test('Prop firm consistency & trailing drawdown floor calculation', () => {
  const r = evaluatePropFirmConsistency({ accountSize: 100000, profitTargetPct: 8, consistencyCapPct: 30, bestDayProfitUsd: 3600, totalProfitUsd: 8000, maxDdPct: 8, peakEquityUsd: 104500 });
  assert.equal(r.violated, true);
  assert.equal(r.requiredTotalProfitUsd, 12000);
});

test('Execution slippage distortion compresses R:R accurately', () => {
  const r = calculateExecutionDistortion({ plannedStopPips: 20, plannedTargetPips: 40, entrySlippagePips: 1.5, stopSlippagePips: 2.5 });
  assert.equal(r.plannedRR, 2);
  assert.equal(r.realizedRR, 1.6);
});

test('Lower-sided CUSUM triggers alarm at expected trade index', () => {
  const r = computeCusumAlphaDecay({
    baselineMeanR: 0.25,
    baselineStdR: 1.25,
    slackK: 0.5,
    alarmThresholdH: 4.0,
    tradeRList: [-1, -1, -1, -1, -1, -1, -1, -1, -1, -1]
  });
  assert.equal(r.alarmTradeIndex, 8);
});

test('Seeded Mulberry32 Monte Carlo simulation is 100% deterministic', () => {
  const a = runMonteCarloSimulation({ mode: 'bootstrap', iterations: 300, seed: 20261226 });
  const b = runMonteCarloSimulation({ mode: 'bootstrap', iterations: 300, seed: 20261226 });
  assert.deepEqual(a, b);
});

test('Correlated multi-EA portfolio variance & netting collision detection', () => {
  const r = calculatePortfolioCorrelationRisk({ accountBalance: 10000, eaCount: 4, riskPerEaPct: 1, pairwiseCorrelation: 1, accountMode: 'netting', sameSymbolOverlap: true });
  assert.equal(r.effectiveStdRiskPct, 4);
  assert.equal(r.nettingCollision, true);
});

test('Pre-capital safety checklist & shortlist screener', () => {
  assert.equal(evaluateRobotSafetyReadiness({}).completedCount, 0);
  const s = evaluateRobotShortlist({ hasStrategyLossRules: false, accountBalance: 2000, annualSoftwareUsd: 300, monthlyVpsUsd: 25 });
  assert.equal(s.fixedDragPct, 30);
  assert.match(s.verdict, /^PAUSE/);
});

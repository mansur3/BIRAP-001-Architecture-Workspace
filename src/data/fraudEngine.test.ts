import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ALLOWED_TRANSITIONS,
  DEFAULT_RULE_THRESHOLDS,
  FRAUD_RULE_SPECS,
  classifyRiskBand,
  computeFraudDashboardMetrics,
  hydrateFraudAlerts,
  scoreTransactionHybrid,
  validateFraudTransition,
} from './fraudEngine';
import { getSyntheticDataset } from './syntheticEngine';

test('Module 03 defines all 7 rules RULE-001 through RULE-007', () => {
  assert.equal(FRAUD_RULE_SPECS.length, 7);
  for (let i = 1; i <= 7; i++) {
    assert.ok(FRAUD_RULE_SPECS.some((r) => r.id === `RULE-00${i}`));
  }
});

test('Hybrid scorer maps exact risk bands, advisory notice, and meets p95 <= 2s SLA', () => {
  assert.equal(classifyRiskBand(0), 'Low');
  assert.equal(classifyRiskBand(30), 'Low');
  assert.equal(classifyRiskBand(31), 'Medium');
  assert.equal(classifyRiskBand(70), 'Medium');
  assert.equal(classifyRiskBand(71), 'High');
  assert.equal(classifyRiskBand(100), 'High');

  const lowRes = scoreTransactionHybrid(
    {
      amountInr: 1200,
      channel: 'NEFT',
      txnsIn10m: 1,
      spendShiftMultiplier: 1.0,
      newDevice: false,
      unusualGeo: false,
      unusualBeneficiary: false,
      suspiciousAccountLink: false,
    },
    DEFAULT_RULE_THRESHOLDS
  );
  assert.equal(lowRes.band, 'Low');
  assert.equal(lowRes.autoBlockExecuted, false);
  assert.equal(lowRes.meetsSla2s, true);
  assert.ok(lowRes.advisoryNotice.includes('no auto-block in v1'));

  const highRes = scoreTransactionHybrid(
    {
      amountInr: 220000,
      channel: 'UPI',
      txnsIn10m: 6,
      spendShiftMultiplier: 5.0,
      newDevice: true,
      unusualGeo: true,
      unusualBeneficiary: true,
      suspiciousAccountLink: true,
    },
    DEFAULT_RULE_THRESHOLDS
  );
  assert.equal(highRes.band, 'High');
  assert.equal(highRes.triggeredRules.length, 7);
  assert.ok(highRes.totalLatencyMs <= 2000);
});

test('Changing RULE-001 threshold slider directly changes rule trigger and score', () => {
  const baseInput = {
    amountInr: 80000,
    channel: 'UPI' as const,
    txnsIn10m: 1,
    spendShiftMultiplier: 1.0,
    newDevice: false,
    unusualGeo: false,
    unusualBeneficiary: false,
    suspiciousAccountLink: false,
  };
  const strict = scoreTransactionHybrid(baseInput, { ...DEFAULT_RULE_THRESHOLDS, rule001AmountInr: 50000 });
  const relaxed = scoreTransactionHybrid(baseInput, { ...DEFAULT_RULE_THRESHOLDS, rule001AmountInr: 150000 });
  assert.ok(strict.ruleScore > relaxed.ruleScore);
  assert.ok(strict.triggeredRules.some((r) => r.ruleId === 'RULE-001'));
  assert.ok(!relaxed.triggeredRules.some((r) => r.ruleId === 'RULE-001'));
});

test('Alert lifecycle state machine enforces valid paths and mandatory reason notes', () => {
  assert.deepEqual(ALLOWED_TRANSITIONS.New, ['Assigned']);
  assert.deepEqual(ALLOWED_TRANSITIONS.Assigned, ['In Progress']);
  assert.equal(validateFraudTransition({ from: 'New', to: 'Closed', reason: 'Skipping steps' }).valid, false);
  assert.equal(validateFraudTransition({ from: 'New', to: 'Assigned', reason: '  ' }).valid, false);
  assert.equal(validateFraudTransition({ from: 'New', to: 'Assigned', reason: 'Assigned to L1 analyst queue' }).valid, true);
  assert.equal(validateFraudTransition({ from: 'In Progress', to: 'Confirmed Fraud', reason: 'Customer denied txn via callback' }).valid, true);
  assert.equal(validateFraudTransition({ from: 'Confirmed Fraud', to: 'Closed', reason: 'STR referred and case sealed' }).valid, true);
  assert.deepEqual(ALLOWED_TRANSITIONS.Closed, []);
});

test('Dashboard metrics compute histogram, channel breakdown, and rates cleanly', () => {
  const alerts = hydrateFraudAlerts(getSyntheticDataset().fraudAlerts);
  const metrics = computeFraudDashboardMetrics(alerts);
  assert.equal(metrics.total, alerts.length);
  assert.equal(metrics.histogram.reduce((s, b) => s + b.count, 0), alerts.length);
  assert.equal(metrics.channelBreakdown.reduce((s, c) => s + c.total, 0), alerts.length);
  assert.equal(metrics.stageBreakdown.reduce((s, st) => s + st.count, 0), alerts.length);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CREDIT_ML_DISCLAIMER,
  INITIAL_THREE_WAY_RECON,
  buildAmlNetworkGraph,
  buildCustomer360Detail,
  computeCreditPortfolio,
  runThreeWayReconciliation,
  scoreLoanMl003,
} from './intelligenceEngines';
import { getSyntheticDataset } from './syntheticEngine';

test('Module 04 credit portfolio stats conserve loan counts and ML-003 produces SHAP drivers', () => {
  const { loans } = getSyntheticDataset();
  const stats = computeCreditPortfolio(loans);
  assert.equal(stats.dpdBuckets.reduce((s, b) => s + b.count, 0), loans.length);
  assert.equal(stats.pdDistribution.reduce((s, b) => s + b.count, 0), loans.length);
  assert.ok(CREDIT_ML_DISCLAIMER.includes('No automated loan approval/rejection'));

  const lr = scoreLoanMl003(loans[0], 'LOGREG');
  const xgb = scoreLoanMl003(loans[0], 'XGBOOST');
  assert.ok(lr.shapDrivers.length >= 3);
  assert.ok(xgb.pdPct !== lr.pdPct);
  assert.equal(lr.repaymentHistory.length, 6);
});

test('Module 05 AML network graph generates valid circular and layering topologies', () => {
  const circular = buildAmlNetworkGraph('AML-2026-00831');
  assert.ok(circular.edges.every((e) => e.circular === true));
  const ids = new Set(circular.nodes.map((n) => n.id));
  for (const e of circular.edges) {
    assert.ok(ids.has(e.from) && ids.has(e.to));
  }

  const layering = buildAmlNetworkGraph('AML-2026-00819');
  assert.ok(layering.nodes.some((n) => n.role === 'OFFSHORE'));
});

test('Module 06 Customer 360 profile links accounts, cards, match score, and ML-004 cluster', () => {
  const ds = getSyntheticDataset();
  const c = ds.customers[0];
  const detail = buildCustomer360Detail(c.customerId, c.segmentCode, ds.accounts, ds.loans, ds.transactions);
  assert.ok(detail.duplicateMatchScorePct >= 95 && detail.duplicateMatchScorePct <= 100);
  assert.ok(detail.ml004ClusterId.startsWith('K4-'));
  assert.ok(detail.cards.length >= 1);
  assert.ok(detail.accounts.length >= 1);
});

test('Module 07 3-way reconciliation reacts to timing tolerance slider across all 4 buckets', () => {
  const strict = runThreeWayReconciliation(INITIAL_THREE_WAY_RECON, 0);
  const relaxed = runThreeWayReconciliation(INITIAL_THREE_WAY_RECON, 2);

  assert.equal(strict.summary.duplicateSettlement, 1);
  assert.equal(strict.summary.amountMismatch, 2);
  assert.ok(relaxed.summary.matched > strict.summary.matched);
  assert.equal(
    relaxed.summary.matched +
      relaxed.summary.unmatched +
      relaxed.summary.amountMismatch +
      relaxed.summary.duplicateSettlement,
    INITIAL_THREE_WAY_RECON.length
  );
});

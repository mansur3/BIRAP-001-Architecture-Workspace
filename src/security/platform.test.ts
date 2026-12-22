import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ROLE_ORDER,
  DEFAULT_BRANCH_MANAGER_BRANCH,
  canAccessRoute,
  getEffectiveBranchFilter,
} from './rbac';
import {
  applyCustomerMiddleware,
  applyAccountMiddleware,
  assertMutationAllowed,
} from '../services/birapApi';
import { getSyntheticDataset } from '../data/syntheticEngine';
import {
  buildAuditEntry,
  verifyAuditChain,
  calculateFinOpsEstimate,
} from '../utils/security';

test('All 9 RBAC roles exist and enforce route restrictions', () => {
  assert.equal(ROLE_ORDER.length, 9);
  assert.equal(canAccessRoute('Platform Administrator', 'admin'), true);
  assert.equal(canAccessRoute('Branch Manager', 'governance'), false);
  assert.equal(canAccessRoute('Branch Manager', 'aml'), false);
  assert.equal(canAccessRoute('Fraud Analyst', 'reconciliation'), false);
  assert.equal(canAccessRoute('Auditor', 'governance'), true);
});

test('Branch Manager RLS strictly locks records to assigned branch across 500 branches', () => {
  const ds = getSyntheticDataset();
  assert.equal(ds.branches.length, 500);
  const eff = getEffectiveBranchFilter('Branch Manager', 'BRN-DEL-0003');
  assert.equal(eff, DEFAULT_BRANCH_MANAGER_BRANCH);

  const custRes = applyCustomerMiddleware(ds.customers, {
    role: 'Branch Manager',
    selectedBranchId: 'ALL',
    dateRange: '30d',
  });
  assert.ok(custRes.rows.length > 0);
  assert.equal(
    custRes.rows.every((c) => c.branchId === DEFAULT_BRANCH_MANAGER_BRANCH),
    true
  );
});

test('PII masking differs strictly between Compliance Officer, Data Engineer, and Executive', () => {
  const ds = getSyntheticDataset();
  const comp = applyCustomerMiddleware(ds.customers, { role: 'Compliance Officer', selectedBranchId: 'ALL', dateRange: '30d' });
  const eng = applyCustomerMiddleware(ds.customers, { role: 'Data Engineer', selectedBranchId: 'ALL', dateRange: '30d' });
  const exec = applyCustomerMiddleware(ds.customers, { role: 'Executive', selectedBranchId: 'ALL', dateRange: '30d' });

  assert.equal(comp.rows[0].panDisplay, ds.customers[0].panRaw);
  assert.match(eng.rows[0].panDisplay, /^tok_pan_/);
  assert.equal(exec.rows[0].panDisplay, 'REDACTED');

  const engAccts = applyAccountMiddleware(ds.accounts, { role: 'Data Engineer', selectedBranchId: 'ALL', dateRange: '30d' });
  assert.match(engAccts[0].accountNumberDisplay, /^XXXX-XXXX-\d{4}$/);
});

test('Auditor read-only mode blocks every mutation action', () => {
  assert.equal(assertMutationAllowed('Auditor', 'RUN_RECON').allowed, false);
  assert.equal(assertMutationAllowed('Auditor', 'DISPOSE_FRAUD').allowed, false);
  assert.equal(assertMutationAllowed('Auditor', 'UPDATE_AML').allowed, false);
  assert.equal(assertMutationAllowed('Auditor', 'PROMOTE_MODEL').allowed, false);
  assert.equal(assertMutationAllowed('Finance Analyst', 'RUN_RECON').allowed, true);
  assert.equal(assertMutationAllowed('Fraud Analyst', 'DISPOSE_FRAUD').allowed, true);
  assert.equal(assertMutationAllowed('Compliance Officer', 'UPDATE_AML').allowed, true);
});

test('SHA-256 hash-chained Audit_Log verifies valid chain and detects tampering', () => {
  const ds = getSyntheticDataset();
  const validCheck = verifyAuditChain(ds.initialAuditLog);
  assert.equal(validCheck.valid, true);
  assert.equal(validCheck.brokenAtIndex, null);

  const appended = buildAuditEntry(ds.initialAuditLog[ds.initialAuditLog.length - 1], {
    auditId: 'AUD-TEST-99',
    timestamp: '2026-12-22T10:00:00Z',
    actorId: 'usr_test',
    actorRole: 'Auditor',
    action: 'VERIFY_CHAIN',
    resourceType: 'Audit_Log',
    resourceId: 'ALL',
    outcome: 'ALLOWED',
    branchScope: 'ALL',
    detail: 'Integrity check',
  });
  assert.equal(verifyAuditChain([...ds.initialAuditLog, appended]).valid, true);

  const tampered = ds.initialAuditLog.map((e, i) =>
    i === 2 ? { ...e, detail: 'TAMPERED PAYLOAD' } : e
  );
  const badCheck = verifyAuditChain(tampered);
  assert.equal(badCheck.valid, false);
  assert.equal(badCheck.brokenAtIndex, 2);
});

test('Synthetic engine injects fraud, AML structuring, duplicate, CVV block, and recon edge cases', () => {
  const ds = getSyntheticDataset();
  assert.equal(ds.models.length, 5);
  assert.ok(ds.fraudAlerts.some((f) => f.edgeCaseNote?.includes('rapid UPI')));
  assert.ok(ds.amlCases.some((a) => a.scenarioCode === 'PMLA_STRUCTURING_50K'));
  assert.ok(ds.dlqEvents.some((d) => d.errorType === 'FORBIDDEN_AUTH_FIELD'));
  assert.ok(ds.dlqEvents.some((d) => d.errorType === 'DUPLICATE_IDEMPOTENCY'));
  assert.ok(ds.reconBreaks.some((r) => r.matchStatus === 'AMOUNT_MISMATCH'));
  assert.ok(ds.reconBreaks.some((r) => r.matchStatus === 'MISSING_CBS'));
});

test('FinOps estimator computes INR/USD costs and responds to DR strategy', () => {
  const warm = calculateFinOpsEstimate({
    dailyTxnMillions: 10,
    peakTps: 1200,
    hotRetentionDays: 180,
    archiveYears: 7,
    concurrentUsers: 500,
    drStrategy: 'WARM_STANDBY',
    currency: 'INR',
  });
  const pilot = calculateFinOpsEstimate({
    dailyTxnMillions: 10,
    peakTps: 1200,
    hotRetentionDays: 180,
    archiveYears: 7,
    concurrentUsers: 500,
    drStrategy: 'PILOT_LIGHT',
    currency: 'USD',
  });
  assert.ok(warm.totalMonthlyInr > pilot.totalMonthlyInr);
  assert.equal(warm.items.length, 7);
});

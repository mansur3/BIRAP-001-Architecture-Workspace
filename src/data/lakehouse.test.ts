import test from 'node:test';
import assert from 'node:assert/strict';
import {
  COLUMN_LINEAGE_MAP,
  DLQ_EXCEPTION_CATALOG,
  DQ_SCORECARDS,
  INITIAL_SOURCE_SYSTEMS,
  buildInjectedDlqEvent,
  simulateStreamBatch,
} from './lakehouseData';
import { assertMutationAllowed } from '../services/birapApi';

test('Module 01 lists exactly 10 required banking source systems', () => {
  assert.equal(INITIAL_SOURCE_SYSTEMS.length, 10);
  const names = INITIAL_SOURCE_SYSTEMS.map((s) => s.name);
  const expected = [
    'Core Banking System',
    'UPI / Payments',
    'Loan Management',
    'Credit Card',
    'CRM',
    'KYC',
    'Payment Gateway',
    'General Ledger',
    'Mobile Banking',
    'Internet Banking',
  ];
  for (const name of expected) {
    assert.ok(names.includes(name), `Missing source system: ${name}`);
  }
});

test('DLQ exception catalog covers EX-001 through EX-012 completely', () => {
  assert.equal(DLQ_EXCEPTION_CATALOG.length, 12);
  for (let i = 1; i <= 12; i++) {
    const code = `EX-${String(i).padStart(3, '0')}`;
    assert.ok(
      DLQ_EXCEPTION_CATALOG.some((e) => e.code === code),
      `Missing exception code ${code}`
    );
  }
});

test('1,000-event Medallion stream batch simulator conserves events and runs FR-DQ-001..005', () => {
  const result = simulateStreamBatch(1, 50, '2026-12-22T10:00:00Z');
  assert.equal(result.totalEvents, 1000);
  assert.equal(
    result.bronze.rawAccepted + result.bronze.rawRejectedForbiddenAuth,
    result.totalEvents
  );
  assert.equal(
    result.silver.validated + result.silver.deduplicated + result.silver.quarantinedCount,
    result.bronze.rawAccepted
  );
  assert.equal(result.silver.ruleChecks.length, 5);
  assert.equal(result.injectedDlqEvents.length, 3);
  assert.equal(result.gold.fraudFeatureStorePushed, result.silver.validated);
});

test('Fault injector emits properly coded quarantine events', () => {
  const neg = buildInjectedDlqEvent('NEGATIVE_AMOUNT', 101, '2026-12-22T10:00:00Z');
  const miss = buildInjectedDlqEvent('MISSING_CUSTOMER_ID', 102, '2026-12-22T10:00:00Z');
  const dup = buildInjectedDlqEvent('DUPLICATE_TXN_ID', 103, '2026-12-22T10:00:00Z');
  assert.equal(neg.exceptionCode, 'EX-003');
  assert.equal(miss.exceptionCode, 'EX-001');
  assert.equal(dup.exceptionCode, 'EX-004');
  assert.equal(dup.retryable, false);
  assert.ok(neg.correlationId.startsWith('CORR-INJ-'));
});

test('DQ scorecards and end-to-end column lineage cover Bronze, Silver, Gold, and Dashboard', () => {
  assert.ok(DQ_SCORECARDS.some((d) => d.layer === 'BRONZE'));
  assert.ok(DQ_SCORECARDS.some((d) => d.layer === 'SILVER'));
  assert.ok(DQ_SCORECARDS.some((d) => d.layer === 'GOLD'));
  assert.ok(COLUMN_LINEAGE_MAP.length >= 6);
  for (const edge of COLUMN_LINEAGE_MAP) {
    assert.ok(edge.sourceColumn && edge.bronzeTable && edge.silverTable && edge.goldTable && edge.dashboardWidget);
  }
});

test('RBAC allows Platform Admin and Data Engineer for data ops while blocking Auditor and Branch Manager', () => {
  assert.equal(assertMutationAllowed('Platform Administrator', 'REPLAY_DLQ').allowed, true);
  assert.equal(assertMutationAllowed('Data Engineer', 'SIMULATE_BATCH').allowed, true);
  assert.equal(assertMutationAllowed('Data Engineer', 'APPROVE_DLQ_CORRECTION').allowed, true);
  assert.equal(assertMutationAllowed('Auditor', 'REPLAY_DLQ').allowed, false);
  assert.equal(assertMutationAllowed('Auditor', 'RETRY_SOURCE').allowed, false);
  assert.equal(assertMutationAllowed('Branch Manager', 'INJECT_DLQ').allowed, false);
  assert.equal(assertMutationAllowed('Executive', 'APPROVE_DLQ_CORRECTION').allowed, false);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  INITIAL_REGULATORY_PACKAGES,
  MLOPS_EXTENDED_META,
  SYSTEM_HEALTH_MATRIX,
  calculateMultiCloudFinOps,
  formatPackageAsCsv,
  formatPackageAsJson,
} from './enterpriseEngines';

test('Module 08 covers all 4 required regulatory frameworks and exports valid CSV/JSON', () => {
  const frameworks = INITIAL_REGULATORY_PACKAGES.map((p) => p.framework);
  assert.ok(frameworks.includes('RBI IT Governance (2023)'));
  assert.ok(frameworks.includes('PMLA (2002)'));
  assert.ok(frameworks.includes('DPDP Act (2023)'));
  assert.ok(frameworks.includes('CERT-In (2022)'));

  const pkg = INITIAL_REGULATORY_PACKAGES[0];
  const csv = formatPackageAsCsv(pkg, 'Q3 FY2026-27');
  assert.ok(csv.includes('RBI-ITG-2023'));
  assert.ok(csv.includes('ITG-04.1'));

  const json = JSON.parse(formatPackageAsJson(pkg, 'Q3 FY2026-27'));
  assert.equal(json.code, 'RBI-ITG-2023');
  assert.equal(json.reportingPeriod, 'Q3 FY2026-27');
});

test('Module 11 extended metadata covers ML-001 through ML-005 with Silhouette for ML-004 and rollback versions', () => {
  for (const id of ['ML-001', 'ML-002', 'ML-003', 'ML-004', 'ML-005']) {
    const m = MLOPS_EXTENDED_META[id];
    assert.ok(m, `Missing metadata for ${id}`);
    assert.ok(m.rollbackVersion.length > 0);
    assert.ok(m.datasetLineage.includes('gold.'));
  }
  assert.equal(typeof MLOPS_EXTENDED_META['ML-004'].silhouetteScore, 'number');
  assert.equal(typeof MLOPS_EXTENDED_META['ML-001'].prAuc, 'number');
  assert.equal(typeof MLOPS_EXTENDED_META['ML-001'].fpr, 'number');
});

test('Multi-Cloud FinOps estimator computes AWS, Azure, GCP, On-Prem, optimization savings, and positive ROI', () => {
  const base = calculateMultiCloudFinOps({
    dailyTxnMillions: 10,
    retentionYears: 7,
    concurrentUsers: 500,
    finopsOptimized: false,
    currency: 'INR',
  });
  const opt = calculateMultiCloudFinOps({
    dailyTxnMillions: 10,
    retentionYears: 7,
    concurrentUsers: 500,
    finopsOptimized: true,
    currency: 'INR',
  });

  assert.equal(base.providers.length, 4);
  assert.deepEqual(
    base.providers.map((p) => p.provider),
    ['AWS', 'Azure', 'GCP', 'On-Prem / Hybrid']
  );
  assert.ok(opt.providers[0].effectiveMonthlyInr < base.providers[0].baselineMonthlyInr);
  assert.ok(opt.roi.totalAnnualBenefitInr > opt.roi.annualPlatformTcoInr);
  assert.ok(opt.roi.roiPct > 0);
  assert.equal(opt.threeYearComparison.length, 3);
});

test('System Health Matrix includes Kafka, Spark, Flink, FastAPI, Airflow, and K8s', () => {
  assert.equal(SYSTEM_HEALTH_MATRIX.length, 6);
  const joined = SYSTEM_HEALTH_MATRIX.map((s) => s.component).join(' ');
  for (const key of ['Kafka', 'Spark', 'Flink', 'FastAPI', 'Airflow', 'Kubernetes']) {
    assert.ok(joined.includes(key), `Missing system health probe for ${key}`);
  }
});

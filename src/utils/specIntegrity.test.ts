import test from 'node:test';
import assert from 'node:assert/strict';
import {
  validateBlueprintIntegrity,
  filterProblems,
  filterModules,
  filterEndpoints,
  generateMarkdownSpec,
  generateSqlBundle,
  generateOpenApiYaml,
} from './specExport';
import { PROBLEM_SOLUTIONS } from '../data/problems';
import { ROADMAP_MODULES } from '../data/roadmap';
import { OPENAPI_ENDPOINTS } from '../data/openapi';
import { SCHEMA_ENTITIES } from '../data/schemas';

test('BIRAP-001 blueprint satisfies exact entity, module, BP, and API counts', () => {
  const report = validateBlueprintIntegrity();
  assert.equal(report.valid, true, `Integrity errors: ${JSON.stringify(report)}`);
  assert.equal(report.problemCount, 10);
  assert.equal(report.releaseCount, 4);
  assert.equal(report.moduleCount, 12);
  assert.equal(report.entityCount, 12);
  assert.equal(report.transactionFieldCount, 15);
  assert.equal(report.endpointCount, 13);
  assert.deepEqual(report.missingTransactionFields, []);
  assert.deepEqual(report.brokenProblemEndpointRefs, []);
  assert.deepEqual(report.missingIdempotencyOnPost, []);
});

test('Release R1 contains exactly the 4 MVP modules (01, 02, 09, 03)', () => {
  const r1 = filterModules(ROADMAP_MODULES, 'R1', '');
  assert.equal(r1.length, 4);
  assert.deepEqual(
    r1.map((m) => m.code),
    ['01', '02', '09', '03']
  );
});

test('No schema entity defines forbidden raw PIN, CVV, OTP, or password columns', () => {
  const forbidden = /\b(raw_pin|atm_pin|card_cvv|cvv|cvv2|user_password|password|raw_otp)\b/i;
  for (const entity of SCHEMA_ENTITIES) {
    for (const col of entity.columns) {
      assert.equal(
        forbidden.test(col.name),
        false,
        `Forbidden auth column "${col.name}" found in ${entity.name}`
      );
    }
  }
});

test('Filtering helpers narrow problem matrix and OpenAPI endpoints accurately', () => {
  const fraudProblems = filterProblems(PROBLEM_SOLUTIONS, 'fraud', 'ALL', 'ALL');
  assert.equal(fraudProblems.length, 1);
  assert.equal(fraudProblems[0].id, 'BP-002');

  const postEndpoints = filterEndpoints(OPENAPI_ENDPOINTS, 'ALL', 'POST', '');
  assert.equal(postEndpoints.length, 3);
  assert.equal(
    postEndpoints.every((ep) => ep.idempotencyRequired && ep.idempotencyHeader === 'Idempotency-Key'),
    true
  );
});

test('Generated Markdown, SQL DDL, and OpenAPI 3.1 YAML include required sections', () => {
  const md = generateMarkdownSpec();
  assert.match(md, /BIRAP-001/);
  assert.match(md, /BP-001/);
  assert.match(md, /BP-010/);
  assert.match(md, /transaction_timestamp/);
  assert.match(md, /ingestion_timestamp/);

  const sql = generateSqlBundle();
  assert.match(sql, /CREATE TABLE birap_silver\.fact_transaction/);
  assert.match(sql, /DECIMAL\(18,2\)/);
  assert.match(sql, /USING DELTA/);

  const yaml = generateOpenApiYaml();
  assert.match(yaml, /openapi: 3\.1\.0/);
  assert.match(yaml, /\/api\/v1\/transactions\/events:/);
  assert.match(yaml, /\/api\/v1\/fraud\/score:/);
  assert.match(yaml, /\/api\/v1\/reconciliation\/run:/);
  assert.match(yaml, /\/api\/v1\/models:/);
});

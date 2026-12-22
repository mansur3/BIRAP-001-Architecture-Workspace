import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ACCEPTANCE_CRITERIA,
  DELIVERABLE_ARTIFACTS,
  RUNBOOKS_EX_001_012,
  runAllAcceptanceTests,
} from './readinessVault';

test('Critical Test Suite TC-001 through TC-014 all pass against live in-memory engines', () => {
  const results = runAllAcceptanceTests();
  assert.equal(results.length, 14);
  for (const r of results) {
    assert.equal(r.status, 'PASS', `${r.id} failed: ${r.assertionDetail}`);
  }
});

test('AC-001 through AC-015 criteria and EX-001 through EX-012 runbooks are complete', () => {
  assert.equal(ACCEPTANCE_CRITERIA.length, 15);
  assert.equal(RUNBOOKS_EX_001_012.length, 12);
  assert.equal(ACCEPTANCE_CRITERIA[0].id, 'AC-001');
  assert.equal(ACCEPTANCE_CRITERIA[14].id, 'AC-015');
  assert.equal(RUNBOOKS_EX_001_012[0].code, 'EX-001');
  assert.equal(RUNBOOKS_EX_001_012[11].code, 'EX-012');
});

test('Deliverables vault contains DEL-015..DEL-018 non-empty production snippets', () => {
  assert.deepEqual(
    DELIVERABLE_ARTIFACTS.map((d) => d.id),
    ['DEL-015', 'DEL-016', 'DEL-017', 'DEL-018']
  );
  for (const art of DELIVERABLE_ARTIFACTS) {
    assert.ok(art.content.length > 200, `Artifact ${art.id} content unexpectedly short`);
  }
});

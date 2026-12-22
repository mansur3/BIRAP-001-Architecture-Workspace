import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Copy,
  Download,
  FileCode2,
  Play,
  ShieldAlert,
  XCircle,
} from 'lucide-react';
import {
  ACCEPTANCE_CRITERIA,
  DELIVERABLE_ARTIFACTS,
  INITIAL_TEST_CASES,
  RUNBOOKS_EX_001_012,
  runAllAcceptanceTests,
  type AcceptanceTestResult,
} from '../../data/readinessVault';

function downloadTextFile(filename: string, content: string, mime = 'text/plain;charset=utf-8') {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function ReadinessVaultPanel() {
  const [results, setResults] = useState<AcceptanceTestResult[]>(INITIAL_TEST_CASES);
  const [lastRunAt, setLastRunAt] = useState<string | null>(null);
  const [selectedArtifactId, setSelectedArtifactId] = useState<string>(DELIVERABLE_ARTIFACTS[0].id);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [runbookQuery, setRunbookQuery] = useState('');

  const passCount = results.filter((r) => r.status === 'PASS').length;
  const failCount = results.filter((r) => r.status === 'FAIL').length;
  const hasRun = lastRunAt !== null;

  const acStatusMap = useMemo(() => {
    const map = new Map<string, 'PASS' | 'FAIL' | 'PENDING'>();
    const resMap = new Map(results.map((r) => [r.id, r.status]));
    for (const ac of ACCEPTANCE_CRITERIA) {
      const states = ac.linkedTests.map((t) => resMap.get(t) ?? 'PENDING');
      if (states.some((s) => s === 'FAIL')) map.set(ac.id, 'FAIL');
      else if (states.every((s) => s === 'PASS')) map.set(ac.id, 'PASS');
      else map.set(ac.id, 'PENDING');
    }
    return map;
  }, [results]);

  const acPassed = Array.from(acStatusMap.values()).filter((s) => s === 'PASS').length;

  const activeArtifact =
    DELIVERABLE_ARTIFACTS.find((a) => a.id === selectedArtifactId) ?? DELIVERABLE_ARTIFACTS[0];

  const filteredRunbooks = useMemo(() => {
    const q = runbookQuery.trim().toLowerCase();
    if (!q) return RUNBOOKS_EX_001_012;
    return RUNBOOKS_EX_001_012.filter(
      (r) =>
        r.code.toLowerCase().includes(q) ||
        r.title.toLowerCase().includes(q) ||
        r.owner.toLowerCase().includes(q)
    );
  }, [runbookQuery]);

  const handleRunAll = () => {
    const next = runAllAcceptanceTests();
    setResults(next);
    setLastRunAt(new Date().toISOString().slice(11, 19) + ' IST');
  };

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Fallback for restricted clipboard contexts
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    setCopiedId(id);
    window.setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1800);
  };

  const handleDownloadSignOffBundle = () => {
    const bundle = {
      deliverableId: 'DEL-020',
      platform: 'BIRAP-001 v1.0',
      generatedAt: new Date().toISOString(),
      summary: {
        testsRun: hasRun,
        testsPassed: passCount,
        testsFailed: failCount,
        acPassed,
        acTotal: ACCEPTANCE_CRITERIA.length,
      },
      testResults: results,
      acceptanceCriteria: ACCEPTANCE_CRITERIA.map((ac) => ({
        ...ac,
        status: acStatusMap.get(ac.id) ?? 'PENDING',
      })),
      runbookCount: RUNBOOKS_EX_001_012.length,
    };
    downloadTextFile(
      'DEL-020_BIRAP-001_SignOff_Bundle.json',
      JSON.stringify(bundle, null, 2),
      'application/json;charset=utf-8'
    );
  };

  return (
    <div className="space-y-6">
      {/* Top Action Bar & KPI Strip */}
      <div className="bg-white dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#1E293B] rounded-lg p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-[16px] font-semibold text-[#0F172A] dark:text-white">
            Production Readiness &amp; Deliverables Vault (DEL-015 to DEL-020)
          </h2>
          <p className="text-[12.5px] text-[#64748B] dark:text-[#94A3B8]">
            Execute all 14 critical acceptance tests programmatically against the live in-memory engines, review AC-001–015 sign-off, and export DevOps artifacts &amp; EX-001–012 runbooks.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleRunAll}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-[12.5px] font-semibold rounded-md bg-[#1E3A5F] text-white hover:bg-[#152C49] dark:bg-[#2563EB] cursor-pointer"
          >
            <Play className="w-3.5 h-3.5" aria-hidden="true" />
            Run All 14 Acceptance Tests
          </button>
          <button
            type="button"
            onClick={handleDownloadSignOffBundle}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-[12.5px] font-medium rounded-md border border-[#CBD5E1] dark:border-[#334155] text-[#0F172A] dark:text-[#E2E8F0] hover:bg-[#F1F5F9] dark:hover:bg-[#1E293B] cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            Export DEL-020 Sign-Off JSON
          </button>
        </div>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 bg-white dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#1E293B] rounded-lg divide-y lg:divide-y-0 lg:divide-x divide-[#E2E8F0] dark:divide-[#1E293B]">
        <div className="p-4">
          <div className="text-[12px] text-[#64748B] dark:text-[#94A3B8]">Critical Tests (TC-001..014)</div>
          <div className={`text-[22px] font-bold font-display tabular-nums mt-1 ${passCount === 14 ? 'text-[#0F766E] dark:text-[#5EEAD4]' : 'text-[#0F172A] dark:text-white'}`}>
            {passCount} / 14 Passed
          </div>
          <div className="text-[11px] font-mono text-[#64748B] dark:text-[#94A3B8]">
            {lastRunAt ? `Last run: ${lastRunAt}` : 'Click Run All to execute'}
          </div>
        </div>
        <div className="p-4">
          <div className="text-[12px] text-[#64748B] dark:text-[#94A3B8]">Acceptance Criteria (AC-001..015)</div>
          <div className={`text-[22px] font-bold font-display tabular-nums mt-1 ${acPassed === 15 ? 'text-[#0F766E] dark:text-[#5EEAD4]' : 'text-[#0F172A] dark:text-white'}`}>
            {acPassed} / 15 Verified
          </div>
          <div className="text-[11px] font-mono text-[#64748B] dark:text-[#94A3B8]">Auto-synced to TC results</div>
        </div>
        <div className="p-4">
          <div className="text-[12px] text-[#64748B] dark:text-[#94A3B8]">Deliverable Artifacts</div>
          <div className="text-[22px] font-bold font-display tabular-nums text-[#1E3A5F] dark:text-[#60A5FA] mt-1">
            DEL-015..020
          </div>
          <div className="text-[11px] font-mono text-[#64748B] dark:text-[#94A3B8]">Docker, Helm, CI/CD, TF, Runbooks</div>
        </div>
        <div className="p-4">
          <div className="text-[12px] text-[#64748B] dark:text-[#94A3B8]">Operational Runbooks</div>
          <div className="text-[22px] font-bold font-display tabular-nums text-[#0F172A] dark:text-white mt-1">
            12 / 12 Ready
          </div>
          <div className="text-[11px] font-mono text-[#64748B] dark:text-[#94A3B8]">EX-001 through EX-012</div>
        </div>
      </div>

      {/* TC-001..014 Runner Table + AC-001..015 Checklist */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        <div className="xl:col-span-7 bg-white dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#1E293B] rounded-lg overflow-hidden">
          <div className="px-4 py-3 border-b border-[#E2E8F0] dark:border-[#1E293B] flex items-center justify-between">
            <h3 className="text-[14px] font-semibold text-[#0F172A] dark:text-white">
              Critical Test Suite Runner (TC-001 to TC-014)
            </h3>
            <span className="text-[11px] font-mono text-[#64748B] dark:text-[#94A3B8]">
              {failCount > 0 ? `${failCount} failed` : passCount === 14 ? 'ALL GREEN' : 'READY'}
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-[11.5px]">
              <thead>
                <tr className="bg-[#F8FAFC] dark:bg-[#162032] border-b border-[#E2E8F0] dark:border-[#1E293B] text-[10.5px] font-semibold text-[#475569] dark:text-[#CBD5E1]">
                  <th className="py-2 px-3">Test</th>
                  <th className="py-2 px-2">Status</th>
                  <th className="py-2 px-3">Assertion Evidence</th>
                  <th className="py-2 px-3 text-right">Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] dark:divide-[#1E293B]">
                {results.map((tc) => (
                  <tr key={tc.id}>
                    <td className="py-2 px-3 align-top">
                      <div className="font-mono font-semibold text-[#1E3A5F] dark:text-[#60A5FA] whitespace-nowrap">
                        {tc.id}
                      </div>
                      <div className="text-[#0F172A] dark:text-white">{tc.title}</div>
                    </td>
                    <td className="py-2 px-2 align-top font-mono whitespace-nowrap">
                      {tc.status === 'PASS' ? (
                        <span className="inline-flex items-center gap-1 text-[#0F766E] dark:text-[#5EEAD4] font-semibold">
                          <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                          PASS
                        </span>
                      ) : tc.status === 'FAIL' ? (
                        <span className="inline-flex items-center gap-1 text-[#B91C1C] dark:text-[#FCA5A5] font-semibold">
                          <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
                          FAIL
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[#64748B] dark:text-[#94A3B8]">
                          <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                          PENDING
                        </span>
                      )}
                    </td>
                    <td className="py-2 px-3 align-top text-[#475569] dark:text-[#CBD5E1]">
                      {tc.assertionDetail}
                    </td>
                    <td className="py-2 px-3 align-top text-right font-mono text-[#64748B] dark:text-[#94A3B8] whitespace-nowrap">
                      {tc.status === 'PENDING' ? '—' : `${tc.durationMs}ms`}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="xl:col-span-5 bg-white dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#1E293B] rounded-lg overflow-hidden">
          <div className="px-4 py-3 border-b border-[#E2E8F0] dark:border-[#1E293B]">
            <h3 className="text-[14px] font-semibold text-[#0F172A] dark:text-white">
              Business Acceptance Criteria (AC-001 to AC-015)
            </h3>
          </div>
          <div className="divide-y divide-[#E2E8F0] dark:divide-[#1E293B] max-h-[540px] overflow-y-auto">
            {ACCEPTANCE_CRITERIA.map((ac) => {
              const st = acStatusMap.get(ac.id) ?? 'PENDING';
              return (
                <div key={ac.id} className="px-4 py-2.5 flex items-start justify-between gap-3 text-[11.5px]">
                  <div className="space-y-0.5">
                    <div className="font-mono font-semibold text-[#0F172A] dark:text-white">
                      {ac.id}{' '}
                      <span className="font-normal text-[#64748B] dark:text-[#94A3B8]">
                        ({ac.linkedTests.join(', ')})
                      </span>
                    </div>
                    <div className="text-[#334155] dark:text-[#CBD5E1]">{ac.title}</div>
                    <div className="text-[10.5px] font-mono text-[#64748B] dark:text-[#94A3B8]">
                      Target: {ac.target}
                    </div>
                  </div>
                  <span
                    className={`font-mono text-[10.5px] font-semibold shrink-0 mt-0.5 ${
                      st === 'PASS'
                        ? 'text-[#0F766E] dark:text-[#5EEAD4]'
                        : st === 'FAIL'
                        ? 'text-[#B91C1C] dark:text-[#FCA5A5]'
                        : 'text-[#64748B] dark:text-[#94A3B8]'
                    }`}
                  >
                    {st}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Downloadable / Copyable Production Artifacts (DEL-015 to DEL-018) */}
      <div className="bg-white dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#1E293B] rounded-lg overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#E2E8F0] dark:border-[#1E293B] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <FileCode2 className="w-4 h-4 text-[#1E3A5F] dark:text-[#60A5FA]" aria-hidden="true" />
            <h3 className="text-[14.5px] font-semibold text-[#0F172A] dark:text-white">
              Production Infrastructure &amp; CI/CD Artifacts (DEL-015 to DEL-018)
            </h3>
          </div>
          <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Select deliverable artifact">
            {DELIVERABLE_ARTIFACTS.map((art) => (
              <button
                key={art.id}
                type="button"
                role="tab"
                aria-selected={art.id === activeArtifact.id}
                onClick={() => setSelectedArtifactId(art.id)}
                className={`px-2.5 py-1 text-[11.5px] font-mono rounded-md cursor-pointer ${
                  art.id === activeArtifact.id
                    ? 'bg-[#1E3A5F] text-white dark:bg-[#2563EB]'
                    : 'bg-[#F1F5F9] dark:bg-[#162032] text-[#334155] dark:text-[#CBD5E1]'
                }`}
              >
                {art.id}
              </button>
            ))}
          </div>
        </div>

        <div className="p-5 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="text-[14px] font-semibold text-[#0F172A] dark:text-white">
                {activeArtifact.title}
              </div>
              <div className="text-[12px] text-[#64748B] dark:text-[#94A3B8]">
                {activeArtifact.description} · <span className="font-mono">{activeArtifact.filename}</span>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => handleCopy(activeArtifact.id, activeArtifact.content)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[12px] font-medium rounded-md border border-[#CBD5E1] dark:border-[#334155] text-[#0F172A] dark:text-[#E2E8F0] hover:bg-[#F1F5F9] dark:hover:bg-[#1E293B] cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                {copiedId === activeArtifact.id ? 'Copied' : 'Copy'}
              </button>
              <button
                type="button"
                onClick={() =>
                  downloadTextFile(
                    activeArtifact.filename.split('/').pop() ?? activeArtifact.filename,
                    activeArtifact.content
                  )
                }
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[12px] font-medium rounded-md bg-[#0F766E] text-white hover:bg-[#0D625C] cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                Download
              </button>
            </div>
          </div>

          <pre className="p-4 rounded-md bg-[#0B1220] text-[#E2E8F0] text-[11.5px] font-mono overflow-x-auto max-h-[340px] leading-relaxed border border-[#1E293B]">
            <code>{activeArtifact.content}</code>
          </pre>
        </div>
      </div>

      {/* Operational Runbooks EX-001 through EX-012 (DEL-019) */}
      <div className="bg-white dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#1E293B] rounded-lg overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#E2E8F0] dark:border-[#1E293B] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-[#B45309] dark:text-[#FBBF24]" aria-hidden="true" />
            <h3 className="text-[14.5px] font-semibold text-[#0F172A] dark:text-white">
              DEL-019: Operational Runbooks (EX-001 through EX-012)
            </h3>
          </div>
          <input
            type="text"
            aria-label="Filter runbooks"
            value={runbookQuery}
            onChange={(e) => setRunbookQuery(e.target.value)}
            placeholder="Filter code, owner, symptom..."
            className="px-3 py-1.5 text-[12px] bg-white dark:bg-[#020617] border border-[#CBD5E1] dark:border-[#334155] rounded-md text-[#0F172A] dark:text-white w-full sm:w-[240px]"
          />
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-[12px]">
            <thead>
              <tr className="bg-[#F8FAFC] dark:bg-[#162032] border-b border-[#E2E8F0] dark:border-[#1E293B] text-[11px] font-semibold text-[#475569] dark:text-[#CBD5E1]">
                <th className="py-2.5 px-4">Code / Severity</th>
                <th className="py-2.5 px-3">Exception Scenario</th>
                <th className="py-2.5 px-3">Owner / SLA</th>
                <th className="py-2.5 px-3">Symptom</th>
                <th className="py-2.5 px-4">Mitigation Playbook</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0] dark:divide-[#1E293B]">
              {filteredRunbooks.map((rb) => (
                <tr key={rb.code} className="hover:bg-[#F8FAFC] dark:hover:bg-[#162032]/50">
                  <td className="py-2.5 px-4 align-top whitespace-nowrap font-mono">
                    <div className="font-semibold text-[#1E3A5F] dark:text-[#60A5FA]">{rb.code}</div>
                    <div
                      className={`text-[10.5px] font-semibold ${
                        rb.severity === 'CRITICAL'
                          ? 'text-[#B91C1C] dark:text-[#FCA5A5]'
                          : rb.severity === 'HIGH'
                          ? 'text-[#B45309] dark:text-[#FBBF24]'
                          : 'text-[#0F766E] dark:text-[#5EEAD4]'
                      }`}
                    >
                      {rb.severity}
                    </div>
                  </td>
                  <td className="py-2.5 px-3 align-top font-medium text-[#0F172A] dark:text-white">{rb.title}</td>
                  <td className="py-2.5 px-3 align-top font-mono text-[11px] text-[#334155] dark:text-[#CBD5E1] whitespace-nowrap">
                    <div>{rb.owner}</div>
                    <div className="text-[#64748B] dark:text-[#94A3B8]">SLA: {rb.slaMinutes}m</div>
                  </td>
                  <td className="py-2.5 px-3 align-top text-[#475569] dark:text-[#94A3B8]">{rb.symptom}</td>
                  <td className="py-2.5 px-4 align-top text-[#334155] dark:text-[#CBD5E1]">{rb.mitigation}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

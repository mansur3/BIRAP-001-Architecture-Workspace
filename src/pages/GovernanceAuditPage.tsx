import { useMemo, useState } from 'react';
import { CheckCircle2, ShieldAlert, AlertTriangle } from 'lucide-react';
import { PageHeader } from '../components/shell/PageHeader';
import { ROLE_ORDER, ROLE_POLICIES } from '../security/rbac';
import { verifyAuditChain } from '../utils/security';
import type { AuditLogEntry } from '../types/platform';

interface GovernanceAuditPageProps {
  auditLog: AuditLogEntry[];
}

export function GovernanceAuditPage({ auditLog }: GovernanceAuditPageProps) {
  const [simulateTamper, setSimulateTamper] = useState(false);

  const displayedLog = useMemo(() => {
    if (!simulateTamper || auditLog.length < 3) return auditLog;
    return auditLog.map((e, idx) =>
      idx === 2 ? { ...e, detail: `${e.detail} [TAMPERED]` } : e
    );
  }, [auditLog, simulateTamper]);

  const verification = useMemo(() => verifyAuditChain(displayedLog), [displayedLog]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Governance, Security & Audit Logs"
        subtitle="9-role RBAC enforcement matrix, DPDP Act 2023 masking policies, and tamper-evident SHA-256 hash-chained Audit_Log."
        rightMeta={
          <button
            type="button"
            onClick={() => setSimulateTamper((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[12px] font-medium rounded-md border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0F172A] text-[#334155] dark:text-[#E2E8F0] hover:bg-[#F1F5F9] dark:hover:bg-[#1E293B] cursor-pointer"
          >
            <AlertTriangle className="w-3.5 h-3.5 text-[#B45309]" aria-hidden="true" />
            {simulateTamper ? 'Restore Genuine Chain' : 'Test Tamper Detection'}
          </button>
        }
      />

      {/* Chain Integrity Verification Banner */}
      <div
        className={`rounded-lg border p-4 flex flex-wrap items-center justify-between gap-3 ${
          verification.valid
            ? 'bg-[#F0FDFA] dark:bg-[#134E4A]/20 border-[#99F6E4] dark:border-[#0F766E]'
            : 'bg-[#FEF2F2] dark:bg-[#7F1D1D]/25 border-[#FECACA] dark:border-[#B91C1C]'
        }`}
      >
        <div className="flex items-start gap-2.5">
          {verification.valid ? (
            <CheckCircle2 className="w-5 h-5 text-[#0F766E] dark:text-[#5EEAD4] mt-0.5 shrink-0" aria-hidden="true" />
          ) : (
            <ShieldAlert className="w-5 h-5 text-[#B91C1C] dark:text-[#FCA5A5] mt-0.5 shrink-0" aria-hidden="true" />
          )}
          <div>
            <div className={`text-[14px] font-semibold ${verification.valid ? 'text-[#0F766E] dark:text-[#5EEAD4]' : 'text-[#B91C1C] dark:text-[#FCA5A5]'}`}>
              {verification.valid
                ? `Audit_Log SHA-256 Chain Intact (${verification.totalEntries} entries verified)`
                : `Integrity Breach Detected — ${verification.reason}`}
            </div>
            <div className="text-[12px] text-[#334155] dark:text-[#CBD5E1] mt-0.5">
              Every record binds <span className="font-mono">prevHash + canonical fields &rarr; recordHash</span> for CERT-In 180-day hot retention &amp; RBI IT Gov assurance.
            </div>
          </div>
        </div>
      </div>

      {/* SHA-256 Hash-Chained Audit Log Viewer */}
      <div className="bg-white dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#1E293B] rounded-lg overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#E2E8F0] dark:border-[#1E293B]">
          <h2 className="text-[15px] font-semibold text-[#0F172A] dark:text-white">
            Immutable Audit_Log Ledger
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-[12px]">
            <thead>
              <tr className="bg-[#F8FAFC] dark:bg-[#162032] border-b border-[#E2E8F0] dark:border-[#1E293B] text-[11px] font-semibold text-[#475569] dark:text-[#CBD5E1]">
                <th className="py-2.5 px-4"># / ID</th>
                <th className="py-2.5 px-3">Role / Actor</th>
                <th className="py-2.5 px-3">Action &amp; Outcome</th>
                <th className="py-2.5 px-3">Detail</th>
                <th className="py-2.5 px-4">prevHash / recordHash</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0] dark:divide-[#1E293B]">
              {[...displayedLog].reverse().map((e) => {
                const isBroken = verification.brokenAtIndex === e.index;
                return (
                  <tr
                    key={e.auditId}
                    className={
                      isBroken
                        ? 'bg-[#FEF2F2] dark:bg-[#7F1D1D]/25'
                        : 'hover:bg-[#F8FAFC] dark:hover:bg-[#162032]/50'
                    }
                  >
                    <td className="py-3 px-4 align-top font-mono whitespace-nowrap">
                      <div className="font-semibold text-[#0F172A] dark:text-white">#{e.index} · {e.auditId}</div>
                      <div className="text-[10.5px] text-[#64748B] dark:text-[#94A3B8]">{e.timestamp}</div>
                    </td>
                    <td className="py-3 px-3 align-top">
                      <div className="font-medium text-[#0F172A] dark:text-white">{e.actorRole}</div>
                      <div className="font-mono text-[10.5px] text-[#64748B] dark:text-[#94A3B8]">
                        {e.actorId} · {e.branchScope}
                      </div>
                    </td>
                    <td className="py-3 px-3 align-top font-mono">
                      <div className="text-[#1E3A5F] dark:text-[#60A5FA]">{e.action}</div>
                      <div
                        className={`text-[10.5px] font-semibold ${
                          e.outcome === 'DENIED'
                            ? 'text-[#B91C1C] dark:text-[#FCA5A5]'
                            : 'text-[#0F766E] dark:text-[#5EEAD4]'
                        }`}
                      >
                        {e.outcome}
                      </div>
                    </td>
                    <td className="py-3 px-3 align-top text-[#334155] dark:text-[#CBD5E1] max-w-[260px]">
                      {e.detail}
                    </td>
                    <td className="py-3 px-4 align-top font-mono text-[10.5px] text-[#64748B] dark:text-[#94A3B8] whitespace-nowrap">
                      <div>prev: {e.prevHash.slice(0, 14)}…</div>
                      <div className={isBroken ? 'text-[#B91C1C] font-semibold' : 'text-[#0F766E] dark:text-[#5EEAD4]'}>
                        curr: {e.recordHash.slice(0, 14)}…
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Full 9-Role RBAC Access Matrix */}
      <div className="bg-white dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#1E293B] rounded-lg overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#E2E8F0] dark:border-[#1E293B]">
          <h2 className="text-[15px] font-semibold text-[#0F172A] dark:text-white">
            Strict 9-Role RBAC Access Matrix
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-[12px]">
            <thead>
              <tr className="bg-[#F8FAFC] dark:bg-[#162032] border-b border-[#E2E8F0] dark:border-[#1E293B] text-[11px] font-semibold text-[#475569] dark:text-[#CBD5E1]">
                <th className="py-2.5 px-4">Role</th>
                <th className="py-2.5 px-3">PII Visibility</th>
                <th className="py-2.5 px-3">Mode</th>
                <th className="py-2.5 px-3">RLS Scope</th>
                <th className="py-2.5 px-4">Routes Allowed</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0] dark:divide-[#1E293B]">
              {ROLE_ORDER.map((r) => {
                const p = ROLE_POLICIES[r];
                return (
                  <tr key={r} className="hover:bg-[#F8FAFC] dark:hover:bg-[#162032]/50">
                    <td className="py-2.5 px-4 font-semibold text-[#0F172A] dark:text-white whitespace-nowrap">{r}</td>
                    <td className="py-2.5 px-3 font-mono text-[#334155] dark:text-[#CBD5E1]">{p.piiVisibility}</td>
                    <td className="py-2.5 px-3 font-mono text-[#64748B] dark:text-[#94A3B8]">{p.readOnly ? 'Read-Only' : 'Read/Write'}</td>
                    <td className="py-2.5 px-3 font-mono text-[#1E3A5F] dark:text-[#60A5FA]">
                      {p.assignedBranchId ? `Locked: ${p.assignedBranchId}` : 'All 500 Branches'}
                    </td>
                    <td className="py-2.5 px-4 font-mono text-[11px] text-[#475569] dark:text-[#94A3B8]">
                      {p.allowedRoutes.length} / 12 ({p.allowedRoutes.join(', ')})
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

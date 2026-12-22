import { useMemo, useState } from 'react';
import { ArrowRight, CheckCircle2, Download, FileJson, FileSpreadsheet, Lock, ShieldCheck } from 'lucide-react';
import { PageHeader } from '../components/shell/PageHeader';
import {
  REPORTING_PERIODS,
  formatPackageAsCsv,
  formatPackageAsJson,
  type RegApprovalStatus,
  type RegulatoryPackage,
} from '../data/enterpriseEngines';
import { assertMutationAllowed } from '../services/birapApi';
import type { RoleName } from '../types/platform';

interface RegulatoryPageProps {
  packages: RegulatoryPackage[];
  role: RoleName;
  onUpdateApproval: (pkgId: string, nextStatus: RegApprovalStatus) => void;
  onLogExport: (pkgId: string, format: 'CSV' | 'JSON', period: string) => void;
}

function triggerDownload(filename: string, content: string, mime: string) {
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

export function RegulatoryPage({
  packages,
  role,
  onUpdateApproval,
  onLogExport,
}: RegulatoryPageProps) {
  const [selectedPeriod, setSelectedPeriod] = useState<string>(REPORTING_PERIODS[0]);
  const [selectedPkgId, setSelectedPkgId] = useState<string>(packages[0]?.id ?? '');
  const [msg, setMsg] = useState<string | null>(null);

  const canExport = assertMutationAllowed(role, 'REGULATORY_EXPORT');
  const canApprove = assertMutationAllowed(role, 'REGULATORY_APPROVE');

  const activePkg = useMemo(
    () => packages.find((p) => p.id === selectedPkgId) ?? packages[0] ?? null,
    [packages, selectedPkgId]
  );

  const handleExport = (pkg: RegulatoryPackage, format: 'CSV' | 'JSON') => {
    if (!canExport.allowed) {
      setMsg(canExport.reason ?? 'Export blocked by RBAC.');
      return;
    }
    const content =
      format === 'CSV'
        ? formatPackageAsCsv(pkg, selectedPeriod)
        : formatPackageAsJson(pkg, selectedPeriod);
    const mime = format === 'CSV' ? 'text/csv;charset=utf-8' : 'application/json;charset=utf-8';
    const ext = format.toLowerCase();
    const safePeriod = selectedPeriod.replace(/[^a-zA-Z0-9_-]/g, '_');
    triggerDownload(`${pkg.code}_${pkg.version}_${safePeriod}.${ext}`, content, mime);
    onLogExport(pkg.id, format, selectedPeriod);
    setMsg(`Exported ${pkg.code} (${pkg.version}, ${selectedPeriod}) as ${format} and recorded in SHA-256 Audit_Log.`);
  };

  const handleApproval = (pkg: RegulatoryPackage, next: RegApprovalStatus) => {
    if (!canApprove.allowed) {
      setMsg(canApprove.reason ?? 'Maker-checker action blocked by RBAC.');
      return;
    }
    onUpdateApproval(pkg.id, next);
    setMsg(`Package ${pkg.code} (${pkg.version}) moved to ${next} under Maker-Checker control.`);
  };

  const statusTone = (status: RegApprovalStatus) => {
    if (status === 'FILED' || status === 'CHECKER_APPROVED') return 'text-[#0F766E] dark:text-[#5EEAD4]';
    if (status === 'MAKER_SUBMITTED') return 'text-[#B45309] dark:text-[#FBBF24]';
    return 'text-[#64748B] dark:text-[#94A3B8]';
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Regulatory Reporting & Lineage"
        subtitle="Validated statutory packages for RBI IT Governance (2023), PMLA (2002), DPDP Act (2023), and CERT-In (2022) with Maker-Checker workflow."
        rightMeta={
          <div className="flex flex-wrap items-center gap-2">
            <label htmlFor="reg-period" className="text-[11.5px] font-mono text-[#64748B] dark:text-[#94A3B8]">
              Period:
            </label>
            <select
              id="reg-period"
              value={selectedPeriod}
              onChange={(e) => setSelectedPeriod(e.target.value)}
              className="px-2.5 py-1.5 text-[12px] bg-white dark:bg-[#0F172A] border border-[#CBD5E1] dark:border-[#334155] rounded-md text-[#0F172A] dark:text-white"
            >
              {REPORTING_PERIODS.map((p) => (
                <option key={p} value={p}>{p}</option>
              ))}
            </select>
          </div>
        }
      />

      {msg && (
        <div className="px-4 py-2.5 rounded-md border border-[#CBD5E1] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#162032] text-[12.5px] text-[#0F172A] dark:text-[#F1F5F9]">
          {msg}
        </div>
      )}

      {/* Authorization Banner */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 rounded-lg border border-[#E2E8F0] dark:border-[#1E293B] bg-white dark:bg-[#0F172A] text-[12px]">
        <div className="flex items-center gap-2 font-mono">
          {canExport.allowed ? (
            <>
              <ShieldCheck className="w-4 h-4 text-[#0F766E] dark:text-[#5EEAD4]" aria-hidden="true" />
              <span className="text-[#0F172A] dark:text-white">
                CSV/JSON Export Authorized for <strong>{role}</strong>
              </span>
            </>
          ) : (
            <>
              <Lock className="w-4 h-4 text-[#B45309] dark:text-[#FBBF24]" aria-hidden="true" />
              <span className="text-[#92400E] dark:text-[#FDE68A]">
                CSV/JSON Export Disabled for <strong>{role}</strong> (Compliance / Admin / Finance / Auditor only)
              </span>
            </>
          )}
        </div>
        <span className="font-mono text-[#64748B] dark:text-[#94A3B8]">
          Module 08 · Snapshot Period: {selectedPeriod}
        </span>
      </div>

      {/* Packages Table */}
      <div className="bg-white dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#1E293B] rounded-lg overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#E2E8F0] dark:border-[#1E293B]">
          <h2 className="text-[14.5px] font-semibold text-[#0F172A] dark:text-white">
            Statutory Reporting Packages (Click row for Lineage &amp; Maker-Checker Actions)
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-[12px]">
            <thead>
              <tr className="bg-[#F8FAFC] dark:bg-[#162032] border-b border-[#E2E8F0] dark:border-[#1E293B] text-[11px] font-semibold text-[#475569] dark:text-[#CBD5E1]">
                <th className="py-2.5 px-4">Framework / Code</th>
                <th className="py-2.5 px-3">Version</th>
                <th className="py-2.5 px-3 text-right">Records</th>
                <th className="py-2.5 px-3 text-right">DQ Pass</th>
                <th className="py-2.5 px-3">Maker-Checker Status</th>
                <th className="py-2.5 px-4 text-right">Authorized Export</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0] dark:divide-[#1E293B]">
              {packages.map((pkg) => {
                const isSelected = activePkg?.id === pkg.id;
                return (
                  <tr
                    key={pkg.id}
                    onClick={() => setSelectedPkgId(pkg.id)}
                    className={`cursor-pointer ${
                      isSelected
                        ? 'bg-[#1E3A5F]/[0.07] dark:bg-[#2563EB]/15'
                        : 'hover:bg-[#F8FAFC] dark:hover:bg-[#162032]/50'
                    }`}
                  >
                    <td className="py-3 px-4 align-top">
                      <div className="font-semibold text-[#0F172A] dark:text-white">{pkg.framework}</div>
                      <div className="font-mono text-[11px] text-[#1E3A5F] dark:text-[#60A5FA]">
                        {pkg.code} · {pkg.authority}
                      </div>
                    </td>
                    <td className="py-3 px-3 align-top font-mono text-[#334155] dark:text-[#CBD5E1]">
                      {pkg.version}
                    </td>
                    <td className="py-3 px-3 align-top text-right font-mono tabular-nums text-[#0F172A] dark:text-white">
                      {pkg.recordCount.toLocaleString('en-IN')}
                    </td>
                    <td className="py-3 px-3 align-top text-right font-mono tabular-nums text-[#0F766E] dark:text-[#5EEAD4]">
                      {pkg.validationPassPct.toFixed(2)}%
                    </td>
                    <td className="py-3 px-3 align-top">
                      <div className={`font-mono font-semibold text-[11px] ${statusTone(pkg.approvalStatus)}`}>
                        {pkg.approvalStatus}
                      </div>
                      <div className="font-mono text-[10.5px] text-[#64748B] dark:text-[#94A3B8]">
                        Maker: {pkg.makerId} {pkg.checkerId ? `· Checker: ${pkg.checkerId}` : ''}
                      </div>
                    </td>
                    <td className="py-3 px-4 align-top text-right whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={!canExport.allowed}
                          onClick={() => handleExport(pkg, 'CSV')}
                          className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded border border-[#CBD5E1] dark:border-[#334155] text-[#0F172A] dark:text-[#E2E8F0] hover:bg-[#F1F5F9] dark:hover:bg-[#1E293B] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                          title={canExport.allowed ? 'Download CSV snapshot' : canExport.reason}
                        >
                          <FileSpreadsheet className="w-3 h-3" aria-hidden="true" />
                          CSV
                        </button>
                        <button
                          type="button"
                          disabled={!canExport.allowed}
                          onClick={() => handleExport(pkg, 'JSON')}
                          className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded border border-[#CBD5E1] dark:border-[#334155] text-[#0F172A] dark:text-[#E2E8F0] hover:bg-[#F1F5F9] dark:hover:bg-[#1E293B] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                          title={canExport.allowed ? 'Download JSON package' : canExport.reason}
                        >
                          <FileJson className="w-3 h-3" aria-hidden="true" />
                          JSON
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Active Package Details: Maker-Checker + OpenLineage Trace */}
      {activePkg && (
        <div className="bg-white dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#1E293B] rounded-lg p-5 space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4 pb-3 border-b border-[#E2E8F0] dark:border-[#1E293B]">
            <div className="space-y-1">
              <div className="font-mono text-[11.5px] text-[#64748B] dark:text-[#94A3B8]">
                {activePkg.id} · SHA-256: {activePkg.checksumSha256.slice(0, 18)}… · SLA: {activePkg.dueSla}
              </div>
              <h3 className="text-[16px] font-semibold text-[#0F172A] dark:text-white">
                {activePkg.title} ({activePkg.version})
              </h3>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                disabled={!canApprove.allowed || activePkg.approvalStatus !== 'DRAFT'}
                onClick={() => handleApproval(activePkg, 'MAKER_SUBMITTED')}
                className="px-3 py-1.5 text-[12px] font-medium rounded-md border border-[#CBD5E1] dark:border-[#334155] text-[#0F172A] dark:text-[#E2E8F0] hover:bg-[#F1F5F9] dark:hover:bg-[#1E293B] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                title={canApprove.allowed ? 'Submit draft as Maker' : canApprove.reason}
              >
                Submit (Maker)
              </button>
              <button
                type="button"
                disabled={!canApprove.allowed || activePkg.approvalStatus !== 'MAKER_SUBMITTED'}
                onClick={() => handleApproval(activePkg, 'CHECKER_APPROVED')}
                className="inline-flex items-center gap-1 px-3 py-1.5 text-[12px] font-medium rounded-md bg-[#1E3A5F] text-white hover:bg-[#152C49] dark:bg-[#2563EB] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                title={canApprove.allowed ? 'Approve submission as Checker' : canApprove.reason}
              >
                <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                Approve (Checker)
              </button>
              <button
                type="button"
                disabled={!canApprove.allowed || activePkg.approvalStatus !== 'CHECKER_APPROVED'}
                onClick={() => handleApproval(activePkg, 'FILED')}
                className="inline-flex items-center gap-1 px-3 py-1.5 text-[12px] font-medium rounded-md bg-[#0F766E] text-white hover:bg-[#0D625C] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                title={canApprove.allowed ? 'Mark package filed with authority' : canApprove.reason}
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                Mark Filed
              </button>
            </div>
          </div>

          {/* OpenLineage Trace */}
          <div className="space-y-2">
            <div className="text-[12.5px] font-semibold text-[#0F172A] dark:text-white">
              End-to-End OpenLineage Trace
            </div>
            <div className="flex flex-wrap items-center gap-2 text-[11.5px] font-mono">
              <span className="px-2.5 py-1.5 rounded bg-[#F1F5F9] dark:bg-[#162032] text-[#334155] dark:text-[#CBD5E1]">
                {activePkg.lineage.source}
              </span>
              <ArrowRight className="w-3.5 h-3.5 text-[#94A3B8]" aria-hidden="true" />
              <span className="px-2.5 py-1.5 rounded border border-[#D97706]/50 text-[#92400E] dark:text-[#FBBF24]">
                {activePkg.lineage.bronze}
              </span>
              <ArrowRight className="w-3.5 h-3.5 text-[#94A3B8]" aria-hidden="true" />
              <span className="px-2.5 py-1.5 rounded border border-[#475569]/50 text-[#0F172A] dark:text-[#E2E8F0]">
                {activePkg.lineage.silver}
              </span>
              <ArrowRight className="w-3.5 h-3.5 text-[#94A3B8]" aria-hidden="true" />
              <span className="px-2.5 py-1.5 rounded border border-[#0F766E]/60 text-[#0F766E] dark:text-[#5EEAD4] font-semibold">
                {activePkg.lineage.gold}
              </span>
            </div>
          </div>

          {/* Sample Payload Preview */}
          <div className="space-y-1.5">
            <div className="text-[12px] font-semibold text-[#334155] dark:text-[#CBD5E1]">
              Validated Package Preview ({selectedPeriod})
            </div>
            <div className="overflow-x-auto border border-[#E2E8F0] dark:border-[#1E293B] rounded-md">
              <table className="w-full text-left border-collapse text-[11.5px] font-mono">
                <thead>
                  <tr className="bg-[#F8FAFC] dark:bg-[#162032] border-b border-[#E2E8F0] dark:border-[#1E293B] text-[#475569] dark:text-[#CBD5E1]">
                    {activePkg.sampleRows[0] &&
                      Object.keys(activePkg.sampleRows[0]).map((col) => (
                        <th key={col} className="py-2 px-3">{col}</th>
                      ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0] dark:divide-[#1E293B]">
                  {activePkg.sampleRows.map((row, idx) => (
                    <tr key={idx}>
                      {Object.values(row).map((val, cIdx) => (
                        <td key={cIdx} className="py-2 px-3 text-[#0F172A] dark:text-[#E2E8F0]">
                          {String(val)}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

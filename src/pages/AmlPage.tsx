import { useMemo, useState } from 'react';
import { FilePlus2, Lock, Network, ShieldCheck } from 'lucide-react';
import { PageHeader } from '../components/shell/PageHeader';
import { buildAmlNetworkGraph } from '../data/intelligenceEngines';
import { assertMutationAllowed } from '../services/birapApi';
import { formatInr } from '../utils/security';
import type { AuditLogEntry, RoleName, SynthAmlCase } from '../types/platform';

export interface AmlEvidenceItem {
  id: string;
  ref: string;
  category: string;
  actor: string;
  timestamp: string;
}

interface AmlPageProps {
  cases: SynthAmlCase[];
  role: RoleName;
  auditLog?: AuditLogEntry[];
  evidenceMap?: Record<string, AmlEvidenceItem[]>;
  onUpdateStatus: (caseId: string, status: SynthAmlCase['caseStatus']) => void;
  onAttachEvidence?: (caseId: string, ref: string, category: string) => void;
}

const SUSPICIOUS_CATEGORIES = [
  'Structuring / Smurfing',
  'Circular Fund Movement',
  'Cross-Border Anomaly',
  'Dormant Reactivation',
  'Linked Mule Network',
];

function inferTypologyBadge(scenarioName: string): string {
  const s = scenarioName.toLowerCase();
  if (s.includes('circular')) return 'Circular Movement';
  if (s.includes('dormant') || s.includes('layer')) return 'Cross-Border / Layering';
  if (s.includes('structur')) return 'Structuring';
  return 'Linked Accounts';
}

export function AmlPage({
  cases,
  role,
  auditLog = [],
  evidenceMap = {},
  onUpdateStatus,
  onAttachEvidence,
}: AmlPageProps) {
  const [filingFilter, setFilingFilter] = useState<'ALL' | 'STR' | 'CTR' | 'NTR'>('ALL');
  const [selectedCaseId, setSelectedCaseId] = useState<string>(cases[0]?.caseId ?? '');
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [evidenceRef, setEvidenceRef] = useState<string>('');
  const [category, setCategory] = useState<string>(SUSPICIOUS_CATEGORIES[0]);
  const [msg, setMsg] = useState<string | null>(null);

  const canUpdate = assertMutationAllowed(role, 'UPDATE_AML');

  const visible = useMemo(
    () => (filingFilter === 'ALL' ? cases : cases.filter((c) => c.filingType === filingFilter)),
    [cases, filingFilter]
  );

  const activeCase = visible.find((c) => c.caseId === selectedCaseId) ?? visible[0] ?? null;
  const networkGraph = useMemo(
    () => (activeCase ? buildAmlNetworkGraph(activeCase.caseId) : null),
    [activeCase]
  );

  const selectedNode = useMemo(() => {
    if (!networkGraph) return null;
    if (selectedNodeId) {
      const match = networkGraph.nodes.find((n) => n.id === selectedNodeId);
      if (match) return match;
    }
    return networkGraph.nodes[0] ?? null;
  }, [networkGraph, selectedNodeId]);

  const caseAuditEntries = useMemo(() => {
    if (!activeCase) return [];
    return auditLog
      .filter((e) => e.resourceId === activeCase.caseId || (e.resourceType === 'AML_Case' && e.detail.includes(activeCase.caseId)))
      .slice()
      .reverse();
  }, [auditLog, activeCase]);

  const activeEvidence = activeCase ? evidenceMap[activeCase.caseId] ?? [] : [];

  const handleTransition = (caseId: string, status: SynthAmlCase['caseStatus']) => {
    if (!canUpdate.allowed) {
      setMsg(canUpdate.reason ?? 'Blocked by RBAC.');
      return;
    }
    onUpdateStatus(caseId, status);
    setMsg(`Case ${caseId} transitioned to ${status} and recorded in SHA-256 Audit_Log.`);
  };

  const handleAddEvidence = () => {
    if (!activeCase) return;
    if (!canUpdate.allowed) {
      setMsg(canUpdate.reason ?? 'Blocked by RBAC.');
      return;
    }
    const cleanRef = evidenceRef.trim();
    if (!cleanRef) {
      setMsg('Enter an evidence reference ID (e.g., SWIFT-MT103-9918 or CTR-BATCH-42) before attaching.');
      return;
    }
    if (onAttachEvidence) {
      onAttachEvidence(activeCase.caseId, cleanRef, category);
    }
    setEvidenceRef('');
    setMsg(`Attached evidence "${cleanRef}" (${category}) to ${activeCase.caseId} and sealed in Audit_Log.`);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="AML Analytics & Case Management"
        subtitle="PMLA 2002 structuring, circular fund movements, cross-border anomalies, and linked-account network graphs."
        rightMeta={
          <span className="text-[12px] font-mono text-[#64748B] dark:text-[#94A3B8]">
            Module 05 · {visible.length} cases · 10-yr retention
          </span>
        }
      />

      {msg && (
        <div className="px-4 py-2.5 rounded-md border border-[#CBD5E1] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#162032] text-[12.5px] text-[#0F172A] dark:text-[#F1F5F9]">
          {msg}
        </div>
      )}

      {/* Filing Type Filter Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          className="inline-flex items-center gap-1 p-1 bg-[#E2E8F0]/70 dark:bg-[#162032] rounded-lg"
          role="tablist"
          aria-label="Filter AML cases by filing type"
        >
          {(['ALL', 'STR', 'CTR', 'NTR'] as const).map((f) => (
            <button
              key={f}
              type="button"
              role="tab"
              aria-selected={filingFilter === f}
              onClick={() => setFilingFilter(f)}
              className={`px-3 py-1.5 text-[12px] font-medium rounded-md cursor-pointer ${
                filingFilter === f
                  ? 'bg-white dark:bg-[#0F172A] text-[#0F172A] dark:text-white shadow-sm'
                  : 'text-[#475569] dark:text-[#94A3B8]'
              }`}
            >
              {f}
            </button>
          ))}
        </div>

        <span className="inline-flex items-center gap-1.5 text-[12px] font-mono text-[#64748B] dark:text-[#94A3B8]">
          {canUpdate.allowed ? (
            <>
              <ShieldCheck className="w-3.5 h-3.5 text-[#0F766E] dark:text-[#5EEAD4]" aria-hidden="true" />
              Compliance Officer Write Scope Active
            </>
          ) : (
            <>
              <Lock className="w-3.5 h-3.5 text-[#B45309] dark:text-[#FBBF24]" aria-hidden="true" />
              Read-Only View (Compliance Officer required for edits)
            </>
          )}
        </span>
      </div>

      {/* Main Split Layout: Cases Queue + Network Graph & Compliance Workbench */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        <div className="xl:col-span-5 space-y-3">
          {visible.map((c) => {
            const isSelected = activeCase?.caseId === c.caseId;
            return (
              <button
                key={c.caseId}
                type="button"
                onClick={() => {
                  setSelectedCaseId(c.caseId);
                  setSelectedNodeId(null);
                }}
                className={`w-full text-left bg-white dark:bg-[#0F172A] border rounded-lg p-4 transition-colors cursor-pointer ${
                  isSelected
                    ? 'border-[#1E3A5F] dark:border-[#3B82F6] ring-1 ring-[#1E3A5F]/20 dark:ring-[#3B82F6]/30'
                    : 'border-[#E2E8F0] dark:border-[#1E293B] hover:border-[#CBD5E1] dark:hover:border-[#334155]'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[11.5px]">
                  <span className="font-semibold text-[#1E3A5F] dark:text-[#60A5FA]">{c.caseId}</span>
                  <span
                    className={`font-semibold ${
                      c.severity === 'CRITICAL'
                        ? 'text-[#B91C1C] dark:text-[#FCA5A5]'
                        : c.severity === 'HIGH'
                        ? 'text-[#B45309] dark:text-[#FBBF24]'
                        : 'text-[#0F766E] dark:text-[#5EEAD4]'
                    }`}
                  >
                    {c.filingType} · {c.severity}
                  </span>
                </div>
                <div className="text-[14px] font-semibold text-[#0F172A] dark:text-white mt-1">
                  {c.scenarioName}
                </div>
                <div className="flex flex-wrap items-center gap-2 mt-2 text-[11px] font-mono text-[#64748B] dark:text-[#94A3B8]">
                  <span className="px-2 py-0.5 rounded bg-[#F1F5F9] dark:bg-[#162032] text-[#334155] dark:text-[#CBD5E1]">
                    {inferTypologyBadge(c.scenarioName)}
                  </span>
                  <span>{formatInr(c.aggregateAmountInr, true)}</span>
                  <span className="ml-auto font-semibold text-[#0F766E] dark:text-[#5EEAD4]">{c.caseStatus}</span>
                </div>
              </button>
            );
          })}
          {visible.length === 0 && (
            <div className="bg-white dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#1E293B] rounded-lg p-6 text-center text-[13px] text-[#64748B] dark:text-[#94A3B8]">
              No AML cases match the selected filing filter and branch scope.
            </div>
          )}
        </div>

        {activeCase && networkGraph && (
          <div className="xl:col-span-7 space-y-5">
            {/* Interactive SVG Network Link Graph */}
            <div className="bg-white dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#1E293B] rounded-lg p-5">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <div>
                  <h2 className="text-[15px] font-semibold text-[#0F172A] dark:text-white flex items-center gap-2">
                    <Network className="w-4 h-4 text-[#1E3A5F] dark:text-[#60A5FA]" aria-hidden="true" />
                    Network Link Graph — {activeCase.caseId}
                  </h2>
                  <p className="text-[12px] text-[#64748B] dark:text-[#94A3B8]">
                    {networkGraph.typology} · Click any account node to inspect flow volume.
                  </p>
                </div>
                <span className="text-[11px] font-mono text-[#64748B] dark:text-[#94A3B8]">
                  Dashed red = Circular flow
                </span>
              </div>

              <div className="w-full overflow-x-auto bg-[#F8FAFC] dark:bg-[#020617] border border-[#E2E8F0] dark:border-[#1E293B] rounded-md p-2">
                <svg
                  viewBox="0 0 680 300"
                  className="w-full h-auto min-w-[540px]"
                  role="img"
                  aria-label={`AML account link graph for ${activeCase.caseId}`}
                >
                  <defs>
                    <marker id="aml-arrow-std" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
                      <path d="M0,0 L8,4 L0,8 Z" fill="#64748B" />
                    </marker>
                    <marker id="aml-arrow-circ" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
                      <path d="M0,0 L8,4 L0,8 Z" fill="#DC2626" />
                    </marker>
                  </defs>

                  {networkGraph.edges.map((edge, idx) => {
                    const src = networkGraph.nodes.find((n) => n.id === edge.from);
                    const dst = networkGraph.nodes.find((n) => n.id === edge.to);
                    if (!src || !dst) return null;
                    const dx = dst.x - src.x;
                    const dy = dst.y - src.y;
                    const len = Math.hypot(dx, dy) || 1;
                    const padStart = 28;
                    const padEnd = 30;
                    const x1 = src.x + (dx / len) * padStart;
                    const y1 = src.y + (dy / len) * padStart;
                    const x2 = dst.x - (dx / len) * padEnd;
                    const y2 = dst.y - (dy / len) * padEnd;
                    const mx = (x1 + x2) / 2;
                    const my = (y1 + y2) / 2;
                    const nx = (-dy / len) * 14;
                    const ny = (dx / len) * 14;
                    return (
                      <g key={`${edge.from}-${edge.to}-${idx}`}>
                        <line
                          x1={x1}
                          y1={y1}
                          x2={x2}
                          y2={y2}
                          stroke={edge.circular ? '#DC2626' : '#64748B'}
                          strokeWidth={edge.circular ? 2.2 : 1.7}
                          strokeDasharray={edge.circular ? '6 4' : undefined}
                          markerEnd={edge.circular ? 'url(#aml-arrow-circ)' : 'url(#aml-arrow-std)'}
                        />
                        <text
                          x={mx + nx}
                          y={my + ny}
                          textAnchor="middle"
                          fontSize="10"
                          fontFamily="monospace"
                          className="fill-[#334155] dark:fill-[#CBD5E1]"
                        >
                          {edge.rail} {formatInr(edge.amountInr, true)}
                        </text>
                      </g>
                    );
                  })}

                  {networkGraph.nodes.map((node) => {
                    const isActive = selectedNode?.id === node.id;
                    const ringColor =
                      node.riskLevel === 'HIGH'
                        ? '#DC2626'
                        : node.riskLevel === 'MEDIUM'
                        ? '#D97706'
                        : '#0F766E';
                    return (
                      <g
                        key={node.id}
                        transform={`translate(${node.x},${node.y})`}
                        onClick={() => setSelectedNodeId(node.id)}
                        className="cursor-pointer"
                      >
                        <circle
                          r={isActive ? 26 : 22}
                          fill={node.role === 'SUBJECT' ? '#1E3A5F' : '#FFFFFF'}
                          stroke={ringColor}
                          strokeWidth={isActive ? 3.5 : 2.2}
                          className={node.role === 'SUBJECT' ? 'dark:fill-[#2563EB]' : 'dark:fill-[#0F172A]'}
                        />
                        <text
                          y="4"
                          textAnchor="middle"
                          fontSize="10"
                          fontWeight="700"
                          fontFamily="monospace"
                          className={node.role === 'SUBJECT' ? 'fill-white' : 'fill-[#0F172A] dark:fill-white'}
                        >
                          {node.id}
                        </text>
                        <text
                          y="38"
                          textAnchor="middle"
                          fontSize="10"
                          fontWeight="600"
                          className="fill-[#0F172A] dark:fill-[#E2E8F0]"
                        >
                          {node.label}
                        </text>
                      </g>
                    );
                  })}
                </svg>
              </div>

              {selectedNode && (
                <div className="mt-3 px-3 py-2 rounded-md bg-[#F8FAFC] dark:bg-[#162032] border border-[#E2E8F0] dark:border-[#1E293B] flex flex-wrap items-center justify-between gap-2 text-[12px] font-mono">
                  <span className="text-[#0F172A] dark:text-white font-semibold">
                    Node {selectedNode.id}: {selectedNode.label}
                  </span>
                  <span className="text-[#64748B] dark:text-[#94A3B8]">
                    Role: {selectedNode.role} · Risk: {selectedNode.riskLevel} · Flow: {formatInr(selectedNode.volumeInr)}
                  </span>
                </div>
              )}
            </div>

            {/* Compliance Officer Case Workbench */}
            <div className="bg-white dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#1E293B] rounded-lg p-5 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-[#E2E8F0] dark:border-[#1E293B]">
                <div className="space-y-1">
                  <div className="text-[11.5px] font-mono text-[#64748B] dark:text-[#94A3B8]">
                    {activeCase.scenarioCode} · Customer {activeCase.customerId} · {activeCase.branchId}
                  </div>
                  <h3 className="text-[15.5px] font-semibold text-[#0F172A] dark:text-white">
                    Compliance Officer Workbench
                  </h3>
                  <p className="text-[12.5px] text-[#475569] dark:text-[#94A3B8]">{activeCase.narrativeSummary}</p>
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={!canUpdate.allowed || activeCase.caseStatus === 'INVESTIGATING'}
                    onClick={() => handleTransition(activeCase.caseId, 'INVESTIGATING')}
                    className="px-2.5 py-1.5 text-[11.5px] font-medium rounded-md border border-[#CBD5E1] dark:border-[#334155] text-[#0F172A] dark:text-[#E2E8F0] hover:bg-[#F1F5F9] dark:hover:bg-[#1E293B] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                  >
                    Investigate
                  </button>
                  <button
                    type="button"
                    disabled={!canUpdate.allowed || activeCase.caseStatus === 'FIU_READY' || activeCase.caseStatus === 'FILED'}
                    onClick={() => handleTransition(activeCase.caseId, 'FIU_READY')}
                    className="px-2.5 py-1.5 text-[11.5px] font-medium rounded-md bg-[#1E3A5F] text-white hover:bg-[#152C49] dark:bg-[#2563EB] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                  >
                    Mark FIU Ready
                  </button>
                  <button
                    type="button"
                    disabled={!canUpdate.allowed || activeCase.caseStatus === 'FILED'}
                    onClick={() => handleTransition(activeCase.caseId, 'FILED')}
                    className="px-2.5 py-1.5 text-[11.5px] font-medium rounded-md border border-[#0F766E] text-[#0F766E] dark:border-[#5EEAD4] dark:text-[#5EEAD4] hover:bg-[#F0FDFA] dark:hover:bg-[#042F2E]/40 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                  >
                    Mark Filed
                  </button>
                </div>
              </div>

              {/* Evidence Attachment */}
              <div className="space-y-2.5">
                <div className="text-[12.5px] font-semibold text-[#0F172A] dark:text-white">
                  Suspicious Activity Categorization & Evidence Attachment
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                  <select
                    aria-label="Suspicious activity category"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    disabled={!canUpdate.allowed}
                    className="sm:col-span-5 px-2.5 py-2 text-[12px] bg-white dark:bg-[#020617] border border-[#CBD5E1] dark:border-[#334155] rounded-md text-[#0F172A] dark:text-white disabled:opacity-50"
                  >
                    {SUSPICIOUS_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                  </select>
                  <input
                    type="text"
                    aria-label="Evidence reference ID"
                    value={evidenceRef}
                    onChange={(e) => setEvidenceRef(e.target.value)}
                    disabled={!canUpdate.allowed}
                    placeholder="Evidence ref (e.g., SWIFT-MT103-9918)"
                    className="sm:col-span-5 px-3 py-2 text-[12px] bg-white dark:bg-[#020617] border border-[#CBD5E1] dark:border-[#334155] rounded-md text-[#0F172A] dark:text-white disabled:opacity-50"
                  />
                  <button
                    type="button"
                    disabled={!canUpdate.allowed}
                    onClick={handleAddEvidence}
                    className="sm:col-span-2 inline-flex items-center justify-center gap-1 px-3 py-2 text-[12px] font-medium rounded-md bg-[#0F766E] text-white hover:bg-[#0D625C] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                  >
                    <FilePlus2 className="w-3.5 h-3.5" aria-hidden="true" />
                    Attach
                  </button>
                </div>

                {activeEvidence.length > 0 && (
                  <ul className="divide-y divide-[#E2E8F0] dark:divide-[#1E293B] border border-[#E2E8F0] dark:border-[#1E293B] rounded-md">
                    {activeEvidence.map((ev) => (
                      <li key={ev.id} className="px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-[12px]">
                        <span className="font-mono font-medium text-[#1E3A5F] dark:text-[#60A5FA]">{ev.ref}</span>
                        <span className="text-[#475569] dark:text-[#CBD5E1]">{ev.category}</span>
                        <span className="font-mono text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                          {ev.actor} · {ev.timestamp.slice(0, 19).replace('T', ' ')}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {/* Tamper-Proof Read-Only Case Audit Trail */}
              <div className="pt-3 border-t border-[#E2E8F0] dark:border-[#1E293B] space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[12.5px] font-semibold text-[#0F172A] dark:text-white">
                    Tamper-Proof Case Audit Trail (Read-Only)
                  </span>
                  <span className="text-[11px] font-mono text-[#64748B] dark:text-[#94A3B8]">
                    SHA-256 hash-chained
                  </span>
                </div>
                {caseAuditEntries.length === 0 ? (
                  <p className="text-[12px] text-[#64748B] dark:text-[#94A3B8] italic">
                    No case mutations recorded yet in this session. Attach evidence or transition status to seal an entry.
                  </p>
                ) : (
                  <div className="space-y-1.5 max-h-[160px] overflow-y-auto">
                    {caseAuditEntries.map((entry) => (
                      <div
                        key={entry.auditId}
                        className="px-3 py-2 rounded bg-[#F8FAFC] dark:bg-[#162032] border border-[#E2E8F0] dark:border-[#1E293B] text-[11.5px] font-mono"
                      >
                        <div className="flex flex-wrap justify-between gap-2 text-[#0F172A] dark:text-white">
                          <span className="font-semibold">{entry.action}</span>
                          <span className="text-[#0F766E] dark:text-[#5EEAD4]">
                            hash:{entry.recordHash.slice(0, 12)}…
                          </span>
                        </div>
                        <div className="text-[#475569] dark:text-[#CBD5E1] mt-0.5">{entry.detail}</div>
                        <div className="text-[10.5px] text-[#64748B] dark:text-[#94A3B8] mt-0.5">
                          {entry.actorId} ({entry.actorRole}) · {entry.timestamp.slice(0, 19).replace('T', ' ')}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

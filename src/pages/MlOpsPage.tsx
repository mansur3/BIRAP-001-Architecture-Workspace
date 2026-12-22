import { useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { RotateCcw, ShieldCheck } from 'lucide-react';
import { PageHeader } from '../components/shell/PageHeader';
import { MLOPS_EXTENDED_META } from '../data/enterpriseEngines';
import { assertMutationAllowed } from '../services/birapApi';
import type { RoleName, SynthModel } from '../types/platform';

interface MlOpsPageProps {
  models: SynthModel[];
  role: RoleName;
  darkMode: boolean;
  onPromoteModel: (modelId: string) => void;
  onRollbackModel?: (modelId: string, targetVersion: string, restoredPsi: number) => void;
}

export function MlOpsPage({
  models,
  role,
  darkMode,
  onPromoteModel,
  onRollbackModel,
}: MlOpsPageProps) {
  const [msg, setMsg] = useState<string | null>(null);
  const [rolledBackIds, setRolledBackIds] = useState<Record<string, boolean>>({});
  const canPromote = assertMutationAllowed(role, 'PROMOTE_MODEL');

  const handlePromote = (m: SynthModel) => {
    if (!canPromote.allowed) {
      setMsg(canPromote.reason ?? 'Blocked by RBAC.');
      return;
    }
    if (m.driftStatus === 'ALERT') {
      setMsg(`Promotion blocked for ${m.modelId}: PSI drift (${m.psiDrift}) exceeds 0.20 MRM threshold.`);
      return;
    }
    onPromoteModel(m.modelId);
    setMsg(`Model ${m.modelId} (${m.modelName}) promoted to PRODUCTION and logged to Audit_Log.`);
  };

  const handleRollback = (m: SynthModel) => {
    if (!canPromote.allowed) {
      setMsg(canPromote.reason ?? 'Blocked by RBAC.');
      return;
    }
    const meta = MLOPS_EXTENDED_META[m.modelId];
    if (!meta) return;
    if (onRollbackModel) {
      onRollbackModel(m.modelId, meta.rollbackVersion, meta.rollbackPsi);
    }
    setRolledBackIds((prev) => ({ ...prev, [m.modelId]: true }));
    setMsg(
      `TC-012 Safe Rollback executed: ${m.modelId} reverted to approved v${meta.rollbackVersion} (PSI ${meta.rollbackPsi.toFixed(3)}, NOMINAL) and recorded in Audit_Log.`
    );
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="AI/ML Ops & Model Registry (ML-001 to ML-005)"
        subtitle="MLflow lifecycle registry with dataset lineage, PR-AUC/ROC-AUC/FPR/Silhouette metrics, PSI drift monitor, fairness checks, and TC-012 safe rollback."
        rightMeta={
          <span className="text-[12px] font-mono text-[#64748B] dark:text-[#94A3B8]">
            Module 11 · MLflow Registry
          </span>
        }
      />

      {msg && (
        <div className="px-4 py-2.5 rounded-md border border-[#CBD5E1] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#162032] text-[12.5px] text-[#0F172A] dark:text-[#F1F5F9]">
          {msg}
        </div>
      )}

      {/* PSI Drift Chart */}
      <div className="bg-white dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#1E293B] rounded-lg p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div>
            <h2 className="text-[15px] font-semibold text-[#0F172A] dark:text-white">
              Population Stability Index (PSI) Drift Monitor
            </h2>
            <p className="text-[12px] text-[#64748B] dark:text-[#94A3B8]">
              Watch threshold: 0.10 · Retrain / promotion-block threshold: 0.20 (use Safe Rollback TC-012 to restore stable prior version).
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 text-[11.5px] font-mono text-[#0F766E] dark:text-[#5EEAD4]">
            <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
            Fairness &amp; Bias Gate Active
          </span>
        </div>
        <div className="h-[220px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={models} margin={{ top: 10, right: 16, left: -12, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={darkMode ? '#1E293B' : '#E2E8F0'} vertical={false} />
              <XAxis dataKey="modelId" stroke={darkMode ? '#64748B' : '#94A3B8'} fontSize={11} tickLine={false} axisLine={false} />
              <YAxis domain={[0, 0.26]} stroke={darkMode ? '#64748B' : '#94A3B8'} fontSize={11} tickLine={false} axisLine={false} />
              <Tooltip
                contentStyle={{
                  backgroundColor: darkMode ? '#0F172A' : '#FFFFFF',
                  borderColor: darkMode ? '#334155' : '#CBD5E1',
                  color: darkMode ? '#F8FAFC' : '#0F172A',
                  fontSize: '12px',
                }}
              />
              <ReferenceLine y={0.1} stroke="#D97706" strokeDasharray="4 3" label={{ value: 'Watch 0.10', fill: '#D97706', fontSize: 10, position: 'insideTopRight' }} />
              <ReferenceLine y={0.2} stroke="#B91C1C" strokeDasharray="4 3" label={{ value: 'Alert 0.20', fill: '#B91C1C', fontSize: 10, position: 'insideTopRight' }} />
              <Bar dataKey="psiDrift" name="PSI Drift" radius={[4, 4, 0, 0]}>
                {models.map((m) => (
                  <Cell
                    key={m.modelId}
                    fill={
                      m.driftStatus === 'ALERT'
                        ? '#B91C1C'
                        : m.driftStatus === 'WATCH'
                        ? '#D97706'
                        : '#0F766E'
                    }
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Model Registry Inventory Table */}
      <div className="bg-white dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#1E293B] rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-[11.5px]">
            <thead>
              <tr className="bg-[#F8FAFC] dark:bg-[#162032] border-b border-[#E2E8F0] dark:border-[#1E293B] text-[10.5px] font-semibold text-[#475569] dark:text-[#CBD5E1]">
                <th className="py-2.5 px-4">Model / Dataset Lineage</th>
                <th className="py-2.5 px-2.5">Stage</th>
                <th className="py-2.5 px-2.5 text-right">PR-AUC</th>
                <th className="py-2.5 px-2.5 text-right">ROC-AUC</th>
                <th className="py-2.5 px-2.5 text-right">Prec / Rec / FPR</th>
                <th className="py-2.5 px-2.5 text-right">Silhouette</th>
                <th className="py-2.5 px-2.5 text-right">PSI Drift</th>
                <th className="py-2.5 px-2.5">Fairness</th>
                <th className="py-2.5 px-4 text-right">Promote / Rollback</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0] dark:divide-[#1E293B]">
              {models.map((m) => {
                const meta = MLOPS_EXTENDED_META[m.modelId];
                const isRolledBack = Boolean(rolledBackIds[m.modelId]);
                return (
                  <tr key={m.modelId} className="hover:bg-[#F8FAFC] dark:hover:bg-[#162032]/50">
                    <td className="py-3 px-4 align-top">
                      <div className="font-mono font-semibold text-[#0F172A] dark:text-white">
                        {m.modelId} · v{m.version}
                        {isRolledBack && (
                          <span className="ml-1.5 text-[10px] font-normal text-[#0F766E] dark:text-[#5EEAD4]">
                            (Rolled Back)
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-[#334155] dark:text-[#CBD5E1]">{m.modelName}</div>
                      {meta && (
                        <div className="font-mono text-[10px] text-[#64748B] dark:text-[#94A3B8] mt-0.5">
                          Lineage: {meta.datasetLineage}
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-2.5 align-top font-mono">
                      <div className="font-semibold text-[#1E3A5F] dark:text-[#60A5FA]">{m.stage}</div>
                      <div className="text-[10px] text-[#64748B] dark:text-[#94A3B8]">{m.domain}</div>
                    </td>
                    <td className="py-3 px-2.5 align-top text-right font-mono tabular-nums text-[#0F172A] dark:text-white">
                      {meta?.prAuc !== null && meta?.prAuc !== undefined ? meta.prAuc.toFixed(3) : '—'}
                    </td>
                    <td className="py-3 px-2.5 align-top text-right font-mono tabular-nums text-[#0F172A] dark:text-white">
                      {meta?.rocAuc !== null && meta?.rocAuc !== undefined ? meta.rocAuc.toFixed(3) : '—'}
                    </td>
                    <td className="py-3 px-2.5 align-top text-right font-mono tabular-nums text-[#334155] dark:text-[#CBD5E1] whitespace-nowrap">
                      {meta?.precision !== null && meta?.recall !== null && meta?.fpr !== null && meta
                        ? `${(meta.precision * 100).toFixed(0)}% / ${(meta.recall * 100).toFixed(0)}% / ${(meta.fpr * 100).toFixed(1)}%`
                        : '—'}
                    </td>
                    <td className="py-3 px-2.5 align-top text-right font-mono tabular-nums text-[#0F172A] dark:text-white">
                      {meta?.silhouetteScore !== null && meta?.silhouetteScore !== undefined
                        ? meta.silhouetteScore.toFixed(2)
                        : '—'}
                    </td>
                    <td
                      className={`py-3 px-2.5 align-top text-right font-mono tabular-nums font-semibold ${
                        m.driftStatus === 'ALERT'
                          ? 'text-[#B91C1C] dark:text-[#FCA5A5]'
                          : m.driftStatus === 'WATCH'
                          ? 'text-[#B45309] dark:text-[#FBBF24]'
                          : 'text-[#0F766E] dark:text-[#5EEAD4]'
                      }`}
                    >
                      {m.psiDrift.toFixed(3)}
                      <div className="text-[10px] font-normal">{m.driftStatus}</div>
                    </td>
                    <td className="py-3 px-2.5 align-top font-mono">
                      {meta && (
                        <>
                          <span
                            className={`font-semibold text-[10.5px] ${
                              meta.fairnessStatus === 'PASS'
                                ? 'text-[#0F766E] dark:text-[#5EEAD4]'
                                : meta.fairnessStatus === 'WATCH'
                                ? 'text-[#B45309] dark:text-[#FBBF24]'
                                : 'text-[#B91C1C] dark:text-[#FCA5A5]'
                            }`}
                          >
                            {meta.fairnessStatus}
                          </span>
                          <div className="text-[10px] text-[#64748B] dark:text-[#94A3B8] whitespace-nowrap">
                            DI: {meta.disparateImpactRatio.toFixed(2)}
                          </div>
                        </>
                      )}
                    </td>
                    <td className="py-3 px-4 align-top text-right whitespace-nowrap">
                      <div className="inline-flex flex-col sm:flex-row items-end sm:items-center gap-1.5">
                        <button
                          type="button"
                          disabled={!canPromote.allowed || m.stage === 'PRODUCTION'}
                          onClick={() => handlePromote(m)}
                          className="px-2 py-1 text-[11px] font-medium rounded border border-[#CBD5E1] dark:border-[#334155] text-[#1E3A5F] dark:text-[#60A5FA] hover:bg-[#F1F5F9] dark:hover:bg-[#1E293B] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                          title={m.stage === 'PRODUCTION' ? 'Already in production' : canPromote.allowed ? 'Promote model' : canPromote.reason}
                        >
                          {m.stage === 'PRODUCTION' ? 'Active' : 'Promote'}
                        </button>
                        {meta && (
                          <button
                            type="button"
                            disabled={!canPromote.allowed || isRolledBack}
                            onClick={() => handleRollback(m)}
                            className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded border border-[#FCD34D] dark:border-[#92400E] text-[#92400E] dark:text-[#FDE68A] hover:bg-[#FFFBEB] dark:hover:bg-[#451A03]/50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                            title={
                              isRolledBack
                                ? `Already restored to v${meta.rollbackVersion}`
                                : canPromote.allowed
                                ? `TC-012 Safe Rollback to v${meta.rollbackVersion}`
                                : canPromote.reason
                            }
                          >
                            <RotateCcw className="w-3 h-3" aria-hidden="true" />
                            Rollback v{meta.rollbackVersion}
                          </button>
                        )}
                      </div>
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

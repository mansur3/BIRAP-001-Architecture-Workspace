import { useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowRight } from 'lucide-react';
import { COLUMN_LINEAGE_MAP, DQ_SCORECARDS } from '../../data/lakehouseData';

interface QualityLineagePanelProps {
  darkMode: boolean;
}

export function QualityLineagePanel({ darkMode }: QualityLineagePanelProps) {
  const [selectedLineageId, setSelectedLineageId] = useState<string>(COLUMN_LINEAGE_MAP[0].id);
  const activeLineage =
    COLUMN_LINEAGE_MAP.find((l) => l.id === selectedLineageId) ?? COLUMN_LINEAGE_MAP[0];

  const chartData = DQ_SCORECARDS.map((d) => ({
    name: d.dataset.split('.')[1].replace('_scd2', ''),
    Completeness: d.completeness,
    Validity: d.validity,
    Integrity: d.referentialIntegrity,
  }));

  const axisStroke = darkMode ? '#64748B' : '#94A3B8';
  const gridStroke = darkMode ? '#1E293B' : '#E2E8F0';

  return (
    <div className="space-y-6">
      {/* Data Quality Scorecard Table */}
      <div className="bg-white dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#1E293B] rounded-lg overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#E2E8F0] dark:border-[#1E293B]">
          <h2 className="text-[15px] font-semibold text-[#0F172A] dark:text-white">
            Data Quality Scorecard (5 Dimensions + Volume Drift)
          </h2>
          <p className="text-[12px] text-[#64748B] dark:text-[#94A3B8]">
            Automated freshness, completeness, uniqueness, validity, referential integrity, and dataset ownership governance.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-[12px]">
            <thead>
              <tr className="bg-[#F8FAFC] dark:bg-[#162032] border-b border-[#E2E8F0] dark:border-[#1E293B] text-[11px] font-semibold text-[#475569] dark:text-[#CBD5E1]">
                <th className="py-2.5 px-4">Dataset &amp; Layer</th>
                <th className="py-2.5 px-3">Owner / Steward</th>
                <th className="py-2.5 px-3 text-right">Complete</th>
                <th className="py-2.5 px-3 text-right">Unique</th>
                <th className="py-2.5 px-3 text-right">Valid</th>
                <th className="py-2.5 px-3 text-right">Ref Int.</th>
                <th className="py-2.5 px-3 text-right">Vol Drift</th>
                <th className="py-2.5 px-4 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0] dark:divide-[#1E293B]">
              {DQ_SCORECARDS.map((d) => (
                <tr key={d.dataset} className="hover:bg-[#F8FAFC] dark:hover:bg-[#162032]/50">
                  <td className="py-2.5 px-4">
                    <div className="font-mono font-semibold text-[#0F172A] dark:text-white">
                      {d.dataset}
                    </div>
                    <div className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                      {d.layer} · SLA {d.freshnessSla}
                    </div>
                  </td>
                  <td className="py-2.5 px-3 text-[#334155] dark:text-[#CBD5E1]">
                    <div>{d.owner}</div>
                    <div className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">{d.steward}</div>
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-[#0F172A] dark:text-white">
                    {d.completeness.toFixed(2)}%
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-[#0F172A] dark:text-white">
                    {d.uniqueness.toFixed(2)}%
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-[#0F172A] dark:text-white">
                    {d.validity.toFixed(2)}%
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-[#0F172A] dark:text-white">
                    {d.referentialIntegrity.toFixed(2)}%
                  </td>
                  <td
                    className={`py-2.5 px-3 text-right font-mono tabular-nums ${
                      d.volumeDriftPct > 5
                        ? 'text-[#B45309] dark:text-[#FBBF24] font-semibold'
                        : 'text-[#64748B] dark:text-[#94A3B8]'
                    }`}
                  >
                    ±{d.volumeDriftPct.toFixed(1)}%
                  </td>
                  <td className="py-2.5 px-4 text-right font-semibold whitespace-nowrap">
                    <span
                      className={
                        d.status === 'PASS'
                          ? 'text-[#0F766E] dark:text-[#5EEAD4]'
                          : 'text-[#B45309] dark:text-[#FBBF24]'
                      }
                    >
                      {d.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Quality Comparison Chart */}
      <div className="bg-white dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#1E293B] rounded-lg p-5">
        <div className="mb-3">
          <h3 className="text-[14.5px] font-semibold text-[#0F172A] dark:text-white">
            Dataset Quality Index Comparison (97%–100% Scale)
          </h3>
          <p className="text-[12px] text-[#64748B] dark:text-[#94A3B8]">
            silver.fact_card_auth is flagged WATCH due to ±6.8% weekend volume drift and 98.42% validity.
          </p>
        </div>
        <div className="h-[220px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 4, right: 8, left: -12, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
              <XAxis
                dataKey="name"
                stroke={axisStroke}
                tick={{ fontSize: 10.5 }}
                tickLine={false}
                axisLine={false}
              />
              <YAxis
                domain={[97, 100]}
                stroke={axisStroke}
                tick={{ fontSize: 11 }}
                tickLine={false}
                axisLine={false}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: darkMode ? '#0F172A' : '#FFFFFF',
                  borderColor: darkMode ? '#334155' : '#CBD5E1',
                  color: darkMode ? '#F8FAFC' : '#0F172A',
                  fontSize: '12px',
                }}
              />
              <Bar dataKey="Completeness" fill={darkMode ? '#3B82F6' : '#1E3A5F'} radius={[3, 3, 0, 0]} />
              <Bar dataKey="Validity" fill={darkMode ? '#14B8A6' : '#0F766E'} radius={[3, 3, 0, 0]} />
              <Bar dataKey="Integrity" fill={darkMode ? '#64748B' : '#94A3B8'} radius={[3, 3, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Interactive End-to-End Column Lineage Map */}
      <div className="bg-white dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#1E293B] rounded-lg p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-[15px] font-semibold text-[#0F172A] dark:text-white">
              End-to-End Column Lineage Map (Source → Bronze → Silver → Gold → Dashboard)
            </h2>
            <p className="text-[12px] text-[#64748B] dark:text-[#94A3B8]">
              Select any governed attribute or KPI to trace exact column provenance and transformation logic.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {COLUMN_LINEAGE_MAP.map((edge) => (
            <button
              key={edge.id}
              type="button"
              onClick={() => setSelectedLineageId(edge.id)}
              className={`px-3 py-1.5 text-[12px] font-medium rounded-md border transition-colors cursor-pointer ${
                activeLineage.id === edge.id
                  ? 'bg-[#1E3A5F] text-white border-[#1E3A5F] dark:bg-[#2563EB] dark:border-[#2563EB]'
                  : 'bg-[#F8FAFC] dark:bg-[#162032] text-[#334155] dark:text-[#CBD5E1] border-[#CBD5E1] dark:border-[#334155] hover:border-[#1E3A5F]'
              }`}
            >
              {edge.metric}
            </button>
          ))}
        </div>

        {/* Visual 5-Hop Lineage Flow */}
        <div className="grid grid-cols-1 md:grid-cols-5 gap-2.5 items-stretch">
          {[
            { stage: '1. Source', top: activeLineage.sourceSystem, bottom: activeLineage.sourceColumn },
            { stage: '2. Bronze', top: activeLineage.bronzeTable, bottom: activeLineage.bronzeColumn },
            { stage: '3. Silver', top: activeLineage.silverTable, bottom: activeLineage.silverColumn },
            { stage: '4. Gold', top: activeLineage.goldTable, bottom: activeLineage.goldColumn },
            { stage: '5. Dashboard', top: 'BIRAP-001 UI', bottom: activeLineage.dashboardWidget },
          ].map((hop, idx) => (
            <div key={hop.stage} className="flex items-stretch gap-1.5">
              <div className="flex-1 rounded-md border border-[#CBD5E1] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#162032] p-3 min-w-0">
                <div className="text-[10.5px] font-semibold text-[#0F766E] dark:text-[#5EEAD4]">
                  {hop.stage}
                </div>
                <div className="text-[11.5px] font-mono font-semibold text-[#0F172A] dark:text-white mt-1 break-words">
                  {hop.top}
                </div>
                <div className="text-[11px] font-mono text-[#64748B] dark:text-[#94A3B8] mt-1 break-words">
                  {hop.bottom}
                </div>
              </div>
              {idx < 4 && (
                <div className="hidden md:flex items-center shrink-0">
                  <ArrowRight className="w-3.5 h-3.5 text-[#64748B]" aria-hidden="true" />
                </div>
              )}
            </div>
          ))}
        </div>

        <div className="px-4 py-2.5 rounded-md bg-[#F0FDFA] dark:bg-[#134E4A]/20 border border-[#99F6E4] dark:border-[#0F766E] text-[12px] text-[#0F172A] dark:text-[#E2E8F0]">
          <span className="font-semibold text-[#0F766E] dark:text-[#5EEAD4]">Transformation Rule: </span>
          {activeLineage.transformationRule}
        </div>
      </div>
    </div>
  );
}

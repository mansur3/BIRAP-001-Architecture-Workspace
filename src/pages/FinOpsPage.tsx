import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Check, Sparkles, TrendingUp } from 'lucide-react';
import { PageHeader } from '../components/shell/PageHeader';
import {
  FINOPS_FX_RATE,
  OPTIMIZATION_LEVERS,
  calculateMultiCloudFinOps,
  type MultiCloudInputs,
} from '../data/enterpriseEngines';
import { formatInr, formatUsd } from '../utils/security';

interface FinOpsPageProps {
  darkMode: boolean;
}

export function FinOpsPage({ darkMode }: FinOpsPageProps) {
  const [inputs, setInputs] = useState<MultiCloudInputs>({
    dailyTxnMillions: 10,
    retentionYears: 7,
    concurrentUsers: 500,
    finopsOptimized: false,
    currency: 'INR',
  });
  const [selectedProvider, setSelectedProvider] = useState<'AWS' | 'Azure' | 'GCP' | 'On-Prem / Hybrid'>('AWS');

  const model = useMemo(() => calculateMultiCloudFinOps(inputs), [inputs]);
  const isInr = inputs.currency === 'INR';

  const fmt = (inrVal: number, compact = false) =>
    isInr ? formatInr(inrVal, compact) : formatUsd(inrVal, FINOPS_FX_RATE, compact);

  const axisStroke = darkMode ? '#64748B' : '#94A3B8';
  const gridStroke = darkMode ? '#1E293B' : '#E2E8F0';
  const tooltipStyle = {
    backgroundColor: darkMode ? '#0F172A' : '#FFFFFF',
    borderColor: darkMode ? '#334155' : '#CBD5E1',
    color: darkMode ? '#F8FAFC' : '#0F172A',
    fontSize: '12px',
  };

  const tcoChartData = model.threeYearComparison.map((r) => ({
    year: r.year,
    baseline: isInr ? r.baselineCr : r.baselineUsdK,
    optimized: isInr ? r.optimizedCr : r.optimizedUsdK,
  }));

  const activeProviderData =
    model.providers.find((p) => p.provider === selectedProvider) ?? model.providers[0];

  const roiBreakdown = [
    { label: 'Reduced Fraud Leakage', value: model.roi.annualFraudSavingsInr },
    { label: 'Faster Automated Reconciliation', value: model.roi.annualReconSavingsInr },
    { label: 'Reduced Compliance Penalties', value: model.roi.annualCompliancePenaltyAvoidedInr },
    { label: 'Automated Regulatory Reporting', value: model.roi.annualReportingAutomationInr },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Multi-Cloud & Hybrid FinOps Cost Estimator"
        subtitle="BRD baseline: 5M customers · 8M accounts · 10M tx/day · 500 branches · 500 concurrent users (India primary + DR regions)."
        rightMeta={
          <div className="inline-flex items-center gap-1 p-1 bg-[#E2E8F0]/70 dark:bg-[#162032] rounded-lg" role="tablist" aria-label="Currency toggle">
            <button
              type="button"
              role="tab"
              aria-selected={isInr}
              onClick={() => setInputs((p) => ({ ...p, currency: 'INR' }))}
              className={`px-3 py-1 text-[12px] font-mono font-semibold rounded cursor-pointer ${
                isInr ? 'bg-white dark:bg-[#0F172A] text-[#0F172A] dark:text-white shadow-sm' : 'text-[#475569] dark:text-[#94A3B8]'
              }`}
            >
              INR (₹)
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={!isInr}
              onClick={() => setInputs((p) => ({ ...p, currency: 'USD' }))}
              className={`px-3 py-1 text-[12px] font-mono font-semibold rounded cursor-pointer ${
                !isInr ? 'bg-white dark:bg-[#0F172A] text-[#0F172A] dark:text-white shadow-sm' : 'text-[#475569] dark:text-[#94A3B8]'
              }`}
            >
              USD ($)
            </button>
          </div>
        }
      />

      {/* Workload Sliders + FinOps Optimization Toggle */}
      <div className="bg-white dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#1E293B] rounded-lg p-5 space-y-5">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div>
            <div className="flex items-center justify-between text-[12.5px] mb-1.5">
              <label htmlFor="fo-daily-tx" className="font-medium text-[#334155] dark:text-[#CBD5E1]">
                Daily Event Volume (1M – 50M)
              </label>
              <span className="font-mono font-semibold text-[#1E3A5F] dark:text-[#60A5FA] tabular-nums">
                {inputs.dailyTxnMillions}M / day
              </span>
            </div>
            <input
              id="fo-daily-tx"
              type="range"
              min={1}
              max={50}
              step={1}
              value={inputs.dailyTxnMillions}
              onChange={(e) => setInputs((p) => ({ ...p, dailyTxnMillions: Number(e.target.value) }))}
              className="w-full h-1.5 rounded-lg appearance-none bg-[#CBD5E1] dark:bg-[#334155] accent-[#1E3A5F] dark:accent-[#3B82F6] cursor-pointer"
            />
          </div>

          <div>
            <div className="flex items-center justify-between text-[12.5px] mb-1.5">
              <label htmlFor="fo-retention" className="font-medium text-[#334155] dark:text-[#CBD5E1]">
                Retention Period (1 – 7 yrs)
              </label>
              <span className="font-mono font-semibold text-[#1E3A5F] dark:text-[#60A5FA] tabular-nums">
                {inputs.retentionYears} {inputs.retentionYears === 1 ? 'year' : 'years'}
              </span>
            </div>
            <input
              id="fo-retention"
              type="range"
              min={1}
              max={7}
              step={1}
              value={inputs.retentionYears}
              onChange={(e) => setInputs((p) => ({ ...p, retentionYears: Number(e.target.value) }))}
              className="w-full h-1.5 rounded-lg appearance-none bg-[#CBD5E1] dark:bg-[#334155] accent-[#1E3A5F] dark:accent-[#3B82F6] cursor-pointer"
            />
          </div>

          <div>
            <div className="flex items-center justify-between text-[12.5px] mb-1.5">
              <label htmlFor="fo-users" className="font-medium text-[#334155] dark:text-[#CBD5E1]">
                Concurrent Users
              </label>
              <span className="font-mono font-semibold text-[#1E3A5F] dark:text-[#60A5FA] tabular-nums">
                {inputs.concurrentUsers} users
              </span>
            </div>
            <input
              id="fo-users"
              type="range"
              min={100}
              max={1500}
              step={50}
              value={inputs.concurrentUsers}
              onChange={(e) => setInputs((p) => ({ ...p, concurrentUsers: Number(e.target.value) }))}
              className="w-full h-1.5 rounded-lg appearance-none bg-[#CBD5E1] dark:bg-[#334155] accent-[#1E3A5F] dark:accent-[#3B82F6] cursor-pointer"
            />
          </div>
        </div>

        {/* FinOps Optimization Toggle Bar */}
        <div className="pt-4 border-t border-[#E2E8F0] dark:border-[#1E293B] flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-1.5 text-[13px] font-semibold text-[#0F172A] dark:text-white">
              <Sparkles className="w-4 h-4 text-[#0F766E] dark:text-[#5EEAD4]" aria-hidden="true" />
              FinOps Optimization Pack
            </div>
            <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11.5px] text-[#475569] dark:text-[#94A3B8]">
              {OPTIMIZATION_LEVERS.map((lever) => (
                <span key={lever.id} className="inline-flex items-center gap-1">
                  <Check
                    className={`w-3 h-3 ${
                      inputs.finopsOptimized ? 'text-[#0F766E] dark:text-[#5EEAD4]' : 'text-[#94A3B8]'
                    }`}
                    aria-hidden="true"
                  />
                  {lever.label} ({lever.savingLabel})
                </span>
              ))}
            </div>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={inputs.finopsOptimized}
            onClick={() => setInputs((p) => ({ ...p, finopsOptimized: !p.finopsOptimized }))}
            className={`px-4 py-2 text-[12.5px] font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              inputs.finopsOptimized
                ? 'bg-[#0F766E] text-white hover:bg-[#0D625C]'
                : 'bg-[#1E3A5F] text-white hover:bg-[#152C49] dark:bg-[#2563EB]'
            }`}
          >
            {inputs.finopsOptimized
              ? `Optimized ON (Avg ${fmt(model.avgMonthlySavingsInr, true)}/mo saved)`
              : 'Enable FinOps Optimizations'}
          </button>
        </div>
      </div>

      {/* Side-by-Side 4-Platform Comparison Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        {model.providers.map((p) => {
          const isLowest = p.provider === model.cheapestProvider;
          const isSelected = p.provider === selectedProvider;
          return (
            <button
              key={p.provider}
              type="button"
              onClick={() => setSelectedProvider(p.provider)}
              className={`text-left bg-white dark:bg-[#0F172A] border rounded-lg p-4 transition-colors cursor-pointer ${
                isSelected
                  ? 'border-[#1E3A5F] dark:border-[#3B82F6] ring-1 ring-[#1E3A5F]/20 dark:ring-[#3B82F6]/30'
                  : 'border-[#E2E8F0] dark:border-[#1E293B] hover:border-[#CBD5E1] dark:hover:border-[#334155]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[14px] font-semibold text-[#0F172A] dark:text-white">
                  {p.provider}
                </span>
                {isLowest && (
                  <span className="text-[10px] font-mono font-semibold text-[#0F766E] dark:text-[#5EEAD4]">
                    LOWEST TCO
                  </span>
                )}
              </div>
              <div className="text-[11px] text-[#64748B] dark:text-[#94A3B8] mt-0.5 truncate">
                {p.regionNote}
              </div>

              <div className="mt-3 pt-3 border-t border-[#E2E8F0] dark:border-[#1E293B] space-y-1.5">
                <div className="flex items-baseline justify-between">
                  <span className="text-[11.5px] text-[#64748B] dark:text-[#94A3B8]">Monthly</span>
                  <span className="text-[20px] font-bold font-display tabular-nums text-[#0F172A] dark:text-white">
                    {fmt(p.effectiveMonthlyInr, true)}
                  </span>
                </div>
                <div className="flex items-baseline justify-between text-[12px]">
                  <span className="text-[#64748B] dark:text-[#94A3B8]">Annual</span>
                  <span className="font-mono font-semibold tabular-nums text-[#1E3A5F] dark:text-[#60A5FA]">
                    {fmt(p.effectiveAnnualInr, true)}
                  </span>
                </div>
                {p.savingsPct > 0 && (
                  <div className="text-[11px] font-mono text-[#0F766E] dark:text-[#5EEAD4]">
                    -{p.savingsPct}% vs baseline ({fmt(p.baselineMonthlyInr, true)}/mo)
                  </div>
                )}
              </div>
            </button>
          );
        })}
      </div>

      {/* Detailed Breakdown Table + 3-Year TCO Chart */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        <div className="xl:col-span-6 bg-white dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#1E293B] rounded-lg overflow-hidden">
          <div className="px-4 py-3 border-b border-[#E2E8F0] dark:border-[#1E293B] flex items-center justify-between">
            <h2 className="text-[14px] font-semibold text-[#0F172A] dark:text-white">
              {activeProviderData.provider} Service Line-Item Breakdown
            </h2>
            <span className="text-[11px] font-mono text-[#64748B] dark:text-[#94A3B8]">
              FX: ₹{FINOPS_FX_RATE}/USD
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-[12px]">
              <thead>
                <tr className="bg-[#F8FAFC] dark:bg-[#162032] border-b border-[#E2E8F0] dark:border-[#1E293B] text-[11px] font-semibold text-[#475569] dark:text-[#CBD5E1]">
                  <th className="py-2 px-4">Service</th>
                  <th className="py-2 px-3">Role</th>
                  <th className="py-2 px-3 text-right">Monthly</th>
                  <th className="py-2 px-4 text-right">Annual</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] dark:divide-[#1E293B]">
                {activeProviderData.services.map((s) => (
                  <tr key={s.service}>
                    <td className="py-2 px-4 font-medium text-[#0F172A] dark:text-white whitespace-nowrap">{s.service}</td>
                    <td className="py-2 px-3 text-[#64748B] dark:text-[#94A3B8]">{s.role}</td>
                    <td className="py-2 px-3 text-right font-mono tabular-nums text-[#0F172A] dark:text-white whitespace-nowrap">
                      {fmt(s.monthlyInr, true)}
                    </td>
                    <td className="py-2 px-4 text-right font-mono tabular-nums text-[#334155] dark:text-[#CBD5E1] whitespace-nowrap">
                      {fmt(s.monthlyInr * 12, true)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="xl:col-span-6 bg-white dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#1E293B] rounded-lg p-5">
          <h2 className="text-[14.5px] font-semibold text-[#0F172A] dark:text-white mb-0.5">
            3-Year TCO Projection: Baseline vs FinOps Optimized
          </h2>
          <p className="text-[12px] text-[#64748B] dark:text-[#94A3B8] mb-3">
            Includes 8% YoY transaction growth ({isInr ? '₹ Crore' : 'USD Thousands'}).
          </p>
          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={tcoChartData} margin={{ top: 8, right: 12, left: -8, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                <XAxis dataKey="year" stroke={axisStroke} fontSize={11} tickLine={false} axisLine={false} />
                <YAxis stroke={axisStroke} fontSize={11} tickLine={false} axisLine={false} />
                <Tooltip contentStyle={tooltipStyle} />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="baseline" name={`Baseline (${isInr ? '₹ Cr' : 'USD K'})`} fill="#64748B" radius={[4, 4, 0, 0]} />
                <Bar dataKey="optimized" name={`Optimized (${isInr ? '₹ Cr' : 'USD K'})`} fill="#0F766E" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Cost of Inaction / Business ROI Calculator */}
      <div className="bg-white dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#1E293B] rounded-lg p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#E2E8F0] dark:border-[#1E293B]">
          <div>
            <h2 className="text-[15px] font-semibold text-[#0F172A] dark:text-white flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-[#0F766E] dark:text-[#5EEAD4]" aria-hidden="true" />
              Cost of Inaction &amp; Annual Business ROI Calculator
            </h2>
            <p className="text-[12px] text-[#64748B] dark:text-[#94A3B8]">
              Compares estimated annual operational value unlocked vs reference annual platform TCO ({fmt(model.roi.annualPlatformTcoInr, true)}/yr).
            </p>
          </div>
          <div className="flex items-center gap-4 font-mono text-[12px]">
            <span className="text-[#0F766E] dark:text-[#5EEAD4] font-bold">
              ROI: +{model.roi.roiPct}%
            </span>
            <span className="text-[#1E3A5F] dark:text-[#60A5FA] font-bold">
              Payback: {model.roi.paybackMonths} mo
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {roiBreakdown.map((item) => (
            <div key={item.label} className="p-3 rounded-md bg-[#F8FAFC] dark:bg-[#162032] border border-[#E2E8F0] dark:border-[#1E293B]">
              <div className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">{item.label}</div>
              <div className="text-[18px] font-bold font-mono tabular-nums text-[#0F766E] dark:text-[#5EEAD4] mt-1">
                {fmt(item.value, true)}
              </div>
              <div className="text-[10.5px] text-[#64748B] dark:text-[#94A3B8]">annual savings</div>
            </div>
          ))}
          <div className="p-3 rounded-md bg-[#F0FDFA] dark:bg-[#042F2E]/50 border border-[#99F6E4] dark:border-[#115E59]">
            <div className="text-[11px] font-semibold text-[#0F766E] dark:text-[#5EEAD4]">Net Annual Value</div>
            <div className="text-[18px] font-bold font-mono tabular-nums text-[#0F172A] dark:text-white mt-1">
              {fmt(model.roi.netAnnualValueInr, true)}
            </div>
            <div className="text-[10.5px] font-mono text-[#0F766E] dark:text-[#5EEAD4]">
              Total Benefit: {fmt(model.roi.totalAnnualBenefitInr, true)}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

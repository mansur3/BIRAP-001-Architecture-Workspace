import { useMemo, useState } from 'react';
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
import { AlertTriangle, ShieldAlert } from 'lucide-react';
import { PageHeader } from '../components/shell/PageHeader';
import {
  CREDIT_ML_DISCLAIMER,
  computeCreditPortfolio,
  scoreLoanMl003,
} from '../data/intelligenceEngines';
import { formatInr } from '../utils/security';
import type { SynthLoan } from '../types/platform';

interface CreditRiskPageProps {
  loans: SynthLoan[];
  dpdRollSeries: Array<{ month: string; standardPct: number; smaPct: number; npaPct: number }>;
  darkMode: boolean;
}

export function CreditRiskPage({ loans, dpdRollSeries, darkMode }: CreditRiskPageProps) {
  const [selectedLoanId, setSelectedLoanId] = useState<string>(loans[0]?.loanId ?? '');
  const [modelVariant, setModelVariant] = useState<'XGBOOST' | 'LOGREG'>('XGBOOST');

  const portfolio = useMemo(() => computeCreditPortfolio(loans), [loans]);
  const selectedLoan = loans.find((l) => l.loanId === selectedLoanId) ?? loans[0] ?? null;
  const loanScore = useMemo(
    () => (selectedLoan ? scoreLoanMl003(selectedLoan, modelVariant) : null),
    [selectedLoan, modelVariant]
  );

  const axisStroke = darkMode ? '#64748B' : '#94A3B8';
  const gridStroke = darkMode ? '#1E293B' : '#E2E8F0';
  const tooltipStyle = {
    backgroundColor: darkMode ? '#0F172A' : '#FFFFFF',
    borderColor: darkMode ? '#334155' : '#CBD5E1',
    color: darkMode ? '#F8FAFC' : '#0F172A',
    fontSize: '12px',
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Credit Risk & Default Prediction"
        subtitle="Portfolio exposure, delinquency buckets, default probability distribution, and SHAP explainability."
        rightMeta={
          <span className="text-[12px] font-mono text-[#64748B] dark:text-[#94A3B8]">
            Module 04 · ML-003 · {loans.length} facilities
          </span>
        }
      />

      {/* Human-in-the-Loop Compliance Banner */}
      <div className="flex items-start gap-2.5 px-4 py-3 rounded-lg border border-[#FCD34D] dark:border-[#92400E] bg-[#FFFBEB] dark:bg-[#451A03]/40 text-[#92400E] dark:text-[#FDE68A] text-[12.5px]">
        <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
        <div>
          <strong className="font-semibold">Human-in-the-Loop Policy:</strong> {CREDIT_ML_DISCLAIMER} Model outputs are strictly advisory decision-support signals for Credit Committee review.
        </div>
      </div>

      {/* Portfolio KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 bg-white dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#1E293B] rounded-lg divide-y lg:divide-y-0 lg:divide-x divide-[#E2E8F0] dark:divide-[#1E293B]">
        <div className="p-4">
          <div className="text-[12px] text-[#64748B] dark:text-[#94A3B8]">Outstanding Exposure</div>
          <div className="text-[22px] font-bold font-display tabular-nums text-[#0F172A] dark:text-white mt-1">
            {formatInr(portfolio.totalOutstandingInr, true)}
          </div>
          <div className="text-[11px] font-mono text-[#64748B] dark:text-[#94A3B8] mt-0.5">
            Sanctioned: {formatInr(portfolio.totalSanctionedInr, true)}
          </div>
        </div>
        <div className="p-4">
          <div className="text-[12px] text-[#64748B] dark:text-[#94A3B8]">Mean 12-Month PD</div>
          <div className="text-[22px] font-bold font-display tabular-nums text-[#0F172A] dark:text-white mt-1">
            {portfolio.avgPdPct.toFixed(2)}%
          </div>
          <div className="text-[11px] font-mono text-[#64748B] dark:text-[#94A3B8] mt-0.5">
            Weighted across active book
          </div>
        </div>
        <div className="p-4">
          <div className="text-[12px] text-[#64748B] dark:text-[#94A3B8]">Early Warning Signals (EWS)</div>
          <div className="text-[22px] font-bold font-display tabular-nums text-[#B45309] dark:text-[#FBBF24] mt-1">
            {portfolio.ewsCount}
          </div>
          <div className="text-[11px] font-mono text-[#64748B] dark:text-[#94A3B8] mt-0.5">
            Flagged for officer outreach
          </div>
        </div>
        <div className="p-4">
          <div className="text-[12px] text-[#64748B] dark:text-[#94A3B8]">DPD 90+ Facilities</div>
          <div className="text-[22px] font-bold font-display tabular-nums text-[#B91C1C] dark:text-[#FCA5A5] mt-1">
            {portfolio.dpdBuckets.find((b) => b.bucket === 'DPD 90+')?.count ?? 0}
          </div>
          <div className="text-[11px] font-mono text-[#64748B] dark:text-[#94A3B8] mt-0.5">
            IRAC NPA monitoring tier
          </div>
        </div>
      </div>

      {/* Portfolio Breakdown Charts Row 1 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-white dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#1E293B] rounded-lg p-5">
          <h2 className="text-[14.5px] font-semibold text-[#0F172A] dark:text-white mb-0.5">
            Exposure by Product (₹ Cr)
          </h2>
          <p className="text-[12px] text-[#64748B] dark:text-[#94A3B8] mb-3">
            Principal outstanding segmented by lending line.
          </p>
          <div className="h-[200px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={portfolio.byProduct} margin={{ top: 6, right: 10, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                <XAxis dataKey="product" stroke={axisStroke} fontSize={10.5} tickLine={false} axisLine={false} />
                <YAxis stroke={axisStroke} fontSize={11} tickLine={false} axisLine={false} />
                <Tooltip contentStyle={tooltipStyle} />
                <Bar dataKey="outstandingCr" name="Exposure (₹ Cr)" fill="#1E3A5F" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#1E293B] rounded-lg p-5">
          <h2 className="text-[14.5px] font-semibold text-[#0F172A] dark:text-white mb-0.5">
            Exposure by Branch (Top 6 · ₹ Cr)
          </h2>
          <p className="text-[12px] text-[#64748B] dark:text-[#94A3B8] mb-3">
            Branch-level concentration within active RBAC scope.
          </p>
          <div className="h-[200px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={portfolio.byBranch} margin={{ top: 6, right: 10, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                <XAxis dataKey="branchId" stroke={axisStroke} fontSize={10} tickLine={false} axisLine={false} />
                <YAxis stroke={axisStroke} fontSize={11} tickLine={false} axisLine={false} />
                <Tooltip contentStyle={tooltipStyle} />
                <Bar dataKey="outstandingCr" name="Exposure (₹ Cr)" fill="#0F766E" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Portfolio Breakdown Charts Row 2 */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="bg-white dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#1E293B] rounded-lg p-5">
          <h2 className="text-[14.5px] font-semibold text-[#0F172A] dark:text-white mb-0.5">
            Delinquency Buckets (DPD)
          </h2>
          <p className="text-[12px] text-[#64748B] dark:text-[#94A3B8] mb-3">
            Loan count across DPD 0 / 30 / 60 / 90+ aging tiers.
          </p>
          <div className="h-[195px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={portfolio.dpdBuckets} margin={{ top: 6, right: 8, left: -18, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                <XAxis dataKey="bucket" stroke={axisStroke} fontSize={10} tickLine={false} axisLine={false} />
                <YAxis stroke={axisStroke} fontSize={11} tickLine={false} axisLine={false} allowDecimals={false} />
                <Tooltip contentStyle={tooltipStyle} />
                <Bar dataKey="count" name="Loans" radius={[4, 4, 0, 0]}>
                  {portfolio.dpdBuckets.map((entry) => (
                    <Cell
                      key={entry.bucket}
                      fill={
                        entry.bucket === 'DPD 90+'
                          ? '#B91C1C'
                          : entry.bucket === 'DPD 61–90' || entry.bucket === 'DPD 31–60'
                          ? '#D97706'
                          : entry.bucket === 'DPD 1–30'
                          ? '#2563EB'
                          : '#0F766E'
                      }
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#1E293B] rounded-lg p-5">
          <h2 className="text-[14.5px] font-semibold text-[#0F172A] dark:text-white mb-0.5">
            Default Probability (PD) Distribution
          </h2>
          <p className="text-[12px] text-[#64748B] dark:text-[#94A3B8] mb-3">
            12-month calibrated PD histogram across active facilities.
          </p>
          <div className="h-[195px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={portfolio.pdDistribution} margin={{ top: 6, right: 8, left: -18, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                <XAxis dataKey="band" stroke={axisStroke} fontSize={10.5} tickLine={false} axisLine={false} />
                <YAxis stroke={axisStroke} fontSize={11} tickLine={false} axisLine={false} allowDecimals={false} />
                <Tooltip contentStyle={tooltipStyle} />
                <Bar dataKey="count" name="Facilities" fill="#475569" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#1E293B] rounded-lg p-5">
          <h2 className="text-[14.5px] font-semibold text-[#0F172A] dark:text-white mb-0.5">
            IRAC Asset Classification Trend (%)
          </h2>
          <p className="text-[12px] text-[#64748B] dark:text-[#94A3B8] mb-3">
            Rolling 6-month Standard, SMA, and NPA balance mix.
          </p>
          <div className="h-[195px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={dpdRollSeries} margin={{ top: 6, right: 8, left: -18, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                <XAxis dataKey="month" stroke={axisStroke} fontSize={10.5} tickLine={false} axisLine={false} />
                <YAxis stroke={axisStroke} fontSize={11} tickLine={false} axisLine={false} />
                <Tooltip contentStyle={tooltipStyle} />
                <Bar dataKey="standardPct" stackId="a" name="Standard %" fill="#0F766E" />
                <Bar dataKey="smaPct" stackId="a" name="SMA %" fill="#D97706" />
                <Bar dataKey="npaPct" stackId="a" name="NPA %" fill="#B91C1C" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Loan Table + Individual ML-003 Scorer & SHAP Explainability */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        <div className="xl:col-span-7 bg-white dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#1E293B] rounded-lg overflow-hidden">
          <div className="px-4 py-3 border-b border-[#E2E8F0] dark:border-[#1E293B] flex items-center justify-between">
            <h3 className="text-[14px] font-semibold text-[#0F172A] dark:text-white">
              Loan Portfolio Register
            </h3>
            <span className="text-[11.5px] font-mono text-[#64748B] dark:text-[#94A3B8]">
              Select a loan to run ML-003 scorer
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-[12px]">
              <thead>
                <tr className="bg-[#F8FAFC] dark:bg-[#162032] border-b border-[#E2E8F0] dark:border-[#1E293B] text-[11px] font-semibold text-[#475569] dark:text-[#CBD5E1]">
                  <th className="py-2.5 px-4">Loan ID</th>
                  <th className="py-2.5 px-3">Product</th>
                  <th className="py-2.5 px-3">Branch</th>
                  <th className="py-2.5 px-3 text-right">Outstanding</th>
                  <th className="py-2.5 px-3 text-right">DPD</th>
                  <th className="py-2.5 px-3">Class</th>
                  <th className="py-2.5 px-4 text-right">Base PD</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] dark:divide-[#1E293B]">
                {loans.slice(0, 14).map((l) => (
                  <tr
                    key={l.loanId}
                    onClick={() => setSelectedLoanId(l.loanId)}
                    className={`cursor-pointer ${
                      selectedLoan?.loanId === l.loanId
                        ? 'bg-[#1E3A5F]/[0.08] dark:bg-[#2563EB]/20'
                        : 'hover:bg-[#F8FAFC] dark:hover:bg-[#162032]/50'
                    }`}
                  >
                    <td className="py-2.5 px-4 font-mono font-medium text-[#1E3A5F] dark:text-[#60A5FA] whitespace-nowrap">
                      {l.loanId}
                      {l.ewsFlag && (
                        <AlertTriangle
                          className="w-3.5 h-3.5 inline-block ml-1.5 text-[#D97706] align-text-bottom"
                          aria-label="Early warning flag"
                        />
                      )}
                    </td>
                    <td className="py-2.5 px-3 text-[#334155] dark:text-[#CBD5E1]">{l.productCode}</td>
                    <td className="py-2.5 px-3 font-mono text-[#64748B] dark:text-[#94A3B8]">{l.branchId}</td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-[#0F172A] dark:text-white whitespace-nowrap">
                      {formatInr(l.outstandingInr, true)}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-[#334155] dark:text-[#CBD5E1]">
                      {l.dpdDays}d
                    </td>
                    <td
                      className={`py-2.5 px-3 font-mono text-[11px] font-semibold ${
                        l.assetClass === 'NPA'
                          ? 'text-[#B91C1C] dark:text-[#FCA5A5]'
                          : l.assetClass.startsWith('SMA')
                          ? 'text-[#B45309] dark:text-[#FBBF24]'
                          : 'text-[#0F766E] dark:text-[#5EEAD4]'
                      }`}
                    >
                      {l.assetClass}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono tabular-nums text-[#0F172A] dark:text-white">
                      {(l.pd12m * 100).toFixed(2)}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {selectedLoan && loanScore && (
          <aside className="xl:col-span-5 bg-white dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#1E293B] rounded-lg p-5 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-2 pb-3 border-b border-[#E2E8F0] dark:border-[#1E293B]">
              <div>
                <div className="font-mono text-[11.5px] text-[#64748B] dark:text-[#94A3B8]">
                  {selectedLoan.loanId} · {selectedLoan.branchId} · {selectedLoan.productCode}
                </div>
                <h3 className="text-[15.5px] font-semibold text-[#0F172A] dark:text-white mt-0.5">
                  Individual Loan Scorer ({loanScore.modelLabel})
                </h3>
              </div>
              <div
                className="inline-flex p-0.5 rounded-md bg-[#E2E8F0]/80 dark:bg-[#162032]"
                role="tablist"
                aria-label="Select ML-003 scoring model"
              >
                {(['XGBOOST', 'LOGREG'] as const).map((variant) => (
                  <button
                    key={variant}
                    type="button"
                    role="tab"
                    aria-selected={modelVariant === variant}
                    onClick={() => setModelVariant(variant)}
                    className={`px-2.5 py-1 text-[11px] font-medium rounded cursor-pointer ${
                      modelVariant === variant
                        ? 'bg-white dark:bg-[#0F172A] text-[#0F172A] dark:text-white shadow-sm'
                        : 'text-[#475569] dark:text-[#94A3B8]'
                    }`}
                  >
                    {variant === 'XGBOOST' ? 'XGBoost' : 'Logistic Reg'}
                  </button>
                ))}
              </div>
            </div>

            {/* Key Score Metrics */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
              <div className="p-2.5 rounded-md bg-[#F8FAFC] dark:bg-[#162032]">
                <div className="text-[10.5px] text-[#64748B] dark:text-[#94A3B8]">PD Score</div>
                <div className="text-[18px] font-bold font-mono tabular-nums text-[#0F172A] dark:text-white">
                  {loanScore.pdPct.toFixed(2)}%
                </div>
              </div>
              <div className="p-2.5 rounded-md bg-[#F8FAFC] dark:bg-[#162032]">
                <div className="text-[10.5px] text-[#64748B] dark:text-[#94A3B8]">Risk Band</div>
                <div
                  className={`text-[14px] font-bold font-mono mt-1 ${
                    loanScore.riskBand === 'High'
                      ? 'text-[#B91C1C] dark:text-[#FCA5A5]'
                      : loanScore.riskBand === 'Elevated'
                      ? 'text-[#B45309] dark:text-[#FBBF24]'
                      : loanScore.riskBand === 'Moderate'
                      ? 'text-[#1D4ED8] dark:text-[#60A5FA]'
                      : 'text-[#0F766E] dark:text-[#5EEAD4]'
                  }`}
                >
                  {loanScore.riskBand}
                </div>
              </div>
              <div className="p-2.5 rounded-md bg-[#F8FAFC] dark:bg-[#162032]">
                <div className="text-[10.5px] text-[#64748B] dark:text-[#94A3B8]">Est. DTI</div>
                <div className="text-[18px] font-bold font-mono tabular-nums text-[#0F172A] dark:text-white">
                  {loanScore.dtiPct}%
                </div>
              </div>
              <div className="p-2.5 rounded-md bg-[#F8FAFC] dark:bg-[#162032]">
                <div className="text-[10.5px] text-[#64748B] dark:text-[#94A3B8]">Expected Loss</div>
                <div className="text-[14px] font-bold font-mono tabular-nums text-[#0F172A] dark:text-white mt-1">
                  {formatInr(loanScore.expectedLossInr, true)}
                </div>
              </div>
            </div>

            {/* 6-Month Repayment History */}
            <div>
              <div className="flex items-center justify-between text-[11.5px] mb-1.5">
                <span className="font-medium text-[#334155] dark:text-[#CBD5E1]">6-Month Repayment History</span>
                <span className="font-mono text-[#64748B] dark:text-[#94A3B8]">
                  On-time: {loanScore.repaymentOnTimePct}%
                </span>
              </div>
              <div className="grid grid-cols-6 gap-1.5">
                {loanScore.repaymentHistory.map((m) => (
                  <div
                    key={m.month}
                    className={`rounded py-1.5 text-center text-[10.5px] font-mono border ${
                      m.status === 'BOUNCE'
                        ? 'bg-[#FEF2F2] dark:bg-[#450A0A]/50 border-[#FECACA] dark:border-[#991B1B] text-[#B91C1C] dark:text-[#FCA5A5]'
                        : m.status === 'LATE'
                        ? 'bg-[#FFFBEB] dark:bg-[#451A03]/50 border-[#FDE68A] dark:border-[#92400E] text-[#B45309] dark:text-[#FBBF24]'
                        : 'bg-[#F0FDFA] dark:bg-[#042F2E]/50 border-[#99F6E4] dark:border-[#115E59] text-[#0F766E] dark:text-[#5EEAD4]'
                    }`}
                  >
                    <div className="font-semibold">{m.month}</div>
                    <div className="text-[9.5px]">{m.status === 'ON_TIME' ? 'OK' : m.status}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* SHAP-Style Explainability Diverging Horizontal Bar Chart */}
            <div>
              <div className="flex items-center justify-between text-[11.5px] mb-1">
                <span className="font-semibold text-[#0F172A] dark:text-white">
                  SHAP Feature Attribution (Top Drivers)
                </span>
                <span className="font-mono text-[10.5px] text-[#64748B] dark:text-[#94A3B8]">
                  Green = Lower PD · Red = Higher PD
                </span>
              </div>
              <div className="h-[210px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={loanScore.shapDrivers}
                    layout="vertical"
                    margin={{ top: 6, right: 18, left: 6, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} horizontal={false} />
                    <XAxis type="number" stroke={axisStroke} fontSize={10.5} tickLine={false} axisLine={false} />
                    <YAxis
                      type="category"
                      dataKey="feature"
                      stroke={axisStroke}
                      fontSize={10.5}
                      width={132}
                      tickLine={false}
                      axisLine={false}
                    />
                    <ReferenceLine x={0} stroke={darkMode ? '#64748B' : '#94A3B8'} strokeWidth={1.2} />
                    <Tooltip contentStyle={tooltipStyle} />
                    <Bar dataKey="impact" name="SHAP Impact" radius={[3, 3, 3, 3]}>
                      {loanScore.shapDrivers.map((d) => (
                        <Cell key={d.feature} fill={d.impact > 0 ? '#B91C1C' : '#0F766E'} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="pt-2.5 border-t border-[#E2E8F0] dark:border-[#1E293B] text-[11px] font-mono text-[#64748B] dark:text-[#94A3B8] flex flex-wrap justify-between gap-2">
              <span>LGD: {(selectedLoan.lgdPct * 100).toFixed(0)}% · Rate: {selectedLoan.interestRatePct}%</span>
              <span>Next EMI: {selectedLoan.nextEmiDue}</span>
            </div>
          </aside>
        )}
      </div>
    </div>
  );
}

import { useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AlertTriangle, ArrowRight, Lock, RefreshCw } from 'lucide-react';
import { PageHeader } from '../components/shell/PageHeader';
import { ROLE_POLICIES, getEffectiveBranchFilter } from '../security/rbac';
import { formatInr } from '../utils/security';
import type {
  DateRangeKey,
  RoleName,
  RouteId,
  SynthAmlCase,
  SynthFraudAlert,
  SynthLoan,
  SynthReconBreak,
} from '../types/platform';
import type { SyntheticDataset } from '../data/syntheticEngine';

interface ExecutiveOverviewPageProps {
  dataset: SyntheticDataset;
  role: RoleName;
  selectedBranchId: string;
  dateRange: DateRangeKey;
  fraudAlerts: SynthFraudAlert[];
  amlCases: SynthAmlCase[];
  reconBreaks: SynthReconBreak[];
  loans: SynthLoan[];
  darkMode: boolean;
  onNavigate: (route: RouteId) => void;
}

export function ExecutiveOverviewPage({
  dataset,
  role,
  selectedBranchId,
  dateRange,
  fraudAlerts,
  amlCases,
  reconBreaks,
  loans,
  darkMode,
  onNavigate,
}: ExecutiveOverviewPageProps) {
  const [staleFeedEx011, setStaleFeedEx011] = useState(false);
  const [lastRefreshed, setLastRefreshed] = useState(() => new Date().toISOString().slice(11, 19) + ' IST');

  const policy = ROLE_POLICIES[role];
  const effectiveBranch = getEffectiveBranchFilter(role, selectedBranchId);
  const openFraud = fraudAlerts.filter((a) => a.reviewStatus === 'OPEN' || a.reviewStatus === 'ESCALATED').length;
  const criticalFraud = fraudAlerts.filter((a) => a.riskTier === 'CRITICAL').length;
  const openAml = amlCases.filter((c) => c.caseStatus !== 'FILED' && c.caseStatus !== 'CLOSED_NO_ACTION').length;
  const openBreaks = reconBreaks.filter((b) => b.resolutionStatus === 'OPEN' || b.resolutionStatus === 'ESCALATED').length;
  const totalExposure = loans.reduce((s, l) => s + l.outstandingInr, 0);
  const npaLoans = loans.filter((l) => l.assetClass === 'NPA').length;

  const axisStroke = darkMode ? '#64748B' : '#94A3B8';
  const gridStroke = darkMode ? '#1E293B' : '#E2E8F0';
  const tooltipStyle = {
    backgroundColor: darkMode ? '#0F172A' : '#FFFFFF',
    borderColor: darkMode ? '#334155' : '#CBD5E1',
    color: darkMode ? '#F8FAFC' : '#0F172A',
    fontSize: '12px',
    borderRadius: '6px',
  };

  const kpis = [
    {
      label: effectiveBranch === 'ALL' ? 'Active Platform Scale' : `Branch Scope (${effectiveBranch})`,
      value: effectiveBranch === 'ALL' ? '50L / 80L' : `${dataset.branches.find((b) => b.branchId === effectiveBranch)?.customersCount.toLocaleString('en-IN') ?? '18,420'}`,
      sub: effectiveBranch === 'ALL' ? '5M customers · 8M accounts · 500 branches' : 'Row-level filtered branch customers',
    },
    {
      label: `Open Fraud Alerts (${dateRange})`,
      value: String(openFraud),
      sub: `${criticalFraud} critical · advisory triage only`,
    },
    {
      label: `Active Credit Exposure`,
      value: formatInr(totalExposure, true),
      sub: `${loans.length} facilities · ${npaLoans} classified NPA`,
    },
    {
      label: 'AML Cases & Recon Breaks',
      value: `${openAml} / ${openBreaks}`,
      sub: `${openAml} PMLA cases · ${openBreaks} settlement breaks`,
    },
  ];

  const handleToggleStale = () => {
    if (staleFeedEx011) {
      setStaleFeedEx011(false);
      setLastRefreshed(new Date().toISOString().slice(11, 19) + ' IST');
    } else {
      setStaleFeedEx011(true);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Executive Overview"
        subtitle={`Real-time risk, data platform, and regulatory posture for ${role} (${effectiveBranch === 'ALL' ? 'All 500 branches' : effectiveBranch}).`}
        rightMeta={
          <div className="flex flex-wrap items-center gap-3 text-[12px] font-mono text-[#64748B] dark:text-[#94A3B8]">
            {policy.readOnly && (
              <span className="inline-flex items-center gap-1 text-[#B45309] dark:text-[#FBBF24]">
                <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                Read-Only Mode
              </span>
            )}
            <span>Last refresh: {lastRefreshed}</span>
            <span>PII: {policy.piiVisibility}</span>
            <button
              type="button"
              onClick={handleToggleStale}
              className="inline-flex items-center gap-1 px-2 py-1 rounded border border-[#CBD5E1] dark:border-[#334155] text-[11px] text-[#0F172A] dark:text-[#E2E8F0] hover:bg-[#F1F5F9] dark:hover:bg-[#1E293B] cursor-pointer"
            >
              <RefreshCw className="w-3 h-3" aria-hidden="true" />
              {staleFeedEx011 ? 'Recover Live Refresh' : 'Simulate EX-011'}
            </button>
          </div>
        }
      />

      {staleFeedEx011 && (
        <div className="flex items-start gap-2.5 px-4 py-3 rounded-lg border border-[#FCD34D] dark:border-[#92400E] bg-[#FFFBEB] dark:bg-[#451A03]/40 text-[#92400E] dark:text-[#FDE68A] text-[12.5px]">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <strong className="font-semibold">EX-011 Graceful Fallback Active:</strong> Upstream Gold BI stream delayed past SLA. Displaying last verified cached snapshot from <span className="font-mono">{lastRefreshed}</span> with zero UI interruption.
          </div>
        </div>
      )}

      {/* 4-Column KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 bg-white dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#1E293B] rounded-lg divide-y sm:divide-y-0 sm:divide-x divide-[#E2E8F0] dark:divide-[#1E293B]">
        {kpis.map((k) => (
          <div key={k.label} className="p-5">
            <div className="text-[12px] font-medium text-[#64748B] dark:text-[#94A3B8]">
              {k.label}
            </div>
            <div className="text-[26px] font-bold text-[#0F172A] dark:text-white font-display tabular-nums mt-1.5 tracking-tight">
              {k.value}
            </div>
            <div className="text-[12px] text-[#64748B] dark:text-[#94A3B8] mt-1">
              {k.sub}
            </div>
          </div>
        ))}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        <div className="bg-white dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#1E293B] rounded-lg p-5">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div>
              <h2 className="text-[15px] font-semibold text-[#0F172A] dark:text-white">
                Transaction Throughput Profile (24h TPS)
              </h2>
              <p className="text-[12px] text-[#64748B] dark:text-[#94A3B8]">
                Scaled toward 10M events/day (~116 avg · ~1,200 peak TPS)
              </p>
            </div>
            <span className="text-[11.5px] font-mono text-[#0F766E] dark:text-[#5EEAD4]">
              SLA p95 &le; 5s
            </span>
          </div>
          <div className="h-[250px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={dataset.throughputSeries} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                <XAxis dataKey="time" stroke={axisStroke} fontSize={11} tickLine={false} axisLine={false} />
                <YAxis stroke={axisStroke} fontSize={11} tickLine={false} axisLine={false} />
                <Tooltip contentStyle={tooltipStyle} />
                <Area
                  type="monotone"
                  dataKey="tps"
                  name="TPS"
                  stroke="#1E3A5F"
                  strokeWidth={2}
                  fill="#1E3A5F"
                  fillOpacity={darkMode ? 0.35 : 0.12}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#1E293B] rounded-lg p-5">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div>
              <h2 className="text-[15px] font-semibold text-[#0F172A] dark:text-white">
                Daily Rail Volume (Lakh Events)
              </h2>
              <p className="text-[12px] text-[#64748B] dark:text-[#94A3B8]">
                UPI drives 64.2L events/day; RTGS drives ₹4,820 Cr value
              </p>
            </div>
            <span className="text-[11.5px] font-mono text-[#64748B] dark:text-[#94A3B8]">
              INR Rails
            </span>
          </div>
          <div className="h-[250px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={dataset.channelVolumeSeries} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                <XAxis dataKey="channel" stroke={axisStroke} fontSize={11} tickLine={false} axisLine={false} />
                <YAxis stroke={axisStroke} fontSize={11} tickLine={false} axisLine={false} />
                <Tooltip contentStyle={tooltipStyle} />
                <Bar dataKey="volumeLakh" name="Volume (Lakh txns)" fill="#0F766E" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Injected Edge Cases & Quick Jumps */}
      <div className="bg-white dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#1E293B] rounded-lg overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#E2E8F0] dark:border-[#1E293B]">
          <h2 className="text-[15px] font-semibold text-[#0F172A] dark:text-white">
            Active Edge Cases Under Investigation
          </h2>
          <p className="text-[12px] text-[#64748B] dark:text-[#94A3B8]">
            Deterministic synthetic scenarios seeded for fraud, AML structuring, DLQ validation, and reconciliation testing.
          </p>
        </div>
        <div className="divide-y divide-[#E2E8F0] dark:divide-[#1E293B]">
          {[
            { label: 'Fraud Velocity Burst (UPI)', detail: '3 rapid debits (₹2.85L in 6 min) on newly bound device token · score 0.9412', route: 'fraud' as RouteId, action: 'Open Queue' },
            { label: 'AML Structuring Below ₹50,000', detail: '11 cash/UPI deposits between ₹47,500–₹49,200 (₹5.31L total) triggering STR review', route: 'aml' as RouteId, action: 'Open AML' },
            { label: 'DLQ CVV Block & Duplicate Replay', detail: 'Forbidden raw "cvv" key stripped prior to Bronze + duplicate UPI_SWITCH key dropped', route: 'lakehouse' as RouteId, action: 'Inspect DLQ' },
            { label: 'CBS vs NPCI Reconciliation Breaks', detail: '₹50 UPI fee mismatch + ₹24,900 missing CBS debit + ₹4.12L NEFT timing rollover', route: 'reconciliation' as RouteId, action: 'View Breaks' },
          ].map((item) => (
            <div key={item.label} className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <div className="text-[13.5px] font-semibold text-[#0F172A] dark:text-white">
                  {item.label}
                </div>
                <div className="text-[12.5px] text-[#475569] dark:text-[#94A3B8] mt-0.5">
                  {item.detail}
                </div>
              </div>
              <button
                type="button"
                onClick={() => onNavigate(item.route)}
                className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-[#1E3A5F] dark:text-[#60A5FA] hover:underline cursor-pointer whitespace-nowrap shrink-0 self-start sm:self-center"
              >
                {item.action}
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

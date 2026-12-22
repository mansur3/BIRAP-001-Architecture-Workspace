import { useMemo } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { computeFraudDashboardMetrics } from '../../data/fraudEngine';
import type { SynthFraudAlert } from '../../types/platform';

interface FraudDashboardPanelProps {
  alerts: SynthFraudAlert[];
  darkMode: boolean;
}

export function FraudDashboardPanel({ alerts, darkMode }: FraudDashboardPanelProps) {
  const metrics = useMemo(() => computeFraudDashboardMetrics(alerts), [alerts]);
  const axisStroke = darkMode ? '#64748B' : '#94A3B8';
  const gridStroke = darkMode ? '#1E293B' : '#E2E8F0';
  const tooltipStyle = {
    backgroundColor: darkMode ? '#0F172A' : '#FFFFFF',
    borderColor: darkMode ? '#334155' : '#CBD5E1',
    color: darkMode ? '#F8FAFC' : '#0F172A',
    fontSize: '12px',
  };

  return (
    <div className="space-y-5">
      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 bg-white dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#1E293B] rounded-lg divide-y sm:divide-y-0 sm:divide-x divide-[#E2E8F0] dark:divide-[#1E293B]">
        <div className="p-5">
          <div className="text-[12px] text-[#64748B] dark:text-[#94A3B8]">Total Alerts in Scope</div>
          <div className="text-[28px] font-bold font-display tabular-nums text-[#0F172A] dark:text-white mt-1">
            {metrics.total}
          </div>
          <div className="text-[11.5px] text-[#64748B] dark:text-[#94A3B8] mt-1">
            Advisory-only queue · zero auto-block
          </div>
        </div>
        <div className="p-5">
          <div className="text-[12px] text-[#64748B] dark:text-[#94A3B8]">High-Risk Signals (71–100)</div>
          <div className="text-[28px] font-bold font-display tabular-nums text-[#B91C1C] dark:text-[#FCA5A5] mt-1">
            {metrics.highRiskCount}
          </div>
          <div className="text-[11.5px] text-[#64748B] dark:text-[#94A3B8] mt-1">
            {metrics.total > 0 ? `${Math.round((metrics.highRiskCount / metrics.total) * 100)}%` : '0%'} of active alert volume
          </div>
        </div>
        <div className="p-5">
          <div className="text-[12px] text-[#64748B] dark:text-[#94A3B8]">Confirmed vs False Positive</div>
          <div className="text-[28px] font-bold font-display tabular-nums text-[#0F766E] dark:text-[#5EEAD4] mt-1">
            {metrics.confirmedRatePct}% / {metrics.falsePositiveRatePct}%
          </div>
          <div className="text-[11.5px] text-[#64748B] dark:text-[#94A3B8] mt-1">
            {metrics.confirmedCount} confirmed · {metrics.falsePositiveCount} false positive
          </div>
        </div>
        <div className="p-5">
          <div className="text-[12px] text-[#64748B] dark:text-[#94A3B8]">Turnaround / Scoring Latency</div>
          <div className="text-[28px] font-bold font-display tabular-nums text-[#1E3A5F] dark:text-[#60A5FA] mt-1">
            {metrics.avgTurnaroundHours}h / {metrics.avgLatencyMs}ms
          </div>
          <div className="text-[11.5px] text-[#64748B] dark:text-[#94A3B8] mt-1">
            SLA: scoring p95 ≤ 2,000 ms
          </div>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        {/* Risk Score Distribution Histogram */}
        <div className="bg-white dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#1E293B] rounded-lg p-5">
          <div className="mb-3">
            <h2 className="text-[15px] font-semibold text-[#0F172A] dark:text-white">
              Risk Score Distribution Histogram
            </h2>
            <p className="text-[12px] text-[#64748B] dark:text-[#94A3B8]">
              Alert counts mapped to Low (0–30), Medium (31–70), and High (71–100) bands.
            </p>
          </div>
          <div className="h-[240px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={metrics.histogram} margin={{ top: 6, right: 10, left: -18, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                <XAxis dataKey="bucket" stroke={axisStroke} tick={{ fontSize: 11 }} tickLine={false} axisLine={false} />
                <YAxis allowDecimals={false} stroke={axisStroke} tick={{ fontSize: 11 }} tickLine={false} axisLine={false} />
                <Tooltip contentStyle={tooltipStyle} />
                <Bar dataKey="count" name="Alerts" fill={darkMode ? '#3B82F6' : '#1E3A5F'} radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Channel-wise Trends */}
        <div className="bg-white dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#1E293B] rounded-lg p-5">
          <div className="mb-3">
            <h2 className="text-[15px] font-semibold text-[#0F172A] dark:text-white">
              Channel-Wise Fraud Signal Trends
            </h2>
            <p className="text-[12px] text-[#64748B] dark:text-[#94A3B8]">
              Comparing UPI, IMPS, Card (POS/ATM/Online), and NEFT/RTGS volumes.
            </p>
          </div>
          <div className="h-[240px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={metrics.channelBreakdown} margin={{ top: 6, right: 10, left: -18, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                <XAxis dataKey="channel" stroke={axisStroke} tick={{ fontSize: 11 }} tickLine={false} axisLine={false} />
                <YAxis allowDecimals={false} stroke={axisStroke} tick={{ fontSize: 11 }} tickLine={false} axisLine={false} />
                <Tooltip contentStyle={tooltipStyle} />
                <Bar dataKey="total" name="Total Alerts" fill={darkMode ? '#64748B' : '#94A3B8'} radius={[3, 3, 0, 0]} />
                <Bar dataKey="highRisk" name="High-Risk (71–100)" fill={darkMode ? '#F59E0B' : '#B45309'} radius={[3, 3, 0, 0]} />
                <Bar dataKey="confirmed" name="Confirmed Fraud" fill={darkMode ? '#EF4444' : '#B91C1C'} radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Lifecycle Stage Summary */}
      <div className="bg-white dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#1E293B] rounded-lg p-5">
        <h2 className="text-[15px] font-semibold text-[#0F172A] dark:text-white mb-3">
          Lifecycle Stage Funnel
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-8 gap-2.5">
          {metrics.stageBreakdown.map((sb) => (
            <div
              key={sb.stage}
              className="rounded-md border border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#162032] p-3 text-center"
            >
              <div className="text-[20px] font-bold font-display tabular-nums text-[#0F172A] dark:text-white">
                {sb.count}
              </div>
              <div className="text-[11px] text-[#64748B] dark:text-[#94A3B8] mt-0.5 leading-tight">
                {sb.stage}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

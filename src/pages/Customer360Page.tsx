import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  CreditCard,
  GitMerge,
  Landmark,
  Search,
  Shield,
  Sparkles,
  Wallet,
} from 'lucide-react';
import { PageHeader } from '../components/shell/PageHeader';
import { buildCustomer360Detail } from '../data/intelligenceEngines';
import { formatInr } from '../utils/security';
import type { MaskedCustomerView } from '../services/birapApi';
import type { RoleName, SynthAccount, SynthLoan, SynthTransaction } from '../types/platform';

export type MaskedAccountView = Omit<SynthAccount, 'accountNumberRaw'> & {
  accountNumberDisplay: string;
};

interface Customer360PageProps {
  customers: MaskedCustomerView[];
  accounts?: MaskedAccountView[];
  loans?: SynthLoan[];
  transactions?: SynthTransaction[];
  role: RoleName;
  effectiveBranch: string;
  piiMode: string;
  darkMode: boolean;
}

export function Customer360Page({
  customers,
  accounts = [],
  loans = [],
  transactions = [],
  role,
  effectiveBranch,
  piiMode,
  darkMode,
}: Customer360PageProps) {
  const [query, setQuery] = useState('');
  const [segment, setSegment] = useState('ALL');
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>(customers[0]?.customerId ?? '');

  const segments = useMemo(
    () => Array.from(new Set(customers.map((c) => c.segmentCode))),
    [customers]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return customers.filter((c) => {
      if (segment !== 'ALL' && c.segmentCode !== segment) return false;
      if (!q) return true;
      return (
        c.customerId.toLowerCase().includes(q) ||
        c.displayName.toLowerCase().includes(q) ||
        c.panDisplay.toLowerCase().includes(q) ||
        c.branchId.toLowerCase().includes(q)
      );
    });
  }, [customers, query, segment]);

  const activeCustomer =
    filtered.find((c) => c.customerId === selectedCustomerId) ??
    filtered[0] ??
    customers[0] ??
    null;

  const profileDetail = useMemo(() => {
    if (!activeCustomer) return null;
    return buildCustomer360Detail(
      activeCustomer.customerId,
      activeCustomer.segmentCode,
      accounts,
      loans,
      transactions
    );
  }, [activeCustomer, accounts, loans, transactions]);

  const segmentChart = useMemo(() => {
    const map = new Map<string, number>();
    for (const c of customers) {
      map.set(c.segmentCode, (map.get(c.segmentCode) ?? 0) + 1);
    }
    return Array.from(map.entries()).map(([name, count]) => ({
      name: name.replace('_', ' '),
      count,
    }));
  }, [customers]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Customer 360 & Segmentation"
        subtitle={`Golden-record profiles filtered by active role (${role}) and branch scope (${effectiveBranch === 'ALL' ? 'All 500' : effectiveBranch}).`}
        rightMeta={
          <div className="inline-flex items-center gap-1.5 text-[12px] font-mono text-[#0F766E] dark:text-[#5EEAD4]">
            <Shield className="w-3.5 h-3.5" aria-hidden="true" />
            Module 06 · Field PII Mode: {piiMode}
          </div>
        }
      />

      {/* Segment Distribution Chart */}
      <div className="bg-white dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#1E293B] rounded-lg p-5">
        <h2 className="text-[14.5px] font-semibold text-[#0F172A] dark:text-white mb-0.5">
          Behavioral Cohort Distribution (ML-004 K-Means · Active Scope)
        </h2>
        <p className="text-[12px] text-[#64748B] dark:text-[#94A3B8] mb-3">
          Switch roles or branches in the top bar to verify live field-level PII masking and Branch Manager row-level security.
        </p>
        <div className="h-[180px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={segmentChart} margin={{ top: 6, right: 8, left: -18, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={darkMode ? '#1E293B' : '#E2E8F0'} vertical={false} />
              <XAxis dataKey="name" stroke={darkMode ? '#64748B' : '#94A3B8'} fontSize={10.5} tickLine={false} axisLine={false} />
              <YAxis stroke={darkMode ? '#64748B' : '#94A3B8'} fontSize={11} tickLine={false} axisLine={false} />
              <Tooltip
                contentStyle={{
                  backgroundColor: darkMode ? '#0F172A' : '#FFFFFF',
                  borderColor: darkMode ? '#334155' : '#CBD5E1',
                  color: darkMode ? '#F8FAFC' : '#0F172A',
                  fontSize: '12px',
                }}
              />
              <Bar dataKey="count" name="Customers" fill="#1E3A5F" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px] max-w-sm">
          <label htmlFor="c360-search" className="sr-only">
            Search Customer 360
          </label>
          <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
          <input
            id="c360-search"
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search ID, name, token, branch..."
            className="w-full pl-9 pr-3 py-2 text-[13px] bg-white dark:bg-[#0F172A] border border-[#CBD5E1] dark:border-[#334155] rounded-md text-[#0F172A] dark:text-white"
          />
        </div>
        <label htmlFor="c360-seg" className="sr-only">
          Filter segment
        </label>
        <select
          id="c360-seg"
          value={segment}
          onChange={(e) => setSegment(e.target.value)}
          className="px-3 py-2 text-[13px] bg-white dark:bg-[#0F172A] border border-[#CBD5E1] dark:border-[#334155] rounded-md text-[#0F172A] dark:text-white"
        >
          <option value="ALL">All Segments</option>
          {segments.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
        <span className="text-[12px] font-mono text-[#64748B] dark:text-[#94A3B8] tabular-nums">
          {filtered.length} golden records · Click row for unified profile
        </span>
      </div>

      {/* Table + Unified Customer 360 Profile Panel */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        <div className="xl:col-span-7 bg-white dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#1E293B] rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-[12px]">
              <thead>
                <tr className="bg-[#F8FAFC] dark:bg-[#162032] border-b border-[#E2E8F0] dark:border-[#1E293B] text-[11px] font-semibold text-[#475569] dark:text-[#CBD5E1]">
                  <th className="py-2.5 px-4">Customer / Name</th>
                  <th className="py-2.5 px-3">PAN / Token</th>
                  <th className="py-2.5 px-3">Mobile</th>
                  <th className="py-2.5 px-3">Branch</th>
                  <th className="py-2.5 px-3">KYC Risk</th>
                  <th className="py-2.5 px-4 text-right">AUM (INR)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] dark:divide-[#1E293B]">
                {filtered.slice(0, 18).map((c) => {
                  const isSelected = activeCustomer?.customerId === c.customerId;
                  return (
                    <tr
                      key={c.customerId}
                      onClick={() => setSelectedCustomerId(c.customerId)}
                      className={`cursor-pointer ${
                        isSelected
                          ? 'bg-[#1E3A5F]/[0.08] dark:bg-[#2563EB]/20'
                          : 'hover:bg-[#F8FAFC] dark:hover:bg-[#162032]/50'
                      }`}
                    >
                      <td className="py-2.5 px-4">
                        <div className="font-medium text-[#0F172A] dark:text-white">{c.displayName}</div>
                        <div className="font-mono text-[10.5px] text-[#64748B] dark:text-[#94A3B8]">{c.customerId}</div>
                      </td>
                      <td className="py-2.5 px-3 font-mono text-[#334155] dark:text-[#CBD5E1]">{c.panDisplay}</td>
                      <td className="py-2.5 px-3 font-mono text-[#64748B] dark:text-[#94A3B8]">{c.mobileDisplay}</td>
                      <td className="py-2.5 px-3 font-mono text-[#1E3A5F] dark:text-[#60A5FA]">{c.branchId}</td>
                      <td className="py-2.5 px-3 font-mono">
                        <span
                          className={
                            c.kycRiskBand === 'HIGH'
                              ? 'text-[#B91C1C] dark:text-[#FCA5A5] font-semibold'
                              : c.kycRiskBand === 'MEDIUM'
                              ? 'text-[#B45309] dark:text-[#FBBF24]'
                              : 'text-[#0F766E] dark:text-[#5EEAD4]'
                          }
                        >
                          {c.kycRiskBand}
                        </span>
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums font-medium text-[#0F172A] dark:text-white whitespace-nowrap">
                        {formatInr(c.aumInr, true)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Unified Customer 360 Profile Inspector */}
        {activeCustomer && profileDetail && (
          <aside className="xl:col-span-5 bg-white dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#1E293B] rounded-lg p-5 space-y-4">
            <div className="pb-3 border-b border-[#E2E8F0] dark:border-[#1E293B]">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="font-mono text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                    {activeCustomer.customerId} · CIF: {activeCustomer.cifDisplay}
                  </div>
                  <h3 className="text-[16px] font-semibold text-[#0F172A] dark:text-white mt-0.5">
                    {activeCustomer.displayName}
                  </h3>
                </div>
                <span className="px-2 py-0.5 rounded text-[10.5px] font-mono font-semibold bg-[#F0FDFA] dark:bg-[#042F2E] text-[#0F766E] dark:text-[#5EEAD4] border border-[#99F6E4] dark:border-[#115E59]">
                  PII: {activeCustomer.piiState}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2 mt-3 text-[11.5px] font-mono">
                <div className="p-2 rounded bg-[#F8FAFC] dark:bg-[#162032]">
                  <div className="text-[10px] text-[#64748B] dark:text-[#94A3B8]">PAN / Token</div>
                  <div className="text-[#0F172A] dark:text-white truncate">{activeCustomer.panDisplay}</div>
                </div>
                <div className="p-2 rounded bg-[#F8FAFC] dark:bg-[#162032]">
                  <div className="text-[10px] text-[#64748B] dark:text-[#94A3B8]">Aadhaar Ref</div>
                  <div className="text-[#0F172A] dark:text-white truncate">{activeCustomer.aadhaarDisplay}</div>
                </div>
                <div className="p-2 rounded bg-[#F8FAFC] dark:bg-[#162032]">
                  <div className="text-[10px] text-[#64748B] dark:text-[#94A3B8]">Mobile</div>
                  <div className="text-[#0F172A] dark:text-white truncate">{activeCustomer.mobileDisplay}</div>
                </div>
                <div className="p-2 rounded bg-[#F8FAFC] dark:bg-[#162032]">
                  <div className="text-[10px] text-[#64748B] dark:text-[#94A3B8]">KYC Status</div>
                  <div className="text-[#0F172A] dark:text-white">{activeCustomer.kycStatus} ({activeCustomer.kycRiskBand})</div>
                </div>
              </div>
            </div>

            {/* Duplicate Resolution & ML-004 K-Means Segment */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="p-3 rounded-md border border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#162032]/70">
                <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#1E3A5F] dark:text-[#60A5FA]">
                  <GitMerge className="w-3.5 h-3.5" aria-hidden="true" />
                  Duplicate Resolution
                </div>
                <div className="text-[20px] font-bold font-mono tabular-nums text-[#0F766E] dark:text-[#5EEAD4] mt-1">
                  {profileDetail.duplicateMatchScorePct}%
                </div>
                <div className="text-[10.5px] font-mono text-[#64748B] dark:text-[#94A3B8] mt-1">
                  Merged: {profileDetail.matchedSources.join(' · ')}
                </div>
              </div>

              <div className="p-3 rounded-md border border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#162032]/70">
                <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#1E3A5F] dark:text-[#60A5FA]">
                  <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                  ML-004 K-Means Segment
                </div>
                <div className="text-[12.5px] font-semibold text-[#0F172A] dark:text-white mt-1">
                  {profileDetail.ml004ClusterId}: {profileDetail.ml004SegmentLabel}
                </div>
                <div className="text-[10.5px] text-[#64748B] dark:text-[#94A3B8] mt-1">
                  {profileDetail.ml004Traits.join(' · ')}
                </div>
              </div>
            </div>

            {/* Linked Accounts */}
            <div className="space-y-1.5">
              <div className="flex items-center gap-1.5 text-[12px] font-semibold text-[#0F172A] dark:text-white">
                <Landmark className="w-3.5 h-3.5 text-[#64748B]" aria-hidden="true" />
                Linked Accounts ({profileDetail.accounts.length})
              </div>
              {profileDetail.accounts.length === 0 ? (
                <p className="text-[11.5px] text-[#64748B] dark:text-[#94A3B8]">
                  No accounts in current branch scope.
                </p>
              ) : (
                <div className="divide-y divide-[#E2E8F0] dark:divide-[#1E293B] border border-[#E2E8F0] dark:border-[#1E293B] rounded-md text-[11.5px]">
                  {profileDetail.accounts.map((acc) => (
                    <div key={acc.accountId} className="px-3 py-2 flex items-center justify-between gap-2">
                      <div>
                        <div className="font-mono font-medium text-[#0F172A] dark:text-white">
                          {acc.accountNumberDisplay}
                        </div>
                        <div className="text-[10.5px] text-[#64748B] dark:text-[#94A3B8]">
                          {acc.productType} · {acc.status}
                        </div>
                      </div>
                      <span className="font-mono font-semibold text-[#0F172A] dark:text-white tabular-nums">
                        {formatInr(acc.balanceInr, true)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Linked Loans & Tokenized Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <div className="flex items-center gap-1.5 text-[12px] font-semibold text-[#0F172A] dark:text-white">
                  <Wallet className="w-3.5 h-3.5 text-[#64748B]" aria-hidden="true" />
                  Loans ({profileDetail.loans.length})
                </div>
                {profileDetail.loans.length === 0 ? (
                  <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">No active loans</p>
                ) : (
                  <div className="space-y-1.5 text-[11px]">
                    {profileDetail.loans.map((l) => (
                      <div key={l.loanId} className="p-2 rounded border border-[#E2E8F0] dark:border-[#1E293B] font-mono">
                        <div className="text-[#1E3A5F] dark:text-[#60A5FA] font-semibold">{l.loanId}</div>
                        <div className="text-[#475569] dark:text-[#CBD5E1]">
                          {l.productCode} · {formatInr(l.outstandingInr, true)} · {l.assetClass}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center gap-1.5 text-[12px] font-semibold text-[#0F172A] dark:text-white">
                  <CreditCard className="w-3.5 h-3.5 text-[#64748B]" aria-hidden="true" />
                  Tokenized Cards
                </div>
                <div className="space-y-1.5 text-[11px]">
                  {profileDetail.cards.map((card) => (
                    <div key={card.cardToken} className="p-2 rounded border border-[#E2E8F0] dark:border-[#1E293B] font-mono">
                      <div className="text-[#0F172A] dark:text-white font-semibold">
                        {card.network} · {card.cardToken}
                      </div>
                      <div className="text-[#64748B] dark:text-[#94A3B8]">
                        {card.variant} · Limit {formatInr(card.limitInr, true)}
                      </div>
                    </div>
                  ))}
                  <div className="text-[10px] text-[#64748B] dark:text-[#94A3B8]">
                    Zero raw PAN/PIN/CVV stored
                  </div>
                </div>
              </div>
            </div>

            {/* Recent Transactions */}
            <div className="space-y-1.5">
              <div className="text-[12px] font-semibold text-[#0F172A] dark:text-white">
                Recent Transactions ({profileDetail.recentTxns.length})
              </div>
              {profileDetail.recentTxns.length === 0 ? (
                <p className="text-[11.5px] text-[#64748B] dark:text-[#94A3B8]">
                  No recent transactions in active date range.
                </p>
              ) : (
                <div className="divide-y divide-[#E2E8F0] dark:divide-[#1E293B] border border-[#E2E8F0] dark:border-[#1E293B] rounded-md text-[11px] font-mono">
                  {profileDetail.recentTxns.map((tx) => (
                    <div key={tx.transactionId} className="px-3 py-1.5 flex items-center justify-between gap-2">
                      <span className="text-[#334155] dark:text-[#CBD5E1]">{tx.channel} · {tx.transactionType}</span>
                      <span className="text-[#0F172A] dark:text-white tabular-nums">{formatInr(tx.amountInr)}</span>
                      <span className="text-[#64748B] dark:text-[#94A3B8]">{tx.status}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </aside>
        )}
      </div>
    </div>
  );
}

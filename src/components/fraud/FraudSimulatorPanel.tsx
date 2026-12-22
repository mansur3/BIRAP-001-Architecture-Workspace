import { useMemo, useState } from 'react';
import { PlusCircle, RotateCcw, ShieldAlert } from 'lucide-react';
import {
  ADVISORY_DISCLAIMER,
  DEFAULT_RULE_THRESHOLDS,
  FRAUD_RULE_SPECS,
  scoreTransactionHybrid,
  type FraudSimInput,
  type HybridScoreResult,
} from '../../data/fraudEngine';
import type { FraudRuleThresholds } from '../../types/platform';

interface FraudSimulatorPanelProps {
  thresholds: FraudRuleThresholds;
  onChangeThresholds: (next: FraudRuleThresholds) => void;
  canEnqueue: boolean;
  onEnqueueAlert: (input: FraudSimInput, result: HybridScoreResult) => void;
}

export function FraudSimulatorPanel({
  thresholds,
  onChangeThresholds,
  canEnqueue,
  onEnqueueAlert,
}: FraudSimulatorPanelProps) {
  const [input, setInput] = useState<FraudSimInput>({
    amountInr: 98500,
    channel: 'UPI',
    txnsIn10m: 4,
    spendShiftMultiplier: 3.5,
    newDevice: true,
    unusualGeo: false,
    unusualBeneficiary: true,
    suspiciousAccountLink: false,
  });
  const [ranOnce, setRanOnce] = useState(true);
  const [notice, setNotice] = useState<string | null>(null);

  const result = useMemo(
    () => scoreTransactionHybrid(input, thresholds),
    [input, thresholds]
  );

  const bandColor =
    result.band === 'High'
      ? 'text-[#B91C1C] dark:text-[#FCA5A5]'
      : result.band === 'Medium'
      ? 'text-[#B45309] dark:text-[#FBBF24]'
      : 'text-[#0F766E] dark:text-[#5EEAD4]';

  const bandBorder =
    result.band === 'High'
      ? 'border-[#FCA5A5] dark:border-[#991B1B] bg-[#FEF2F2] dark:bg-[#7F1D1D]/20'
      : result.band === 'Medium'
      ? 'border-[#FCD34D] dark:border-[#B45309] bg-[#FFFBEB] dark:bg-[#78350F]/20'
      : 'border-[#99F6E4] dark:border-[#0F766E] bg-[#F0FDFA] dark:bg-[#134E4A]/20';

  const handleEnqueue = () => {
    onEnqueueAlert(input, result);
    setNotice(
      `Enqueued simulated ${input.channel} event (Score ${result.compositeScore}/100 · ${result.band}) as "New" alert in Lifecycle Queue and logged to Audit_Log.`
    );
  };

  return (
    <div className="space-y-5">
      {/* Advisory Disclaimer */}
      <div className="px-4 py-2.5 rounded-md border border-[#CBD5E1] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#162032] flex flex-wrap items-center justify-between gap-2 text-[12.5px]">
        <div className="flex items-center gap-2 text-[#0F172A] dark:text-[#F1F5F9] font-medium">
          <ShieldAlert className="w-4 h-4 text-[#B45309] dark:text-[#FBBF24] shrink-0" aria-hidden="true" />
          {ADVISORY_DISCLAIMER}
        </div>
        <span className="font-mono text-[11.5px] text-[#0F766E] dark:text-[#5EEAD4]">
          Bands: 0–30 Low · 31–70 Medium · 71–100 High
        </span>
      </div>

      {notice && (
        <div className="px-4 py-2.5 rounded-md border border-[#99F6E4] dark:border-[#0F766E] bg-[#F0FDFA] dark:bg-[#134E4A]/20 text-[12.5px] text-[#0F172A] dark:text-[#E2E8F0]">
          {notice}
        </div>
      )}

      {/* Simulator Input + Live Hybrid Result */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
        {/* Left: Live Transaction Event Builder */}
        <div className="xl:col-span-5 bg-white dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#1E293B] rounded-lg p-5 space-y-4">
          <div>
            <h2 className="text-[15px] font-semibold text-[#0F172A] dark:text-white">
              Transaction Event Simulator
            </h2>
            <p className="text-[12px] text-[#64748B] dark:text-[#94A3B8]">
              POST /api/v1/fraud/score · Live hybrid RULE + ML-001 XGBoost + ML-002 Isolation Forest
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label htmlFor="fraud-sim-amt" className="block text-[12px] font-medium text-[#475569] dark:text-[#CBD5E1] mb-1">
                Amount (INR)
              </label>
              <input
                id="fraud-sim-amt"
                type="number"
                min={100}
                max={2000000}
                step={500}
                value={input.amountInr}
                onChange={(e) => setInput((p) => ({ ...p, amountInr: Math.max(0, Number(e.target.value) || 0) }))}
                className="w-full px-3 py-2 text-[12.5px] font-mono bg-[#F8FAFC] dark:bg-[#162032] border border-[#CBD5E1] dark:border-[#334155] rounded-md text-[#0F172A] dark:text-white"
              />
            </div>
            <div>
              <label htmlFor="fraud-sim-ch" className="block text-[12px] font-medium text-[#475569] dark:text-[#CBD5E1] mb-1">
                Payment Channel
              </label>
              <select
                id="fraud-sim-ch"
                value={input.channel}
                onChange={(e) => setInput((p) => ({ ...p, channel: e.target.value as FraudSimInput['channel'] }))}
                className="w-full px-3 py-2 text-[12.5px] bg-[#F8FAFC] dark:bg-[#162032] border border-[#CBD5E1] dark:border-[#334155] rounded-md text-[#0F172A] dark:text-white"
              >
                <option value="UPI">UPI</option>
                <option value="IMPS">IMPS</option>
                <option value="CARD_ONLINE">Card Online (CNP)</option>
                <option value="NEFT">NEFT</option>
                <option value="RTGS">RTGS</option>
              </select>
            </div>
            <div>
              <label htmlFor="fraud-sim-vel" className="block text-[12px] font-medium text-[#475569] dark:text-[#CBD5E1] mb-1">
                Txns in last 10m
              </label>
              <input
                id="fraud-sim-vel"
                type="number"
                min={1}
                max={20}
                value={input.txnsIn10m}
                onChange={(e) => setInput((p) => ({ ...p, txnsIn10m: Math.max(1, Number(e.target.value) || 1) }))}
                className="w-full px-3 py-2 text-[12.5px] font-mono bg-[#F8FAFC] dark:bg-[#162032] border border-[#CBD5E1] dark:border-[#334155] rounded-md text-[#0F172A] dark:text-white"
              />
            </div>
            <div>
              <label htmlFor="fraud-sim-shift" className="block text-[12px] font-medium text-[#475569] dark:text-[#CBD5E1] mb-1">
                Spend Shift (× 30d avg)
              </label>
              <input
                id="fraud-sim-shift"
                type="number"
                min={0.5}
                max={10}
                step={0.5}
                value={input.spendShiftMultiplier}
                onChange={(e) => setInput((p) => ({ ...p, spendShiftMultiplier: Math.max(0.5, Number(e.target.value) || 1) }))}
                className="w-full px-3 py-2 text-[12.5px] font-mono bg-[#F8FAFC] dark:bg-[#162032] border border-[#CBD5E1] dark:border-[#334155] rounded-md text-[#0F172A] dark:text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1 text-[12.5px] text-[#334155] dark:text-[#CBD5E1]">
            {[
              { key: 'newDevice' as const, label: 'New device token (RULE-003)' },
              { key: 'unusualGeo' as const, label: 'Unusual geo / travel (RULE-004)' },
              { key: 'unusualBeneficiary' as const, label: 'First-time payee (RULE-005)' },
              { key: 'suspiciousAccountLink' as const, label: 'Suspicious account link (RULE-007)' },
            ].map((flag) => (
              <label key={flag.key} className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={input[flag.key]}
                  onChange={(e) => setInput((p) => ({ ...p, [flag.key]: e.target.checked }))}
                  className="w-4 h-4 accent-[#1E3A5F] dark:accent-[#3B82F6]"
                />
                <span>{flag.label}</span>
              </label>
            ))}
          </div>

          <div className="flex flex-wrap gap-2 pt-2">
            <button
              type="button"
              onClick={() => setRanOnce(true)}
              className="flex-1 px-4 py-2 text-[12.5px] font-medium text-white bg-[#1E3A5F] hover:bg-[#152C49] dark:bg-[#2563EB] dark:hover:bg-[#1D4ED8] rounded-md transition-colors cursor-pointer"
            >
              Score Transaction Live
            </button>
            <button
              type="button"
              disabled={!canEnqueue}
              onClick={handleEnqueue}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-[12.5px] font-medium rounded-md border border-[#CBD5E1] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#162032] text-[#0F172A] dark:text-white hover:bg-[#E2E8F0] dark:hover:bg-[#1E293B] disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
              title={canEnqueue ? 'Add scored event as New alert in Lifecycle Queue' : 'Requires Fraud Analyst role (separation of duties)'}
            >
              <PlusCircle className="w-3.5 h-3.5" aria-hidden="true" />
              Enqueue Alert
            </button>
          </div>
        </div>

        {/* Right: Hybrid Score Readout, Component Bars & Latency Waterfall */}
        <div className="xl:col-span-7 bg-white dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#1E293B] rounded-lg p-5 flex flex-col justify-between space-y-5">
          {ranOnce && (
            <>
              <div className={`rounded-lg border p-4 flex flex-wrap items-center justify-between gap-4 ${bandBorder}`}>
                <div>
                  <div className="text-[11.5px] font-medium text-[#475569] dark:text-[#CBD5E1]">
                    Composite Hybrid Risk Score (40% Rules · 40% ML-001 · 20% ML-002)
                  </div>
                  <div className="flex items-baseline gap-3 mt-1">
                    <span className={`text-[36px] font-bold font-display tabular-nums leading-none ${bandColor}`}>
                      {result.compositeScore}
                    </span>
                    <span className="text-[13px] font-mono text-[#64748B] dark:text-[#94A3B8]">/ 100</span>
                    <span className={`text-[15px] font-bold ${bandColor}`}>
                      {result.band} Risk Band
                    </span>
                  </div>
                </div>
                <div className="text-right font-mono text-[12px] space-y-0.5 tabular-nums">
                  <div className="text-[#0F766E] dark:text-[#5EEAD4] font-semibold">
                    Total Latency: {result.totalLatencyMs} ms (SLA ≤ 2,000 ms)
                  </div>
                  <div className="text-[#475569] dark:text-[#94A3B8]">
                    auto_block_executed: <strong>false</strong>
                  </div>
                </div>
              </div>

              {/* 3-Component Breakdown Bars */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                {[
                  { label: 'Rule Engine (40%)', score: result.ruleScore, color: 'bg-[#1E3A5F] dark:bg-[#3B82F6]' },
                  { label: 'ML-001 XGBoost (40%)', score: result.ml001XgbScore, color: 'bg-[#0F766E] dark:bg-[#14B8A6]' },
                  { label: 'ML-002 IsoForest (20%)', score: result.ml002IsoScore, color: 'bg-[#B45309] dark:bg-[#F59E0B]' },
                ].map((m) => (
                  <div key={m.label} className="space-y-1.5">
                    <div className="flex items-center justify-between text-[11.5px]">
                      <span className="text-[#475569] dark:text-[#CBD5E1] font-medium">{m.label}</span>
                      <span className="font-mono font-semibold text-[#0F172A] dark:text-white tabular-nums">
                        {m.score}
                      </span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-[#E2E8F0] dark:bg-[#1E293B] overflow-hidden">
                      <div className={`h-full rounded-full transition-all ${m.color}`} style={{ width: `${m.score}%` }} />
                    </div>
                  </div>
                ))}
              </div>

              {/* Triggered Rules + Latency Pipeline */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-3 border-t border-[#E2E8F0] dark:border-[#1E293B]">
                <div>
                  <h3 className="text-[12.5px] font-semibold text-[#0F172A] dark:text-white mb-2">
                    Triggered Rules ({result.triggeredRules.length})
                  </h3>
                  {result.triggeredRules.length === 0 ? (
                    <div className="text-[12px] text-[#64748B] dark:text-[#94A3B8]">
                      No rule thresholds crossed. Score reflects ML baseline only.
                    </div>
                  ) : (
                    <ul className="space-y-1.5 text-[11.5px]">
                      {result.triggeredRules.map((tr) => (
                        <li key={tr.ruleId} className="flex items-start justify-between gap-2">
                          <div>
                            <span className="font-mono font-semibold text-[#0F172A] dark:text-white">{tr.ruleId}</span>{' '}
                            <span className="text-[#475569] dark:text-[#CBD5E1]">{tr.title}</span>
                            <div className="text-[10.5px] text-[#64748B] dark:text-[#94A3B8]">{tr.detail}</div>
                          </div>
                          <span className="font-mono font-semibold text-[#B45309] dark:text-[#FBBF24] shrink-0 tabular-nums">
                            +{tr.contribution}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div>
                  <h3 className="text-[12.5px] font-semibold text-[#0F172A] dark:text-white mb-2">
                    p95 ≤ 2s Scoring Pipeline Breakdown
                  </h3>
                  <div className="space-y-1.5 text-[11.5px]">
                    {result.latencyPipeline.map((lp) => (
                      <div key={lp.stage} className="flex items-center justify-between gap-2 font-mono tabular-nums">
                        <span className="font-sans text-[#475569] dark:text-[#CBD5E1]">{lp.stage}</span>
                        <span className="text-[#0F766E] dark:text-[#5EEAD4]">{lp.ms} ms</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Configurable Rule Threshold Sliders (RULE-001 to RULE-007) */}
      <div className="bg-white dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#1E293B] rounded-lg p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-[15px] font-semibold text-[#0F172A] dark:text-white">
              Configurable Rule Engine Thresholds (RULE-001 to RULE-007)
            </h2>
            <p className="text-[12px] text-[#64748B] dark:text-[#94A3B8]">
              Adjust thresholds to observe live sensitivity impact on composite risk scoring and rule triggers.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onChangeThresholds(DEFAULT_RULE_THRESHOLDS)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[12px] font-medium rounded-md border border-[#CBD5E1] dark:border-[#334155] text-[#334155] dark:text-[#E2E8F0] hover:bg-[#F1F5F9] dark:hover:bg-[#1E293B] cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            Reset Defaults
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
          {FRAUD_RULE_SPECS.map((spec) => {
            const val = thresholds[spec.key];
            const displayVal =
              spec.unit === 'INR'
                ? `₹${val.toLocaleString('en-IN')}`
                : spec.unit === 'x'
                ? `${val.toFixed(1)}×`
                : `${val} ${spec.unit}`;
            return (
              <div
                key={spec.id}
                className="p-3.5 rounded-md border border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#162032]/50 space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2 text-[12px]">
                  <label htmlFor={`slider-${spec.id}`} className="font-mono font-semibold text-[#0F172A] dark:text-white">
                    {spec.id}
                  </label>
                  <span className="font-mono font-semibold text-[#0F766E] dark:text-[#5EEAD4] tabular-nums">
                    {displayVal}
                  </span>
                </div>
                <div className="text-[12px] font-medium text-[#334155] dark:text-[#E2E8F0]">
                  {spec.title}
                </div>
                <input
                  id={`slider-${spec.id}`}
                  type="range"
                  min={spec.min}
                  max={spec.max}
                  step={spec.step}
                  value={val}
                  onChange={(e) =>
                    onChangeThresholds({
                      ...thresholds,
                      [spec.key]: Number(e.target.value),
                    })
                  }
                  className="w-full h-1.5 rounded-lg appearance-none bg-[#CBD5E1] dark:bg-[#334155] accent-[#1E3A5F] dark:accent-[#3B82F6] cursor-pointer"
                />
                <div className="text-[10.5px] text-[#64748B] dark:text-[#94A3B8] leading-snug">
                  {spec.description}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

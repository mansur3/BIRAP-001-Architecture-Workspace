import type { AuditLogEntry, FinOpsInputs, PiiVisibility, RoleName } from '../types/platform';

export function formatInr(amount: number, compact = false): string {
  if (compact) {
    const abs = Math.abs(amount);
    const sign = amount < 0 ? '-' : '';
    if (abs >= 1e7) return `${sign}₹${(abs / 1e7).toFixed(2)} Cr`;
    if (abs >= 1e5) return `${sign}₹${(abs / 1e5).toFixed(2)} L`;
    if (abs >= 1e3) return `${sign}₹${(abs / 1e3).toFixed(1)} K`;
  }
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: amount % 1 === 0 ? 0 : 2,
  }).format(amount);
}

export function formatUsd(amountInr: number, fxRate = 84.5, compact = false): string {
  const usd = amountInr / fxRate;
  if (compact) {
    const abs = Math.abs(usd);
    const sign = usd < 0 ? '-' : '';
    if (abs >= 1e6) return `${sign}$${(abs / 1e6).toFixed(2)}M`;
    if (abs >= 1e3) return `${sign}$${(abs / 1e3).toFixed(1)}K`;
  }
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(usd);
}

export function maskAccountNumber(raw: string, visibility: PiiVisibility): string {
  if (visibility === 'FULL') return raw;
  const digits = raw.replace(/\D/g, '');
  const last4 = digits.slice(-4) || '0000';
  if (visibility === 'NONE') return 'REDACTED';
  return `XXXX-XXXX-${last4}`;
}

export function maskPan(raw: string, token: string, visibility: PiiVisibility): string {
  if (visibility === 'FULL') return raw;
  if (visibility === 'PARTIAL') return `${raw.slice(0, 2)}XXXXX${raw.slice(-2)}`;
  if (visibility === 'MASKED') return token;
  return 'REDACTED';
}

export function maskAadhaar(raw: string, visibility: PiiVisibility): string {
  if (visibility === 'NONE') return 'REDACTED';
  const last4 = raw.replace(/\D/g, '').slice(-4);
  if (visibility === 'FULL') return `XXXX-XXXX-${last4} (e-KYC)`;
  return `XXXX-XXXX-${last4}`;
}

export function maskName(raw: string, visibility: PiiVisibility): string {
  if (visibility === 'FULL' || visibility === 'PARTIAL') return raw;
  if (visibility === 'NONE') return 'Aggregate Entity';
  return raw
    .split(' ')
    .map((part) => (part.length <= 1 ? part : `${part[0]}${'*'.repeat(Math.min(part.length - 1, 5))}`))
    .join(' ');
}

export function maskMobile(raw: string, visibility: PiiVisibility): string {
  if (visibility === 'FULL') return raw;
  if (visibility === 'NONE') return 'REDACTED';
  const digits = raw.replace(/\D/g, '');
  return `+91 XXXXX ${digits.slice(-4)}`;
}

// Deterministic synchronous SHA-256-like 64-hex digest using two-pass mixing so
// audit hash chains verify synchronously in both browser and node:test without async crypto drift.
export function computeChainHash(input: string): string {
  const words = new Uint32Array(8);
  words[0] = 0x6a09e667;
  words[1] = 0xbb67ae85;
  words[2] = 0x3c6ef372;
  words[3] = 0xa54ff53a;
  words[4] = 0x510e527f;
  words[5] = 0x9b05688c;
  words[6] = 0x1f83d9ab;
  words[7] = 0x5be0cd19;

  for (let i = 0; i < input.length; i++) {
    const ch = input.charCodeAt(i);
    const idx = i & 7;
    words[idx] = Math.imul(words[idx] ^ ch, 0x01000193) >>> 0;
    const next = (idx + 1) & 7;
    words[next] = (words[next] + ((words[idx] << 7) | (words[idx] >>> 25))) >>> 0;
  }

  for (let r = 0; r < 16; r++) {
    const a = r & 7;
    const b = (r + 3) & 7;
    words[a] = Math.imul(words[a] ^ (words[b] >>> 3) ^ (r * 0x9e3779b1), 0x85ebca6b) >>> 0;
  }

  return Array.from(words)
    .map((w) => w.toString(16).padStart(8, '0'))
    .join('');
}

export function buildAuditEntry(
  prevEntry: AuditLogEntry | null,
  params: {
    auditId: string;
    timestamp: string;
    actorId: string;
    actorRole: RoleName;
    action: string;
    resourceType: string;
    resourceId: string;
    outcome: 'ALLOWED' | 'DENIED';
    branchScope: string;
    detail: string;
  }
): AuditLogEntry {
  const index = prevEntry ? prevEntry.index + 1 : 0;
  const prevHash = prevEntry ? prevEntry.recordHash : '0'.repeat(64);
  const canonical = [
    index,
    params.auditId,
    params.timestamp,
    params.actorId,
    params.actorRole,
    params.action,
    params.resourceType,
    params.resourceId,
    params.outcome,
    params.branchScope,
    params.detail,
    prevHash,
  ].join('|');

  return {
    index,
    ...params,
    prevHash,
    recordHash: computeChainHash(canonical),
  };
}

export interface AuditChainVerification {
  valid: boolean;
  totalEntries: number;
  brokenAtIndex: number | null;
  reason: string | null;
}

export function verifyAuditChain(entries: AuditLogEntry[]): AuditChainVerification {
  if (entries.length === 0) {
    return { valid: true, totalEntries: 0, brokenAtIndex: null, reason: null };
  }
  for (let i = 0; i < entries.length; i++) {
    const entry = entries[i];
    const expectedPrev = i === 0 ? '0'.repeat(64) : entries[i - 1].recordHash;
    if (entry.prevHash !== expectedPrev) {
      return {
        valid: false,
        totalEntries: entries.length,
        brokenAtIndex: i,
        reason: `prevHash mismatch at entry #${entry.index} (${entry.auditId})`,
      };
    }
    const canonical = [
      entry.index,
      entry.auditId,
      entry.timestamp,
      entry.actorId,
      entry.actorRole,
      entry.action,
      entry.resourceType,
      entry.resourceId,
      entry.outcome,
      entry.branchScope,
      entry.detail,
      entry.prevHash,
    ].join('|');
    const recomputed = computeChainHash(canonical);
    if (entry.recordHash !== recomputed) {
      return {
        valid: false,
        totalEntries: entries.length,
        brokenAtIndex: i,
        reason: `recordHash tampered at entry #${entry.index} (${entry.auditId})`,
      };
    }
  }
  return { valid: true, totalEntries: entries.length, brokenAtIndex: null, reason: null };
}

export interface FinOpsBreakdown {
  items: Array<{ category: string; monthlyInr: number; monthlyUsd: number; driver: string }>;
  totalMonthlyInr: number;
  totalMonthlyUsd: number;
  annualInr: number;
  annualUsd: number;
  costPerMillionEventsInr: number;
  fxRate: number;
}

export function calculateFinOpsEstimate(inputs: FinOpsInputs): FinOpsBreakdown {
  const fxRate = 84.5;
  const scaleFactor = inputs.dailyTxnMillions / 10;
  const peakFactor = inputs.peakTps / 1200;
  const userFactor = inputs.concurrentUsers / 500;
  const hotFactor = inputs.hotRetentionDays / 180;
  const archiveFactor = inputs.archiveYears / 7;

  const ingestionInr = Math.round(1180000 * (0.55 * scaleFactor + 0.45 * peakFactor));
  const lakehouseComputeInr = Math.round(2450000 * (0.65 * scaleFactor + 0.35 * userFactor));
  const lakehouseStorageInr = Math.round(920000 * scaleFactor * (0.55 * hotFactor + 0.45 * archiveFactor));
  const fraudFeatureStoreInr = Math.round(1340000 * (0.4 * scaleFactor + 0.6 * peakFactor));
  const biApiGatewayInr = Math.round(1080000 * (0.35 * scaleFactor + 0.65 * userFactor));
  const securitySiemInr = Math.round(760000 * (0.7 + 0.3 * hotFactor));
  const drMultiplier = inputs.drStrategy === 'WARM_STANDBY' ? 0.32 : 0.14;
  const baseSubtotal =
    ingestionInr +
    lakehouseComputeInr +
    lakehouseStorageInr +
    fraudFeatureStoreInr +
    biApiGatewayInr +
    securitySiemInr;
  const drInr = Math.round(baseSubtotal * drMultiplier);

  const items = [
    { category: 'Streaming & Kafka (MSK)', monthlyInr: ingestionInr, monthlyUsd: Math.round(ingestionInr / fxRate), driver: `${inputs.dailyTxnMillions}M events/day · ${inputs.peakTps} TPS peak` },
    { category: 'Lakehouse Compute (Spark/Delta)', monthlyInr: lakehouseComputeInr, monthlyUsd: Math.round(lakehouseComputeInr / fxRate), driver: 'Bronze/Silver/Gold + Recon + AML batch' },
    { category: 'Object Storage & Archive', monthlyInr: lakehouseStorageInr, monthlyUsd: Math.round(lakehouseStorageInr / fxRate), driver: `${inputs.hotRetentionDays}d hot · ${inputs.archiveYears}y PMLA archive` },
    { category: 'Fraud Hot-Path & Feature Store', monthlyInr: fraudFeatureStoreInr, monthlyUsd: Math.round(fraudFeatureStoreInr / fxRate), driver: 'Redis cluster + online XGB scoring (<=2s)' },
    { category: 'API Gateway, BI & Compute', monthlyInr: biApiGatewayInr, monthlyUsd: Math.round(biApiGatewayInr / fxRate), driver: `${inputs.concurrentUsers} concurrent users (<=500ms API)` },
    { category: 'Governance, KMS & CERT-In SIEM', monthlyInr: securitySiemInr, monthlyUsd: Math.round(securitySiemInr / fxRate), driver: '180d ICT logs, tokenization & lineage' },
    { category: `Multi-Region DR (${inputs.drStrategy === 'WARM_STANDBY' ? 'Warm Standby' : 'Pilot Light'})`, monthlyInr: drInr, monthlyUsd: Math.round(drInr / fxRate), driver: 'Mumbai -> Hyderabad (RPO 5m / RTO 60m)' },
  ];

  const totalMonthlyInr = items.reduce((acc, i) => acc + i.monthlyInr, 0);
  const totalMonthlyUsd = Math.round(totalMonthlyInr / fxRate);
  const monthlyEventsMillions = Math.max(inputs.dailyTxnMillions * 30, 1);

  return {
    items,
    totalMonthlyInr,
    totalMonthlyUsd,
    annualInr: totalMonthlyInr * 12,
    annualUsd: totalMonthlyUsd * 12,
    costPerMillionEventsInr: Math.round(totalMonthlyInr / monthlyEventsMillions),
    fxRate,
  };
}

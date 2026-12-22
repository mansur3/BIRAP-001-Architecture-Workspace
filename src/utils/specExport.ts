import {
  PLATFORM_IDENTITY,
  SCALE_METRICS,
  SLA_REQUIREMENTS,
  REGULATORY_ANCHORS,
  OUT_OF_SCOPE_ITEMS,
  RBAC_ROLES,
} from '../data/overview';
import { PROBLEM_SOLUTIONS } from '../data/problems';
import { RELEASES, ROADMAP_MODULES } from '../data/roadmap';
import { SCHEMA_ENTITIES, REQUIRED_TRANSACTION_FIELDS } from '../data/schemas';
import { OPENAPI_ENDPOINTS } from '../data/openapi';
import type {
  ProblemSolution,
  RoadmapModule,
  OpenApiEndpoint,
  ReleaseCode,
  SchemaEntity,
} from '../types/blueprint';

export function filterProblems(
  items: ProblemSolution[],
  query: string,
  release: ReleaseCode | 'ALL',
  domain: string
): ProblemSolution[] {
  const q = query.trim().toLowerCase();
  return items.filter((item) => {
    if (release !== 'ALL' && item.release !== release) return false;
    if (domain !== 'ALL' && item.domain !== domain) return false;
    if (!q) return true;
    return (
      item.id.toLowerCase().includes(q) ||
      item.title.toLowerCase().includes(q) ||
      item.rootCause.toLowerCase().includes(q) ||
      item.technicalControl.toLowerCase().includes(q) ||
      item.apiEndpoint.toLowerCase().includes(q) ||
      item.kpiMetric.toLowerCase().includes(q)
    );
  });
}

export function filterModules(
  items: RoadmapModule[],
  release: ReleaseCode | 'ALL',
  query: string
): RoadmapModule[] {
  const q = query.trim().toLowerCase();
  return items.filter((item) => {
    if (release !== 'ALL' && item.release !== release) return false;
    if (!q) return true;
    return (
      item.code.toLowerCase().includes(q) ||
      item.name.toLowerCase().includes(q) ||
      item.summary.toLowerCase().includes(q) ||
      item.owner.toLowerCase().includes(q) ||
      item.deliverables.some((d) => d.toLowerCase().includes(q))
    );
  });
}

export function filterEndpoints(
  items: OpenApiEndpoint[],
  tag: string,
  method: 'ALL' | 'GET' | 'POST',
  query: string
): OpenApiEndpoint[] {
  const q = query.trim().toLowerCase();
  return items.filter((item) => {
    if (tag !== 'ALL' && item.tag !== tag) return false;
    if (method !== 'ALL' && item.method !== method) return false;
    if (!q) return true;
    return (
      item.path.toLowerCase().includes(q) ||
      item.summary.toLowerCase().includes(q) ||
      item.operationId.toLowerCase().includes(q) ||
      item.rbacScopes.some((s) => s.toLowerCase().includes(q))
    );
  });
}

export interface BlueprintIntegrityReport {
  valid: boolean;
  problemCount: number;
  releaseCount: number;
  moduleCount: number;
  entityCount: number;
  transactionFieldCount: number;
  endpointCount: number;
  missingTransactionFields: string[];
  brokenProblemEndpointRefs: string[];
  missingIdempotencyOnPost: string[];
}

export function validateBlueprintIntegrity(): BlueprintIntegrityReport {
  const endpointIds = new Set(OPENAPI_ENDPOINTS.map((e) => e.id));
  const txnEntity = SCHEMA_ENTITIES.find((e) => e.id === 'transaction');
  const txnColNames = new Set((txnEntity?.columns ?? []).map((c) => c.name));

  const missingTransactionFields = REQUIRED_TRANSACTION_FIELDS.filter(
    (field) => !txnColNames.has(field)
  );
  const brokenProblemEndpointRefs = PROBLEM_SOLUTIONS.filter(
    (bp) => !endpointIds.has(bp.apiEndpointId)
  ).map((bp) => `${bp.id}->${bp.apiEndpointId}`);
  const missingIdempotencyOnPost = OPENAPI_ENDPOINTS.filter(
    (ep) => ep.method === 'POST' && (!ep.idempotencyRequired || !ep.idempotencyHeader)
  ).map((ep) => `${ep.method} ${ep.path}`);

  const valid =
    PROBLEM_SOLUTIONS.length === 10 &&
    RELEASES.length === 4 &&
    ROADMAP_MODULES.length === 12 &&
    SCHEMA_ENTITIES.length === 12 &&
    OPENAPI_ENDPOINTS.length === 13 &&
    missingTransactionFields.length === 0 &&
    brokenProblemEndpointRefs.length === 0 &&
    missingIdempotencyOnPost.length === 0;

  return {
    valid,
    problemCount: PROBLEM_SOLUTIONS.length,
    releaseCount: RELEASES.length,
    moduleCount: ROADMAP_MODULES.length,
    entityCount: SCHEMA_ENTITIES.length,
    transactionFieldCount: txnEntity?.columns.length ?? 0,
    endpointCount: OPENAPI_ENDPOINTS.length,
    missingTransactionFields,
    brokenProblemEndpointRefs,
    missingIdempotencyOnPost,
  };
}

export function generateMarkdownSpec(): string {
  const lines: string[] = [
    `# ${PLATFORM_IDENTITY.code}: ${PLATFORM_IDENTITY.name} (${PLATFORM_IDENTITY.version})`,
    '',
    `**Target Profile:** ${PLATFORM_IDENTITY.targetProfile}  `,
    `**Data Residency:** ${PLATFORM_IDENTITY.dataResidency}  `,
    `**Architecture Style:** ${PLATFORM_IDENTITY.architectureStyle}`,
    '',
    '## 1. Scale Envelope',
    '',
    '| Dimension | Target | Detail | Basis |',
    '| :--- | :--- | :--- | :--- |',
    ...SCALE_METRICS.map((m) => `| ${m.label} | ${m.value} | ${m.detail} | ${m.basis} |`),
    '',
    '## 2. SLAs & Non-Functional Requirements',
    '',
    '| Category | Metric | Target | Window | Verification |',
    '| :--- | :--- | :--- | :--- | :--- |',
    ...SLA_REQUIREMENTS.map(
      (s) => `| ${s.category} | ${s.metric} | ${s.target} | ${s.measurementWindow} | ${s.verificationMethod} |`
    ),
    '',
    '## 3. Regulatory & Compliance Anchors',
    '',
    '| Framework | Authority | Key Controls | Platform Mapping |',
    '| :--- | :--- | :--- | :--- |',
    ...REGULATORY_ANCHORS.map(
      (r) => `| ${r.framework} | ${r.authority} | ${r.controlsEnforced} | ${r.platformMapping} |`
    ),
    '',
    '## 4. Strictly Out of Scope (v1.0)',
    '',
    ...OUT_OF_SCOPE_ITEMS.map((o) => `- **${o.boundary}**: ${o.rationale} *(Control: ${o.v1Control})*`),
    '',
    '## 5. Business Problem-to-Solution Matrix (BP-001 to BP-010)',
    '',
    '| ID | Challenge | Release | Root Cause | Technical Control | API Endpoint | KPI Target |',
    '| :--- | :--- | :--- | :--- | :--- | :--- | :--- |',
    ...PROBLEM_SOLUTIONS.map(
      (p) =>
        `| ${p.id} | ${p.title} | ${p.release} | ${p.rootCause} | ${p.technicalControl} | \`${p.apiEndpoint}\` | ${p.target} |`
    ),
    '',
    '## 6. Release Roadmap (4 Releases / 12 Modules)',
    '',
  ];

  for (const rel of RELEASES) {
    lines.push(`### ${rel.title} (${rel.timeline})`);
    lines.push(`${rel.objective}`);
    lines.push(`- **Release Gate:** ${rel.gateCriteria}`);
    lines.push('');
    const mods = ROADMAP_MODULES.filter((m) => m.release === rel.code);
    for (const mod of mods) {
      lines.push(`- **${mod.code}. ${mod.name}** (${mod.owner}): ${mod.summary}`);
      lines.push(`  - Exit Criteria: ${mod.exitCriteria}`);
    }
    lines.push('');
  }

  lines.push('## 7. RBAC Matrix & Data Masking');
  lines.push('');
  lines.push('| Role | Scopes | Data Masking Policy |');
  lines.push('| :--- | :--- | :--- |');
  for (const role of RBAC_ROLES) {
    lines.push(`| \`${role.role}\` | ${role.scopes.map((s) => `\`${s}\``).join(', ')} | ${role.dataMasking} |`);
  }

  lines.push('');
  lines.push('## 8. Transaction 15-Field Canonical Data Dictionary');
  lines.push('');
  lines.push('| Field | SQL Type | Delta Type | Nullable | PII Class | Description |');
  lines.push('| :--- | :--- | :--- | :--- | :--- | :--- |');
  const txn = SCHEMA_ENTITIES.find((e) => e.id === 'transaction');
  if (txn) {
    for (const c of txn.columns) {
      lines.push(
        `| \`${c.name}\` | \`${c.sqlType}\` | \`${c.deltaType}\` | ${c.nullable ? 'YES' : 'NO'} | ${c.piiClass} | ${c.description} |`
      );
    }
  }

  return lines.join('\n');
}

export function generateSqlBundle(entities: SchemaEntity[] = SCHEMA_ENTITIES): string {
  const sections: string[] = [
    `-- =========================================================================`,
    `-- BIRAP-001: Banking Intelligence & Risk Analytics Platform (v1.0)`,
    `-- Complete Database (PostgreSQL) & Lakehouse (Delta Lake) DDL Bundle`,
    `-- Entities: ${entities.length} | Residency: India (ap-south-1)`,
    `-- Guardrail: Zero raw PIN, CVV, OTP, or password columns permitted`,
    `-- =========================================================================`,
    '',
    `CREATE SCHEMA IF NOT EXISTS birap_silver;`,
    `CREATE SCHEMA IF NOT EXISTS birap_gold;`,
    `CREATE SCHEMA IF NOT EXISTS birap_control;`,
    '',
  ];

  for (const entity of entities) {
    sections.push(`-- -------------------------------------------------------------------------`);
    sections.push(`-- Entity: ${entity.name} (${entity.tableName}) | Layer: ${entity.layer}`);
    sections.push(`-- Volume: ${entity.estimatedVolume} | Retention: ${entity.retentionPolicy}`);
    sections.push(`-- -------------------------------------------------------------------------`);
    sections.push(`-- [PostgreSQL Physical DDL]`);
    sections.push(entity.postgresDdl);
    sections.push('');
    sections.push(`-- [Delta Lake Spark SQL DDL]`);
    sections.push(entity.deltaLakeDdl);
    sections.push('');
  }

  return sections.join('\n');
}

function escapeYaml(value: string): string {
  if (/[:#[\]{}&*!|>'"%@`]/.test(value) || value.includes('\n')) {
    return JSON.stringify(value);
  }
  return value;
}

export function generateOpenApiYaml(endpoints: OpenApiEndpoint[] = OPENAPI_ENDPOINTS): string {
  const lines: string[] = [
    'openapi: 3.1.0',
    'info:',
    `  title: ${escapeYaml(`${PLATFORM_IDENTITY.code}: ${PLATFORM_IDENTITY.name}`)}`,
    '  version: 1.0.0',
    `  description: ${escapeYaml('Production OpenAPI 3.1 contracts for BIRAP-001. Advisory analytics only: no payment execution, no auto-freeze, no raw PIN/CVV storage.')}`,
    'servers:',
    '  - url: https://birap.internal.bank.in',
    '    description: India Primary Region (ap-south-1 Mumbai)',
    'security:',
    '  - oauth2Bearer: []',
    'paths:',
  ];

  const groupedByPath = new Map<string, OpenApiEndpoint[]>();
  for (const ep of endpoints) {
    const existing = groupedByPath.get(ep.path) ?? [];
    existing.push(ep);
    groupedByPath.set(ep.path, existing);
  }

  for (const [path, ops] of groupedByPath.entries()) {
    lines.push(`  ${path}:`);
    for (const op of ops) {
      lines.push(`    ${op.method.toLowerCase()}:`);
      lines.push(`      operationId: ${op.operationId}`);
      lines.push(`      tags: [${op.tag}]`);
      lines.push(`      summary: ${escapeYaml(op.summary)}`);
      lines.push(`      description: ${escapeYaml(op.description)}`);
      lines.push(`      x-birap-release: ${op.release}`);
      lines.push(`      x-birap-sla: ${escapeYaml(op.slaTarget)}`);
      lines.push(`      x-birap-pagination: ${op.pagination}`);
      lines.push(`      x-birap-idempotency-required: ${op.idempotencyRequired}`);
      lines.push(`      x-birap-rate-limit: ${escapeYaml(op.rateLimit)}`);
      lines.push('      security:');
      lines.push(`        - oauth2Bearer: [${op.rbacScopes.join(', ')}]`);

      if (op.parameters.length > 0) {
        lines.push('      parameters:');
        for (const p of op.parameters) {
          lines.push(`        - name: ${p.name}`);
          lines.push(`          in: ${p.location}`);
          lines.push(`          required: ${p.required}`);
          lines.push(`          description: ${escapeYaml(p.description)}`);
          lines.push('          schema:');
          lines.push(`            type: ${p.type}`);
          if (p.example) {
            lines.push(`            example: ${escapeYaml(p.example)}`);
          }
        }
      }

      if (op.requestSchemaName) {
        lines.push('      requestBody:');
        lines.push('        required: true');
        lines.push('        content:');
        lines.push('          application/json:');
        lines.push('            schema:');
        lines.push(`              $ref: '#/components/schemas/${op.requestSchemaName}'`);
      }

      lines.push('      responses:');
      for (const r of op.responses) {
        lines.push(`        '${r.status}':`);
        lines.push(`          description: ${escapeYaml(r.description)}`);
        if (r.status >= 200 && r.status < 300) {
          lines.push('          content:');
          lines.push('            application/json:');
          lines.push('              schema:');
          lines.push(`                $ref: '#/components/schemas/${op.responseSchemaName}'`);
        }
      }
    }
  }

  lines.push('components:');
  lines.push('  securitySchemes:');
  lines.push('    oauth2Bearer:');
  lines.push('      type: oauth2');
  lines.push('      description: Enterprise IdP OAuth 2.0 / OIDC JWT with mTLS sender-constrained tokens');
  lines.push('      flows:');
  lines.push('        clientCredentials:');
  lines.push('          tokenUrl: https://idp.internal.bank.in/oauth2/token');
  lines.push('          scopes:');

  const allScopes = Array.from(new Set(endpoints.flatMap((e) => e.rbacScopes))).sort();
  for (const sc of allScopes) {
    lines.push(`            ${sc}: ${escapeYaml(`Authorized scope for ${sc}`)}`);
  }

  lines.push('  schemas:');
  const schemaNames = Array.from(
    new Set(
      endpoints.flatMap((e) =>
        e.requestSchemaName ? [e.requestSchemaName, e.responseSchemaName] : [e.responseSchemaName]
      )
    )
  ).sort();
  for (const name of schemaNames) {
    lines.push(`    ${name}:`);
    lines.push('      type: object');
    lines.push(`      description: ${escapeYaml(`BIRAP-001 contract schema for ${name}`)}`);
  }

  return lines.join('\n');
}

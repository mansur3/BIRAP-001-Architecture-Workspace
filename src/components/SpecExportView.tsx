import { useMemo, useState } from 'react';
import { CheckCircle2, FileText, Database, FileCode2 } from 'lucide-react';
import {
  generateMarkdownSpec,
  generateSqlBundle,
  generateOpenApiYaml,
  validateBlueprintIntegrity,
} from '../utils/specExport';
import { CodeBlock } from './CodeBlock';

type BundleKind = 'markdown' | 'sql' | 'openapi';

export function SpecExportView() {
  const [kind, setKind] = useState<BundleKind>('markdown');

  const integrity = useMemo(() => validateBlueprintIntegrity(), []);
  const markdownSpec = useMemo(() => generateMarkdownSpec(), []);
  const sqlBundle = useMemo(() => generateSqlBundle(), []);
  const openApiYaml = useMemo(() => generateOpenApiYaml(), []);

  const activeSpec =
    kind === 'markdown'
      ? {
          title: 'BIRAP-001 Architectural Foundation Spec',
          language: 'markdown',
          code: markdownSpec,
          fileName: 'BIRAP-001_FOUNDATION.md',
        }
      : kind === 'sql'
      ? {
          title: 'BIRAP-001 PostgreSQL & Delta Lake DDL Bundle (12 Entities)',
          language: 'sql',
          code: sqlBundle,
          fileName: 'birap_schema_ddl.sql',
        }
      : {
          title: 'BIRAP-001 OpenAPI 3.1.0 Contract Bundle (13 Endpoints)',
          language: 'yaml',
          code: openApiYaml,
          fileName: 'birap_openapi_3.1.yaml',
        };

  return (
    <div className="space-y-6">
      <div className="pb-5 border-b border-[#E2E8F0]">
        <h1 className="text-[24px] font-bold tracking-tight text-[#0F172A]">
          Engineering Spec Bundle &amp; Export
        </h1>
        <p className="text-[14px] text-[#475569] mt-1">
          Copy or download the canonical Markdown blueprint, combined PostgreSQL and Delta Lake SQL DDL, or OpenAPI 3.1 YAML specification.
        </p>
      </div>

      {/* Integrity Verification Strip */}
      <section className="bg-white border border-[#E2E8F0] rounded-lg p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="w-5 h-5 text-[#0F766E] mt-0.5 shrink-0" aria-hidden="true" />
            <div>
              <h2 className="text-[15px] font-semibold text-[#0F172A]">
                Step 1 Blueprint Integrity Verified
              </h2>
              <p className="text-[12.5px] text-[#475569] mt-0.5">
                Cross-reference checks pass for all problem-to-API links, required Transaction fields, POST idempotency headers, and raw credential exclusions.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-x-6 gap-y-2 text-[12px] font-mono tabular-nums shrink-0">
            <div>
              <div className="text-[#64748B]">Problems</div>
              <div className="text-[#0F172A] font-semibold">{integrity.problemCount} / 10</div>
            </div>
            <div>
              <div className="text-[#64748B]">Modules</div>
              <div className="text-[#0F172A] font-semibold">{integrity.moduleCount} / 12</div>
            </div>
            <div>
              <div className="text-[#64748B]">Entities</div>
              <div className="text-[#0F172A] font-semibold">{integrity.entityCount} / 12</div>
            </div>
            <div>
              <div className="text-[#64748B]">Endpoints</div>
              <div className="text-[#0F172A] font-semibold">{integrity.endpointCount} / 13</div>
            </div>
          </div>
        </div>
      </section>

      {/* Bundle Selector Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4" role="tablist" aria-label="Specification bundle format">
        <button
          type="button"
          role="tab"
          aria-selected={kind === 'markdown'}
          onClick={() => setKind('markdown')}
          className={`text-left p-4 rounded-lg border transition-colors cursor-pointer ${
            kind === 'markdown'
              ? 'bg-white border-[#1E3A5F] ring-1 ring-[#1E3A5F]'
              : 'bg-white border-[#E2E8F0] hover:border-[#CBD5E1]'
          }`}
        >
          <div className="flex items-center gap-2 text-[14px] font-semibold text-[#0F172A]">
            <FileText className="w-4 h-4 text-[#1E3A5F]" aria-hidden="true" />
            Markdown Foundation Spec
          </div>
          <p className="text-[12.5px] text-[#64748B] mt-1">
            Scale, SLAs, regulatory matrix, BP-001–010, roadmap, RBAC, and 15-field dictionary.
          </p>
          <div className="text-[11.5px] font-mono text-[#64748B] mt-2">
            BIRAP-001_FOUNDATION.md
          </div>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={kind === 'sql'}
          onClick={() => setKind('sql')}
          className={`text-left p-4 rounded-lg border transition-colors cursor-pointer ${
            kind === 'sql'
              ? 'bg-white border-[#1E3A5F] ring-1 ring-[#1E3A5F]'
              : 'bg-white border-[#E2E8F0] hover:border-[#CBD5E1]'
          }`}
        >
          <div className="flex items-center gap-2 text-[14px] font-semibold text-[#0F172A]">
            <Database className="w-4 h-4 text-[#1E3A5F]" aria-hidden="true" />
            SQL &amp; Delta Lake DDL
          </div>
          <p className="text-[12.5px] text-[#64748B] mt-1">
            PostgreSQL physical tables, constraints, indexes, and Delta Spark SQL definitions.
          </p>
          <div className="text-[11.5px] font-mono text-[#64748B] mt-2">
            birap_schema_ddl.sql
          </div>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={kind === 'openapi'}
          onClick={() => setKind('openapi')}
          className={`text-left p-4 rounded-lg border transition-colors cursor-pointer ${
            kind === 'openapi'
              ? 'bg-white border-[#1E3A5F] ring-1 ring-[#1E3A5F]'
              : 'bg-white border-[#E2E8F0] hover:border-[#CBD5E1]'
          }`}
        >
          <div className="flex items-center gap-2 text-[14px] font-semibold text-[#0F172A]">
            <FileCode2 className="w-4 h-4 text-[#1E3A5F]" aria-hidden="true" />
            OpenAPI 3.1 YAML
          </div>
          <p className="text-[12.5px] text-[#64748B] mt-1">
            Complete 13-endpoint YAML spec with OAuth 2.0 scopes, pagination, and schemas.
          </p>
          <div className="text-[11.5px] font-mono text-[#64748B] mt-2">
            birap_openapi_3.1.yaml
          </div>
        </button>
      </div>

      <CodeBlock
        title={activeSpec.title}
        language={activeSpec.language}
        code={activeSpec.code}
        downloadFileName={activeSpec.fileName}
        maxHeightClass="max-h-[580px]"
      />
    </div>
  );
}

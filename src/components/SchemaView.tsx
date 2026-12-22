import { useMemo, useState } from 'react';
import { ArrowRight, Lock } from 'lucide-react';
import { SCHEMA_ENTITIES } from '../data/schemas';
import { CodeBlock } from './CodeBlock';

interface SchemaViewProps {
  selectedEntityId: string;
  onSelectEntity: (id: string) => void;
}

type SchemaTab = 'dictionary' | 'postgres' | 'delta';

export function SchemaView({ selectedEntityId, onSelectEntity }: SchemaViewProps) {
  const [tab, setTab] = useState<SchemaTab>('dictionary');
  const [layerFilter, setLayerFilter] = useState<'ALL' | 'Silver' | 'Gold' | 'Control'>('ALL');

  const filteredEntities = useMemo(
    () =>
      layerFilter === 'ALL'
        ? SCHEMA_ENTITIES
        : SCHEMA_ENTITIES.filter((e) => e.layer === layerFilter),
    [layerFilter]
  );

  const entity = useMemo(
    () =>
      SCHEMA_ENTITIES.find((e) => e.id === selectedEntityId) ??
      SCHEMA_ENTITIES.find((e) => e.id === 'transaction') ??
      SCHEMA_ENTITIES[0],
    [selectedEntityId]
  );

  const handleRelationshipJump = (targetName: string) => {
    const match = SCHEMA_ENTITIES.find(
      (e) => e.name.toLowerCase() === targetName.toLowerCase()
    );
    if (match) {
      onSelectEntity(match.id);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[#E2E8F0]">
        <div>
          <h1 className="text-[24px] font-bold tracking-tight text-[#0F172A]">
            Database &amp; Lakehouse Schema
          </h1>
          <p className="text-[14px] text-[#475569] mt-1">
            Logical &amp; physical schemas across all 12 core entities with PostgreSQL DDL, Delta Lake Spark SQL, and the canonical 15-field Transaction data dictionary.
          </p>
        </div>
        <div className="text-[12.5px] font-mono text-[#64748B] tabular-nums whitespace-nowrap shrink-0">
          {SCHEMA_ENTITIES.length} core entities · Zero raw PIN/CVV
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left Entity Catalog */}
        <div className="xl:col-span-3 bg-white border border-[#E2E8F0] rounded-lg overflow-hidden">
          <div className="px-4 py-3 border-b border-[#E2E8F0] bg-[#F8FAFC]">
            <div className="text-[12px] font-semibold text-[#0F172A] mb-2">
              Core Entities ({filteredEntities.length})
            </div>
            <div className="flex items-center gap-1" role="tablist" aria-label="Filter entities by layer">
              {(['ALL', 'Silver', 'Gold', 'Control'] as const).map((layer) => (
                <button
                  key={layer}
                  type="button"
                  role="tab"
                  aria-selected={layerFilter === layer}
                  onClick={() => setLayerFilter(layer)}
                  className={`px-2 py-1 text-[11px] font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                    layerFilter === layer
                      ? 'bg-[#1E3A5F] text-white'
                      : 'text-[#475569] hover:bg-[#E2E8F0]'
                  }`}
                >
                  {layer}
                </button>
              ))}
            </div>
          </div>

          <div className="divide-y divide-[#E2E8F0] max-h-[640px] overflow-y-auto">
            {filteredEntities.map((ent) => {
              const active = ent.id === entity.id;
              return (
                <button
                  key={ent.id}
                  type="button"
                  onClick={() => onSelectEntity(ent.id)}
                  className={`w-full text-left px-4 py-3 transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#1E3A5F]/[0.07]'
                      : 'hover:bg-[#F8FAFC]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`text-[13.5px] font-mono font-semibold truncate ${
                        active ? 'text-[#1E3A5F]' : 'text-[#0F172A]'
                      }`}
                    >
                      {ent.name}
                    </span>
                    <span className="text-[11px] font-mono text-[#64748B] tabular-nums shrink-0">
                      {ent.columns.length} cols
                    </span>
                  </div>
                  <div className="text-[11.5px] text-[#64748B] truncate mt-0.5">
                    {ent.layer} · {ent.domain}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right Entity Specification */}
        <div className="xl:col-span-9 space-y-5">
          {/* Entity Header & Storage Metadata */}
          <div className="bg-white border border-[#E2E8F0] rounded-lg p-5">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
              <div>
                <div className="text-[12px] font-mono text-[#64748B]">
                  {entity.tableName} · {entity.layer} Layer · {entity.domain}
                </div>
                <h2 className="text-[21px] font-bold text-[#0F172A] mt-1 font-display">
                  {entity.name}
                </h2>
                <p className="text-[13.5px] text-[#334155] mt-1.5 max-w-3xl leading-relaxed">
                  {entity.description}
                </p>
              </div>
              <div className="text-[12px] text-[#64748B] shrink-0 sm:text-right">
                <div className="font-medium text-[#0F172A]">Owner</div>
                <div>{entity.owner}</div>
              </div>
            </div>

            <div className="mt-5 pt-4 border-t border-[#E2E8F0] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-[12.5px]">
              <div>
                <div className="text-[#64748B] text-[11.5px]">Primary Key</div>
                <div className="font-mono font-medium text-[#0F172A] mt-0.5">
                  {entity.primaryKey}
                </div>
              </div>
              <div>
                <div className="text-[#64748B] text-[11.5px]">Estimated Volume</div>
                <div className="font-medium text-[#0F172A] mt-0.5 tabular-nums">
                  {entity.estimatedVolume}
                </div>
              </div>
              <div>
                <div className="text-[#64748B] text-[11.5px]">Partition / Clustering</div>
                <div className="text-[#334155] mt-0.5 leading-snug">
                  {entity.partitionStrategy}
                </div>
              </div>
              <div>
                <div className="text-[#64748B] text-[11.5px]">Retention Policy</div>
                <div className="text-[#334155] mt-0.5 leading-snug">
                  {entity.retentionPolicy}
                </div>
              </div>
            </div>

            {/* Entity Relationships */}
            {entity.relationships.length > 0 && (
              <div className="mt-4 pt-4 border-t border-[#E2E8F0]">
                <div className="text-[11.5px] font-semibold text-[#475569] mb-2">
                  Logical Relationships
                </div>
                <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-[12.5px]">
                  {entity.relationships.map((rel) => (
                    <button
                      key={`${rel.target}-${rel.viaKey}`}
                      type="button"
                      onClick={() => handleRelationshipJump(rel.target)}
                      className="inline-flex items-center gap-1.5 text-[#334155] hover:text-[#1E3A5F] cursor-pointer group"
                    >
                      <span className="text-[#64748B]">{rel.label}</span>
                      <span className="font-mono font-semibold text-[#1E3A5F] group-hover:underline">
                        {rel.target}
                      </span>
                      <span className="font-mono text-[11px] text-[#64748B]">
                        ({rel.cardinality} via {rel.viaKey})
                      </span>
                      <ArrowRight className="w-3 h-3 text-[#94A3B8] group-hover:text-[#1E3A5F]" aria-hidden="true" />
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Tab Switcher */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex items-center gap-1 p-1 bg-[#E2E8F0]/70 rounded-lg" role="tablist" aria-label="Schema representation">
              <button
                type="button"
                role="tab"
                aria-selected={tab === 'dictionary'}
                onClick={() => setTab('dictionary')}
                className={`px-3.5 py-1.5 text-[12.5px] font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  tab === 'dictionary'
                    ? 'bg-white text-[#0F172A] shadow-sm'
                    : 'text-[#475569] hover:text-[#0F172A]'
                }`}
              >
                Data Dictionary ({entity.columns.length})
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={tab === 'postgres'}
                onClick={() => setTab('postgres')}
                className={`px-3.5 py-1.5 text-[12.5px] font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  tab === 'postgres'
                    ? 'bg-white text-[#0F172A] shadow-sm'
                    : 'text-[#475569] hover:text-[#0F172A]'
                }`}
              >
                PostgreSQL DDL
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={tab === 'delta'}
                onClick={() => setTab('delta')}
                className={`px-3.5 py-1.5 text-[12.5px] font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  tab === 'delta'
                    ? 'bg-white text-[#0F172A] shadow-sm'
                    : 'text-[#475569] hover:text-[#0F172A]'
                }`}
              >
                Delta Lake DDL
              </button>
            </div>

            {entity.id === 'transaction' && (
              <div className="inline-flex items-center gap-1.5 text-[12px] text-[#0F766E] font-medium">
                <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                Canonical 15-field contract · DECIMAL(18,2) precision
              </div>
            )}
          </div>

          {/* Tab Panel Content */}
          {tab === 'dictionary' && (
            <div className="bg-white border border-[#E2E8F0] rounded-lg overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full table-fixed text-left border-collapse">
                  <thead>
                    <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[11.5px] font-semibold text-[#475569]">
                      <th className="py-2.5 px-3 w-[23%]">Field</th>
                      <th className="py-2.5 px-3 w-[17%]">SQL / Delta Type</th>
                      <th className="py-2.5 px-2 w-[7%]">Null</th>
                      <th className="py-2.5 px-2 w-[13%]">PII Class</th>
                      <th className="py-2.5 px-3 w-[40%]">Description, Validation &amp; Sample</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E8F0] text-[12px]">
                    {entity.columns.map((col) => (
                      <tr key={col.name} className="hover:bg-[#F8FAFC] transition-colors">
                        <td className="py-3 px-3 align-top break-words">
                          <div className="font-mono font-semibold text-[#0F172A]">
                            {col.name}
                          </div>
                          {col.keyType && (
                            <div className="text-[11px] font-mono text-[#1E3A5F] mt-0.5 break-all">
                              {col.keyType}
                              {col.references ? ` -> ${col.references}` : ''}
                            </div>
                          )}
                        </td>
                        <td className="py-3 px-3 align-top font-mono text-[11.5px] text-[#334155] break-words">
                          <div>{col.sqlType}</div>
                          <div className="text-[10.5px] text-[#64748B] mt-0.5">
                            Delta: {col.deltaType}
                          </div>
                        </td>
                        <td className="py-3 px-2 align-top font-mono text-[11.5px] text-[#475569]">
                          {col.nullable ? 'YES' : 'NO'}
                        </td>
                        <td
                          className={`py-3 px-2 align-top text-[11.5px] font-medium break-words ${
                            col.piiClass === 'Sensitive PII'
                              ? 'text-[#B91C1C]'
                              : col.piiClass === 'Tokenized' || col.piiClass === 'Masked PII'
                              ? 'text-[#B45309]'
                              : 'text-[#64748B]'
                          }`}
                        >
                          {col.piiClass}
                        </td>
                        <td className="py-3 px-3 align-top break-words">
                          <div className="text-[#334155] leading-snug">{col.description}</div>
                          <div className="text-[11px] text-[#64748B] font-mono mt-1 break-words">
                            Rule: {col.validationRule} · Sample:{' '}
                            <span className="text-[#334155]">{col.sampleValue}</span>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === 'postgres' && (
            <CodeBlock
              title={`${entity.name} — PostgreSQL Physical DDL`}
              language="sql"
              code={entity.postgresDdl}
              downloadFileName={`${entity.id}.postgres.sql`}
            />
          )}

          {tab === 'delta' && (
            <CodeBlock
              title={`${entity.name} — Delta Lake Spark SQL DDL`}
              language="sql"
              code={entity.deltaLakeDdl}
              downloadFileName={`${entity.id}.delta.sql`}
            />
          )}
        </div>
      </div>
    </div>
  );
}

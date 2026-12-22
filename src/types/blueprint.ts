export type SectionId =
  | 'overview'
  | 'problems'
  | 'roadmap'
  | 'schemas'
  | 'openapi'
  | 'export';

export type ReleaseCode = 'R1' | 'R2' | 'R3' | 'R4';

export type MedallionLayer = 'Bronze' | 'Silver' | 'Gold' | 'Control' | 'Operational';

export type HttpMethod = 'GET' | 'POST';

export interface ScaleMetric {
  id: string;
  label: string;
  value: string;
  detail: string;
  basis: string;
}

export interface SlaRequirement {
  id: string;
  category: 'Latency' | 'Reliability' | 'Recovery' | 'Concurrency';
  metric: string;
  target: string;
  measurementWindow: string;
  verificationMethod: string;
}

export interface RegulatoryAnchor {
  id: string;
  framework: string;
  shortCode: string;
  authority: string;
  controlsEnforced: string;
  platformMapping: string;
  retentionNote: string;
}

export interface OutOfScopeItem {
  id: string;
  boundary: string;
  rationale: string;
  v1Control: string;
}

export interface RbacRole {
  role: string;
  description: string;
  scopes: string[];
  dataMasking: string;
}

export interface ProblemSolution {
  id: string;
  title: string;
  domain: 'Data Platform' | 'Fraud' | 'Credit Risk' | 'Reconciliation' | 'Compliance' | 'Governance' | 'Analytics';
  release: ReleaseCode;
  moduleRef: string;
  severity: 'Critical' | 'High' | 'Medium';
  rootCause: string;
  technicalControl: string;
  apiEndpoint: string;
  apiEndpointId: string;
  kpiMetric: string;
  baseline: string;
  target: string;
  entitiesInvolved: string[];
}

export interface RoadmapModule {
  code: string;
  name: string;
  release: ReleaseCode;
  phaseLabel: string;
  owner: string;
  summary: string;
  deliverables: string[];
  dependencies: string[];
  exitCriteria: string;
  keyEntities: string[];
  relatedEndpoints: string[];
  regulatoryTags: string[];
}

export interface ReleaseMeta {
  code: ReleaseCode;
  title: string;
  timeline: string;
  objective: string;
  gateCriteria: string;
}

export interface EntityColumn {
  name: string;
  sqlType: string;
  deltaType: string;
  nullable: boolean;
  keyType?: 'PK' | 'FK' | 'UK' | 'PK/FK';
  references?: string;
  piiClass: 'None' | 'Internal' | 'Tokenized' | 'Masked PII' | 'Sensitive PII';
  description: string;
  validationRule: string;
  sampleValue: string;
}

export interface EntityRelationship {
  target: string;
  cardinality: '1:1' | '1:N' | 'N:1' | 'N:M';
  viaKey: string;
  label: string;
}

export interface SchemaEntity {
  id: string;
  name: string;
  tableName: string;
  layer: MedallionLayer;
  domain: string;
  owner: string;
  description: string;
  primaryKey: string;
  partitionStrategy: string;
  clusteringKeys: string[];
  retentionPolicy: string;
  estimatedVolume: string;
  columns: EntityColumn[];
  relationships: EntityRelationship[];
  postgresDdl: string;
  deltaLakeDdl: string;
}

export interface ApiParameter {
  name: string;
  location: 'path' | 'query' | 'header';
  type: string;
  required: boolean;
  description: string;
  example: string;
}

export interface ApiResponseSpec {
  status: number;
  description: string;
  exampleJson: string;
}

export interface OpenApiEndpoint {
  id: string;
  method: HttpMethod;
  path: string;
  operationId: string;
  tag: 'Customers' | 'Transactions' | 'Fraud' | 'Credit Risk' | 'AML' | 'Reconciliation' | 'Governance' | 'MLOps';
  release: ReleaseCode;
  summary: string;
  description: string;
  slaTarget: string;
  rbacScopes: string[];
  pagination: 'Cursor' | 'Offset' | 'None';
  idempotencyRequired: boolean;
  idempotencyHeader?: string;
  rateLimit: string;
  parameters: ApiParameter[];
  requestBodyJson?: string;
  requestSchemaName?: string;
  responseSchemaName: string;
  responses: ApiResponseSpec[];
  auditLogged: boolean;
  dpdpNotes: string;
}

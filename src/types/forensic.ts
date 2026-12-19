export type PageRoute =
  | 'landing'
  | 'auth'
  | 'dashboard'
  | 'cases'
  | 'documents'
  | 'assistant'
  | 'explorer'
  | 'timeline'
  | 'analytics'
  | 'audit'
  | 'settings';

export type CaseStatus = 'Active' | 'Under Review' | 'Archived';

export type CaseCategory =
  | 'Financial & Cyber Fraud'
  | 'Insider Data Exposure'
  | 'Infrastructure Incident'
  | 'Communications Review'
  | 'Compliance Inquiry'
  | 'Other';

export type DocumentFormat = 'PDF' | 'TXT' | 'CSV' | 'JSON';

export type DocumentClassification =
  | 'Incident Report'
  | 'Communication Log'
  | 'Witness Statement'
  | 'Financial Record'
  | 'Access Log'
  | 'System Export'
  | 'Policy & Notice'
  | 'General Evidence';

export type ProcessingStatus = 'Indexed' | 'Processing' | 'Duplicate Flagged' | 'Error';

export interface UserAccount {
  id: string;
  name: string;
  email: string;
  role: string;
  organization: string;
  isDemo: boolean;
  createdAt: string;
  lastLoginAt: string;
  passwordHash?: string;
  passwordSalt?: string;
}

export interface UserPreferences {
  compactTables: boolean;
  autoHighlightTerms: boolean;
  preferOptionalAiSummary: boolean;
  defaultScope: 'active' | 'all';
}

export interface InvestigationCase {
  id: string;
  code: string;
  title: string;
  category: CaseCategory;
  status: CaseStatus;
  description: string;
  leadAnalyst: string;
  isDemo: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface DocumentPassage {
  id: string;
  documentId: string;
  documentName: string;
  caseId: string;
  locationRef: string; // e.g., "Section 2", "Page 3", "Rows 1–12", "Records 1–6"
  text: string;
  termFreq: Record<string, number>;
  length: number;
}

export interface ExtractedDateEvent {
  id: string;
  documentId: string;
  documentName: string;
  caseId: string;
  rawDate: string;
  isoDate: string; // YYYY-MM-DD
  timeText?: string;
  excerpt: string;
  locationRef: string;
  topicKey: string;
  keywords: string[];
  conflictGroupId?: string;
  conflictReason?: string;
}

export interface ExtractedEntity {
  value: string;
  type: 'email' | 'ip' | 'currency' | 'reference' | 'person_or_org';
  count: number;
}

export interface EvidenceDocument {
  id: string;
  caseId: string;
  name: string;
  format: DocumentFormat;
  sizeBytes: number;
  sha256: string;
  classification: DocumentClassification;
  processingStatus: ProcessingStatus;
  processingNote?: string;
  duplicateOfId?: string;
  duplicateOfName?: string;
  rawContent: string;
  extractedText: string;
  passages: DocumentPassage[];
  keywords: { term: string; score: number }[];
  entities: ExtractedEntity[];
  extractedDates: ExtractedDateEvent[];
  pageCount?: number;
  uploadedAt: string;
  uploadedBy: string;
  isDemo: boolean;
}

export interface RetrievedPassage {
  passage: DocumentPassage;
  documentFormat: DocumentFormat;
  documentClassification: DocumentClassification;
  score: number;
  normalizedScore: number; // 0..1
  matchedTerms: string[];
  exactPhraseMatch: boolean;
  supportingEntities: string[];
}

export interface QueryResult {
  id: string;
  query: string;
  caseId: string; // 'all' or specific case id
  caseLabel: string;
  timestamp: string;
  insufficientEvidence: boolean;
  summaryText: string;
  confidenceLabel: 'Strong Match' | 'Moderate Match' | 'Partial Match' | 'Insufficient Evidence';
  confidenceScore: number; // 0..100 derived strictly from retrieval scoring
  evidenceCoverage: {
    documentsSearched: number;
    documentsMatched: number;
    passagesReturned: number;
    queryTermsMatched: number;
    queryTermsTotal: number;
  };
  results: RetrievedPassage[];
  aiSummary?: string;
  aiModelLabel?: string;
  aiDisclaimer?: string;
}

export interface SearchHistoryEntry {
  id: string;
  query: string;
  caseId: string;
  caseLabel: string;
  matchedCount: number;
  insufficientEvidence: boolean;
  confidenceLabel: QueryResult['confidenceLabel'];
  timestamp: string;
}

export interface GeneratedReport {
  id: string;
  caseId: string;
  caseCode: string;
  caseTitle: string;
  title: string;
  format: 'PDF' | 'CSV';
  summaryExcerpt: string;
  documentCount: number;
  timelineEventCount: number;
  conflictCount: number;
  generatedAt: string;
  generatedBy: string;
}

export type AuditActionType =
  | 'case_created'
  | 'case_updated'
  | 'case_deleted'
  | 'document_uploaded'
  | 'document_duplicate'
  | 'document_deleted'
  | 'query_executed'
  | 'report_exported'
  | 'demo_loaded'
  | 'demo_reset'
  | 'auth_login'
  | 'auth_register'
  | 'auth_logout'
  | 'settings_updated';

export interface ActivityLogEntry {
  id: string;
  type: AuditActionType;
  title: string;
  description: string;
  caseId?: string;
  caseCode?: string;
  actor: string;
  timestamp: string;
}

export interface WorkspaceState {
  cases: InvestigationCase[];
  documents: EvidenceDocument[];
  searchHistory: SearchHistoryEntry[];
  reports: GeneratedReport[];
  activities: ActivityLogEntry[];
  demoLoaded: boolean;
  lastUpdatedAt: string;
}

export interface RelatedDocumentSuggestion {
  documentId: string;
  documentName: string;
  caseId: string;
  format: DocumentFormat;
  classification: DocumentClassification;
  similarityScore: number; // 0..1
  sharedTerms: string[];
  sharedEntities: string[];
}

export interface ExplorerEdge {
  sourceId: string;
  targetId: string;
  weight: number; // 0..1
  sharedTerms: string[];
  sharedEntities: string[];
}

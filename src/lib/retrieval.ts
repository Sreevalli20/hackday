import * as pdfjsLib from 'pdfjs-dist';
import pdfjsWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import type {
  DocumentClassification,
  DocumentFormat,
  DocumentPassage,
  EvidenceDocument,
  ExplorerEdge,
  ExtractedDateEvent,
  ExtractedEntity,
  InvestigationCase,
  QueryResult,
  RelatedDocumentSuggestion,
  RetrievedPassage,
} from '../types/forensic';

// Configure PDF.js worker using Vite asset URL so PDF extraction runs strictly offline in-browser
try {
  pdfjsLib.GlobalWorkerOptions.workerSrc = pdfjsWorkerUrl;
} catch {
  // Handled gracefully if environment restricts worker URL setup
}

const STOP_WORDS = new Set([
  'a', 'an', 'and', 'are', 'as', 'at', 'be', 'been', 'being', 'but', 'by', 'can', 'could',
  'did', 'do', 'does', 'during', 'for', 'from', 'had', 'has', 'have', 'he', 'her', 'here',
  'hers', 'him', 'his', 'how', 'i', 'if', 'in', 'into', 'is', 'it', 'its', 'may', 'might',
  'more', 'most', 'must', 'no', 'not', 'of', 'on', 'or', 'our', 'out', 'over', 'said',
  'she', 'should', 'so', 'some', 'such', 'than', 'that', 'the', 'their', 'them', 'then',
  'there', 'these', 'they', 'this', 'those', 'through', 'to', 'under', 'up', 'was', 'we',
  'were', 'what', 'when', 'where', 'which', 'while', 'who', 'whom', 'why', 'will', 'with',
  'would', 'you', 'your', 'about', 'after', 'all', 'also', 'any', 'because', 'before',
  'between', 'both', 'each', 'only', 'other', 'same', 'very', 'just', 'show', 'find',
  'tell', 'list', 'give', 'evidence', 'document', 'documents', 'case', 'report', 'according',
]);

export function normalizeToken(raw: string): string {
  const lower = raw.toLowerCase().replace(/[^a-z0-9]/g, '');
  if (lower.length <= 2) return '';
  if (lower.endsWith('ies') && lower.length > 4) return lower.slice(0, -3) + 'y';
  if (lower.endsWith('ing') && lower.length > 5) return lower.slice(0, -3);
  if (lower.endsWith('ed') && lower.length > 4) return lower.slice(0, -2);
  if (lower.endsWith('es') && lower.length > 4 && /(ch|sh|ss|x|z)es$/.test(lower)) return lower.slice(0, -2);
  if (lower.endsWith('s') && lower.length > 3 && !lower.endsWith('ss')) return lower.slice(0, -1);
  return lower;
}

export function tokenize(text: string): string[] {
  const rawMatches = text.match(/[A-Za-z0-9][A-Za-z0-9_.\-@/:$#]*/g) || [];
  const tokens: string[] = [];
  for (const raw of rawMatches) {
    // Keep exact identifiers, IPs, emails, dollar figures intact
    if (/\d/.test(raw) && /[.\-:/@#]/.test(raw)) {
      tokens.push(raw.toLowerCase());
      continue;
    }
    const parts = raw.split(/[^A-Za-z0-9]+/).filter(Boolean);
    for (const part of parts) {
      const lower = part.toLowerCase();
      if (STOP_WORDS.has(lower)) continue;
      const stemmed = normalizeToken(lower);
      if (stemmed) tokens.push(stemmed);
    }
  }
  return tokens;
}

export function extractQueryDisplayTerms(query: string): string[] {
  const words = query.match(/[A-Za-z0-9][A-Za-z0-9_.\-@/:$#]*/g) || [];
  const seen = new Set<string>();
  const terms: string[] = [];
  for (const w of words) {
    const lower = w.toLowerCase();
    if (STOP_WORDS.has(lower) || lower.length < 3) continue;
    if (!seen.has(lower)) {
      seen.add(lower);
      terms.push(w);
    }
  }
  return terms;
}

export async function computeSha256(content: string | ArrayBuffer): Promise<string> {
  const bytes =
    typeof content === 'string'
      ? new TextEncoder().encode(content)
      : new Uint8Array(content);
  const hashBuffer = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function detectFormat(fileName: string): DocumentFormat | null {
  const ext = fileName.toLowerCase().split('.').pop();
  if (ext === 'pdf') return 'PDF';
  if (ext === 'txt' || ext === 'md' || ext === 'log' || ext === 'eml') return 'TXT';
  if (ext === 'csv') return 'CSV';
  if (ext === 'json') return 'JSON';
  return null;
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export async function extractTextFromFile(
  file: File,
  format: DocumentFormat,
): Promise<{ rawContent: string; extractedText: string; pageCount?: number }> {
  if (format === 'PDF') {
    const buffer = await file.arrayBuffer();
    const loadingTask = pdfjsLib.getDocument({ data: buffer });
    const pdf = await loadingTask.promise;
    const pageTexts: string[] = [];
    for (let p = 1; p <= pdf.numPages; p++) {
      const page = await pdf.getPage(p);
      const textContent = await page.getTextContent();
      const strings = textContent.items
        .map((item) => ('str' in item ? item.str : ''))
        .filter(Boolean);
      pageTexts.push(`[Page ${p}]\n${strings.join(' ').replace(/\s+/g, ' ').trim()}`);
    }
    const combined = pageTexts.join('\n\n').trim();
    if (!combined) {
      throw new Error('No extractable text layer found in PDF (scanned image PDFs are not OCR-processed locally).');
    }
    return { rawContent: combined, extractedText: combined, pageCount: pdf.numPages };
  }

  const rawText = await file.text();
  if (format === 'JSON') {
    try {
      const parsed = JSON.parse(rawText);
      const pretty = JSON.stringify(parsed, null, 2);
      return { rawContent: pretty, extractedText: flattenJsonToText(parsed) };
    } catch {
      return { rawContent: rawText, extractedText: rawText };
    }
  }

  return { rawContent: rawText, extractedText: rawText };
}

function flattenJsonToText(value: unknown, prefix = ''): string {
  if (Array.isArray(value)) {
    return value
      .map((item, idx) => `Record ${idx + 1}: ${flattenObjectInline(item)}`)
      .join('\n\n');
  }
  if (typeof value === 'object' && value !== null) {
    return Object.entries(value as Record<string, unknown>)
      .map(([k, v]) => {
        if (Array.isArray(v)) {
          return `${prefix}${k}:\n` + v.map((item, i) => `  ${k}[${i + 1}]: ${flattenObjectInline(item)}`).join('\n');
        }
        if (typeof v === 'object' && v !== null) {
          return `${prefix}${k}: ${flattenObjectInline(v)}`;
        }
        return `${prefix}${k}: ${String(v)}`;
      })
      .join('\n');
  }
  return String(value);
}

function flattenObjectInline(val: unknown): string {
  if (typeof val === 'object' && val !== null) {
    return Object.entries(val as Record<string, unknown>)
      .map(([k, v]) => `${k}: ${typeof v === 'object' ? JSON.stringify(v) : String(v)}`)
      .join(' | ');
  }
  return String(val);
}

export function classifyDocument(
  name: string,
  format: DocumentFormat,
  text: string,
): DocumentClassification {
  const hay = `${name} ${text.slice(0, 2500)}`.toLowerCase();

  if (/(witness|statement|interview|transcript|testimony|q:|deposition)/.test(hay)) {
    return 'Witness Statement';
  }
  if (/(invoice|ledger|wire|payment|bank|transfer|ach|iban|account|settlement|usd|\$\d)/.test(hay) &&
      (format === 'CSV' || /(invoice|wire|transfer|ledger|bank)/.test(name.toLowerCase()))) {
    return 'Financial Record';
  }
  if (/(badge|swipe|door|access|keycard|entry|login|ssh|vpn|auth|ip address|firewall)/.test(hay)) {
    return 'Access Log';
  }
  if (/(from:|to:|subject:|email|slack|message|chat|thread|correspondence)/.test(hay)) {
    return 'Communication Log';
  }
  if (/(incident|outage|root cause|postmortem|escalation|ticket|alert|anomaly|finding)/.test(hay)) {
    return 'Incident Report';
  }
  if (format === 'JSON' || /(telemetry|export|schema|event_id|timestamp|payload|system)/.test(hay)) {
    return 'System Export';
  }
  if (/(policy|procedure|notice|mandate|governance|compliance|protocol|retention)/.test(hay)) {
    return 'Policy & Notice';
  }
  return 'General Evidence';
}

export function segmentPassages(
  documentId: string,
  documentName: string,
  caseId: string,
  format: DocumentFormat,
  rawContent: string,
  extractedText: string,
): DocumentPassage[] {
  const passages: DocumentPassage[] = [];

  const pushPassage = (locationRef: string, rawText: string) => {
    const clean = rawText.trim();
    if (clean.length < 18) return;
    const tokens = tokenize(clean);
    const termFreq: Record<string, number> = {};
    for (const t of tokens) {
      termFreq[t] = (termFreq[t] || 0) + 1;
    }
    passages.push({
      id: `${documentId}-p${passages.length + 1}`,
      documentId,
      documentName,
      caseId,
      locationRef,
      text: clean,
      termFreq,
      length: Math.max(tokens.length, 1),
    });
  };

  if (format === 'CSV') {
    const lines = rawContent.split(/\r?\n/).filter((l) => l.trim().length > 0);
    if (lines.length > 0) {
      const header = lines[0];
      const rows = lines.slice(1);
      const chunkSize = 5;
      for (let i = 0; i < rows.length; i += chunkSize) {
        const slice = rows.slice(i, i + chunkSize);
        const startRow = i + 1;
        const endRow = Math.min(i + chunkSize, rows.length);
        const headers = parseCsvLine(header);
        const formatted = slice
          .map((row, idx) => {
            const cols = parseCsvLine(row);
            const pairs = headers.map((h, ci) => `${h}: ${cols[ci] ?? ''}`).join(' | ');
            return `Row ${startRow + idx}: ${pairs}`;
          })
          .join('\n');
        pushPassage(
          startRow === endRow ? `Row ${startRow}` : `Rows ${startRow}–${endRow}`,
          formatted,
        );
      }
      return passages;
    }
  }

  if (format === 'JSON') {
    try {
      const parsed = JSON.parse(rawContent);
      if (Array.isArray(parsed)) {
        parsed.forEach((item, idx) => {
          pushPassage(`Record ${idx + 1}`, flattenObjectInline(item));
        });
        return passages;
      }
      if (typeof parsed === 'object' && parsed !== null) {
        const entries = Object.entries(parsed as Record<string, unknown>);
        const topMeta: string[] = [];
        for (const [k, v] of entries) {
          if (Array.isArray(v)) {
            v.forEach((item, idx) => {
              pushPassage(`${k} [${idx + 1}]`, flattenObjectInline(item));
            });
          } else if (typeof v === 'object' && v !== null) {
            pushPassage(`Field: ${k}`, flattenObjectInline(v));
          } else {
            topMeta.push(`${k}: ${String(v)}`);
          }
        }
        if (topMeta.length > 0) {
          passages.unshift({
            id: `${documentId}-p0`,
            documentId,
            documentName,
            caseId,
            locationRef: 'Metadata Header',
            text: topMeta.join(' | '),
            termFreq: buildTermFreq(topMeta.join(' | ')),
            length: Math.max(tokenize(topMeta.join(' | ')).length, 1),
          });
        }
        if (passages.length > 0) return passages;
      }
    } catch {
      // Fallback to text paragraph segmentation below
    }
  }

  // Handle explicit [Page N] markers (from PDF extraction or structured reports)
  if (/\[Page\s+\d+\]/i.test(extractedText)) {
    const sections = extractedText.split(/(?=\[Page\s+\d+\])/i).filter((s) => s.trim().length > 0);
    for (const sec of sections) {
      const match = sec.match(/^\[Page\s+(\d+)\]/i);
      const pageLabel = match ? `Page ${match[1]}` : `Section ${passages.length + 1}`;
      const body = sec.replace(/^\[Page\s+\d+\]\s*/i, '').trim();
      const paras = body.split(/\n{2,}/).filter((p) => p.trim().length > 20);
      if (paras.length <= 1) {
        pushPassage(pageLabel, body);
      } else {
        paras.forEach((p, i) => pushPassage(`${pageLabel}, ¶${i + 1}`, p));
      }
    }
    return passages;
  }

  // Default TXT / report paragraph segmentation with section headings
  const blocks = extractedText.split(/\n{2,}/).map((b) => b.trim()).filter(Boolean);
  let currentSection = '';
  let sectionIndex = 0;

  for (const block of blocks) {
    const lines = block.split('\n');
    const firstLine = lines[0].trim();
    if (
      lines.length === 1 &&
      firstLine.length < 72 &&
      (/^(\d+\.|section\s+\d+|subject:|header|summary|appendix)/i.test(firstLine) ||
        firstLine === firstLine.toUpperCase())
    ) {
      currentSection = firstLine.replace(/[:\-]+$/, '');
      continue;
    }

    sectionIndex++;
    const label = currentSection ? `${currentSection} (¶${sectionIndex})` : `Section ${sectionIndex}`;
    // Split oversized single blocks (> 950 chars) at sentence boundaries
    if (block.length > 950) {
      const chunks = chunkLongText(block, 700);
      chunks.forEach((chunk, ci) => pushPassage(`${label}.${ci + 1}`, chunk));
    } else {
      pushPassage(label, block);
    }
  }

  if (passages.length === 0 && extractedText.trim().length > 0) {
    pushPassage('Full Text', extractedText.trim().slice(0, 2000));
  }

  return passages;
}

function buildTermFreq(text: string): Record<string, number> {
  const tf: Record<string, number> = {};
  for (const t of tokenize(text)) {
    tf[t] = (tf[t] || 0) + 1;
  }
  return tf;
}

function chunkLongText(text: string, maxLen: number): string[] {
  const sentences = text.split(/(?<=[.!?])\s+/);
  const chunks: string[] = [];
  let buf = '';
  for (const s of sentences) {
    if ((buf + ' ' + s).trim().length > maxLen && buf.length > 0) {
      chunks.push(buf.trim());
      buf = s;
    } else {
      buf = (buf + ' ' + s).trim();
    }
  }
  if (buf.trim()) chunks.push(buf.trim());
  return chunks;
}

export function parseCsvLine(line: string): string[] {
  const out: string[] = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      out.push(cur.trim());
      cur = '';
    } else {
      cur += ch;
    }
  }
  out.push(cur.trim());
  return out;
}

export function extractKeywordsFromPassages(passages: DocumentPassage[], limit = 12): { term: string; score: number }[] {
  const counts: Record<string, number> = {};
  for (const p of passages) {
    for (const [term, freq] of Object.entries(p.termFreq)) {
      if (term.length < 3 || /^\d+$/.test(term)) continue;
      counts[term] = (counts[term] || 0) + freq;
    }
  }
  return Object.entries(counts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([term, score]) => ({ term, score }));
}

export function extractEntities(text: string): ExtractedEntity[] {
  const map = new Map<string, ExtractedEntity>();
  const add = (value: string, type: ExtractedEntity['type']) => {
    const clean = value.trim();
    if (!clean || clean.length < 3) return;
    const key = `${type}:${clean.toLowerCase()}`;
    const existing = map.get(key);
    if (existing) existing.count++;
    else map.set(key, { value: clean, type, count: 1 });
  };

  for (const m of text.matchAll(/\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g)) {
    add(m[0], 'email');
  }
  for (const m of text.matchAll(/\b(?:\d{1,3}\.){3}\d{1,3}\b/g)) {
    add(m[0], 'ip');
  }
  for (const m of text.matchAll(/\$[\d,]+(?:\.\d{2})?/g)) {
    add(m[0], 'currency');
  }
  for (const m of text.matchAll(/\b(?:INV|PO|TKT|INC|CASE|FQ|REF|ACH|ACCT|BADGE|NODE|SRV)-[A-Z0-9-]{2,}\b/g)) {
    add(m[0], 'reference');
  }
  // Proper two-word capitalized names / orgs (conservative regex to reduce noise)
  const ignoredStarts = new Set([
    'The', 'This', 'That', 'Case', 'Page', 'Section', 'Record', 'Row', 'From', 'Date',
    'Subject', 'Summary', 'Note', 'Warning', 'Status', 'Action', 'Report', 'Evidence',
    'January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September',
    'October', 'November', 'December', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday',
    'Saturday', 'Sunday', 'Incident', 'Witness', 'Internal', 'Confidential', 'Fictional',
  ]);
  for (const m of text.matchAll(/\b([A-Z][a-z]{2,}\s+[A-Z][a-z]{2,})\b/g)) {
    const first = m[1].split(' ')[0];
    if (!ignoredStarts.has(first)) {
      add(m[1], 'person_or_org');
    }
  }

  return Array.from(map.values())
    .sort((a, b) => b.count - a.count)
    .slice(0, 28);
}

const MONTH_MAP: Record<string, string> = {
  january: '01', jan: '01',
  february: '02', feb: '02',
  march: '03', mar: '03',
  april: '04', apr: '04',
  may: '05',
  june: '06', jun: '06',
  july: '07', jul: '07',
  august: '08', aug: '08',
  september: '09', sep: '09', sept: '09',
  october: '10', oct: '10',
  november: '11', nov: '11',
  december: '12', dec: '12',
};

export function extractDatesFromPassages(
  documentId: string,
  documentName: string,
  caseId: string,
  passages: DocumentPassage[],
): ExtractedDateEvent[] {
  const events: ExtractedDateEvent[] = [];
  const seen = new Set<string>();

  const isoRegex = /\b(20\d{2})-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])(?:[T\s](\d{2}:\d{2}(?::\d{2})?(?:Z|\s*UTC)?))?\b/g;
  const namedRegex = /\b(January|February|March|April|May|June|July|August|September|October|November|December|Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)\.?\s+(\d{1,2}),?\s+(20\d{2})\b/gi;

  for (const p of passages) {
    // Split passage into lines/sentences for precise excerpt attribution
    const snippets = p.text.split(/(?<=[.!?])\s+|\n+/).map((s) => s.trim()).filter((s) => s.length > 10);

    for (const snippet of snippets) {
      for (const m of snippet.matchAll(isoRegex)) {
        const isoDate = `${m[1]}-${m[2]}-${m[3]}`;
        const key = `${documentId}|${isoDate}|${snippet.slice(0, 48)}`;
        if (seen.has(key)) continue;
        seen.add(key);
        const kws = tokenize(snippet).slice(0, 10);
        events.push({
          id: `${documentId}-dt-${events.length + 1}`,
          documentId,
          documentName,
          caseId,
          rawDate: m[0],
          isoDate,
          timeText: m[4]?.trim(),
          excerpt: snippet.slice(0, 260),
          locationRef: p.locationRef,
          topicKey: deriveTopicKey(snippet),
          keywords: kws,
        });
      }

      for (const m of snippet.matchAll(namedRegex)) {
        const month = MONTH_MAP[m[1].toLowerCase().replace('.', '')];
        const day = m[2].padStart(2, '0');
        const year = m[3];
        if (!month) continue;
        const isoDate = `${year}-${month}-${day}`;
        const key = `${documentId}|${isoDate}|${snippet.slice(0, 48)}`;
        if (seen.has(key)) continue;
        seen.add(key);
        const kws = tokenize(snippet).slice(0, 10);
        events.push({
          id: `${documentId}-dt-${events.length + 1}`,
          documentId,
          documentName,
          caseId,
          rawDate: m[0],
          isoDate,
          excerpt: snippet.slice(0, 260),
          locationRef: p.locationRef,
          topicKey: deriveTopicKey(snippet),
          keywords: kws,
        });
      }
    }
  }

  return events.slice(0, 24);
}

function deriveTopicKey(snippet: string): string {
  const lower = snippet.toLowerCase();
  if (/(bank|routing|beneficiary|account change|ach|iban)/.test(lower)) return 'bank-change-request';
  if (/(wire|transfer|payment|settlement|disburse|\$48,750|\$48750)/.test(lower)) return 'wire-disbursement';
  if (/(badge|keycard|lab 4b|server room|physical entry|door)/.test(lower)) return 'physical-lab-access';
  if (/(export|usb|archive|download|repository|prototype)/.test(lower)) return 'data-export-event';
  if (/(firmware|patch|maintenance|deploy|rollback|outage)/.test(lower)) return 'dispatch-patch-window';
  if (/(failover|offline|restored|dispatch|signal)/.test(lower)) return 'dispatch-outage-event';
  return 'general';
}

export function detectTimelineConflicts(events: ExtractedDateEvent[]): ExtractedDateEvent[] {
  const byCaseAndTopic = new Map<string, ExtractedDateEvent[]>();

  for (const ev of events) {
    if (ev.topicKey === 'general') continue;
    const key = `${ev.caseId}::${ev.topicKey}`;
    const list = byCaseAndTopic.get(key) || [];
    list.push(ev);
    byCaseAndTopic.set(key, list);
  }

  const conflictMap = new Map<string, { groupId: string; reason: string }>();

  for (const [key, list] of byCaseAndTopic.entries()) {
    const distinctDates = Array.from(new Set(list.map((e) => e.isoDate))).sort();
    const distinctDocs = new Set(list.map((e) => e.documentId));
    if (distinctDates.length >= 2 && distinctDocs.size >= 2) {
      const topicLabel = key.split('::')[1].replace(/-/g, ' ');
      const groupId = `conflict-${key}`;
      const reason = `Conflicting dates recorded for "${topicLabel}" across ${distinctDocs.size} documents (${distinctDates.join(', ')}).`;
      for (const ev of list) {
        conflictMap.set(ev.id, { groupId, reason });
      }
    }
  }

  return events
    .map((ev) => {
      const c = conflictMap.get(ev.id);
      return c ? { ...ev, conflictGroupId: c.groupId, conflictReason: c.reason } : { ...ev };
    })
    .sort((a, b) => a.isoDate.localeCompare(b.isoDate) || (a.timeText || '').localeCompare(b.timeText || ''));
}

export async function processEvidenceDocument(params: {
  id: string;
  caseId: string;
  name: string;
  format: DocumentFormat;
  sizeBytes: number;
  rawContent: string;
  extractedText: string;
  pageCount?: number;
  uploadedBy: string;
  isDemo: boolean;
  existingDocs: EvidenceDocument[];
}): Promise<EvidenceDocument> {
  const sha256 = await computeSha256(params.rawContent);
  const duplicate = params.existingDocs.find(
    (d) => d.sha256 === sha256 && d.id !== params.id,
  );
  const classification = classifyDocument(params.name, params.format, params.extractedText);
  const passages = segmentPassages(
    params.id,
    params.name,
    params.caseId,
    params.format,
    params.rawContent,
    params.extractedText,
  );
  const keywords = extractKeywordsFromPassages(passages);
  const entities = extractEntities(params.extractedText);
  const extractedDates = extractDatesFromPassages(params.id, params.name, params.caseId, passages);

  return {
    id: params.id,
    caseId: params.caseId,
    name: params.name,
    format: params.format,
    sizeBytes: params.sizeBytes,
    sha256,
    classification,
    processingStatus: duplicate ? 'Duplicate Flagged' : 'Indexed',
    processingNote: duplicate
      ? `SHA-256 content hash matches existing file "${duplicate.name}".`
      : `Indexed ${passages.length} passages, ${keywords.length} key terms, and ${extractedDates.length} dates locally.`,
    duplicateOfId: duplicate?.id,
    duplicateOfName: duplicate?.name,
    rawContent: params.rawContent,
    extractedText: params.extractedText,
    passages,
    keywords,
    entities,
    extractedDates,
    pageCount: params.pageCount,
    uploadedAt: new Date().toISOString(),
    uploadedBy: params.uploadedBy,
    isDemo: params.isDemo,
  };
}

export function runForensicQuery(
  query: string,
  documents: EvidenceDocument[],
  caseId: string,
  cases: InvestigationCase[],
): QueryResult {
  const trimmed = query.trim();
  const scopeDocs = caseId === 'all' ? documents : documents.filter((d) => d.caseId === caseId);
  const targetCase = cases.find((c) => c.id === caseId);
  const caseLabel =
    caseId === 'all'
      ? `All Investigations (${scopeDocs.length} documents)`
      : targetCase
        ? `${targetCase.code} — ${targetCase.title}`
        : 'Selected Case';

  const queryTokens = Array.from(new Set(tokenize(trimmed)));
  const rawLower = trimmed.toLowerCase();
  const exactPhrases = Array.from(rawLower.matchAll(/"([^"]+)"/g)).map((m) => m[1].trim()).filter(Boolean);

  if (queryTokens.length === 0 && exactPhrases.length === 0) {
    return buildInsufficientResult(trimmed, caseId, caseLabel, scopeDocs.length, 0);
  }

  const allPassages = scopeDocs.flatMap((d) =>
    d.passages.map((p) => ({
      passage: p,
      docFormat: d.format,
      docClassification: d.classification,
      docEntities: d.entities,
    })),
  );

  if (allPassages.length === 0) {
    return buildInsufficientResult(trimmed, caseId, caseLabel, scopeDocs.length, queryTokens.length);
  }

  // Compute corpus document frequencies for BM25 scoring
  const N = allPassages.length;
  const avgLen = allPassages.reduce((acc, item) => acc + item.passage.length, 0) / N;
  const dfMap: Record<string, number> = {};
  for (const term of queryTokens) {
    let df = 0;
    for (const item of allPassages) {
      if (item.passage.termFreq[term]) df++;
    }
    dfMap[term] = df;
  }

  const k1 = 1.4;
  const b = 0.72;
  const scored: RetrievedPassage[] = [];

  for (const item of allPassages) {
    const p = item.passage;
    const pLower = p.text.toLowerCase();
    const docNameLower = p.documentName.toLowerCase();
    let score = 0;
    const matchedTerms: string[] = [];

    for (const term of queryTokens) {
      const tf = p.termFreq[term] || 0;
      const inName = docNameLower.includes(term);
      if (tf > 0) {
        matchedTerms.push(term);
        const df = dfMap[term] || 0;
        const idf = Math.log(1 + (N - df + 0.5) / (df + 0.5));
        const denom = tf + k1 * (1 - b + (b * p.length) / Math.max(avgLen, 1));
        score += idf * ((tf * (k1 + 1)) / denom);
      } else if (inName) {
        matchedTerms.push(term);
        score += 0.35;
      }
    }

    // Substring match for specific reference IDs, IPs, emails, dollar amounts
    const specificMatches = trimmed.match(/\b(?:[A-Z]+-\d[\w-]*|\d{1,3}(?:\.\d{1,3}){3}|\$[\d,.]+|[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+)\b/g) || [];
    for (const spec of specificMatches) {
      if (pLower.includes(spec.toLowerCase())) {
        score += 2.8;
        if (!matchedTerms.includes(spec.toLowerCase())) matchedTerms.push(spec.toLowerCase());
      }
    }

    // Quoted exact phrase boost
    let exactPhraseMatch = false;
    for (const phrase of exactPhrases) {
      if (pLower.includes(phrase)) {
        exactPhraseMatch = true;
        score += 3.5;
      }
    }

    // Bigram proximity bonus for natural language questions
    if (queryTokens.length >= 2) {
      for (let i = 0; i < queryTokens.length - 1; i++) {
        const pair = `${queryTokens[i]} ${queryTokens[i + 1]}`;
        if (pLower.includes(pair)) score += 1.25;
      }
    }

    // Only keep passages with genuine term matches
    if (score >= 1.15 && matchedTerms.length > 0) {
      const supportingEntities = item.docEntities
        .filter((e) => pLower.includes(e.value.toLowerCase()))
        .map((e) => e.value)
        .slice(0, 4);

      scored.push({
        passage: p,
        documentFormat: item.docFormat,
        documentClassification: item.docClassification,
        score,
        normalizedScore: 0,
        matchedTerms: Array.from(new Set(matchedTerms)),
        exactPhraseMatch,
        supportingEntities,
      });
    }
  }

  scored.sort((a, b) => b.score - a.score);

  // Deduplicate near-identical passages and cap at top 8 diverse passages
  const top: RetrievedPassage[] = [];
  const docCountMap = new Map<string, number>();
  for (const cand of scored) {
    const existingForDoc = docCountMap.get(cand.passage.documentId) || 0;
    if (existingForDoc >= 3) continue;
    docCountMap.set(cand.passage.documentId, existingForDoc + 1);
    top.push(cand);
    if (top.length >= 8) break;
  }

  // Honest insufficient-evidence check: require meaningful term coverage or strong identifier match
  const matchedQueryTermSet = new Set<string>();
  for (const r of top) {
    for (const t of r.matchedTerms) matchedQueryTermSet.add(t);
  }
  const termRatio = queryTokens.length > 0 ? matchedQueryTermSet.size / queryTokens.length : 0;
  const maxScore = top[0]?.score || 0;

  if (top.length === 0 || (maxScore < 2.2 && termRatio < 0.34)) {
    return buildInsufficientResult(trimmed, caseId, caseLabel, scopeDocs.length, queryTokens.length);
  }

  top.forEach((r) => {
    r.normalizedScore = Math.min(1, Math.round((r.score / maxScore) * 100) / 100);
  });

  const uniqueDocsMatched = new Set(top.map((r) => r.passage.documentId)).size;
  const coverageScore = Math.round(
    Math.min(96, termRatio * 62 + Math.min(1, uniqueDocsMatched / 3) * 20 + Math.min(1, maxScore / 8) * 18),
  );

  let confidenceLabel: QueryResult['confidenceLabel'] = 'Partial Match';
  if (coverageScore >= 72 && uniqueDocsMatched >= 2) confidenceLabel = 'Strong Match';
  else if (coverageScore >= 50) confidenceLabel = 'Moderate Match';

  // Deterministic, citation-grounded extractive summary (never invents facts)
  const leadExcerpts = top.slice(0, 3).map((r, idx) => {
    const snippet = r.passage.text.replace(/\s+/g, ' ').trim();
    const compact = snippet.length > 210 ? snippet.slice(0, 207) + '…' : snippet;
    return `[${idx + 1}] ${r.passage.documentName} (${r.passage.locationRef}): "${compact}"`;
  });

  const summaryText =
    `Retrieved ${top.length} matching passage${top.length === 1 ? '' : 's'} across ${uniqueDocsMatched} document${uniqueDocsMatched === 1 ? '' : 's'} matching ${matchedQueryTermSet.size} of ${queryTokens.length} query term${queryTokens.length === 1 ? '' : 's'}. ` +
    `Top cited evidence: ` +
    leadExcerpts.join('  ');

  return {
    id: `qry-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    query: trimmed,
    caseId,
    caseLabel,
    timestamp: new Date().toISOString(),
    insufficientEvidence: false,
    summaryText,
    confidenceLabel,
    confidenceScore: coverageScore,
    evidenceCoverage: {
      documentsSearched: scopeDocs.length,
      documentsMatched: uniqueDocsMatched,
      passagesReturned: top.length,
      queryTermsMatched: matchedQueryTermSet.size,
      queryTermsTotal: queryTokens.length,
    },
    results: top,
  };
}

function buildInsufficientResult(
  query: string,
  caseId: string,
  caseLabel: string,
  documentsSearched: number,
  queryTermsTotal: number,
): QueryResult {
  return {
    id: `qry-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    query,
    caseId,
    caseLabel,
    timestamp: new Date().toISOString(),
    insufficientEvidence: true,
    summaryText: 'Insufficient evidence found in the available documents.',
    confidenceLabel: 'Insufficient Evidence',
    confidenceScore: 0,
    evidenceCoverage: {
      documentsSearched,
      documentsMatched: 0,
      passagesReturned: 0,
      queryTermsMatched: 0,
      queryTermsTotal,
    },
    results: [],
  };
}

export function buildRelatedDocuments(
  targetDoc: EvidenceDocument,
  allDocs: EvidenceDocument[],
  limit = 5,
): RelatedDocumentSuggestion[] {
  const targetVec = buildDocVector(targetDoc);
  const targetEntitySet = new Set(targetDoc.entities.map((e) => e.value.toLowerCase()));

  const results: RelatedDocumentSuggestion[] = [];

  for (const doc of allDocs) {
    if (doc.id === targetDoc.id) continue;
    const otherVec = buildDocVector(doc);
    const sharedTerms: string[] = [];
    let dot = 0;
    let magA = 0;
    let magB = 0;

    for (const [k, v] of Object.entries(targetVec)) {
      magA += v * v;
      if (otherVec[k]) {
        dot += v * otherVec[k];
        if (k.length >= 4) sharedTerms.push(k);
      }
    }
    for (const v of Object.values(otherVec)) {
      magB += v * v;
    }

    const cosine = magA > 0 && magB > 0 ? dot / (Math.sqrt(magA) * Math.sqrt(magB)) : 0;
    const sharedEntities = doc.entities
      .filter((e) => targetEntitySet.has(e.value.toLowerCase()))
      .map((e) => e.value);

    const boosted = Math.min(0.99, cosine + Math.min(0.28, sharedEntities.length * 0.08));
    if (boosted >= 0.14 || sharedEntities.length >= 1) {
      results.push({
        documentId: doc.id,
        documentName: doc.name,
        caseId: doc.caseId,
        format: doc.format,
        classification: doc.classification,
        similarityScore: Math.round(boosted * 100) / 100,
        sharedTerms: sharedTerms.slice(0, 6),
        sharedEntities: Array.from(new Set(sharedEntities)).slice(0, 5),
      });
    }
  }

  return results.sort((a, b) => b.similarityScore - a.similarityScore).slice(0, limit);
}

export function buildExplorerGraphEdges(documents: EvidenceDocument[]): ExplorerEdge[] {
  const edges: ExplorerEdge[] = [];
  for (let i = 0; i < documents.length; i++) {
    const a = documents[i];
    const vecA = buildDocVector(a);
    const entA = new Set(a.entities.map((e) => e.value.toLowerCase()));

    for (let j = i + 1; j < documents.length; j++) {
      const b = documents[j];
      const vecB = buildDocVector(b);
      let dot = 0;
      let magA = 0;
      let magB = 0;
      const sharedTerms: string[] = [];

      for (const [k, v] of Object.entries(vecA)) {
        magA += v * v;
        if (vecB[k]) {
          dot += v * vecB[k];
          if (k.length >= 4) sharedTerms.push(k);
        }
      }
      for (const v of Object.values(vecB)) magB += v * v;

      const cosine = magA > 0 && magB > 0 ? dot / (Math.sqrt(magA) * Math.sqrt(magB)) : 0;
      const sharedEntities = b.entities
        .filter((e) => entA.has(e.value.toLowerCase()))
        .map((e) => e.value);

      const weight = Math.min(1, cosine + Math.min(0.32, sharedEntities.length * 0.1));
      if (weight >= 0.22 || sharedEntities.length >= 2) {
        edges.push({
          sourceId: a.id,
          targetId: b.id,
          weight: Math.round(weight * 100) / 100,
          sharedTerms: sharedTerms.slice(0, 5),
          sharedEntities: Array.from(new Set(sharedEntities)).slice(0, 4),
        });
      }
    }
  }
  return edges.sort((a, b) => b.weight - a.weight).slice(0, 36);
}

function buildDocVector(doc: EvidenceDocument): Record<string, number> {
  const vec: Record<string, number> = {};
  for (const p of doc.passages) {
    for (const [term, freq] of Object.entries(p.termFreq)) {
      if (term.length < 3) continue;
      vec[term] = (vec[term] || 0) + freq;
    }
  }
  return vec;
}

export function buildCaseSummaryReport(
  targetCase: InvestigationCase,
  documents: EvidenceDocument[],
  timelineEvents: ExtractedDateEvent[],
): string {
  const caseDocs = documents.filter((d) => d.caseId === targetCase.id);
  const caseEvents = detectTimelineConflicts(timelineEvents.filter((e) => e.caseId === targetCase.id));
  const conflicts = caseEvents.filter((e) => Boolean(e.conflictGroupId));

  const formatCounts: Record<string, number> = {};
  const classCounts: Record<string, number> = {};
  const entityMap = new Map<string, number>();

  for (const doc of caseDocs) {
    formatCounts[doc.format] = (formatCounts[doc.format] || 0) + 1;
    classCounts[doc.classification] = (classCounts[doc.classification] || 0) + 1;
    for (const ent of doc.entities) {
      entityMap.set(ent.value, (entityMap.get(ent.value) || 0) + ent.count);
    }
  }

  const topEntities = Array.from(entityMap.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([v]) => v);

  const lines: string[] = [
    `Summary for ${targetCase.code}: ${targetCase.title}`,
    `Category: ${targetCase.category} | Status: ${targetCase.status}`,
    `Indexed Sources: ${caseDocs.length} document${caseDocs.length === 1 ? '' : 's'} (${Object.entries(formatCounts).map(([k, v]) => `${v} ${k}`).join(', ') || 'none'}).`,
  ];

  if (topEntities.length > 0) {
    lines.push(`Recurring Identifiers & Entities: ${topEntities.join(', ')}.`);
  }

  if (caseEvents.length > 0) {
    lines.push(
      `Extracted Timeline Span: ${caseEvents[0].isoDate} to ${caseEvents[caseEvents.length - 1].isoDate} (${caseEvents.length} date references).`,
    );
  }

  if (conflicts.length > 0) {
    lines.push(`Flagged Date Conflicts: ${conflicts.length} event entries exhibit differing dates across multiple documents and require manual review.`);
  } else {
    lines.push('Flagged Date Conflicts: None detected across extracted date entries.');
  }

  lines.push('Notice: Generated from locally indexed source excerpts for analytical review. Not a legally verified forensic conclusion.');
  return lines.join('\n');
}

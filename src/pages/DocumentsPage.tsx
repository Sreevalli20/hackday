import React, { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Eye,
  FileCode2,
  FileSpreadsheet,
  FileText,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import type {
  DocumentClassification,
  DocumentFormat,
  EvidenceDocument,
  InvestigationCase,
} from '../types/forensic';
import {
  detectFormat,
  extractTextFromFile,
  formatBytes,
  processEvidenceDocument,
} from '../lib/retrieval';
import { ConfirmModal } from '../components/ui/SharedUI';

const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB safe browser processing cap

export function DocumentsPage({
  cases,
  documents,
  uploadedBy,
  initialCaseFilter = 'all',
  compactTables = false,
  onAddDocuments,
  onDeleteDocument,
  onPreviewDocument,
  onNotify,
}: {
  cases: InvestigationCase[];
  documents: EvidenceDocument[];
  uploadedBy: string;
  initialCaseFilter?: string;
  compactTables?: boolean;
  onAddDocuments: (docs: EvidenceDocument[]) => void;
  onDeleteDocument: (doc: EvidenceDocument) => void;
  onPreviewDocument: (doc: EvidenceDocument) => void;
  onNotify: (type: 'success' | 'error' | 'warning' | 'info', title: string, message?: string) => void;
}) {
  const [caseFilter, setCaseFilter] = useState<string>(initialCaseFilter);
  const [uploadCaseId, setUploadCaseId] = useState<string>(
    initialCaseFilter !== 'all' ? initialCaseFilter : cases[0]?.id || '',
  );
  const [formatFilter, setFormatFilter] = useState<'All' | DocumentFormat>('All');
  const [classFilter, setClassFilter] = useState<'All' | DocumentClassification>('All');
  const [search, setSearch] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const [processingQueue, setProcessingQueue] = useState<string[]>([]);
  const [deleteTarget, setDeleteTarget] = useState<EvidenceDocument | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const effectiveUploadCase = uploadCaseId && cases.some((c) => c.id === uploadCaseId)
    ? uploadCaseId
    : cases[0]?.id || '';

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return documents.filter((d) => {
      if (caseFilter !== 'all' && d.caseId !== caseFilter) return false;
      if (formatFilter !== 'All' && d.format !== formatFilter) return false;
      if (classFilter !== 'All' && d.classification !== classFilter) return false;
      if (!q) return true;
      return (
        d.name.toLowerCase().includes(q) ||
        d.classification.toLowerCase().includes(q) ||
        d.sha256.toLowerCase().includes(q) ||
        d.extractedText.toLowerCase().includes(q)
      );
    });
  }, [documents, caseFilter, formatFilter, classFilter, search]);

  const classifications = useMemo(
    () => Array.from(new Set(documents.map((d) => d.classification))).sort(),
    [documents],
  );

  const handleFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    if (!effectiveUploadCase) {
      onNotify('warning', 'Create a case first', 'Select or create an investigation case before uploading files.');
      return;
    }

    const files = Array.from(fileList);
    setProcessingQueue(files.map((f) => f.name));
    const newlyIndexed: EvidenceDocument[] = [];
    const runningDocs = [...documents];

    for (const file of files) {
      const format = detectFormat(file.name);
      if (!format) {
        onNotify('error', `Unsupported file: ${file.name}`, 'Upload PDF, TXT, CSV, or JSON files.');
        continue;
      }
      if (file.size > MAX_FILE_SIZE_BYTES) {
        onNotify('error', `File too large: ${file.name}`, 'Maximum size for local browser processing is 10 MB.');
        continue;
      }

      try {
        const extracted = await extractTextFromFile(file, format);
        const processed = await processEvidenceDocument({
          id: `doc-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          caseId: effectiveUploadCase,
          name: file.name,
          format,
          sizeBytes: file.size,
          rawContent: extracted.rawContent,
          extractedText: extracted.extractedText,
          pageCount: extracted.pageCount,
          uploadedBy,
          isDemo: false,
          existingDocs: runningDocs,
        });
        runningDocs.push(processed);
        newlyIndexed.push(processed);

        if (processed.duplicateOfName) {
          onNotify(
            'warning',
            `Duplicate detected: ${file.name}`,
            `SHA-256 matches existing file "${processed.duplicateOfName}".`,
          );
        }
      } catch (err) {
        onNotify(
          'error',
          `Extraction failed: ${file.name}`,
          err instanceof Error ? err.message : 'Unable to parse file contents locally.',
        );
      }
    }

    setProcessingQueue([]);
    if (newlyIndexed.length > 0) {
      onAddDocuments(newlyIndexed);
      onNotify(
        'success',
        `Indexed ${newlyIndexed.length} document${newlyIndexed.length === 1 ? '' : 's'}`,
        'Text extracted, classified, hashed, and added to local retrieval index.',
      );
    }
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight">
            Evidence Documents
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Upload, hash, auto-classify, preview, and manage PDF, TXT, CSV, and JSON records locally.
          </p>
        </div>
        <div className="text-xs text-slate-500 tabular-nums">
          {filtered.length} of {documents.length} documents shown
        </div>
      </div>

      {/* Upload Dropzone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragging(false);
          void handleFiles(e.dataTransfer.files);
        }}
        className={`rounded-xl border border-dashed p-6 transition-colors ${
          isDragging
            ? 'border-violet-400 bg-violet-500/10'
            : 'border-[#28385B] bg-[#0B1120]'
        }`}
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="flex items-start gap-4">
            <div className="p-3 rounded-lg bg-violet-500/15 border border-violet-500/25 shrink-0">
              <Upload className="w-5 h-5 text-violet-300" />
            </div>
            <div>
              <h2 className="font-display text-base font-semibold text-white">
                Add evidence files to workspace
              </h2>
              <p className="mt-1 text-xs text-slate-400 leading-relaxed max-w-xl">
                Drop PDF, TXT, CSV, or JSON files here (max 10 MB each). Files are processed in your
                browser with SHA-256 duplicate detection, passage chunking, and automatic date
                extraction. Do not upload confidential real-world records in demo mode.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <select
              value={effectiveUploadCase}
              onChange={(e) => setUploadCaseId(e.target.value)}
              aria-label="Target investigation case"
              className="px-3 py-2 text-xs rounded-lg border border-[#243252] bg-[#070B14] text-slate-200 max-w-[220px]"
            >
              {cases.length === 0 && <option value="">No cases created</option>}
              {cases.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.code} — {c.title}
                </option>
              ))}
            </select>
            <button
              onClick={() => fileInputRef.current?.click()}
              disabled={processingQueue.length > 0 || cases.length === 0}
              className="px-4 py-2 text-xs font-semibold text-white bg-violet-600 hover:bg-violet-500 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap"
            >
              {processingQueue.length > 0 ? 'Processing…' : 'Choose Files'}
            </button>
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept=".pdf,.txt,.csv,.json,.md,.log,.eml"
              className="hidden"
              onChange={(e) => void handleFiles(e.target.files)}
            />
          </div>
        </div>

        {processingQueue.length > 0 && (
          <div className="mt-4 pt-3 border-t border-[#1C263E] text-xs text-cyan-300">
            Extracting and indexing: {processingQueue.join(', ')}
          </div>
        )}
      </div>

      {/* Filters */}
      <div className="flex flex-col lg:flex-row lg:items-center gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search filename, classification, hash, or extracted text…"
            className="w-full pl-10 pr-4 py-2 text-sm rounded-lg border border-[#1E2A44] bg-[#0C1220] text-white placeholder:text-slate-500 focus:outline-none focus:border-violet-500"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={caseFilter}
            onChange={(e) => setCaseFilter(e.target.value)}
            aria-label="Filter by case"
            className="px-3 py-2 text-xs rounded-lg border border-[#1E2A44] bg-[#0C1220] text-slate-200 max-w-[200px]"
          >
            <option value="all">All Cases</option>
            {cases.map((c) => (
              <option key={c.id} value={c.id}>
                {c.code}
              </option>
            ))}
          </select>
          <select
            value={formatFilter}
            onChange={(e) => setFormatFilter(e.target.value as 'All' | DocumentFormat)}
            aria-label="Filter by format"
            className="px-3 py-2 text-xs rounded-lg border border-[#1E2A44] bg-[#0C1220] text-slate-200"
          >
            <option value="All">All Formats</option>
            <option value="PDF">PDF</option>
            <option value="TXT">TXT</option>
            <option value="CSV">CSV</option>
            <option value="JSON">JSON</option>
          </select>
          <select
            value={classFilter}
            onChange={(e) => setClassFilter(e.target.value as 'All' | DocumentClassification)}
            aria-label="Filter by classification"
            className="px-3 py-2 text-xs rounded-lg border border-[#1E2A44] bg-[#0C1220] text-slate-200"
          >
            <option value="All">All Types</option>
            {classifications.map((cls) => (
              <option key={cls} value={cls}>
                {cls}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Document Table */}
      <div className="rounded-xl border border-[#1C263E] bg-[#0C1220] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead className="bg-[#0F172A] text-xs text-slate-400 border-b border-[#1C263E]">
              <tr>
                <th className="py-3 px-4 font-medium">Document</th>
                <th className="py-3 px-4 font-medium">Case</th>
                <th className="py-3 px-4 font-medium">Classification</th>
                <th className="py-3 px-4 font-medium">Status</th>
                <th className="py-3 px-4 font-medium text-right">Size</th>
                <th className="py-3 px-4 font-medium text-right">Passages</th>
                <th className="py-3 px-4 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#172036] text-xs">
              {filtered.map((doc) => {
                const c = cases.find((x) => x.id === doc.caseId);
                const rowPad = compactTables ? 'py-2' : 'py-3.5';
                return (
                  <tr key={doc.id} className="hover:bg-white/[0.02] transition-colors">
                    <td className={`${rowPad} px-4 max-w-[280px]`}>
                      <div className="flex items-center gap-2.5 min-w-0">
                        {doc.format === 'CSV' ? (
                          <FileSpreadsheet className="w-4 h-4 text-cyan-400 shrink-0" />
                        ) : doc.format === 'JSON' ? (
                          <FileCode2 className="w-4 h-4 text-violet-400 shrink-0" />
                        ) : (
                          <FileText className="w-4 h-4 text-indigo-400 shrink-0" />
                        )}
                        <div className="min-w-0">
                          <button
                            onClick={() => onPreviewDocument(doc)}
                            className="font-medium text-slate-100 hover:text-cyan-300 truncate block text-left max-w-full"
                          >
                            {doc.name}
                          </button>
                          <p className="text-[11px] text-slate-500 font-mono truncate">
                            {doc.format} · sha256:{doc.sha256.slice(0, 12)}…
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className={`${rowPad} px-4 font-mono text-slate-300 whitespace-nowrap`}>
                      {c?.code || 'Unassigned'}
                    </td>
                    <td className={`${rowPad} px-4 text-slate-300 whitespace-nowrap`}>
                      {doc.classification}
                    </td>
                    <td className={`${rowPad} px-4 whitespace-nowrap`}>
                      {doc.processingStatus === 'Duplicate Flagged' ? (
                        <span className="inline-flex items-center gap-1 text-amber-300">
                          <AlertTriangle className="w-3.5 h-3.5" /> Duplicate Hash
                        </span>
                      ) : (
                        <span className="text-slate-300">{doc.processingStatus}</span>
                      )}
                    </td>
                    <td className={`${rowPad} px-4 text-right font-mono tabular-nums text-slate-300 whitespace-nowrap`}>
                      {formatBytes(doc.sizeBytes)}
                    </td>
                    <td className={`${rowPad} px-4 text-right font-mono tabular-nums text-slate-300`}>
                      {doc.passages.length}
                    </td>
                    <td className={`${rowPad} px-4 text-right whitespace-nowrap`}>
                      <div className="inline-flex items-center gap-1">
                        <button
                          onClick={() => onPreviewDocument(doc)}
                          className="p-1.5 text-slate-400 hover:text-cyan-300 rounded-md hover:bg-white/5"
                          aria-label={`Preview ${doc.name}`}
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => setDeleteTarget(doc)}
                          className="p-1.5 text-slate-400 hover:text-rose-400 rounded-md hover:bg-rose-500/10"
                          aria-label={`Delete ${doc.name}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}

              {filtered.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-12 px-4 text-center text-sm text-slate-500">
                    No evidence documents match the current filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete evidence document?"
        description={`Remove "${deleteTarget?.name ?? ''}" from this local workspace index? This cannot be undone.`}
        confirmLabel="Delete Document"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) onDeleteDocument(deleteTarget);
          setDeleteTarget(null);
        }}
      />
    </div>
  );
}

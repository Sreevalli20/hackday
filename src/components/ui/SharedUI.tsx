import React, { useMemo } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  CheckCircle2,
  Copy,
  FileCode2,
  FileSpreadsheet,
  FileText,
  Info,
  X,
} from 'lucide-react';
import type { EvidenceDocument, InvestigationCase, RelatedDocumentSuggestion } from '../../types/forensic';
import { buildRelatedDocuments, formatBytes, parseCsvLine } from '../../lib/retrieval';

export interface ToastItem {
  id: string;
  type: 'success' | 'error' | 'info' | 'warning';
  title: string;
  message?: string;
}

export function ToastStack({
  toasts,
  onDismiss,
}: {
  toasts: ToastItem[];
  onDismiss: (id: string) => void;
}) {
  return (
    <div className="fixed bottom-5 right-5 z-[100] flex flex-col gap-2.5 max-w-sm w-full pointer-events-none px-4 sm:px-0">
      <AnimatePresence>
        {toasts.map((toast) => {
          const Icon =
            toast.type === 'success'
              ? CheckCircle2
              : toast.type === 'error'
                ? AlertTriangle
                : toast.type === 'warning'
                  ? AlertTriangle
                  : Info;
          const color =
            toast.type === 'success'
              ? 'text-emerald-400 border-emerald-500/30'
              : toast.type === 'error'
                ? 'text-rose-400 border-rose-500/30'
                : toast.type === 'warning'
                  ? 'text-amber-400 border-amber-500/30'
                  : 'text-cyan-400 border-cyan-500/30';

          return (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, y: 16, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.96 }}
              transition={{ duration: 0.18 }}
              className={`pointer-events-auto flex items-start gap-3 rounded-lg border bg-[#0E1629]/95 backdrop-blur-md p-3.5 shadow-xl shadow-black/40 ${color}`}
            >
              <Icon className="w-4 h-4 mt-0.5 shrink-0" />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-slate-100 leading-snug">{toast.title}</p>
                {toast.message && (
                  <p className="text-xs text-slate-400 mt-0.5 leading-relaxed">{toast.message}</p>
                )}
              </div>
              <button
                onClick={() => onDismiss(toast.id)}
                className="text-slate-500 hover:text-slate-200 transition-colors p-0.5"
                aria-label="Dismiss notification"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}

/**
 * Safely highlights query terms inside text without using dangerouslySetInnerHTML.
 */
export function HighlightedText({
  text,
  terms,
  enabled = true,
}: {
  text: string;
  terms: string[];
  enabled?: boolean;
}) {
  const parts = useMemo(() => {
    if (!enabled || !terms || terms.length === 0) return [{ value: text, match: false }];
    const clean = terms
      .map((t) => t.trim())
      .filter((t) => t.length >= 2)
      .sort((a, b) => b.length - a.length)
      .slice(0, 12);
    if (clean.length === 0) return [{ value: text, match: false }];

    const escaped = clean.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
    const regex = new RegExp(`(${escaped.join('|')})`, 'gi');
    const tokens = text.split(regex);
    const termLower = new Set(clean.map((t) => t.toLowerCase()));

    return tokens.map((tok) => ({
      value: tok,
      match: termLower.has(tok.toLowerCase()) || clean.some((c) => tok.toLowerCase().includes(c.toLowerCase()) && tok.length <= c.length + 3),
    }));
  }, [text, terms, enabled]);

  return (
    <>
      {parts.map((part, idx) =>
        part.match ? (
          <mark
            key={idx}
            className="bg-cyan-400/20 text-cyan-200 rounded-[2px] px-0.5 font-medium"
          >
            {part.value}
          </mark>
        ) : (
          <React.Fragment key={idx}>{part.value}</React.Fragment>
        ),
      )}
    </>
  );
}

export function ConfirmModal({
  open,
  title,
  description,
  confirmLabel = 'Confirm Delete',
  tone = 'danger',
  onCancel,
  onConfirm,
}: {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  tone?: 'danger' | 'primary';
  onCancel: () => void;
  onConfirm: () => void;
}) {
  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[90] flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onCancel}
            className="fixed inset-0 bg-black/70 backdrop-blur-sm"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: 0.16 }}
            role="dialog"
            aria-modal="true"
            className="relative z-10 w-full max-w-md rounded-xl border border-[#243252] bg-[#0D1426] p-6 shadow-2xl"
          >
            <h3 className="text-lg font-semibold text-white">{title}</h3>
            <p className="mt-2 text-sm text-slate-400 leading-relaxed">{description}</p>
            <div className="mt-6 flex items-center justify-end gap-3">
              <button
                onClick={onCancel}
                className="px-4 py-2 text-sm font-medium text-slate-300 hover:text-white border border-[#243252] rounded-lg hover:bg-white/5 transition-colors whitespace-nowrap"
              >
                Cancel
              </button>
              <button
                onClick={onConfirm}
                className={`px-4 py-2 text-sm font-medium text-white rounded-lg transition-colors whitespace-nowrap ${
                  tone === 'danger'
                    ? 'bg-rose-600 hover:bg-rose-500'
                    : 'bg-violet-600 hover:bg-violet-500'
                }`}
              >
                {confirmLabel}
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

export function DocumentPreviewModal({
  document: doc,
  allDocuments,
  cases,
  highlightTerms = [],
  focusExcerpt,
  onClose,
  onOpenDocument,
  onAskAboutDocument,
}: {
  document: EvidenceDocument | null;
  allDocuments: EvidenceDocument[];
  cases: InvestigationCase[];
  highlightTerms?: string[];
  focusExcerpt?: string;
  onClose: () => void;
  onOpenDocument: (doc: EvidenceDocument) => void;
  onAskAboutDocument?: (doc: EvidenceDocument) => void;
}) {
  const related = useMemo<RelatedDocumentSuggestion[]>(() => {
    if (!doc) return [];
    return buildRelatedDocuments(doc, allDocuments, 4);
  }, [doc, allDocuments]);

  const csvTable = useMemo(() => {
    if (!doc || doc.format !== 'CSV') return null;
    const lines = doc.rawContent.split(/\r?\n/).filter((l) => l.trim().length > 0);
    if (lines.length === 0) return null;
    return {
      headers: parseCsvLine(lines[0]),
      rows: lines.slice(1).map((r) => parseCsvLine(r)),
    };
  }, [doc]);

  const caseInfo = cases.find((c) => c.id === doc?.caseId);

  const copyHash = () => {
    if (!doc) return;
    navigator.clipboard?.writeText(doc.sha256).catch(() => undefined);
  };

  return (
    <AnimatePresence>
      {doc && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center p-3 sm:p-6">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/75 backdrop-blur-sm"
          />
          <motion.div
            initial={{ opacity: 0, y: 14, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.98 }}
            transition={{ duration: 0.18 }}
            className="relative z-10 flex flex-col w-full max-w-5xl max-h-[88vh] rounded-xl border border-[#243252] bg-[#0B1120] shadow-2xl overflow-hidden"
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-4 border-b border-[#1C263E] px-6 py-4 bg-[#0D1426]">
              <div className="min-w-0">
                <div className="flex items-center gap-2.5 text-xs text-slate-400">
                  <span>{doc.format}</span>
                  <span aria-hidden="true">·</span>
                  <span>{doc.classification}</span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">{formatBytes(doc.sizeBytes)}</span>
                  {doc.isDemo && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="text-violet-300">Fictional Demo Evidence</span>
                    </>
                  )}
                </div>
                <h2 className="mt-1 text-lg font-semibold text-white truncate flex items-center gap-2">
                  {doc.format === 'CSV' ? (
                    <FileSpreadsheet className="w-4 h-4 text-cyan-400 shrink-0" />
                  ) : doc.format === 'JSON' ? (
                    <FileCode2 className="w-4 h-4 text-violet-400 shrink-0" />
                  ) : (
                    <FileText className="w-4 h-4 text-indigo-400 shrink-0" />
                  )}
                  <span className="truncate">{doc.name}</span>
                </h2>
                {caseInfo && (
                  <p className="text-xs text-slate-400 mt-0.5">
                    {caseInfo.code} — {caseInfo.title}
                  </p>
                )}
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {onAskAboutDocument && (
                  <button
                    onClick={() => {
                      onAskAboutDocument(doc);
                      onClose();
                    }}
                    className="px-3 py-1.5 text-xs font-medium text-white bg-violet-600 hover:bg-violet-500 rounded-lg transition-colors whitespace-nowrap"
                  >
                    Query Case
                  </button>
                )}
                <button
                  onClick={onClose}
                  className="p-2 text-slate-400 hover:text-white hover:bg-white/5 rounded-lg transition-colors"
                  aria-label="Close document preview"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-hidden grid grid-cols-1 lg:grid-cols-3">
              {/* Main Content */}
              <div className="lg:col-span-2 overflow-y-auto p-6 space-y-5 border-b lg:border-b-0 lg:border-r border-[#1C263E]">
                {focusExcerpt && (
                  <div className="rounded-lg border border-cyan-500/30 bg-cyan-500/5 p-4">
                    <p className="text-xs font-medium text-cyan-300 mb-1.5">Matched Supporting Excerpt</p>
                    <p className="text-sm text-slate-200 leading-relaxed whitespace-pre-wrap">
                      <HighlightedText text={focusExcerpt} terms={highlightTerms} />
                    </p>
                  </div>
                )}

                {doc.duplicateOfName && (
                  <div className="rounded-lg border border-amber-500/30 bg-amber-500/5 p-3.5 text-xs text-amber-200">
                    Duplicate hash notice: Content matches <span className="font-semibold">{doc.duplicateOfName}</span>.
                  </div>
                )}

                {csvTable ? (
                  <div className="overflow-x-auto rounded-lg border border-[#1C263E]">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead className="bg-[#11192E] text-slate-300">
                        <tr>
                          <th className="py-2.5 px-3 font-medium border-b border-[#1C263E] text-slate-500">#</th>
                          {csvTable.headers.map((h, i) => (
                            <th key={i} className="py-2.5 px-3 font-medium border-b border-[#1C263E] whitespace-nowrap">
                              {h}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#172036]">
                        {csvTable.rows.map((row, rIdx) => (
                          <tr key={rIdx} className="hover:bg-white/[0.02]">
                            <td className="py-2 px-3 font-mono text-slate-500 tabular-nums">{rIdx + 1}</td>
                            {row.map((cell, cIdx) => (
                              <td key={cIdx} className="py-2 px-3 text-slate-200 font-mono tabular-nums whitespace-nowrap">
                                <HighlightedText text={cell} terms={highlightTerms} />
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : doc.format === 'JSON' ? (
                  <pre className="rounded-lg border border-[#1C263E] bg-[#070B14] p-4 text-xs text-slate-200 font-mono overflow-x-auto leading-relaxed whitespace-pre-wrap">
                    <HighlightedText text={doc.rawContent} terms={highlightTerms} />
                  </pre>
                ) : (
                  <div className="rounded-lg border border-[#1C263E] bg-[#080D1A] p-5 text-sm text-slate-200 leading-7 whitespace-pre-wrap font-sans">
                    <HighlightedText text={doc.extractedText} terms={highlightTerms} />
                  </div>
                )}
              </div>

              {/* Metadata & Related Panel */}
              <div className="overflow-y-auto p-5 space-y-6 bg-[#090F1D]">
                <section>
                  <h3 className="text-xs font-semibold text-slate-300 mb-3">Document Integrity</h3>
                  <dl className="space-y-2.5 text-xs">
                    <div className="flex justify-between gap-2">
                      <dt className="text-slate-500">Status</dt>
                      <dd className="text-slate-200">{doc.processingStatus}</dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-slate-500">Indexed Passages</dt>
                      <dd className="font-mono text-slate-200 tabular-nums">{doc.passages.length}</dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-slate-500">Extracted Dates</dt>
                      <dd className="font-mono text-slate-200 tabular-nums">{doc.extractedDates.length}</dd>
                    </div>
                    <div className="pt-1 border-t border-[#1C263E]">
                      <dt className="text-slate-500 mb-1 flex items-center justify-between">
                        <span>SHA-256 Hash</span>
                        <button
                          onClick={copyHash}
                          className="text-cyan-400 hover:text-cyan-300 inline-flex items-center gap-1"
                        >
                          <Copy className="w-3 h-3" /> Copy
                        </button>
                      </dt>
                      <dd className="font-mono text-[11px] text-slate-300 break-all leading-relaxed">
                        {doc.sha256}
                      </dd>
                    </div>
                  </dl>
                </section>

                <section className="pt-4 border-t border-[#1C263E]">
                  <h3 className="text-xs font-semibold text-slate-300 mb-2.5">Top Indexed Terms</h3>
                  <div className="flex flex-wrap gap-x-2.5 gap-y-1 text-xs text-slate-400">
                    {doc.keywords.slice(0, 10).map((k) => (
                      <span key={k.term}>
                        <span className="text-slate-200">{k.term}</span>
                        <span className="text-slate-600 font-mono ml-0.5 tabular-nums">{k.score}</span>
                      </span>
                    ))}
                    {doc.keywords.length === 0 && <span>No terms extracted.</span>}
                  </div>
                </section>

                {doc.entities.length > 0 && (
                  <section className="pt-4 border-t border-[#1C263E]">
                    <h3 className="text-xs font-semibold text-slate-300 mb-2.5">Extracted Entities</h3>
                    <div className="space-y-1.5 text-xs">
                      {doc.entities.slice(0, 8).map((e, i) => (
                        <div key={i} className="flex items-center justify-between gap-2">
                          <span className="text-slate-200 truncate font-mono text-[11px]">{e.value}</span>
                          <span className="text-slate-500 shrink-0">{e.type.replace('_', ' ')}</span>
                        </div>
                      ))}
                    </div>
                  </section>
                )}

                <section className="pt-4 border-t border-[#1C263E]">
                  <h3 className="text-xs font-semibold text-slate-300 mb-1">Related Documents</h3>
                  <p className="text-[11px] text-slate-500 mb-2.5">
                    Suggestions inferred from shared terms and entities, not established facts.
                  </p>
                  {related.length === 0 ? (
                    <p className="text-xs text-slate-500">No strongly overlapping documents found.</p>
                  ) : (
                    <div className="space-y-2">
                      {related.map((rel) => {
                        const target = allDocuments.find((d) => d.id === rel.documentId);
                        if (!target) return null;
                        return (
                          <button
                            key={rel.documentId}
                            onClick={() => onOpenDocument(target)}
                            className="w-full text-left rounded-lg border border-[#1C263E] bg-[#0C1220] hover:border-violet-500/40 px-3 py-2 transition-colors"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-medium text-slate-200 truncate">
                                {rel.documentName}
                              </span>
                              <span className="text-[11px] font-mono text-cyan-400 tabular-nums shrink-0">
                                {Math.round(rel.similarityScore * 100)}%
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-500 truncate mt-0.5">
                              {rel.sharedEntities.length > 0
                                ? `Shared: ${rel.sharedEntities.slice(0, 2).join(', ')}`
                                : `Terms: ${rel.sharedTerms.slice(0, 3).join(', ')}`}
                            </p>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </section>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

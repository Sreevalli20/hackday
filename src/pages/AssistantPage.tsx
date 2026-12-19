import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  AlertCircle,
  ExternalLink,
  FileSearch,
  History,
  Loader2,
  Search,
  Sparkles,
  Wand2,
} from 'lucide-react';
import type {
  EvidenceDocument,
  InvestigationCase,
  QueryResult,
  SearchHistoryEntry,
} from '../types/forensic';
import { extractQueryDisplayTerms, runForensicQuery } from '../lib/retrieval';
import { SUGGESTED_DEMO_QUERIES } from '../data/demoWorkspace';
import { HighlightedText } from '../components/ui/SharedUI';

export function AssistantPage({
  cases,
  documents,
  searchHistory,
  initialCaseId = 'all',
  initialQuery = '',
  autoHighlight = true,
  preferOptionalAi = false,
  onQueryExecuted,
  onOpenSupportingDocument,
  onNotify,
}: {
  cases: InvestigationCase[];
  documents: EvidenceDocument[];
  searchHistory: SearchHistoryEntry[];
  initialCaseId?: string;
  initialQuery?: string;
  autoHighlight?: boolean;
  preferOptionalAi?: boolean;
  onQueryExecuted: (result: QueryResult) => void;
  onOpenSupportingDocument: (doc: EvidenceDocument, highlightTerms: string[], focusExcerpt: string) => void;
  onNotify: (type: 'success' | 'error' | 'warning' | 'info', title: string, message?: string) => void;
}) {
  const [selectedCaseId, setSelectedCaseId] = useState<string>(initialCaseId);
  const [queryText, setQueryText] = useState<string>(initialQuery);
  const [activeResult, setActiveResult] = useState<QueryResult | null>(null);
  const [aiAvailable, setAiAvailable] = useState<boolean | null>(null);
  const [aiEnabled, setAiEnabled] = useState<boolean>(preferOptionalAi);
  const [aiLoading, setAiLoading] = useState(false);

  useEffect(() => {
    setSelectedCaseId(initialCaseId);
  }, [initialCaseId]);

  // Check optional server-side Gemini availability once
  useEffect(() => {
    let active = true;
    fetch('/api/ai/status')
      .then((res) => (res.ok ? res.json() : { available: false }))
      .then((data: { available?: boolean }) => {
        if (active) setAiAvailable(Boolean(data.available));
      })
      .catch(() => {
        if (active) setAiAvailable(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const scopeDocs = useMemo(
    () => (selectedCaseId === 'all' ? documents : documents.filter((d) => d.caseId === selectedCaseId)),
    [documents, selectedCaseId],
  );

  const suggestions = useMemo(() => {
    return SUGGESTED_DEMO_QUERIES[selectedCaseId] || SUGGESTED_DEMO_QUERIES.all;
  }, [selectedCaseId]);

  const highlightTerms = useMemo(
    () => (activeResult ? extractQueryDisplayTerms(activeResult.query) : []),
    [activeResult],
  );

  const runOptionalSynthesis = async (result: QueryResult) => {
    if (result.insufficientEvidence || result.results.length === 0 || !aiAvailable) return;
    setAiLoading(true);
    try {
      const resp = await fetch('/api/ai/synthesize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: result.query,
          caseName: result.caseLabel,
          passages: result.results.slice(0, 6).map((r) => ({
            id: r.passage.id,
            documentName: r.passage.documentName,
            locationRef: r.passage.locationRef,
            text: r.passage.text,
          })),
        }),
      });
      const data = (await resp.json()) as {
        summary?: string;
        modelLabel?: string;
        disclaimer?: string;
        error?: string;
      };
      if (resp.ok && data.summary) {
        setActiveResult((prev) =>
          prev && prev.id === result.id
            ? {
                ...prev,
                aiSummary: data.summary,
                aiModelLabel: data.modelLabel,
                aiDisclaimer: data.disclaimer,
              }
            : prev,
        );
      } else if (data.error) {
        onNotify('info', 'Optional AI unavailable', data.error);
      }
    } catch {
      onNotify('info', 'Optional AI unavailable', 'Showing direct locally retrieved evidence excerpts.');
    } finally {
      setAiLoading(false);
    }
  };

  const executeQuery = (q: string, scopeId: string) => {
    const clean = q.trim();
    if (!clean) {
      onNotify('warning', 'Enter a question', 'Type a natural-language question or keyword search.');
      return;
    }
    const res = runForensicQuery(clean, documents, scopeId, cases);
    setActiveResult(res);
    onQueryExecuted(res);
    if (aiEnabled && aiAvailable && !res.insufficientEvidence) {
      void runOptionalSynthesis(res);
    }
  };

  // Run initial query passed from global search or dashboard history
  useEffect(() => {
    if (initialQuery && documents.length > 0) {
      setQueryText(initialQuery);
      const res = runForensicQuery(initialQuery, documents, initialCaseId, cases);
      setActiveResult(res);
      onQueryExecuted(res);
    }
    // Intentionally triggered only when incoming navigation query changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialQuery]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    executeQuery(queryText, selectedCaseId);
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight">
            ForensicQuery Assistant
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Ask questions across investigation files and inspect ranked, citation-backed passages.
          </p>
        </div>
        <div className="text-xs text-slate-500 tabular-nums">
          Scope: {scopeDocs.length} document{scopeDocs.length === 1 ? '' : 's'} · Local BM25 engine
        </div>
      </div>

      {/* Main Split */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Query + Results Column */}
        <div className="xl:col-span-8 space-y-5">
          {/* Query Composer */}
          <form
            onSubmit={handleSubmit}
            className="rounded-xl border border-[#243252] bg-[#0C1220] p-5 space-y-4"
          >
            <div className="flex flex-col sm:flex-row sm:items-center gap-3">
              <div className="flex-1">
                <label className="block text-[11px] font-medium text-slate-400 mb-1">
                  Investigation Scope
                </label>
                <select
                  value={selectedCaseId}
                  onChange={(e) => setSelectedCaseId(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-[#1E2A44] bg-[#070B14] text-slate-100 focus:outline-none focus:border-violet-500"
                >
                  <option value="all">All Investigations ({documents.length} documents)</option>
                  {cases.map((c) => {
                    const count = documents.filter((d) => d.caseId === c.id).length;
                    return (
                      <option key={c.id} value={c.id}>
                        {c.code} — {c.title} ({count} docs)
                      </option>
                    );
                  })}
                </select>
              </div>

              <div className="sm:self-end">
                <label className="inline-flex items-center gap-2 text-xs text-slate-300 cursor-pointer py-2 px-3 rounded-lg border border-[#1E2A44] bg-[#080D1A]">
                  <input
                    type="checkbox"
                    checked={aiEnabled && Boolean(aiAvailable)}
                    disabled={!aiAvailable}
                    onChange={(e) => setAiEnabled(e.target.checked)}
                    className="accent-violet-500"
                  />
                  <span className={!aiAvailable ? 'text-slate-500' : ''}>
                    {aiAvailable ? 'Optional AI summary' : 'Local retrieval mode'}
                  </span>
                </label>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-3.5 pointer-events-none" />
                <input
                  type="text"
                  value={queryText}
                  onChange={(e) => setQueryText(e.target.value)}
                  placeholder='Ask a question across evidence (e.g., "Which routing number received INV-88412?")'
                  className="w-full pl-10 pr-4 py-3 text-sm rounded-lg border border-[#243252] bg-[#070B14] text-white placeholder:text-slate-500 focus:outline-none focus:border-violet-500"
                />
              </div>
              <button
                type="submit"
                disabled={scopeDocs.length === 0}
                className="inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-violet-600 hover:bg-violet-500 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                <Sparkles className="w-4 h-4" /> Retrieve Evidence
              </button>
            </div>

            {/* Suggested Prompts */}
            <div className="pt-1">
              <p className="text-[11px] text-slate-500 mb-2">Suggested questions for this scope:</p>
              <div className="flex flex-wrap gap-2">
                {suggestions.map((sug) => (
                  <button
                    key={sug}
                    type="button"
                    onClick={() => {
                      setQueryText(sug);
                      executeQuery(sug, selectedCaseId);
                    }}
                    className="text-left text-xs text-slate-300 hover:text-white border border-[#1C263E] hover:border-violet-500/40 bg-[#080D1A] rounded-lg px-3 py-1.5 transition-colors"
                  >
                    {sug}
                  </button>
                ))}
              </div>
            </div>
          </form>

          {/* Active Query Output */}
          {!activeResult ? (
            <div className="rounded-xl border border-[#1C263E] bg-[#0C1220] p-12 text-center">
              <FileSearch className="w-10 h-10 text-violet-400/70 mx-auto mb-3" />
              <h2 className="font-display text-lg font-semibold text-white">
                Ready to search your indexed evidence
              </h2>
              <p className="mt-2 text-sm text-slate-400 max-w-md mx-auto leading-relaxed">
                Select a case above and ask a natural-language question, or try one of the suggested
                demonstration queries to inspect source-linked citations.
              </p>
            </div>
          ) : (
            <motion.div
              key={activeResult.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2 }}
              className="space-y-5"
            >
              {/* Coverage & Answer Summary Card */}
              <div className="rounded-xl border border-[#243252] bg-[#0C1220] p-6 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#182238]">
                  <div className="min-w-0">
                    <p className="text-[11px] text-slate-500">Query</p>
                    <h2 className="font-display text-lg font-semibold text-white">
                      “{activeResult.query}”
                    </h2>
                  </div>
                  <div className="text-left sm:text-right shrink-0">
                    <p
                      className={`text-xs font-semibold ${
                        activeResult.insufficientEvidence
                          ? 'text-amber-300'
                          : activeResult.confidenceLabel === 'Strong Match'
                            ? 'text-cyan-300'
                            : 'text-violet-300'
                      }`}
                    >
                      {activeResult.confidenceLabel}
                    </p>
                    <p className="text-[11px] font-mono text-slate-400 tabular-nums mt-0.5">
                      Coverage index: {activeResult.confidenceScore}%
                    </p>
                  </div>
                </div>

                {activeResult.insufficientEvidence ? (
                  <div className="rounded-lg border border-amber-500/30 bg-amber-500/5 p-5 flex items-start gap-3">
                    <AlertCircle className="w-5 h-5 text-amber-300 shrink-0 mt-0.5" />
                    <div>
                      <p className="text-sm font-semibold text-amber-200">
                        Insufficient evidence found in the available documents.
                      </p>
                      <p className="mt-1 text-xs text-slate-300 leading-relaxed">
                        Searched {activeResult.evidenceCoverage.documentsSearched} document
                        {activeResult.evidenceCoverage.documentsSearched === 1 ? '' : 's'} in{' '}
                        {activeResult.caseLabel}. No passages met the minimum relevance threshold.
                        Try broadening your scope to &ldquo;All Investigations&rdquo;, using more
                        specific terms, or uploading additional supporting files.
                      </p>
                    </div>
                  </div>
                ) : (
                  <>
                    {/* Coverage metrics */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                      <div className="rounded-lg bg-[#080D1A] border border-[#182238] px-3 py-2.5">
                        <p className="text-slate-500">Docs Searched</p>
                        <p className="mt-0.5 font-mono text-base font-semibold text-white tabular-nums">
                          {activeResult.evidenceCoverage.documentsSearched}
                        </p>
                      </div>
                      <div className="rounded-lg bg-[#080D1A] border border-[#182238] px-3 py-2.5">
                        <p className="text-slate-500">Docs Matched</p>
                        <p className="mt-0.5 font-mono text-base font-semibold text-cyan-300 tabular-nums">
                          {activeResult.evidenceCoverage.documentsMatched}
                        </p>
                      </div>
                      <div className="rounded-lg bg-[#080D1A] border border-[#182238] px-3 py-2.5">
                        <p className="text-slate-500">Passages Cited</p>
                        <p className="mt-0.5 font-mono text-base font-semibold text-violet-300 tabular-nums">
                          {activeResult.evidenceCoverage.passagesReturned}
                        </p>
                      </div>
                      <div className="rounded-lg bg-[#080D1A] border border-[#182238] px-3 py-2.5">
                        <p className="text-slate-500">Terms Covered</p>
                        <p className="mt-0.5 font-mono text-base font-semibold text-white tabular-nums">
                          {activeResult.evidenceCoverage.queryTermsMatched}/
                          {activeResult.evidenceCoverage.queryTermsTotal}
                        </p>
                      </div>
                    </div>

                    {/* Directly Retrieved Evidence Summary */}
                    <div className="rounded-lg border border-[#1C263E] bg-[#080D1A] p-4">
                      <p className="text-xs font-semibold text-slate-200 mb-1.5">
                        Directly Retrieved Evidence Summary
                      </p>
                      <p className="text-sm text-slate-300 leading-relaxed">
                        {activeResult.summaryText}
                      </p>
                    </div>

                    {/* Optional AI Synthesis block (explicitly distinguished) */}
                    {aiAvailable && !activeResult.aiSummary && (
                      <div className="flex items-center justify-between gap-3 pt-1">
                        <p className="text-[11px] text-slate-500">
                          Optional server-side AI summary can condense only the passages shown below.
                        </p>
                        <button
                          type="button"
                          onClick={() => void runOptionalSynthesis(activeResult)}
                          disabled={aiLoading}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-violet-200 border border-violet-500/35 bg-violet-500/10 hover:bg-violet-500/20 disabled:opacity-50 rounded-lg whitespace-nowrap shrink-0"
                        >
                          {aiLoading ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Wand2 className="w-3.5 h-3.5" />
                          )}
                          Generate AI Summary
                        </button>
                      </div>
                    )}

                    {activeResult.aiSummary && (
                      <div className="rounded-lg border border-violet-500/35 bg-violet-500/10 p-4 space-y-2">
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="font-semibold text-violet-200">
                            {activeResult.aiModelLabel || 'Optional AI-Generated Summary'}
                          </span>
                          <span className="text-violet-300/80">Generated · Verify below</span>
                        </div>
                        <p className="text-sm text-slate-100 leading-relaxed whitespace-pre-wrap">
                          {activeResult.aiSummary}
                        </p>
                        <p className="text-[11px] text-violet-200/70">
                          {activeResult.aiDisclaimer}
                        </p>
                      </div>
                    )}
                  </>
                )}
              </div>

              {/* Supporting Passages */}
              {activeResult.results.length > 0 && (
                <div className="space-y-3">
                  <h3 className="font-display text-base font-semibold text-white">
                    Supporting Source Passages ({activeResult.results.length})
                  </h3>
                  {activeResult.results.map((item, idx) => {
                    const sourceDoc = documents.find((d) => d.id === item.passage.documentId);
                    return (
                      <div
                        key={item.passage.id}
                        className="rounded-xl border border-[#1C263E] bg-[#0C1220] hover:border-[#2E3F66] transition-colors p-5 space-y-3"
                      >
                        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-400">
                              <span className="font-mono text-cyan-300">Source {idx + 1}</span>
                              <span aria-hidden="true">·</span>
                              <span className="font-medium text-white truncate">
                                {item.passage.documentName}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span className="font-mono text-violet-300">
                                {item.passage.locationRef}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span>{item.documentClassification}</span>
                            </div>
                          </div>

                          <div className="flex items-center gap-3 shrink-0">
                            <div className="flex items-center gap-1.5" title="Relative retrieval score">
                              <div className="w-16 h-1.5 rounded-full bg-[#182238] overflow-hidden">
                                <div
                                  className="h-full bg-gradient-to-r from-violet-500 to-cyan-400 rounded-full"
                                  style={{ width: `${Math.max(15, Math.round(item.normalizedScore * 100))}%` }}
                                />
                              </div>
                              <span className="text-[11px] font-mono text-slate-400 tabular-nums">
                                {Math.round(item.normalizedScore * 100)}%
                              </span>
                            </div>

                            {sourceDoc && (
                              <button
                                onClick={() =>
                                  onOpenSupportingDocument(
                                    sourceDoc,
                                    [...highlightTerms, ...item.matchedTerms],
                                    item.passage.text,
                                  )
                                }
                                className="inline-flex items-center gap-1 text-xs font-medium text-cyan-400 hover:text-cyan-300 whitespace-nowrap"
                              >
                                Open Source <ExternalLink className="w-3 h-3" />
                              </button>
                            )}
                          </div>
                        </div>

                        <p className="text-sm text-slate-200 leading-7 whitespace-pre-wrap">
                          <HighlightedText
                            text={item.passage.text}
                            terms={[...highlightTerms, ...item.matchedTerms]}
                            enabled={autoHighlight}
                          />
                        </p>

                        <div className="pt-2 border-t border-[#172036] flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
                          <span>
                            Matched terms: {item.matchedTerms.slice(0, 6).join(', ')}
                          </span>
                          {item.supportingEntities.length > 0 && (
                            <span className="font-mono text-slate-400">
                              Entities: {item.supportingEntities.join(' · ')}
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </motion.div>
          )}
        </div>

        {/* Right Sidebar: Search History & Engine Transparency */}
        <div className="xl:col-span-4 space-y-5 xl:sticky xl:top-20">
          <div className="rounded-xl border border-[#1C263E] bg-[#0C1220] p-5">
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-display text-sm font-semibold text-white flex items-center gap-2">
                <History className="w-4 h-4 text-slate-400" /> Search History
              </h2>
              <span className="text-[11px] font-mono text-slate-500 tabular-nums">
                {searchHistory.length}
              </span>
            </div>
            {searchHistory.length === 0 ? (
              <p className="text-xs text-slate-500">Your executed questions will appear here.</p>
            ) : (
              <div className="space-y-2 max-h-[380px] overflow-y-auto pr-1">
                {searchHistory.slice(0, 12).map((sh) => (
                  <button
                    key={sh.id}
                    onClick={() => {
                      setSelectedCaseId(sh.caseId);
                      setQueryText(sh.query);
                      executeQuery(sh.query, sh.caseId);
                    }}
                    className="w-full text-left rounded-lg border border-[#182238] bg-[#080D1A] hover:border-violet-500/40 p-3 transition-colors"
                  >
                    <p className="text-xs font-medium text-slate-200 line-clamp-2">{sh.query}</p>
                    <p className="mt-1 text-[11px] text-slate-500 tabular-nums">
                      {sh.confidenceLabel} · {sh.matchedCount} cited
                    </p>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-xl border border-[#1C263E] bg-[#0B1120] p-5 text-xs text-slate-400 leading-relaxed space-y-2">
            <h3 className="font-semibold text-slate-200">How retrieval works</h3>
            <p>
              Questions are tokenized locally and ranked against every indexed passage using BM25
              term weighting, exact-phrase boosts, and identifier matching (invoice numbers, emails,
              IPs, badge IDs, amounts).
            </p>
            <p>
              Citations always point directly to real stored excerpts. When evidence does not meet
              the relevance threshold, the engine explicitly reports insufficient evidence.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

import React, { useMemo, useState } from 'react';
import { AlertTriangle, Clock, ExternalLink, Search } from 'lucide-react';
import type { EvidenceDocument, ExtractedDateEvent, InvestigationCase } from '../types/forensic';

export function TimelinePage({
  cases,
  documents,
  events,
  initialCaseId = 'all',
  onOpenDocument,
}: {
  cases: InvestigationCase[];
  documents: EvidenceDocument[];
  events: ExtractedDateEvent[];
  initialCaseId?: string;
  onOpenDocument: (doc: EvidenceDocument, highlightTerms: string[], focusExcerpt: string) => void;
}) {
  const [caseFilter, setCaseFilter] = useState<string>(initialCaseId);
  const [conflictsOnly, setConflictsOnly] = useState(false);
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return events.filter((ev) => {
      if (caseFilter !== 'all' && ev.caseId !== caseFilter) return false;
      if (conflictsOnly && !ev.conflictGroupId) return false;
      if (!q) return true;
      return (
        ev.isoDate.includes(q) ||
        ev.rawDate.toLowerCase().includes(q) ||
        ev.documentName.toLowerCase().includes(q) ||
        ev.excerpt.toLowerCase().includes(q) ||
        ev.topicKey.toLowerCase().includes(q)
      );
    });
  }, [events, caseFilter, conflictsOnly, search]);

  const conflictGroups = useMemo(() => {
    const map = new Map<string, { reason: string; count: number; caseId: string }>();
    for (const ev of events) {
      if (!ev.conflictGroupId) continue;
      if (caseFilter !== 'all' && ev.caseId !== caseFilter) continue;
      const existing = map.get(ev.conflictGroupId);
      if (existing) existing.count++;
      else {
        map.set(ev.conflictGroupId, {
          reason: ev.conflictReason || 'Multiple differing dates reference the same event topic.',
          count: 1,
          caseId: ev.caseId,
        });
      }
    }
    return Array.from(map.entries());
  }, [events, caseFilter]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight">
            Timeline Analyzer
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Chronological sequence extracted strictly from explicit dates inside indexed documents.
          </p>
        </div>
        <p className="text-xs text-slate-500 tabular-nums">
          {filtered.length} entries · {conflictGroups.length} conflict group
          {conflictGroups.length === 1 ? '' : 's'}
        </p>
      </div>

      {/* Filters */}
      <div className="flex flex-col md:flex-row md:items-center gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter by date, document name, topic, or excerpt text…"
            className="w-full pl-10 pr-4 py-2 text-sm rounded-lg border border-[#1E2A44] bg-[#0C1220] text-white placeholder:text-slate-500 focus:outline-none focus:border-violet-500"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={caseFilter}
            onChange={(e) => setCaseFilter(e.target.value)}
            aria-label="Filter timeline by case"
            className="px-3 py-2 text-xs rounded-lg border border-[#1E2A44] bg-[#0C1220] text-slate-200 max-w-[230px]"
          >
            <option value="all">All Investigations</option>
            {cases.map((c) => (
              <option key={c.id} value={c.id}>
                {c.code} — {c.title}
              </option>
            ))}
          </select>
          <button
            onClick={() => setConflictsOnly((v) => !v)}
            className={`px-3.5 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
              conflictsOnly
                ? 'bg-amber-500/20 border-amber-400/60 text-amber-200'
                : 'bg-[#0C1220] border-[#1E2A44] text-slate-300 hover:text-white'
            }`}
          >
            Conflicts Only ({events.filter((e) => e.conflictGroupId && (caseFilter === 'all' || e.caseId === caseFilter)).length})
          </button>
        </div>
      </div>

      {/* Conflict Summary Strip */}
      {conflictGroups.length > 0 && (
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-5 space-y-2.5">
          <div className="flex items-center gap-2 text-sm font-semibold text-amber-200">
            <AlertTriangle className="w-4 h-4 shrink-0" /> Flagged Date Conflicts
          </div>
          <div className="space-y-2">
            {conflictGroups.map(([id, info]) => {
              const c = cases.find((x) => x.id === info.caseId);
              return (
                <p key={id} className="text-xs text-slate-200 leading-relaxed">
                  {c && <span className="font-mono text-amber-300 mr-1.5">{c.code}:</span>}
                  {info.reason}
                </p>
              );
            })}
          </div>
        </div>
      )}

      {/* Chronological Event Feed */}
      {filtered.length === 0 ? (
        <div className="rounded-xl border border-[#1C263E] bg-[#0C1220] p-12 text-center">
          <Clock className="w-10 h-10 text-slate-600 mx-auto mb-3" />
          <p className="text-sm text-slate-300">No extracted dates match your current filters.</p>
          <p className="mt-1 text-xs text-slate-500">
            Only explicit dates found in source text are shown — missing timestamps are never fabricated.
          </p>
        </div>
      ) : (
        <div className="relative space-y-3 pl-5 sm:pl-6 before:absolute before:left-[7px] before:top-3 before:bottom-3 before:w-px before:bg-[#1E2A44]">
          {filtered.map((ev) => {
            const doc = documents.find((d) => d.id === ev.documentId);
            const c = cases.find((x) => x.id === ev.caseId);
            const isConflict = Boolean(ev.conflictGroupId);

            return (
              <div key={ev.id} className="relative">
                <span
                  className={`absolute -left-5 sm:-left-6 top-5 w-3.5 h-3.5 rounded-full border-2 border-[#070B14] ${
                    isConflict ? 'bg-amber-400' : 'bg-cyan-400'
                  }`}
                />
                <div
                  className={`rounded-xl border p-5 space-y-2.5 ${
                    isConflict
                      ? 'border-amber-500/35 bg-[#12121A]'
                      : 'border-[#1C263E] bg-[#0C1220]'
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs">
                      <span className="font-mono text-sm font-semibold text-white tabular-nums">
                        {ev.isoDate}
                        {ev.timeText ? ` ${ev.timeText}` : ''}
                      </span>
                      {c && <span className="font-mono text-violet-300">{c.code}</span>}
                      <span aria-hidden="true" className="text-slate-600">·</span>
                      <span className="text-slate-400">{ev.documentName}</span>
                      <span aria-hidden="true" className="text-slate-600">·</span>
                      <span className="font-mono text-slate-400">{ev.locationRef}</span>
                      {isConflict && (
                        <>
                          <span aria-hidden="true" className="text-slate-600">·</span>
                          <span className="text-amber-300 font-medium inline-flex items-center gap-1">
                            <AlertTriangle className="w-3 h-3" /> Date Conflict
                          </span>
                        </>
                      )}
                    </div>

                    {doc && (
                      <button
                        onClick={() => onOpenDocument(doc, [ev.rawDate, ev.isoDate], ev.excerpt)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-cyan-400 hover:text-cyan-300 whitespace-nowrap shrink-0 self-start sm:self-auto"
                      >
                        Open Document <ExternalLink className="w-3 h-3" />
                      </button>
                    )}
                  </div>

                  <p className="text-sm text-slate-200 leading-relaxed">{ev.excerpt}</p>

                  {isConflict && ev.conflictReason && (
                    <p className="text-xs text-amber-200/80 pt-1">{ev.conflictReason}</p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

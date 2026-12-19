import React, { useMemo, useState } from 'react';
import { ExternalLink, Info, Network, Search } from 'lucide-react';
import type { EvidenceDocument, ExplorerEdge, InvestigationCase } from '../types/forensic';
import { buildExplorerGraphEdges, buildRelatedDocuments } from '../lib/retrieval';

const CASE_COLORS = ['#8B5CF6', '#06B6D4', '#6366F1', '#38BDF8', '#A78BFA'];

export function ExplorerPage({
  cases,
  documents,
  onOpenDocument,
}: {
  cases: InvestigationCase[];
  documents: EvidenceDocument[];
  onOpenDocument: (doc: EvidenceDocument, highlightTerms?: string[]) => void;
}) {
  const [caseFilter, setCaseFilter] = useState<string>('all');
  const [selectedDocId, setSelectedDocId] = useState<string>(documents[0]?.id || '');
  const [entitySearch, setEntitySearch] = useState('');
  const [selectedEntity, setSelectedEntity] = useState<string | null>(null);

  const visibleDocs = useMemo(
    () => (caseFilter === 'all' ? documents : documents.filter((d) => d.caseId === caseFilter)),
    [documents, caseFilter],
  );

  const edges = useMemo<ExplorerEdge[]>(
    () => buildExplorerGraphEdges(visibleDocs),
    [visibleDocs],
  );

  const activeDoc =
    visibleDocs.find((d) => d.id === selectedDocId) || visibleDocs[0] || null;

  const relatedSuggestions = useMemo(
    () => (activeDoc ? buildRelatedDocuments(activeDoc, visibleDocs, 5) : []),
    [activeDoc, visibleDocs],
  );

  // Aggregate entities across visible documents
  const entityClusters = useMemo(() => {
    const map = new Map<string, { value: string; type: string; docIds: Set<string>; total: number }>();
    for (const d of visibleDocs) {
      for (const e of d.entities) {
        const key = e.value.toLowerCase();
        const cur = map.get(key) || { value: e.value, type: e.type, docIds: new Set<string>(), total: 0 };
        cur.docIds.add(d.id);
        cur.total += e.count;
        map.set(key, cur);
      }
    }
    const q = entitySearch.trim().toLowerCase();
    return Array.from(map.values())
      .filter((item) => (!q ? true : item.value.toLowerCase().includes(q)))
      .sort((a, b) => b.docIds.size - a.docIds.size || b.total - a.total)
      .slice(0, 24);
  }, [visibleDocs, entitySearch]);

  // Deterministic circular/grouped layout for interactive SVG graph
  const graphNodes = useMemo(() => {
    const cx = 380;
    const cy = 225;
    const rx = Math.min(285, Math.max(150, visibleDocs.length * 22));
    const ry = Math.min(168, Math.max(110, visibleDocs.length * 14));
    const caseIds = Array.from(new Set(visibleDocs.map((d) => d.caseId)));
    const sorted = [...visibleDocs].sort((a, b) => a.caseId.localeCompare(b.caseId));
    return sorted.map((doc, idx) => {
      const angle = (idx / Math.max(sorted.length, 1)) * Math.PI * 2 - Math.PI / 2;
      const caseIdx = caseIds.indexOf(doc.caseId);
      const color = CASE_COLORS[caseIdx % CASE_COLORS.length];
      return {
        doc,
        x: cx + Math.cos(angle) * rx,
        y: cy + Math.sin(angle) * ry,
        color,
      };
    });
  }, [visibleDocs]);

  const nodeById = useMemo(() => {
    const map = new Map<string, (typeof graphNodes)[number]>();
    graphNodes.forEach((n) => map.set(n.doc.id, n));
    return map;
  }, [graphNodes]);

  const matchingEntityDocIds = useMemo(() => {
    if (!selectedEntity) return new Set<string>();
    const target = selectedEntity.toLowerCase();
    return new Set(
      visibleDocs
        .filter(
          (d) =>
            d.entities.some((e) => e.value.toLowerCase() === target) ||
            d.extractedText.toLowerCase().includes(target),
        )
        .map((d) => d.id),
    );
  }, [selectedEntity, visibleDocs]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight">
            Evidence Explorer
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Explore shared entities, inferred cross-document links, and related-file clusters.
          </p>
        </div>
        <select
          value={caseFilter}
          onChange={(e) => {
            setCaseFilter(e.target.value);
            setSelectedEntity(null);
          }}
          aria-label="Filter graph by case"
          className="px-3 py-2 text-xs rounded-lg border border-[#1E2A44] bg-[#0C1220] text-slate-200 max-w-[260px]"
        >
          <option value="all">All Investigations ({documents.length} docs)</option>
          {cases.map((c) => (
            <option key={c.id} value={c.id}>
              {c.code} — {c.title}
            </option>
          ))}
        </select>
      </div>

      {/* Inferred relationship disclaimer */}
      <div className="rounded-lg border border-[#1E2A44] bg-[#0B1120] px-4 py-3 flex items-start gap-2.5 text-xs text-slate-400">
        <Info className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
        <span>
          Inferred connections are computed from overlapping terms and extracted identifiers. Treat
          them as <strong className="text-slate-200 font-medium">analytical suggestions</strong>,
          not established factual or causal conclusions.
        </span>
      </div>

      {visibleDocs.length === 0 ? (
        <div className="rounded-xl border border-[#1C263E] bg-[#0C1220] p-12 text-center">
          <Network className="w-10 h-10 text-slate-600 mx-auto mb-3" />
          <p className="text-sm text-slate-300">No documents available in this scope to visualize.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* Interactive SVG Relationship Graph */}
          <div className="xl:col-span-8 rounded-xl border border-[#1C263E] bg-[#0B1120] p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-base font-semibold text-white">
                Document Relationship Graph
              </h2>
              <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-400">
                {cases
                  .filter((c) => visibleDocs.some((d) => d.caseId === c.id))
                  .map((c, i) => (
                    <span key={c.id} className="inline-flex items-center gap-1.5">
                      <span
                        className="w-2.5 h-2.5 rounded-full inline-block"
                        style={{ backgroundColor: CASE_COLORS[i % CASE_COLORS.length] }}
                      />
                      <span className="font-mono">{c.code}</span>
                    </span>
                  ))}
              </div>
            </div>

            <div className="w-full overflow-x-auto rounded-lg border border-[#172036] bg-[#070B14]">
              <svg viewBox="0 0 760 450" className="w-full h-auto min-w-[540px] block">
                {/* Edges */}
                {edges.map((edge, idx) => {
                  const a = nodeById.get(edge.sourceId);
                  const b = nodeById.get(edge.targetId);
                  if (!a || !b) return null;
                  const touchesSelected =
                    activeDoc && (edge.sourceId === activeDoc.id || edge.targetId === activeDoc.id);
                  return (
                    <line
                      key={idx}
                      x1={a.x}
                      y1={a.y}
                      x2={b.x}
                      y2={b.y}
                      stroke={touchesSelected ? '#22D3EE' : '#334155'}
                      strokeOpacity={touchesSelected ? 0.85 : Math.max(0.18, edge.weight * 0.55)}
                      strokeWidth={touchesSelected ? 2 : 1}
                    />
                  );
                })}

                {/* Nodes */}
                {graphNodes.map((n) => {
                  const isActive = activeDoc?.id === n.doc.id;
                  const isEntityHit = selectedEntity && matchingEntityDocIds.has(n.doc.id);
                  const shortName =
                    n.doc.name.length > 20 ? n.doc.name.slice(0, 18) + '…' : n.doc.name;

                  return (
                    <g
                      key={n.doc.id}
                      onClick={() => setSelectedDocId(n.doc.id)}
                      className="cursor-pointer"
                    >
                      {(isActive || isEntityHit) && (
                        <circle
                          cx={n.x}
                          cy={n.y}
                          r={18}
                          fill="none"
                          stroke={isEntityHit ? '#22D3EE' : '#A78BFA'}
                          strokeWidth={2}
                          strokeOpacity={0.7}
                        />
                      )}
                      <circle
                        cx={n.x}
                        cy={n.y}
                        r={isActive ? 11 : 8}
                        fill={n.color}
                        stroke="#070B14"
                        strokeWidth={2}
                      />
                      <text
                        x={n.x}
                        y={n.y + 22}
                        textAnchor="middle"
                        fill={isActive || isEntityHit ? '#FFFFFF' : '#94A3B8'}
                        fontSize={10}
                        fontFamily="JetBrains Mono, monospace"
                      >
                        {shortName}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>

            {/* Entity & Keyword Exploration */}
            <div className="pt-2 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-semibold text-white">Entity &amp; Identifier Clusters</h3>
                  <p className="text-[11px] text-slate-500">
                    Click an identifier to highlight matching documents in the graph.
                  </p>
                </div>
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={entitySearch}
                    onChange={(e) => setEntitySearch(e.target.value)}
                    placeholder="Filter entities…"
                    className="pl-8 pr-3 py-1.5 text-xs rounded-lg border border-[#1E2A44] bg-[#070B14] text-slate-200 placeholder:text-slate-600 focus:outline-none focus:border-violet-500"
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                {selectedEntity && (
                  <button
                    onClick={() => setSelectedEntity(null)}
                    className="px-2.5 py-1 text-xs rounded-md border border-slate-600 text-slate-300 hover:text-white"
                  >
                    Clear filter
                  </button>
                )}
                {entityClusters.map((item) => {
                  const active = selectedEntity === item.value;
                  return (
                    <button
                      key={item.value}
                      onClick={() => setSelectedEntity(active ? null : item.value)}
                      className={`px-2.5 py-1 text-xs font-mono rounded-md border transition-colors ${
                        active
                          ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200'
                          : 'bg-[#080D1A] border-[#1C263E] text-slate-300 hover:border-violet-500/40'
                      }`}
                    >
                      {item.value}{' '}
                      <span className="text-slate-500 tabular-nums">({item.docIds.size})</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right Inspector: Selected Document & Related Suggestions */}
          <div className="xl:col-span-4 space-y-5 xl:sticky xl:top-20">
            {activeDoc && (
              <div className="rounded-xl border border-[#243252] bg-[#0C1220] p-5 space-y-4">
                <div>
                  <p className="text-[11px] text-slate-400">
                    {activeDoc.format} · {activeDoc.classification}
                  </p>
                  <h2 className="mt-1 font-display text-base font-semibold text-white break-words">
                    {activeDoc.name}
                  </h2>
                </div>

                <div className="rounded-lg border border-[#182238] bg-[#080D1A] p-3.5 text-xs text-slate-300 leading-relaxed max-h-40 overflow-y-auto whitespace-pre-wrap">
                  {activeDoc.passages[0]?.text || activeDoc.extractedText.slice(0, 320)}
                </div>

                <button
                  onClick={() =>
                    onOpenDocument(activeDoc, selectedEntity ? [selectedEntity] : [])
                  }
                  className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-violet-600 hover:bg-violet-500 rounded-lg transition-colors"
                >
                  Open Source Excerpt <ExternalLink className="w-3.5 h-3.5" />
                </button>

                <div className="pt-3 border-t border-[#182238] space-y-2.5">
                  <div>
                    <h3 className="text-xs font-semibold text-slate-200">
                      Related Documents (Suggested)
                    </h3>
                    <p className="text-[11px] text-slate-500">
                      Ranked by term cosine similarity and shared identifiers
                    </p>
                  </div>
                  {relatedSuggestions.length === 0 ? (
                    <p className="text-xs text-slate-500">No closely overlapping documents.</p>
                  ) : (
                    relatedSuggestions.map((rel) => {
                      const target = visibleDocs.find((d) => d.id === rel.documentId);
                      if (!target) return null;
                      return (
                        <button
                          key={rel.documentId}
                          onClick={() => setSelectedDocId(rel.documentId)}
                          className="w-full text-left rounded-lg border border-[#1A2540] bg-[#080D1A] hover:border-cyan-500/40 p-3 transition-colors"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-medium text-slate-100 truncate">
                              {rel.documentName}
                            </span>
                            <span className="text-[11px] font-mono text-cyan-400 tabular-nums shrink-0">
                              {Math.round(rel.similarityScore * 100)}%
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-500 mt-1 truncate">
                            {rel.sharedEntities.length > 0
                              ? `Entities: ${rel.sharedEntities.slice(0, 3).join(', ')}`
                              : `Terms: ${rel.sharedTerms.slice(0, 4).join(', ')}`}
                          </p>
                        </button>
                      );
                    })
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

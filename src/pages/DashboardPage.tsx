import React, { useMemo } from 'react';
import {
  Bar,
  BarChart,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ArrowRight,
  Clock,
  FilePlus2,
  FolderPlus,
  Search,
  Sparkles,
} from 'lucide-react';
import type {
  ActivityLogEntry,
  EvidenceDocument,
  ExtractedDateEvent,
  InvestigationCase,
  PageRoute,
  SearchHistoryEntry,
} from '../types/forensic';
import { formatBytes } from '../lib/retrieval';

const CHART_COLORS = ['#7C3AED', '#4F46E5', '#06B6D4', '#38BDF8', '#A78BFA', '#64748B'];

export function DashboardPage({
  cases,
  documents,
  searchHistory,
  activities,
  timelineEvents,
  demoLoaded,
  isLoadingDemo,
  onLoadDemo,
  onNavigate,
  onOpenCase,
  onRunSavedQuery,
}: {
  cases: InvestigationCase[];
  documents: EvidenceDocument[];
  searchHistory: SearchHistoryEntry[];
  activities: ActivityLogEntry[];
  timelineEvents: ExtractedDateEvent[];
  demoLoaded: boolean;
  isLoadingDemo: boolean;
  onLoadDemo: () => void;
  onNavigate: (route: PageRoute) => void;
  onOpenCase: (caseId: string) => void;
  onRunSavedQuery: (query: string, caseId: string) => void;
}) {
  const categoryData = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const d of documents) {
      counts[d.classification] = (counts[d.classification] || 0) + 1;
    }
    return Object.entries(counts)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value);
  }, [documents]);

  const statusData = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const d of documents) {
      counts[d.processingStatus] = (counts[d.processingStatus] || 0) + 1;
    }
    return Object.entries(counts).map(([name, value]) => ({ name, value }));
  }, [documents]);

  const conflictCount = useMemo(
    () => timelineEvents.filter((e) => Boolean(e.conflictGroupId)).length,
    [timelineEvents],
  );

  const totalSizeBytes = useMemo(
    () => documents.reduce((acc, d) => acc + d.sizeBytes, 0),
    [documents],
  );

  const totalPassages = useMemo(
    () => documents.reduce((acc, d) => acc + d.passages.length, 0),
    [documents],
  );

  if (cases.length === 0 && documents.length === 0) {
    return (
      <div className="space-y-6">
        <div className="rounded-xl border border-[#1E2A44] bg-[#0C1220] p-10 text-center max-w-2xl mx-auto mt-10">
          <Sparkles className="w-10 h-10 text-violet-400 mx-auto mb-4" />
          <h1 className="font-display text-2xl font-bold text-white">
            Start your ForensicQuery workspace
          </h1>
          <p className="mt-2.5 text-sm text-slate-400 leading-relaxed">
            Your local workspace is currently empty. Load the pre-built fictional demonstration
            dataset (3 investigation cases and 18 indexed files) or create your own case to upload
            evidence documents.
          </p>
          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <button
              onClick={onLoadDemo}
              disabled={isLoadingDemo}
              className="px-5 py-2.5 text-sm font-semibold text-white bg-violet-600 hover:bg-violet-500 disabled:opacity-60 rounded-lg transition-colors"
            >
              {isLoadingDemo ? 'Indexing Demo Files…' : 'Load Demo Workspace'}
            </button>
            <button
              onClick={() => onNavigate('cases')}
              className="px-5 py-2.5 text-sm font-medium text-slate-200 border border-[#243252] hover:bg-white/[0.04] rounded-lg transition-colors"
            >
              Create New Case
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-7">
      {/* Header row */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight">
            Investigation Command Center
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Overview of active cases, indexed documents, and recent query activity
            {demoLoaded ? ' · Includes fictional demonstration data' : ''}.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={() => onNavigate('documents')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-200 border border-[#243252] bg-[#0C1220] hover:bg-white/[0.05] rounded-lg transition-colors whitespace-nowrap"
          >
            <FilePlus2 className="w-3.5 h-3.5 text-cyan-400" /> Upload Evidence
          </button>
          <button
            onClick={() => onNavigate('assistant')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-violet-600 hover:bg-violet-500 rounded-lg transition-colors whitespace-nowrap"
          >
            <Sparkles className="w-3.5 h-3.5" /> Ask ForensicQuery
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-[#1C263E] bg-[#0C1220] p-5">
          <p className="text-xs text-slate-400">Investigation Cases</p>
          <p className="mt-2 font-display text-3xl font-bold text-white tabular-nums">
            {cases.length}
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            {cases.filter((c) => c.status === 'Active').length} active ·{' '}
            {cases.filter((c) => c.status === 'Under Review').length} under review
          </p>
        </div>
        <div className="rounded-xl border border-[#1C263E] bg-[#0C1220] p-5">
          <p className="text-xs text-slate-400">Indexed Documents</p>
          <p className="mt-2 font-display text-3xl font-bold text-white tabular-nums">
            {documents.length}
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            {totalPassages} passages · {formatBytes(totalSizeBytes)}
          </p>
        </div>
        <div className="rounded-xl border border-[#1C263E] bg-[#0C1220] p-5">
          <p className="text-xs text-slate-400">Searches Executed</p>
          <p className="mt-2 font-display text-3xl font-bold text-white tabular-nums">
            {searchHistory.length}
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            {searchHistory.filter((s) => !s.insufficientEvidence).length} cited matches
          </p>
        </div>
        <div className="rounded-xl border border-[#1C263E] bg-[#0C1220] p-5">
          <p className="text-xs text-slate-400">Timeline Conflicts</p>
          <p className="mt-2 font-display text-3xl font-bold text-white tabular-nums">
            {conflictCount}
          </p>
          <button
            onClick={() => onNavigate('timeline')}
            className="mt-1 text-xs text-cyan-400 hover:text-cyan-300 transition-colors"
          >
            Inspect {timelineEvents.length} extracted dates
          </button>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 rounded-xl border border-[#1C263E] bg-[#0C1220] p-6">
          <div className="flex items-center justify-between gap-2 mb-5">
            <div>
              <h2 className="font-display text-base font-semibold text-white">
                Evidence Categories
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Auto-classified distribution across indexed files
              </p>
            </div>
            <button
              onClick={() => onNavigate('analytics')}
              className="text-xs text-cyan-400 hover:text-cyan-300 whitespace-nowrap"
            >
              Full analytics
            </button>
          </div>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={categoryData} layout="vertical" margin={{ left: 10, right: 16 }}>
                <XAxis type="number" allowDecimals={false} stroke="#475569" fontSize={11} />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={128}
                  stroke="#94A3B8"
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip
                  cursor={{ fill: 'rgba(124,58,237,0.08)' }}
                  contentStyle={{
                    backgroundColor: '#0E1629',
                    borderColor: '#243252',
                    borderRadius: 8,
                    fontSize: 12,
                    color: '#F1F5F9',
                  }}
                />
                <Bar dataKey="value" radius={[0, 4, 4, 0]}>
                  {categoryData.map((_entry, idx) => (
                    <Cell key={idx} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 rounded-xl border border-[#1C263E] bg-[#0C1220] p-6">
          <h2 className="font-display text-base font-semibold text-white">
            Processing Status
          </h2>
          <p className="text-xs text-slate-500 mt-0.5 mb-4">
            Local SHA-256 verification and indexing status
          </p>
          <div className="h-44 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={statusData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={48}
                  outerRadius={72}
                  paddingAngle={3}
                  stroke="#0C1220"
                  strokeWidth={2}
                >
                  {statusData.map((entry, idx) => (
                    <Cell
                      key={idx}
                      fill={
                        entry.name === 'Indexed'
                          ? '#06B6D4'
                          : entry.name === 'Duplicate Flagged'
                            ? '#F59E0B'
                            : '#7C3AED'
                      }
                    />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0E1629',
                    borderColor: '#243252',
                    borderRadius: 8,
                    fontSize: 12,
                    color: '#F1F5F9',
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-2 space-y-1.5 text-xs">
            {statusData.map((s) => (
              <div key={s.name} className="flex items-center justify-between text-slate-300">
                <span>{s.name}</span>
                <span className="font-mono tabular-nums text-white">{s.value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom Panels */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Recent Investigations */}
        <div className="lg:col-span-7 rounded-xl border border-[#1C263E] bg-[#0C1220] p-6">
          <div className="flex items-center justify-between gap-2 mb-4">
            <h2 className="font-display text-base font-semibold text-white">
              Recent Investigations
            </h2>
            <button
              onClick={() => onNavigate('cases')}
              className="text-xs text-cyan-400 hover:text-cyan-300 inline-flex items-center gap-1"
            >
              Manage cases <ArrowRight className="w-3 h-3" />
            </button>
          </div>
          <div className="divide-y divide-[#172036]">
            {cases.slice(0, 5).map((c) => {
              const docCount = documents.filter((d) => d.caseId === c.id).length;
              return (
                <button
                  key={c.id}
                  onClick={() => onOpenCase(c.id)}
                  className="w-full text-left py-3.5 hover:bg-white/[0.02] -mx-2 px-2 rounded-lg transition-colors flex items-center justify-between gap-4"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-xs text-slate-400">
                      <span className="font-mono text-violet-300">{c.code}</span>
                      <span aria-hidden="true">·</span>
                      <span>{c.category}</span>
                      <span aria-hidden="true">·</span>
                      <span>{c.status}</span>
                    </div>
                    <p className="mt-1 text-sm font-medium text-white truncate">{c.title}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-xs font-mono text-slate-200 tabular-nums">
                      {docCount} docs
                    </p>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      {c.isDemo ? 'Demo' : 'Custom'}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
          <button
            onClick={() => onNavigate('cases')}
            className="mt-4 inline-flex items-center gap-1.5 text-xs font-medium text-slate-300 hover:text-white"
          >
            <FolderPlus className="w-3.5 h-3.5 text-violet-400" /> Create new investigation case
          </button>
        </div>

        {/* Recent Searches & Activity Feed */}
        <div className="lg:col-span-5 space-y-6">
          <div className="rounded-xl border border-[#1C263E] bg-[#0C1220] p-6">
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-display text-base font-semibold text-white">
                Recent Queries
              </h2>
              <Search className="w-4 h-4 text-slate-500" />
            </div>
            {searchHistory.length === 0 ? (
              <p className="text-xs text-slate-500">No searches run yet.</p>
            ) : (
              <div className="space-y-2.5">
                {searchHistory.slice(0, 4).map((sh) => (
                  <button
                    key={sh.id}
                    onClick={() => onRunSavedQuery(sh.query, sh.caseId)}
                    className="w-full text-left rounded-lg border border-[#1A2540] bg-[#080D1A] hover:border-violet-500/40 px-3.5 py-2.5 transition-colors"
                  >
                    <p className="text-xs font-medium text-slate-100 line-clamp-1">{sh.query}</p>
                    <p className="mt-1 text-[11px] text-slate-500 tabular-nums">
                      {sh.confidenceLabel} · {sh.matchedCount} passages
                    </p>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-xl border border-[#1C263E] bg-[#0C1220] p-6">
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-display text-base font-semibold text-white">
                Activity Feed
              </h2>
              <button
                onClick={() => onNavigate('audit')}
                className="text-xs text-cyan-400 hover:text-cyan-300"
              >
                All logs
              </button>
            </div>
            <div className="space-y-3">
              {activities.slice(0, 4).map((act) => (
                <div key={act.id} className="flex items-start gap-2.5 text-xs">
                  <Clock className="w-3.5 h-3.5 text-slate-500 mt-0.5 shrink-0" />
                  <div className="min-w-0">
                    <p className="text-slate-200 leading-snug">{act.title}</p>
                    <p className="text-[11px] text-slate-500 tabular-nums mt-0.5">
                      {act.timestamp.slice(0, 16).replace('T', ' ')} UTC
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

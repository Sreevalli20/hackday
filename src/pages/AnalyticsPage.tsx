import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Download, FileSpreadsheet, FileText } from 'lucide-react';
import type {
  EvidenceDocument,
  ExtractedDateEvent,
  GeneratedReport,
  InvestigationCase,
  SearchHistoryEntry,
} from '../types/forensic';
import { buildCaseSummaryReport } from '../lib/retrieval';
import { exportCaseSummaryCsv, exportCaseSummaryPdf } from '../lib/exportReports';

const PALETTE = ['#7C3AED', '#06B6D4', '#4F46E5', '#38BDF8', '#A78BFA', '#64748B'];

export function AnalyticsPage({
  cases,
  documents,
  timelineEvents,
  searchHistory,
  reports,
  generatedBy,
  demoLoaded,
  onReportGenerated,
  onNotify,
}: {
  cases: InvestigationCase[];
  documents: EvidenceDocument[];
  timelineEvents: ExtractedDateEvent[];
  searchHistory: SearchHistoryEntry[];
  reports: GeneratedReport[];
  generatedBy: string;
  demoLoaded: boolean;
  onReportGenerated: (report: GeneratedReport) => void;
  onNotify: (type: 'success' | 'error' | 'info' | 'warning', title: string, message?: string) => void;
}) {
  const [selectedCaseId, setSelectedCaseId] = useState<string>(cases[0]?.id || '');

  const effectiveCase =
    cases.find((c) => c.id === selectedCaseId) || cases[0] || null;

  const formatData = useMemo(() => {
    const map: Record<string, number> = {};
    for (const d of documents) map[d.format] = (map[d.format] || 0) + 1;
    return Object.entries(map).map(([name, value]) => ({ name, value }));
  }, [documents]);

  const caseActivityData = useMemo(() => {
    return cases.map((c) => ({
      name: c.code,
      documents: documents.filter((d) => d.caseId === c.id).length,
      events: timelineEvents.filter((e) => e.caseId === c.id).length,
      searches: searchHistory.filter((s) => s.caseId === c.id).length,
    }));
  }, [cases, documents, timelineEvents, searchHistory]);

  const categoryData = useMemo(() => {
    const map: Record<string, number> = {};
    for (const d of documents) map[d.classification] = (map[d.classification] || 0) + 1;
    return Object.entries(map)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value);
  }, [documents]);

  const searchOutcomeData = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const s of searchHistory) counts[s.confidenceLabel] = (counts[s.confidenceLabel] || 0) + 1;
    return Object.entries(counts).map(([name, value]) => ({ name, value }));
  }, [searchHistory]);

  const liveSummary = useMemo(() => {
    if (!effectiveCase) return '';
    return buildCaseSummaryReport(effectiveCase, documents, timelineEvents);
  }, [effectiveCase, documents, timelineEvents]);

  const handleExportPdf = () => {
    if (!effectiveCase) return;
    const res = exportCaseSummaryPdf(effectiveCase, documents, timelineEvents, generatedBy);
    const report: GeneratedReport = {
      id: `rep-${Date.now()}`,
      caseId: effectiveCase.id,
      caseCode: effectiveCase.code,
      caseTitle: effectiveCase.title,
      title: `${effectiveCase.code} Summary Report (PDF)`,
      format: 'PDF',
      summaryExcerpt: res.summaryExcerpt,
      documentCount: documents.filter((d) => d.caseId === effectiveCase.id).length,
      timelineEventCount: res.eventCount,
      conflictCount: res.conflictCount,
      generatedAt: new Date().toISOString(),
      generatedBy,
    };
    onReportGenerated(report);
    onNotify('success', 'PDF report exported', `Downloaded summary for ${effectiveCase.code}.`);
  };

  const handleExportCsv = () => {
    if (!effectiveCase) return;
    const res = exportCaseSummaryCsv(effectiveCase, documents, timelineEvents);
    const report: GeneratedReport = {
      id: `rep-${Date.now()}`,
      caseId: effectiveCase.id,
      caseCode: effectiveCase.code,
      caseTitle: effectiveCase.title,
      title: `${effectiveCase.code} Evidence & Timeline Export (CSV)`,
      format: 'CSV',
      summaryExcerpt: res.summaryExcerpt,
      documentCount: documents.filter((d) => d.caseId === effectiveCase.id).length,
      timelineEventCount: res.eventCount,
      conflictCount: res.conflictCount,
      generatedAt: new Date().toISOString(),
      generatedBy,
    };
    onReportGenerated(report);
    onNotify('success', 'CSV export downloaded', `Exported structured records for ${effectiveCase.code}.`);
  };

  return (
    <div className="space-y-7">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight">
            Analytics &amp; Reports
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Live metrics computed from indexed workspace records
            {demoLoaded ? ' · Includes fictional demonstration data' : ''}.
          </p>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-xl border border-[#1C263E] bg-[#0C1220] p-6">
          <h2 className="font-display text-base font-semibold text-white">Case Activity Breakdown</h2>
          <p className="text-xs text-slate-500 mt-0.5 mb-4">
            Documents, extracted dates, and recorded queries per case
          </p>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={caseActivityData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#182238" vertical={false} />
                <XAxis dataKey="name" stroke="#94A3B8" fontSize={11} />
                <YAxis allowDecimals={false} stroke="#475569" fontSize={11} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0E1629',
                    borderColor: '#243252',
                    borderRadius: 8,
                    fontSize: 12,
                    color: '#F1F5F9',
                  }}
                />
                <Bar dataKey="documents" name="Documents" fill="#7C3AED" radius={[3, 3, 0, 0]} />
                <Bar dataKey="events" name="Dates" fill="#06B6D4" radius={[3, 3, 0, 0]} />
                <Bar dataKey="searches" name="Queries" fill="#4F46E5" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl border border-[#1C263E] bg-[#0C1220] p-6">
          <h2 className="font-display text-base font-semibold text-white">Document Formats</h2>
          <p className="text-xs text-slate-500 mt-0.5 mb-4">
            File format distribution across indexed evidence
          </p>
          <div className="h-52 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={formatData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={48}
                  outerRadius={78}
                  paddingAngle={3}
                  stroke="#0C1220"
                  strokeWidth={2}
                >
                  {formatData.map((_entry, idx) => (
                    <Cell key={idx} fill={PALETTE[idx % PALETTE.length]} />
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
          <div className="flex flex-wrap items-center justify-center gap-5 text-xs text-slate-300 mt-2">
            {formatData.map((f, i) => (
              <span key={f.name} className="inline-flex items-center gap-2 tabular-nums">
                <span
                  className="w-2.5 h-2.5 rounded-sm inline-block"
                  style={{ backgroundColor: PALETTE[i % PALETTE.length] }}
                />
                {f.name}: {f.value}
              </span>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-[#1C263E] bg-[#0C1220] p-6">
          <h2 className="font-display text-base font-semibold text-white">Evidence Classifications</h2>
          <p className="text-xs text-slate-500 mt-0.5 mb-4">
            Automatic classification totals derived from document text
          </p>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={categoryData} layout="vertical" margin={{ left: 10, right: 16 }}>
                <XAxis type="number" allowDecimals={false} stroke="#475569" fontSize={11} />
                <YAxis type="category" dataKey="name" width={128} stroke="#94A3B8" fontSize={11} tickLine={false} axisLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0E1629',
                    borderColor: '#243252',
                    borderRadius: 8,
                    fontSize: 12,
                    color: '#F1F5F9',
                  }}
                />
                <Bar dataKey="value" fill="#06B6D4" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl border border-[#1C263E] bg-[#0C1220] p-6">
          <h2 className="font-display text-base font-semibold text-white">Search Outcomes</h2>
          <p className="text-xs text-slate-500 mt-0.5 mb-4">
            Retrieval match quality across recorded workspace queries
          </p>
          {searchOutcomeData.length === 0 ? (
            <div className="h-60 flex items-center justify-center text-xs text-slate-500">
              Run queries in the assistant to populate search analytics.
            </div>
          ) : (
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={searchOutcomeData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#182238" vertical={false} />
                  <XAxis dataKey="name" stroke="#94A3B8" fontSize={11} />
                  <YAxis allowDecimals={false} stroke="#475569" fontSize={11} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0E1629',
                      borderColor: '#243252',
                      borderRadius: 8,
                      fontSize: 12,
                      color: '#F1F5F9',
                    }}
                  />
                  <Bar dataKey="value" fill="#8B5CF6" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {/* Report Generator */}
      <div className="rounded-xl border border-[#243252] bg-[#0C1220] p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-white">
              Generate Investigation Summary Report
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Compiles indexed documents, recurring identifiers, and timeline conflicts into PDF or CSV.
            </p>
          </div>
          <select
            value={effectiveCase?.id || ''}
            onChange={(e) => setSelectedCaseId(e.target.value)}
            aria-label="Select case for report"
            className="px-3 py-2 text-xs rounded-lg border border-[#1E2A44] bg-[#070B14] text-slate-200 max-w-[280px]"
          >
            {cases.length === 0 && <option value="">No cases available</option>}
            {cases.map((c) => (
              <option key={c.id} value={c.id}>
                {c.code} — {c.title}
              </option>
            ))}
          </select>
        </div>

        {effectiveCase && (
          <>
            <pre className="rounded-lg border border-[#182238] bg-[#080D1A] p-4 text-xs text-slate-300 leading-relaxed whitespace-pre-wrap font-sans">
              {liveSummary}
            </pre>
            <div className="flex flex-wrap items-center gap-3">
              <button
                onClick={handleExportPdf}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-violet-600 hover:bg-violet-500 rounded-lg transition-colors whitespace-nowrap"
              >
                <FileText className="w-4 h-4" /> Export PDF Summary
              </button>
              <button
                onClick={handleExportCsv}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-medium text-cyan-200 border border-cyan-500/40 bg-cyan-500/10 hover:bg-cyan-500/15 rounded-lg transition-colors whitespace-nowrap"
              >
                <FileSpreadsheet className="w-4 h-4" /> Export CSV Data
              </button>
            </div>
          </>
        )}
      </div>

      {/* Generated Reports History */}
      <div className="rounded-xl border border-[#1C263E] bg-[#0C1220] overflow-hidden">
        <div className="px-6 py-4 border-b border-[#182238] flex items-center justify-between">
          <h3 className="font-display text-base font-semibold text-white">Export History</h3>
          <Download className="w-4 h-4 text-slate-500" />
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="bg-[#0F172A] text-slate-400 border-b border-[#1C263E]">
              <tr>
                <th className="py-2.5 px-5 font-medium">Report Title</th>
                <th className="py-2.5 px-4 font-medium">Format</th>
                <th className="py-2.5 px-4 font-medium text-right">Docs</th>
                <th className="py-2.5 px-4 font-medium text-right">Events</th>
                <th className="py-2.5 px-4 font-medium text-right">Conflicts</th>
                <th className="py-2.5 px-5 font-medium text-right">Generated</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#172036]">
              {reports.map((r) => (
                <tr key={r.id}>
                  <td className="py-3 px-5 font-medium text-slate-200">{r.title}</td>
                  <td className="py-3 px-4 font-mono text-cyan-300">{r.format}</td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-300">{r.documentCount}</td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-300">{r.timelineEventCount}</td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums text-amber-300">{r.conflictCount}</td>
                  <td className="py-3 px-5 text-right font-mono tabular-nums text-slate-400">
                    {r.generatedAt.slice(0, 16).replace('T', ' ')} UTC
                  </td>
                </tr>
              ))}
              {reports.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-10 px-5 text-center text-slate-500">
                    No reports exported yet. Generate a PDF or CSV summary above.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

import React, { useMemo, useState } from 'react';
import { Info, Search } from 'lucide-react';
import type { ActivityLogEntry, AuditActionType } from '../types/forensic';

const ACTION_FILTERS: { id: 'all' | AuditActionType; label: string }[] = [
  { id: 'all', label: 'All Events' },
  { id: 'case_created', label: 'Cases Created' },
  { id: 'document_uploaded', label: 'Uploads' },
  { id: 'document_duplicate', label: 'Duplicates' },
  { id: 'document_deleted', label: 'Deletions' },
  { id: 'query_executed', label: 'Queries' },
  { id: 'report_exported', label: 'Reports' },
];

export function AuditLogPage({ activities }: { activities: ActivityLogEntry[] }) {
  const [filterType, setFilterType] = useState<'all' | AuditActionType>('all');
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return activities.filter((a) => {
      if (filterType !== 'all' && a.type !== filterType) return false;
      if (!q) return true;
      return (
        a.title.toLowerCase().includes(q) ||
        a.description.toLowerCase().includes(q) ||
        a.actor.toLowerCase().includes(q) ||
        (a.caseCode || '').toLowerCase().includes(q)
      );
    });
  }, [activities, filterType, search]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight">
            Activity &amp; Audit Log
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Chronological history of workspace actions, uploads, queries, and report exports.
          </p>
        </div>
        <span className="text-xs text-slate-500 tabular-nums">{filtered.length} entries</span>
      </div>

      <div className="rounded-lg border border-[#1E2A44] bg-[#0B1120] px-4 py-3 flex items-start gap-2.5 text-xs text-slate-400">
        <Info className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
        <span>
          This is a client-side workspace activity log recorded in your browser for usability and
          demonstration purposes. It is <strong className="text-slate-200 font-medium">not</strong>{' '}
          a tamper-evident or legally certified forensic audit system.
        </span>
      </div>

      <div className="flex flex-col lg:flex-row lg:items-center gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search descriptions, case codes, or actors…"
            className="w-full pl-10 pr-4 py-2 text-sm rounded-lg border border-[#1E2A44] bg-[#0C1220] text-white placeholder:text-slate-500 focus:outline-none focus:border-violet-500"
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {ACTION_FILTERS.map((f) => (
            <button
              key={f.id}
              onClick={() => setFilterType(f.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap ${
                filterType === f.id
                  ? 'bg-violet-600 border-violet-500 text-white'
                  : 'bg-[#0C1220] border-[#1C263E] text-slate-400 hover:text-white'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      <div className="rounded-xl border border-[#1C263E] bg-[#0C1220] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="bg-[#0F172A] text-slate-400 border-b border-[#1C263E]">
              <tr>
                <th className="py-3 px-4 font-medium">Timestamp (UTC)</th>
                <th className="py-3 px-4 font-medium">Action</th>
                <th className="py-3 px-4 font-medium">Details</th>
                <th className="py-3 px-4 font-medium">Case</th>
                <th className="py-3 px-4 font-medium text-right">Actor</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#172036]">
              {filtered.map((a) => (
                <tr key={a.id} className="hover:bg-white/[0.02]">
                  <td className="py-3 px-4 font-mono tabular-nums text-slate-400 whitespace-nowrap">
                    {a.timestamp.slice(0, 19).replace('T', ' ')}
                  </td>
                  <td className="py-3 px-4 font-medium text-slate-100 whitespace-nowrap">
                    {a.title}
                  </td>
                  <td className="py-3 px-4 text-slate-400 max-w-[380px]">{a.description}</td>
                  <td className="py-3 px-4 font-mono text-violet-300 whitespace-nowrap">
                    {a.caseCode || '—'}
                  </td>
                  <td className="py-3 px-4 text-right text-slate-300 whitespace-nowrap">
                    {a.actor}
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-10 px-4 text-center text-slate-500">
                    No activity entries match your filter.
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

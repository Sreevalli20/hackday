import React, { useMemo, useState } from 'react';
import {
  Clock,
  Edit3,
  FileText,
  FolderPlus,
  Search,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import type {
  CaseCategory,
  CaseStatus,
  EvidenceDocument,
  ExtractedDateEvent,
  InvestigationCase,
} from '../types/forensic';
import { ConfirmModal } from '../components/ui/SharedUI';

const CATEGORIES: CaseCategory[] = [
  'Financial & Cyber Fraud',
  'Insider Data Exposure',
  'Infrastructure Incident',
  'Communications Review',
  'Compliance Inquiry',
  'Other',
];

const STATUSES: CaseStatus[] = ['Active', 'Under Review', 'Archived'];

export function CasesPage({
  cases,
  documents,
  timelineEvents,
  leadName,
  selectedCaseId,
  onSelectCase,
  onCreateCase,
  onUpdateCase,
  onDeleteCase,
  onQueryCase,
  onViewCaseDocuments,
  onViewCaseTimeline,
}: {
  cases: InvestigationCase[];
  documents: EvidenceDocument[];
  timelineEvents: ExtractedDateEvent[];
  leadName: string;
  selectedCaseId: string | null;
  onSelectCase: (id: string | null) => void;
  onCreateCase: (payload: Omit<InvestigationCase, 'id' | 'createdAt' | 'updatedAt' | 'isDemo'>) => void;
  onUpdateCase: (id: string, updates: Partial<Pick<InvestigationCase, 'code' | 'title' | 'category' | 'status' | 'description' | 'leadAnalyst'>>) => void;
  onDeleteCase: (id: string) => void;
  onQueryCase: (caseId: string) => void;
  onViewCaseDocuments: (caseId: string) => void;
  onViewCaseTimeline: (caseId: string) => void;
}) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | CaseStatus>('All');
  const [categoryFilter, setCategoryFilter] = useState<'All' | CaseCategory>('All');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<InvestigationCase | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<InvestigationCase | null>(null);

  const [code, setCode] = useState('');
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<CaseCategory>('Financial & Cyber Fraud');
  const [status, setStatus] = useState<CaseStatus>('Active');
  const [description, setDescription] = useState('');
  const [formError, setFormError] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return cases.filter((c) => {
      if (statusFilter !== 'All' && c.status !== statusFilter) return false;
      if (categoryFilter !== 'All' && c.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        c.code.toLowerCase().includes(q) ||
        c.title.toLowerCase().includes(q) ||
        c.description.toLowerCase().includes(q) ||
        c.category.toLowerCase().includes(q)
      );
    });
  }, [cases, search, statusFilter, categoryFilter]);

  const activeCase = cases.find((c) => c.id === selectedCaseId) || null;

  const openCreate = () => {
    setEditing(null);
    const nextNum = String(cases.length + 40).padStart(3, '0');
    setCode(`FQ-2026-${nextNum}`);
    setTitle('');
    setCategory('Financial & Cyber Fraud');
    setStatus('Active');
    setDescription('');
    setFormError('');
    setModalOpen(true);
  };

  const openEdit = (c: InvestigationCase) => {
    setEditing(c);
    setCode(c.code);
    setTitle(c.title);
    setCategory(c.category);
    setStatus(c.status);
    setDescription(c.description);
    setFormError('');
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim() || !title.trim()) {
      setFormError('Case code and title are required.');
      return;
    }
    if (description.trim().length < 10) {
      setFormError('Provide a brief case description (at least 10 characters).');
      return;
    }

    if (editing) {
      onUpdateCase(editing.id, {
        code: code.trim(),
        title: title.trim(),
        category,
        status,
        description: description.trim(),
      });
    } else {
      onCreateCase({
        code: code.trim(),
        title: title.trim(),
        category,
        status,
        description: description.trim(),
        leadAnalyst: leadName,
      });
    }
    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight">
            Case Management
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Organize fictional investigations, track review status, and open associated evidence.
          </p>
        </div>
        <button
          onClick={openCreate}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-violet-600 hover:bg-violet-500 rounded-lg transition-colors whitespace-nowrap self-start sm:self-auto"
        >
          <FolderPlus className="w-4 h-4" /> New Case
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-col md:flex-row md:items-center gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by code, title, or description…"
            className="w-full pl-10 pr-4 py-2.5 text-sm rounded-lg border border-[#1E2A44] bg-[#0C1220] text-white placeholder:text-slate-500 focus:outline-none focus:border-violet-500"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex p-1 rounded-lg bg-[#0C1220] border border-[#1C263E]">
            {(['All', ...STATUSES] as const).map((st) => (
              <button
                key={st}
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  statusFilter === st ? 'bg-violet-600 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                {st}
              </button>
            ))}
          </div>
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value as 'All' | CaseCategory)}
            aria-label="Filter by category"
            className="px-3 py-2 text-xs rounded-lg border border-[#1E2A44] bg-[#0C1220] text-slate-200 focus:outline-none focus:border-violet-500"
          >
            <option value="All">All Categories</option>
            {CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Content Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <div className={`${activeCase ? 'xl:col-span-7' : 'xl:col-span-12'} grid grid-cols-1 md:grid-cols-2 gap-4`}>
          {filtered.map((c) => {
            const docCount = documents.filter((d) => d.caseId === c.id).length;
            const dateCount = timelineEvents.filter((e) => e.caseId === c.id).length;
            const isSelected = activeCase?.id === c.id;
            return (
              <div
                key={c.id}
                onClick={() => onSelectCase(c.id)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') onSelectCase(c.id);
                }}
                className={`rounded-xl border p-5 cursor-pointer transition-colors flex flex-col ${
                  isSelected
                    ? 'border-violet-500/60 bg-[#10172B]'
                    : 'border-[#1C263E] bg-[#0C1220] hover:border-[#2C3E66]'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="text-xs text-slate-400">
                    <span className="font-mono text-violet-300">{c.code}</span>
                    <span aria-hidden="true"> · </span>
                    <span>{c.status}</span>
                    {c.isDemo && (
                      <>
                        <span aria-hidden="true"> · </span>
                        <span className="text-cyan-400">Demo</span>
                      </>
                    )}
                  </div>
                  <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                    <button
                      onClick={() => openEdit(c)}
                      className="p-1.5 text-slate-500 hover:text-white rounded-md hover:bg-white/5"
                      aria-label={`Edit ${c.title}`}
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => setDeleteTarget(c)}
                      className="p-1.5 text-slate-500 hover:text-rose-400 rounded-md hover:bg-rose-500/10"
                      aria-label={`Delete ${c.title}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <h3 className="mt-2 font-display text-base font-semibold text-white">{c.title}</h3>
                <p className="mt-1 text-xs text-slate-500">{c.category}</p>
                <p className="mt-3 text-xs text-slate-400 leading-relaxed line-clamp-2 flex-1">
                  {c.description}
                </p>
                <div className="mt-4 pt-3 border-t border-[#182238] flex items-center justify-between text-xs text-slate-400 tabular-nums">
                  <span>{docCount} documents</span>
                  <span>{dateCount} extracted dates</span>
                </div>
              </div>
            );
          })}

          {filtered.length === 0 && (
            <div className="md:col-span-2 rounded-xl border border-[#1C263E] bg-[#0C1220] p-12 text-center">
              <p className="text-sm font-medium text-white">No matching investigation cases</p>
              <p className="mt-1 text-xs text-slate-500">
                Adjust your filters or create a new case to start organizing evidence.
              </p>
            </div>
          )}
        </div>

        {/* Selected Case Detail Panel */}
        {activeCase && (
          <div className="xl:col-span-5 rounded-xl border border-[#243252] bg-[#0C1220] p-6 space-y-5 xl:sticky xl:top-20">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-mono text-xs text-violet-300">{activeCase.code}</p>
                <h2 className="mt-1 font-display text-xl font-bold text-white">
                  {activeCase.title}
                </h2>
                <p className="text-xs text-slate-400 mt-1">
                  {activeCase.category} · {activeCase.status}
                  {activeCase.isDemo ? ' · Fictional Case' : ''}
                </p>
              </div>
              <button
                onClick={() => onSelectCase(null)}
                className="p-1.5 text-slate-500 hover:text-white rounded-md hover:bg-white/5"
                aria-label="Close case details"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-sm text-slate-300 leading-relaxed">{activeCase.description}</p>

            <dl className="grid grid-cols-2 gap-3 text-xs pt-2 border-t border-[#182238]">
              <div>
                <dt className="text-slate-500">Lead Analyst</dt>
                <dd className="text-slate-200 mt-0.5">{activeCase.leadAnalyst}</dd>
              </div>
              <div>
                <dt className="text-slate-500">Updated</dt>
                <dd className="text-slate-200 font-mono tabular-nums mt-0.5">
                  {activeCase.updatedAt.slice(0, 10)}
                </dd>
              </div>
            </dl>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-2">
              <button
                onClick={() => onQueryCase(activeCase.id)}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-violet-600 hover:bg-violet-500 rounded-lg transition-colors whitespace-nowrap"
              >
                <Sparkles className="w-3.5 h-3.5" /> Query Case
              </button>
              <button
                onClick={() => onViewCaseDocuments(activeCase.id)}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-200 border border-[#243252] hover:bg-white/[0.05] rounded-lg transition-colors whitespace-nowrap"
              >
                <FileText className="w-3.5 h-3.5 text-cyan-400" /> Documents
              </button>
              <button
                onClick={() => onViewCaseTimeline(activeCase.id)}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-200 border border-[#243252] hover:bg-white/[0.05] rounded-lg transition-colors whitespace-nowrap"
              >
                <Clock className="w-3.5 h-3.5 text-indigo-400" /> Timeline
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Create / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-sm"
            onClick={() => setModalOpen(false)}
          />
          <form
            onSubmit={handleSave}
            className="relative z-10 w-full max-w-lg rounded-xl border border-[#243252] bg-[#0D1426] p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-semibold text-white">
                {editing ? 'Edit Investigation Case' : 'Create Investigation Case'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1 text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">Case Code</label>
                <input
                  type="text"
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono rounded-lg border border-[#1E2A44] bg-[#080C17] text-white focus:outline-none focus:border-violet-500"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">Status</label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as CaseStatus)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-[#1E2A44] bg-[#080C17] text-white focus:outline-none focus:border-violet-500"
                >
                  {STATUSES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">Case Title</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Harborline Procurement Discrepancy"
                className="w-full px-3 py-2 text-sm rounded-lg border border-[#1E2A44] bg-[#080C17] text-white placeholder:text-slate-600 focus:outline-none focus:border-violet-500"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as CaseCategory)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-[#1E2A44] bg-[#080C17] text-white focus:outline-none focus:border-violet-500"
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">Description</label>
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe scope, key records expected, and questions to answer…"
                className="w-full px-3 py-2 text-sm rounded-lg border border-[#1E2A44] bg-[#080C17] text-white placeholder:text-slate-600 focus:outline-none focus:border-violet-500"
                required
              />
            </div>

            {formError && <p className="text-xs text-rose-400">{formError}</p>}

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-4 py-2 text-sm font-medium text-slate-300 border border-[#243252] rounded-lg hover:bg-white/5"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-sm font-semibold text-white bg-violet-600 hover:bg-violet-500 rounded-lg"
              >
                {editing ? 'Save Changes' : 'Create Case'}
              </button>
            </div>
          </form>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete investigation case?"
        description={`Deleting "${deleteTarget?.title ?? ''}" will also remove all associated documents from this local workspace. This cannot be undone.`}
        confirmLabel="Delete Case"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) onDeleteCase(deleteTarget.id);
          setDeleteTarget(null);
        }}
      />
    </div>
  );
}

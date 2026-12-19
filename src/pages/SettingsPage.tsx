import React, { useEffect, useState } from 'react';
import { Download, LogOut, RotateCcw, Shield, Trash2 } from 'lucide-react';
import type { UserAccount, UserPreferences, WorkspaceState } from '../types/forensic';
import { getStorageEstimateMB } from '../lib/storage';
import { exportWorkspaceJsonBackup } from '../lib/exportReports';
import { ConfirmModal } from '../components/ui/SharedUI';

export function SettingsPage({
  user,
  preferences,
  workspace,
  isLoadingDemo,
  onSaveProfile,
  onSavePreferences,
  onResetDemoWorkspace,
  onClearAllData,
  onLogout,
}: {
  user: UserAccount;
  preferences: UserPreferences;
  workspace: WorkspaceState;
  isLoadingDemo: boolean;
  onSaveProfile: (updates: { name: string; organization: string; role: string }) => void;
  onSavePreferences: (prefs: UserPreferences) => void;
  onResetDemoWorkspace: () => void;
  onClearAllData: () => void;
  onLogout: () => void;
}) {
  const [name, setName] = useState(user.name);
  const [organization, setOrganization] = useState(user.organization);
  const [role, setRole] = useState(user.role);
  const [storageInfo, setStorageInfo] = useState<{ usedMB: string; quotaMB: string } | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);

  useEffect(() => {
    setName(user.name);
    setOrganization(user.organization);
    setRole(user.role);
  }, [user]);

  useEffect(() => {
    void getStorageEstimateMB().then(setStorageInfo);
  }, [workspace.lastUpdatedAt]);

  const handleProfileSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveProfile({ name, organization, role });
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight">
          Settings &amp; Profile
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          Manage your analyst profile, workspace display preferences, and local browser data.
        </p>
      </div>

      {/* Profile */}
      <form
        onSubmit={handleProfileSubmit}
        className="rounded-xl border border-[#1C263E] bg-[#0C1220] p-6 space-y-4"
      >
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-display text-base font-semibold text-white">Profile Information</h2>
            <p className="text-xs text-slate-400 mt-0.5">
              {user.email} · {user.isDemo ? 'Demonstration Account' : 'Personal Local Account'}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">Display Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3.5 py-2 text-sm rounded-lg border border-[#1E2A44] bg-[#080C17] text-white focus:outline-none focus:border-violet-500"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">Role Title</label>
            <input
              type="text"
              value={role}
              onChange={(e) => setRole(e.target.value)}
              className="w-full px-3.5 py-2 text-sm rounded-lg border border-[#1E2A44] bg-[#080C17] text-white focus:outline-none focus:border-violet-500"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-300 mb-1.5">Organization</label>
          <input
            type="text"
            value={organization}
            onChange={(e) => setOrganization(e.target.value)}
            className="w-full px-3.5 py-2 text-sm rounded-lg border border-[#1E2A44] bg-[#080C17] text-white focus:outline-none focus:border-violet-500"
          />
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            className="px-4 py-2 text-xs font-semibold text-white bg-violet-600 hover:bg-violet-500 rounded-lg transition-colors"
          >
            Save Profile
          </button>
        </div>
      </form>

      {/* Preferences */}
      <div className="rounded-xl border border-[#1C263E] bg-[#0C1220] p-6 space-y-4">
        <h2 className="font-display text-base font-semibold text-white">Workspace Preferences</h2>
        <div className="divide-y divide-[#172036]">
          <label className="flex items-center justify-between gap-4 py-3 cursor-pointer">
            <div>
              <p className="text-sm text-slate-100">Highlight matching terms in evidence excerpts</p>
              <p className="text-xs text-slate-500">Emphasize query tokens directly inside returned passages.</p>
            </div>
            <input
              type="checkbox"
              checked={preferences.autoHighlightTerms}
              onChange={(e) =>
                onSavePreferences({ ...preferences, autoHighlightTerms: e.target.checked })
              }
              className="accent-violet-500 w-4 h-4 shrink-0"
            />
          </label>
          <label className="flex items-center justify-between gap-4 py-3 cursor-pointer">
            <div>
              <p className="text-sm text-slate-100">Compact document table density</p>
              <p className="text-xs text-slate-500">Show more evidence rows per screen inside Documents view.</p>
            </div>
            <input
              type="checkbox"
              checked={preferences.compactTables}
              onChange={(e) =>
                onSavePreferences({ ...preferences, compactTables: e.target.checked })
              }
              className="accent-violet-500 w-4 h-4 shrink-0"
            />
          </label>
          <label className="flex items-center justify-between gap-4 py-3 cursor-pointer">
            <div>
              <p className="text-sm text-slate-100">Enable optional AI summary by default</p>
              <p className="text-xs text-slate-500">Only active when the server environment provides an AI key.</p>
            </div>
            <input
              type="checkbox"
              checked={preferences.preferOptionalAiSummary}
              onChange={(e) =>
                onSavePreferences({ ...preferences, preferOptionalAiSummary: e.target.checked })
              }
              className="accent-violet-500 w-4 h-4 shrink-0"
            />
          </label>
        </div>
      </div>

      {/* Data Management */}
      <div className="rounded-xl border border-[#1C263E] bg-[#0C1220] p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-base font-semibold text-white">Local Data Management</h2>
            <p className="text-xs text-slate-400 mt-0.5 tabular-nums">
              {workspace.cases.length} cases · {workspace.documents.length} documents ·{' '}
              {workspace.searchHistory.length} queries
              {storageInfo ? ` · Browser storage: ${storageInfo.usedMB} MB used` : ''}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-3 pt-1">
          <button
            onClick={() => exportWorkspaceJsonBackup(workspace)}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-slate-200 border border-[#243252] bg-[#080C17] hover:bg-white/[0.04] rounded-lg transition-colors"
          >
            <Download className="w-3.5 h-3.5 text-cyan-400" /> Export Backup (JSON)
          </button>
          <button
            onClick={() => setConfirmReset(true)}
            disabled={isLoadingDemo}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-violet-200 border border-violet-500/40 bg-violet-500/10 hover:bg-violet-500/20 disabled:opacity-50 rounded-lg transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Reset Demo Data
          </button>
          <button
            onClick={() => setConfirmClear(true)}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-rose-300 border border-rose-500/35 bg-rose-500/10 hover:bg-rose-500/20 rounded-lg transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5" /> Clear Workspace
          </button>
        </div>
      </div>

      {/* Privacy Notice */}
      <div className="rounded-xl border border-[#1C263E] bg-[#0B1120] p-6 space-y-2.5 text-xs text-slate-400 leading-relaxed">
        <div className="flex items-center gap-2 text-sm font-semibold text-white">
          <Shield className="w-4 h-4 text-cyan-400" /> Privacy &amp; Storage Notice
        </div>
        <p>
          Cloud Firebase provisioning was declined for this session, so all accounts, cases,
          documents, and logs persist strictly in this browser using IndexedDB and localStorage.
          Clearing browser site data removes local records unless exported as a JSON backup first.
        </p>
        <p>
          Use only fictional or non-sensitive documents in this demonstration environment.
          Analytical outputs, inferred relationships, and optional AI summaries are investigative
          aids and never constitute legally verified conclusions.
        </p>
      </div>

      <div>
        <button
          onClick={onLogout}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-medium text-rose-300 border border-rose-500/30 hover:bg-rose-500/10 rounded-lg transition-colors"
        >
          <LogOut className="w-4 h-4" /> Sign Out of Session
        </button>
      </div>

      <ConfirmModal
        open={confirmReset}
        title="Reset demonstration workspace?"
        description="This replaces your current local workspace data with a fresh copy of the 3 fictional cases and 18 sample documents."
        confirmLabel="Reset Demo Data"
        tone="primary"
        onCancel={() => setConfirmReset(false)}
        onConfirm={() => {
          setConfirmReset(false);
          onResetDemoWorkspace();
        }}
      />

      <ConfirmModal
        open={confirmClear}
        title="Clear all workspace data?"
        description="All cases, documents, search history, reports, and activity entries stored in this browser for the active account will be removed."
        confirmLabel="Clear Everything"
        onCancel={() => setConfirmClear(false)}
        onConfirm={() => {
          setConfirmClear(false);
          onClearAllData();
        }}
      />
    </div>
  );
}

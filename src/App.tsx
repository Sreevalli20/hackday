import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import type {
  ActivityLogEntry,
  AuditActionType,
  EvidenceDocument,
  GeneratedReport,
  InvestigationCase,
  PageRoute,
  QueryResult,
  SearchHistoryEntry,
  UserAccount,
  UserPreferences,
  WorkspaceState,
} from './types/forensic';
import {
  DEFAULT_PREFERENCES,
  buildFreshDemoWorkspace,
  clearActiveSession,
  createEmptyWorkspace,
  getActiveSessionUser,
  loadPreferences,
  loadWorkspace,
  loginOrCreateDemoUser,
  savePreferences,
  saveWorkspace,
  updateUserProfile,
} from './lib/storage';
import { detectTimelineConflicts } from './lib/retrieval';
import { WorkspaceShell } from './components/layout/WorkspaceShell';
import {
  DocumentPreviewModal,
  ToastStack,
  type ToastItem,
} from './components/ui/SharedUI';
import { LandingPage } from './pages/LandingPage';
import { AuthPage } from './pages/AuthPage';
import { DashboardPage } from './pages/DashboardPage';
import { CasesPage } from './pages/CasesPage';
import { DocumentsPage } from './pages/DocumentsPage';
import { AssistantPage } from './pages/AssistantPage';
import { ExplorerPage } from './pages/ExplorerPage';
import { TimelinePage } from './pages/TimelinePage';
import { AnalyticsPage } from './pages/AnalyticsPage';
import { AuditLogPage } from './pages/AuditLogPage';
import { SettingsPage } from './pages/SettingsPage';

function makeActivity(
  type: AuditActionType,
  title: string,
  description: string,
  actor: string,
  extra?: { caseId?: string; caseCode?: string },
): ActivityLogEntry {
  return {
    id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    type,
    title,
    description,
    actor,
    caseId: extra?.caseId,
    caseCode: extra?.caseCode,
    timestamp: new Date().toISOString(),
  };
}

export default function App() {
  const [route, setRoute] = useState<PageRoute>('landing');
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [user, setUser] = useState<UserAccount | null>(null);
  const [preferences, setPreferences] = useState<UserPreferences>(DEFAULT_PREFERENCES);
  const [workspace, setWorkspace] = useState<WorkspaceState>(createEmptyWorkspace);
  const [workspaceReady, setWorkspaceReady] = useState(false);
  const [isLoadingDemo, setIsLoadingDemo] = useState(false);

  // Contextual navigation filters
  const [selectedCaseId, setSelectedCaseId] = useState<string | null>(null);
  const [docsCaseFilter, setDocsCaseFilter] = useState<string>('all');
  const [assistantCaseId, setAssistantCaseId] = useState<string>('all');
  const [assistantQuery, setAssistantQuery] = useState<string>('');
  const [timelineCaseFilter, setTimelineCaseFilter] = useState<string>('all');
  const [globalSearch, setGlobalSearch] = useState<string>('');

  // Document preview modal state
  const [previewDoc, setPreviewDoc] = useState<EvidenceDocument | null>(null);
  const [previewHighlightTerms, setPreviewHighlightTerms] = useState<string[]>([]);
  const [previewFocusExcerpt, setPreviewFocusExcerpt] = useState<string | undefined>(undefined);

  // Toasts
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const persistTimerRef = useRef<number | null>(null);

  const notify = useCallback(
    (type: ToastItem['type'], title: string, message?: string) => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-3), { id, type, title, message }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4200);
    },
    [],
  );

  // Restore saved session on boot
  useEffect(() => {
    const existing = getActiveSessionUser();
    if (!existing) {
      setWorkspaceReady(true);
      return;
    }
    setUser(existing);
    setPreferences(loadPreferences(existing.id));
    loadWorkspace(existing.id)
      .then((ws) => {
        setWorkspace(ws);
        setRoute('dashboard');
      })
      .finally(() => setWorkspaceReady(true));
  }, []);

  // Persist workspace to IndexedDB whenever state updates (debounced lightly)
  useEffect(() => {
    if (!user || !workspaceReady) return;
    if (persistTimerRef.current) window.clearTimeout(persistTimerRef.current);
    persistTimerRef.current = window.setTimeout(() => {
      void saveWorkspace(user.id, workspace);
    }, 180);
    return () => {
      if (persistTimerRef.current) window.clearTimeout(persistTimerRef.current);
    };
  }, [workspace, user, workspaceReady]);

  // Derived timeline events with automatic cross-document conflict detection
  const timelineEvents = useMemo(() => {
    const all = workspace.documents.flatMap((d) => d.extractedDates);
    return detectTimelineConflicts(all);
  }, [workspace.documents]);

  const conflictCount = useMemo(
    () => timelineEvents.filter((e) => Boolean(e.conflictGroupId)).length,
    [timelineEvents],
  );

  const duplicateCount = useMemo(
    () => workspace.documents.filter((d) => d.processingStatus === 'Duplicate Flagged').length,
    [workspace.documents],
  );

  // Handlers
  const handleEnterDemo = async () => {
    setIsLoadingDemo(true);
    try {
      const demoUser = await loginOrCreateDemoUser();
      const loadedPrefs = loadPreferences(demoUser.id);
      let ws = await loadWorkspace(demoUser.id);
      if (ws.cases.length === 0 && ws.documents.length === 0) {
        ws = await buildFreshDemoWorkspace();
        await saveWorkspace(demoUser.id, ws);
      } else {
        ws = {
          ...ws,
          activities: [
            makeActivity('auth_login', 'Demo session resumed', 'Entered FOR06 demonstration workspace.', demoUser.name),
            ...ws.activities,
          ].slice(0, 120),
        };
      }
      setUser(demoUser);
      setPreferences(loadedPrefs);
      setWorkspace(ws);
      setRoute('dashboard');
      notify('success', 'Demo workspace ready', 'Loaded 3 fictional cases and 18 indexed documents.');
    } catch {
      notify('error', 'Unable to open demo workspace', 'Please try again.');
    } finally {
      setIsLoadingDemo(false);
    }
  };

  const handleLoadDemoIntoWorkspace = async () => {
    if (!user) return;
    setIsLoadingDemo(true);
    try {
      const fresh = await buildFreshDemoWorkspace();
      const ws: WorkspaceState = {
        ...fresh,
        activities: [
          makeActivity('demo_loaded', 'Demo workspace loaded', 'Loaded 3 fictional cases and 18 indexed evidence files.', user.name),
          ...workspace.activities,
        ].slice(0, 120),
      };
      setWorkspace(ws);
      await saveWorkspace(user.id, ws);
      notify('success', 'Demo workspace loaded', '3 fictional investigation cases and 18 sample documents are ready.');
    } catch {
      notify('error', 'Failed to load demo workspace', 'Unable to index sample documents.');
    } finally {
      setIsLoadingDemo(false);
    }
  };

  const handleResetDemoWorkspace = async () => {
    if (!user) return;
    setIsLoadingDemo(true);
    try {
      const fresh = await buildFreshDemoWorkspace();
      const ws: WorkspaceState = {
        ...fresh,
        activities: [
          makeActivity('demo_reset', 'Demo workspace reset', 'Restored original 3 fictional cases and 18 sample documents.', user.name),
        ],
      };
      setWorkspace(ws);
      await saveWorkspace(user.id, ws);
      setSelectedCaseId(null);
      notify('success', 'Demo data restored', 'Workspace reset to clean fictional sample state.');
    } finally {
      setIsLoadingDemo(false);
    }
  };

  const handleClearWorkspace = async () => {
    if (!user) return;
    const empty = createEmptyWorkspace();
    setWorkspace(empty);
    await saveWorkspace(user.id, empty);
    setSelectedCaseId(null);
    notify('info', 'Workspace cleared', 'All local cases, documents, and logs were removed.');
  };

  const handleAuthSuccess = async (account: UserAccount, isNew: boolean) => {
    setUser(account);
    setPreferences(loadPreferences(account.id));
    let ws = await loadWorkspace(account.id);
    ws = {
      ...ws,
      activities: [
        makeActivity(
          isNew ? 'auth_register' : 'auth_login',
          isNew ? 'Local account created' : 'Signed in',
          `Authenticated as ${account.email} (local browser storage).`,
          account.name,
        ),
        ...ws.activities,
      ].slice(0, 120),
    };
    setWorkspace(ws);
    await saveWorkspace(account.id, ws);
    setRoute('dashboard');
    notify(
      'success',
      isNew ? 'Account created' : 'Welcome back',
      isNew ? 'You can load the demo workspace or create your first case.' : `Signed in as ${account.name}.`,
    );
  };

  const handleLogout = () => {
    clearActiveSession();
    setUser(null);
    setWorkspace(createEmptyWorkspace());
    setPreviewDoc(null);
    setRoute('landing');
    notify('info', 'Signed out', 'Your local workspace remains saved in this browser.');
  };

  const handleNavigate = (next: PageRoute) => {
    if (!user && next !== 'landing' && next !== 'auth') {
      setAuthMode('login');
      setRoute('auth');
      return;
    }
    setRoute(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleGlobalSearchSubmit = (q: string) => {
    setGlobalSearch(q);
    setAssistantCaseId('all');
    setAssistantQuery(q);
    setRoute('assistant');
  };

  const handleCreateCase = (
    payload: Omit<InvestigationCase, 'id' | 'createdAt' | 'updatedAt' | 'isDemo'>,
  ) => {
    if (!user) return;
    const now = new Date().toISOString();
    const newCase: InvestigationCase = {
      ...payload,
      id: `case-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      isDemo: false,
      createdAt: now,
      updatedAt: now,
    };
    setWorkspace((prev) => ({
      ...prev,
      cases: [newCase, ...prev.cases],
      activities: [
        makeActivity(
          'case_created',
          `Case created: ${newCase.code}`,
          newCase.title,
          user.name,
          { caseId: newCase.id, caseCode: newCase.code },
        ),
        ...prev.activities,
      ].slice(0, 120),
    }));
    setSelectedCaseId(newCase.id);
    notify('success', 'Case created', `${newCase.code} — ${newCase.title}`);
  };

  const handleUpdateCase = (
    id: string,
    updates: Partial<Pick<InvestigationCase, 'code' | 'title' | 'category' | 'status' | 'description' | 'leadAnalyst'>>,
  ) => {
    if (!user) return;
    setWorkspace((prev) => {
      const target = prev.cases.find((c) => c.id === id);
      return {
        ...prev,
        cases: prev.cases.map((c) =>
          c.id === id ? { ...c, ...updates, updatedAt: new Date().toISOString() } : c,
        ),
        activities: [
          makeActivity(
            'case_updated',
            `Case updated: ${updates.code || target?.code || ''}`,
            `Updated details for "${updates.title || target?.title || ''}".`,
            user.name,
            { caseId: id, caseCode: updates.code || target?.code },
          ),
          ...prev.activities,
        ].slice(0, 120),
      };
    });
    notify('success', 'Case updated', 'Changes saved to local storage.');
  };

  const handleDeleteCase = (id: string) => {
    if (!user) return;
    const target = workspace.cases.find((c) => c.id === id);
    const removedDocs = workspace.documents.filter((d) => d.caseId === id).length;
    setWorkspace((prev) => ({
      ...prev,
      cases: prev.cases.filter((c) => c.id !== id),
      documents: prev.documents.filter((d) => d.caseId !== id),
      activities: [
        makeActivity(
          'case_deleted',
          `Case deleted: ${target?.code || ''}`,
          `Removed "${target?.title || ''}" and ${removedDocs} associated document(s).`,
          user.name,
        ),
        ...prev.activities,
      ].slice(0, 120),
    }));
    if (selectedCaseId === id) setSelectedCaseId(null);
    notify('info', 'Case deleted', `Removed ${target?.code || 'case'} from workspace.`);
  };

  const handleAddDocuments = (docs: EvidenceDocument[]) => {
    if (!user || docs.length === 0) return;
    setWorkspace((prev) => {
      const newActs = docs.map((d) => {
        const c = prev.cases.find((x) => x.id === d.caseId);
        return makeActivity(
          d.duplicateOfId ? 'document_duplicate' : 'document_uploaded',
          d.duplicateOfId ? `Duplicate flagged: ${d.name}` : `Document indexed: ${d.name}`,
          d.processingNote || `${d.format} file added to ${c?.code || 'case'}.`,
          user.name,
          { caseId: d.caseId, caseCode: c?.code },
        );
      });
      return {
        ...prev,
        documents: [...docs, ...prev.documents],
        activities: [...newActs, ...prev.activities].slice(0, 120),
      };
    });
  };

  const handleDeleteDocument = (doc: EvidenceDocument) => {
    if (!user) return;
    const c = workspace.cases.find((x) => x.id === doc.caseId);
    setWorkspace((prev) => ({
      ...prev,
      documents: prev.documents.filter((d) => d.id !== doc.id),
      activities: [
        makeActivity(
          'document_deleted',
          `Document removed: ${doc.name}`,
          `Deleted ${doc.format} record from ${c?.code || 'case'}.`,
          user.name,
          { caseId: doc.caseId, caseCode: c?.code },
        ),
        ...prev.activities,
      ].slice(0, 120),
    }));
    if (previewDoc?.id === doc.id) setPreviewDoc(null);
    notify('info', 'Document deleted', doc.name);
  };

  const handleQueryExecuted = useCallback(
    (result: QueryResult) => {
      if (!user) return;
      const entry: SearchHistoryEntry = {
        id: result.id,
        query: result.query,
        caseId: result.caseId,
        caseLabel: result.caseLabel,
        matchedCount: result.results.length,
        insufficientEvidence: result.insufficientEvidence,
        confidenceLabel: result.confidenceLabel,
        timestamp: result.timestamp,
      };
      const targetCase = workspace.cases.find((c) => c.id === result.caseId);
      setWorkspace((prev) => {
        if (prev.searchHistory.some((s) => s.id === entry.id)) return prev;
        return {
          ...prev,
          searchHistory: [entry, ...prev.searchHistory].slice(0, 40),
          activities: [
            makeActivity(
              'query_executed',
              'Evidence query executed',
              `"${result.query}" — ${result.insufficientEvidence ? 'Insufficient evidence' : `${result.results.length} cited passage(s)`}.`,
              user.name,
              { caseId: targetCase?.id, caseCode: targetCase?.code },
            ),
            ...prev.activities,
          ].slice(0, 120),
        };
      });
    },
    [user, workspace.cases],
  );

  const handleReportGenerated = (report: GeneratedReport) => {
    if (!user) return;
    setWorkspace((prev) => ({
      ...prev,
      reports: [report, ...prev.reports].slice(0, 40),
      activities: [
        makeActivity(
          'report_exported',
          `Report exported (${report.format})`,
          `${report.title} — ${report.documentCount} documents, ${report.conflictCount} flagged conflict(s).`,
          user.name,
          { caseId: report.caseId, caseCode: report.caseCode },
        ),
        ...prev.activities,
      ].slice(0, 120),
    }));
  };

  const openDocumentPreview = (
    doc: EvidenceDocument,
    highlightTerms: string[] = [],
    focusExcerpt?: string,
  ) => {
    setPreviewDoc(doc);
    setPreviewHighlightTerms(highlightTerms);
    setPreviewFocusExcerpt(focusExcerpt);
  };

  const handleSaveProfile = (updates: { name: string; organization: string; role: string }) => {
    if (!user) return;
    const updated = updateUserProfile(user.id, updates);
    if (updated) {
      setUser(updated);
      setWorkspace((prev) => ({
        ...prev,
        activities: [
          makeActivity('settings_updated', 'Profile updated', `Updated display name to ${updated.name}.`, updated.name),
          ...prev.activities,
        ].slice(0, 120),
      }));
      notify('success', 'Profile saved', 'Your workspace profile has been updated.');
    }
  };

  const handleSavePreferences = (prefs: UserPreferences) => {
    if (!user) return;
    setPreferences(prefs);
    savePreferences(user.id, prefs);
    notify('info', 'Preferences updated');
  };

  if (!workspaceReady) {
    return (
      <div className="min-h-screen bg-[#070B14] flex items-center justify-center text-slate-400 text-sm">
        Initializing local workspace…
      </div>
    );
  }

  return (
    <MotionConfig reducedMotion="user">
      {route === 'landing' && (
        <LandingPage
          isSignedIn={Boolean(user)}
          onEnterDemo={() => void handleEnterDemo()}
          onOpenAuth={(mode) => {
            setAuthMode(mode);
            setRoute('auth');
          }}
          onGoToDashboard={() => setRoute('dashboard')}
        />
      )}

      {route === 'auth' && (
        <AuthPage
          initialMode={authMode}
          onSuccess={(acct, isNew) => void handleAuthSuccess(acct, isNew)}
          onEnterDemo={() => void handleEnterDemo()}
          onBack={() => setRoute('landing')}
        />
      )}

      {user && route !== 'landing' && route !== 'auth' && (
        <WorkspaceShell
          activeRoute={route}
          onNavigate={handleNavigate}
          user={user}
          onLogout={handleLogout}
          globalSearch={globalSearch}
          onGlobalSearchSubmit={handleGlobalSearchSubmit}
          recentActivities={workspace.activities}
          conflictCount={conflictCount}
          duplicateCount={duplicateCount}
          demoLoaded={workspace.demoLoaded}
        >
          <AnimatePresence mode="wait">
            <motion.div
              key={route}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.16 }}
            >
              {route === 'dashboard' && (
                <DashboardPage
                  cases={workspace.cases}
                  documents={workspace.documents}
                  searchHistory={workspace.searchHistory}
                  activities={workspace.activities}
                  timelineEvents={timelineEvents}
                  demoLoaded={workspace.demoLoaded}
                  isLoadingDemo={isLoadingDemo}
                  onLoadDemo={() => void handleLoadDemoIntoWorkspace()}
                  onNavigate={handleNavigate}
                  onOpenCase={(id) => {
                    setSelectedCaseId(id);
                    setRoute('cases');
                  }}
                  onRunSavedQuery={(q, caseId) => {
                    setAssistantCaseId(caseId);
                    setAssistantQuery(q);
                    setRoute('assistant');
                  }}
                />
              )}

              {route === 'cases' && (
                <CasesPage
                  cases={workspace.cases}
                  documents={workspace.documents}
                  timelineEvents={timelineEvents}
                  leadName={user.name}
                  selectedCaseId={selectedCaseId}
                  onSelectCase={setSelectedCaseId}
                  onCreateCase={handleCreateCase}
                  onUpdateCase={handleUpdateCase}
                  onDeleteCase={handleDeleteCase}
                  onQueryCase={(caseId) => {
                    setAssistantCaseId(caseId);
                    setAssistantQuery('');
                    setRoute('assistant');
                  }}
                  onViewCaseDocuments={(caseId) => {
                    setDocsCaseFilter(caseId);
                    setRoute('documents');
                  }}
                  onViewCaseTimeline={(caseId) => {
                    setTimelineCaseFilter(caseId);
                    setRoute('timeline');
                  }}
                />
              )}

              {route === 'documents' && (
                <DocumentsPage
                  cases={workspace.cases}
                  documents={workspace.documents}
                  uploadedBy={user.name}
                  initialCaseFilter={docsCaseFilter}
                  compactTables={preferences.compactTables}
                  onAddDocuments={handleAddDocuments}
                  onDeleteDocument={handleDeleteDocument}
                  onPreviewDocument={(doc) => openDocumentPreview(doc)}
                  onNotify={notify}
                />
              )}

              {route === 'assistant' && (
                <AssistantPage
                  cases={workspace.cases}
                  documents={workspace.documents}
                  searchHistory={workspace.searchHistory}
                  initialCaseId={assistantCaseId}
                  initialQuery={assistantQuery}
                  autoHighlight={preferences.autoHighlightTerms}
                  preferOptionalAi={preferences.preferOptionalAiSummary}
                  onQueryExecuted={handleQueryExecuted}
                  onOpenSupportingDocument={(doc, terms, excerpt) =>
                    openDocumentPreview(doc, terms, excerpt)
                  }
                  onNotify={notify}
                />
              )}

              {route === 'explorer' && (
                <ExplorerPage
                  cases={workspace.cases}
                  documents={workspace.documents}
                  onOpenDocument={(doc, terms) => openDocumentPreview(doc, terms)}
                />
              )}

              {route === 'timeline' && (
                <TimelinePage
                  cases={workspace.cases}
                  documents={workspace.documents}
                  events={timelineEvents}
                  initialCaseId={timelineCaseFilter}
                  onOpenDocument={(doc, terms, excerpt) =>
                    openDocumentPreview(doc, terms, excerpt)
                  }
                />
              )}

              {route === 'analytics' && (
                <AnalyticsPage
                  cases={workspace.cases}
                  documents={workspace.documents}
                  timelineEvents={timelineEvents}
                  searchHistory={workspace.searchHistory}
                  reports={workspace.reports}
                  generatedBy={user.name}
                  demoLoaded={workspace.demoLoaded}
                  onReportGenerated={handleReportGenerated}
                  onNotify={notify}
                />
              )}

              {route === 'audit' && <AuditLogPage activities={workspace.activities} />}

              {route === 'settings' && (
                <SettingsPage
                  user={user}
                  preferences={preferences}
                  workspace={workspace}
                  isLoadingDemo={isLoadingDemo}
                  onSaveProfile={handleSaveProfile}
                  onSavePreferences={handleSavePreferences}
                  onResetDemoWorkspace={() => void handleResetDemoWorkspace()}
                  onClearAllData={() => void handleClearWorkspace()}
                  onLogout={handleLogout}
                />
              )}
            </motion.div>
          </AnimatePresence>
        </WorkspaceShell>
      )}

      <DocumentPreviewModal
        document={previewDoc}
        allDocuments={workspace.documents}
        cases={workspace.cases}
        highlightTerms={previewHighlightTerms}
        focusExcerpt={previewFocusExcerpt}
        onClose={() => setPreviewDoc(null)}
        onOpenDocument={(doc) => openDocumentPreview(doc)}
        onAskAboutDocument={(doc) => {
          setAssistantCaseId(doc.caseId);
          setAssistantQuery('');
          setRoute('assistant');
        }}
      />

      <ToastStack
        toasts={toasts}
        onDismiss={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))}
      />
    </MotionConfig>
  );
}

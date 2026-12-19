import React, { useState, useRef, useEffect } from 'react';
import {
  Activity,
  BarChart3,
  Bell,
  ChevronRight,
  Clock,
  FileText,
  FolderOpen,
  LayoutDashboard,
  LogOut,
  Menu,
  Network,
  Search,
  Settings,
  Shield,
  Sparkles,
  User,
  X,
} from 'lucide-react';
import type { ActivityLogEntry, PageRoute, UserAccount } from '../../types/forensic';

interface NavItem {
  id: PageRoute;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'assistant', label: 'Query Assistant', icon: Sparkles },
  { id: 'cases', label: 'Cases', icon: FolderOpen },
  { id: 'documents', label: 'Documents', icon: FileText },
  { id: 'explorer', label: 'Evidence Explorer', icon: Network },
  { id: 'timeline', label: 'Timeline Analyzer', icon: Clock },
  { id: 'analytics', label: 'Analytics & Reports', icon: BarChart3 },
  { id: 'audit', label: 'Activity Log', icon: Activity },
  { id: 'settings', label: 'Settings', icon: Settings },
];

const ROUTE_TITLES: Record<PageRoute, string> = {
  landing: 'Home',
  auth: 'Account Access',
  dashboard: 'Investigation Dashboard',
  cases: 'Case Management',
  documents: 'Evidence Documents',
  assistant: 'ForensicQuery Assistant',
  explorer: 'Evidence Explorer',
  timeline: 'Timeline Analyzer',
  analytics: 'Analytics & Reports',
  audit: 'Activity Log',
  settings: 'Settings & Profile',
};

export function WorkspaceShell({
  activeRoute,
  onNavigate,
  user,
  onLogout,
  globalSearch,
  onGlobalSearchSubmit,
  recentActivities,
  conflictCount,
  duplicateCount,
  demoLoaded,
  children,
}: {
  activeRoute: PageRoute;
  onNavigate: (route: PageRoute) => void;
  user: UserAccount;
  onLogout: () => void;
  globalSearch: string;
  onGlobalSearchSubmit: (q: string) => void;
  recentActivities: ActivityLogEntry[];
  conflictCount: number;
  duplicateCount: number;
  demoLoaded: boolean;
  children: React.ReactNode;
}) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [searchDraft, setSearchDraft] = useState(globalSearch);

  const notifRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setSearchDraft(globalSearch);
  }, [globalSearch]);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) setNotifOpen(false);
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) setProfileOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchDraft.trim()) return;
    onGlobalSearchSubmit(searchDraft.trim());
  };

  const alertTotal = (conflictCount > 0 ? 1 : 0) + (duplicateCount > 0 ? 1 : 0);

  return (
    <div className="min-h-screen bg-[#070B14] text-slate-100 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 border-r border-[#182238] bg-[#0A0F1C] sticky top-0 h-screen">
        <button
          onClick={() => onNavigate('dashboard')}
          className="flex items-center gap-2.5 px-6 h-16 border-b border-[#182238] text-left hover:bg-white/[0.02] transition-colors shrink-0"
        >
          <Shield className="w-5 h-5 text-violet-400 shrink-0" />
          <span className="font-display text-base font-bold tracking-tight text-white whitespace-nowrap">
            FORENSICQUERY
          </span>
        </button>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeRoute === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onNavigate(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-violet-500/15 text-white border border-violet-500/30'
                    : 'text-slate-400 hover:text-slate-100 hover:bg-white/[0.04] border border-transparent'
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-violet-300' : 'text-slate-500'}`} />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="border-t border-[#182238] p-4 space-y-2 shrink-0">
          <div className="text-xs text-slate-400 leading-relaxed">
            <p className="font-medium text-slate-200 truncate">{user.name}</p>
            <p className="truncate text-slate-500">
              {user.isDemo ? 'Demonstration Account' : 'Local Account'}
              {demoLoaded ? ' · Demo Data' : ''}
            </p>
          </div>
          <button
            onClick={() => onNavigate('landing')}
            className="w-full text-left text-xs text-slate-400 hover:text-cyan-300 transition-colors py-1"
          >
            Back to public overview
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-sm"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative z-10 flex flex-col w-72 max-w-[82vw] bg-[#0A0F1C] border-r border-[#182238] h-full">
            <div className="flex items-center justify-between px-5 h-16 border-b border-[#182238]">
              <div className="flex items-center gap-2">
                <Shield className="w-5 h-5 text-violet-400" />
                <span className="font-display font-bold text-white tracking-tight">FORENSICQUERY</span>
              </div>
              <button
                onClick={() => setSidebarOpen(false)}
                className="p-1.5 text-slate-400 hover:text-white"
                aria-label="Close navigation"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeRoute === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => {
                      onNavigate(item.id);
                      setSidebarOpen(false);
                    }}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-violet-500/15 text-white border border-violet-500/30'
                        : 'text-slate-400 hover:text-white hover:bg-white/[0.04] border border-transparent'
                    }`}
                  >
                    <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-violet-300' : 'text-slate-500'}`} />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
            <div className="border-t border-[#182238] p-4">
              <button
                onClick={() => {
                  setSidebarOpen(false);
                  onLogout();
                }}
                className="w-full flex items-center gap-2 text-sm text-rose-400 hover:text-rose-300 py-1.5"
              >
                <LogOut className="w-4 h-4" /> Sign out
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 h-16 border-b border-[#182238] bg-[#070B14]/90 backdrop-blur-md flex items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 -ml-2 text-slate-300 hover:text-white rounded-lg hover:bg-white/5"
              aria-label="Open navigation menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-1.5 text-sm min-w-0">
              <span className="hidden sm:inline text-slate-500 whitespace-nowrap">Workspace</span>
              <ChevronRight className="hidden sm:inline w-3.5 h-3.5 text-slate-600 shrink-0" />
              <span className="font-medium text-white truncate whitespace-nowrap">
                {ROUTE_TITLES[activeRoute]}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
            {/* Global Search */}
            <form onSubmit={handleSearch} className="hidden md:flex items-center relative">
              <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 pointer-events-none" />
              <input
                type="text"
                value={searchDraft}
                onChange={(e) => setSearchDraft(e.target.value)}
                placeholder="Ask across evidence..."
                aria-label="Global evidence search"
                className="w-56 xl:w-72 pl-9 pr-3 py-1.5 text-xs rounded-lg border border-[#1E2A44] bg-[#0C1220] text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-violet-500/60 transition-colors"
              />
            </form>

            {/* Notifications */}
            <div className="relative" ref={notifRef}>
              <button
                onClick={() => setNotifOpen((v) => !v)}
                className="relative p-2 text-slate-400 hover:text-white rounded-lg hover:bg-white/5 transition-colors"
                aria-label="Workspace alerts and updates"
              >
                <Bell className="w-4 h-4" />
                {alertTotal > 0 && (
                  <span className="absolute top-1.5 right-1.5 min-w-[14px] h-[14px] px-0.5 rounded-full bg-violet-500 text-[9px] font-semibold text-white flex items-center justify-center tabular-nums">
                    {alertTotal}
                  </span>
                )}
              </button>
              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 max-w-[90vw] rounded-xl border border-[#243252] bg-[#0C1324] shadow-2xl overflow-hidden z-40">
                  <div className="px-4 py-3 border-b border-[#1C263E] flex items-center justify-between">
                    <span className="text-xs font-semibold text-white">Workspace Alerts</span>
                    <button
                      onClick={() => {
                        setNotifOpen(false);
                        onNavigate('audit');
                      }}
                      className="text-[11px] text-cyan-400 hover:text-cyan-300"
                    >
                      View log
                    </button>
                  </div>
                  <div className="max-h-72 overflow-y-auto divide-y divide-[#172036]">
                    {conflictCount > 0 && (
                      <button
                        onClick={() => {
                          setNotifOpen(false);
                          onNavigate('timeline');
                        }}
                        className="w-full text-left px-4 py-3 hover:bg-white/[0.03] transition-colors"
                      >
                        <p className="text-xs font-medium text-amber-300">
                          {conflictCount} timeline date conflict entries flagged
                        </p>
                        <p className="text-[11px] text-slate-400 mt-0.5">
                          Open Timeline Analyzer to inspect conflicting source dates.
                        </p>
                      </button>
                    )}
                    {duplicateCount > 0 && (
                      <button
                        onClick={() => {
                          setNotifOpen(false);
                          onNavigate('documents');
                        }}
                        className="w-full text-left px-4 py-3 hover:bg-white/[0.03] transition-colors"
                      >
                        <p className="text-xs font-medium text-violet-300">
                          {duplicateCount} duplicate file hash flagged
                        </p>
                        <p className="text-[11px] text-slate-400 mt-0.5">
                          Review Documents workspace to compare matching SHA-256 hashes.
                        </p>
                      </button>
                    )}
                    {recentActivities.slice(0, 4).map((act) => (
                      <div key={act.id} className="px-4 py-2.5">
                        <p className="text-xs text-slate-200">{act.title}</p>
                        <p className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
                          {act.timestamp.slice(0, 16).replace('T', ' ')} UTC
                        </p>
                      </div>
                    ))}
                    {conflictCount === 0 && duplicateCount === 0 && recentActivities.length === 0 && (
                      <div className="px-4 py-6 text-center text-xs text-slate-500">
                        No recent alerts or activity yet.
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Profile Menu */}
            <div className="relative" ref={profileRef}>
              <button
                onClick={() => setProfileOpen((v) => !v)}
                className="flex items-center gap-2 pl-2 pr-2.5 py-1.5 rounded-lg border border-[#1E2A44] bg-[#0C1220] hover:border-violet-500/40 transition-colors whitespace-nowrap"
              >
                <User className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                <span className="text-xs font-medium text-slate-200 max-w-[110px] truncate hidden sm:inline">
                  {user.name}
                </span>
              </button>
              {profileOpen && (
                <div className="absolute right-0 mt-2 w-60 rounded-xl border border-[#243252] bg-[#0C1324] shadow-2xl overflow-hidden z-40">
                  <div className="px-4 py-3 border-b border-[#1C263E]">
                    <p className="text-sm font-medium text-white truncate">{user.name}</p>
                    <p className="text-xs text-slate-400 truncate">{user.email}</p>
                    <p className="text-[11px] text-violet-300 mt-1">
                      {user.isDemo ? 'Demonstration Account' : 'Personal Local Account'}
                    </p>
                  </div>
                  <div className="p-1.5">
                    <button
                      onClick={() => {
                        setProfileOpen(false);
                        onNavigate('settings');
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2 text-xs text-slate-200 hover:bg-white/[0.05] rounded-lg"
                    >
                      <Settings className="w-3.5 h-3.5 text-slate-400" /> Profile & Settings
                    </button>
                    <button
                      onClick={() => {
                        setProfileOpen(false);
                        onLogout();
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2 text-xs text-rose-400 hover:bg-rose-500/10 rounded-lg"
                    >
                      <LogOut className="w-3.5 h-3.5" /> Sign Out
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Main Viewport */}
        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}

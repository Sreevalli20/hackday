import type { UserAccount, UserPreferences, WorkspaceState } from '../types/forensic';
import {
  DEMO_CASES,
  INITIAL_DEMO_ACTIVITIES,
  INITIAL_DEMO_SEARCHES,
  buildDemoDocuments,
} from '../data/demoWorkspace';

const DB_NAME = 'forensicquery_local_db_v1';
const DB_VERSION = 1;
const STORE_WORKSPACES = 'workspaces';

const USERS_KEY = 'fq_users_v1';
const SESSION_KEY = 'fq_session_user_id_v1';
const PREFS_KEY_PREFIX = 'fq_prefs_v1_';

export const DEFAULT_PREFERENCES: UserPreferences = {
  compactTables: false,
  autoHighlightTerms: true,
  preferOptionalAiSummary: false,
  defaultScope: 'all',
};

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_WORKSPACES)) {
        db.createObjectStore(STORE_WORKSPACES, { keyPath: 'ownerId' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function loadWorkspace(ownerId: string): Promise<WorkspaceState> {
  try {
    const db = await openDb();
    const record = await new Promise<{ ownerId: string; state: WorkspaceState } | undefined>(
      (resolve, reject) => {
        const tx = db.transaction(STORE_WORKSPACES, 'readonly');
        const store = tx.objectStore(STORE_WORKSPACES);
        const req = store.get(ownerId);
        req.onsuccess = () => resolve(req.result as { ownerId: string; state: WorkspaceState } | undefined);
        req.onerror = () => reject(req.error);
      },
    );
    if (record?.state) {
      return record.state;
    }
  } catch {
    // Fallback to empty workspace if IndexedDB is blocked
    const fallback = localStorage.getItem(`fq_ws_fallback_${ownerId}`);
    if (fallback) {
      try {
        return JSON.parse(fallback) as WorkspaceState;
      } catch {
        // ignore corrupted fallback
      }
    }
  }

  return createEmptyWorkspace();
}

export async function saveWorkspace(ownerId: string, state: WorkspaceState): Promise<void> {
  const stamped: WorkspaceState = { ...state, lastUpdatedAt: new Date().toISOString() };
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_WORKSPACES, 'readwrite');
      const store = tx.objectStore(STORE_WORKSPACES);
      const req = store.put({ ownerId, state: stamped });
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch {
    try {
      localStorage.setItem(`fq_ws_fallback_${ownerId}`, JSON.stringify(stamped));
    } catch {
      // Storage quota reached
    }
  }
}

export function createEmptyWorkspace(): WorkspaceState {
  return {
    cases: [],
    documents: [],
    searchHistory: [],
    reports: [],
    activities: [],
    demoLoaded: false,
    lastUpdatedAt: new Date().toISOString(),
  };
}

export async function buildFreshDemoWorkspace(): Promise<WorkspaceState> {
  const documents = await buildDemoDocuments();
  return {
    cases: DEMO_CASES.map((c) => ({ ...c })),
    documents,
    searchHistory: INITIAL_DEMO_SEARCHES.map((s) => ({ ...s })),
    reports: [],
    activities: INITIAL_DEMO_ACTIVITIES.map((a) => ({ ...a })),
    demoLoaded: true,
    lastUpdatedAt: new Date().toISOString(),
  };
}

export async function getStorageEstimateMB(): Promise<{ usedMB: string; quotaMB: string } | null> {
  if (!navigator.storage?.estimate) return null;
  try {
    const est = await navigator.storage.estimate();
    const used = ((est.usage || 0) / (1024 * 1024)).toFixed(2);
    const quota = ((est.quota || 0) / (1024 * 1024)).toFixed(0);
    return { usedMB: used, quotaMB: quota };
  } catch {
    return null;
  }
}

// Local Authentication (salted SHA-256 via Web Crypto API)
async function hashPassword(password: string, salt: string): Promise<string> {
  const data = new TextEncoder().encode(`${salt}:${password}`);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function generateSalt(): string {
  const arr = new Uint8Array(16);
  crypto.getRandomValues(arr);
  return Array.from(arr)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function loadUsers(): UserAccount[] {
  try {
    const raw = localStorage.getItem(USERS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as UserAccount[]) : [];
  } catch {
    return [];
  }
}

function saveUsers(users: UserAccount[]): void {
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
}

export function sanitizeUser(user: UserAccount): UserAccount {
  const { passwordHash: _h, passwordSalt: _s, ...safe } = user;
  return safe;
}

export function getActiveSessionUser(): UserAccount | null {
  const id = localStorage.getItem(SESSION_KEY);
  if (!id) return null;
  const found = loadUsers().find((u) => u.id === id);
  return found ? sanitizeUser(found) : null;
}

export function clearActiveSession(): void {
  localStorage.removeItem(SESSION_KEY);
}

export async function loginOrCreateDemoUser(): Promise<UserAccount> {
  const users = loadUsers();
  let demo = users.find((u) => u.id === 'demo-judge-account');
  const now = new Date().toISOString();
  if (!demo) {
    demo = {
      id: 'demo-judge-account',
      name: 'Judge Evaluation Analyst',
      email: 'demo@forensicquery.local',
      role: 'Lead Reviewer (Demo)',
      organization: 'FOR06 Evaluation Sandbox',
      isDemo: true,
      createdAt: now,
      lastLoginAt: now,
    };
    users.push(demo);
  } else {
    demo.lastLoginAt = now;
  }
  saveUsers(users);
  localStorage.setItem(SESSION_KEY, demo.id);
  return sanitizeUser(demo);
}

export async function registerLocalUser(params: {
  name: string;
  email: string;
  password: string;
  organization?: string;
}): Promise<UserAccount> {
  const email = params.email.trim().toLowerCase();
  const users = loadUsers();
  if (users.some((u) => u.email.toLowerCase() === email)) {
    throw new Error('An account with this email already exists on this browser.');
  }
  const salt = generateSalt();
  const passwordHash = await hashPassword(params.password, salt);
  const now = new Date().toISOString();
  const newUser: UserAccount = {
    id: `usr-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    name: params.name.trim(),
    email,
    role: 'Investigator (Local Account)',
    organization: params.organization?.trim() || 'Independent Workspace',
    isDemo: false,
    createdAt: now,
    lastLoginAt: now,
    passwordHash,
    passwordSalt: salt,
  };
  users.push(newUser);
  saveUsers(users);
  localStorage.setItem(SESSION_KEY, newUser.id);
  return sanitizeUser(newUser);
}

export async function loginLocalUser(email: string, password: string): Promise<UserAccount> {
  const normalized = email.trim().toLowerCase();
  const users = loadUsers();
  const user = users.find((u) => u.email.toLowerCase() === normalized && !u.isDemo);
  if (!user || !user.passwordSalt || !user.passwordHash) {
    throw new Error('No matching local account found. Try registering or using Demo Access.');
  }
  const attempt = await hashPassword(password, user.passwordSalt);
  if (attempt !== user.passwordHash) {
    throw new Error('Incorrect password for this local account.');
  }
  user.lastLoginAt = new Date().toISOString();
  saveUsers(users);
  localStorage.setItem(SESSION_KEY, user.id);
  return sanitizeUser(user);
}

export function updateUserProfile(
  userId: string,
  updates: { name: string; organization: string; role: string },
): UserAccount | null {
  const users = loadUsers();
  const idx = users.findIndex((u) => u.id === userId);
  if (idx === -1) return null;
  users[idx] = {
    ...users[idx],
    name: updates.name.trim() || users[idx].name,
    organization: updates.organization.trim() || users[idx].organization,
    role: updates.role.trim() || users[idx].role,
  };
  saveUsers(users);
  return sanitizeUser(users[idx]);
}

export function loadPreferences(userId: string): UserPreferences {
  try {
    const raw = localStorage.getItem(`${PREFS_KEY_PREFIX}${userId}`);
    if (!raw) return DEFAULT_PREFERENCES;
    return { ...DEFAULT_PREFERENCES, ...(JSON.parse(raw) as Partial<UserPreferences>) };
  } catch {
    return DEFAULT_PREFERENCES;
  }
}

export function savePreferences(userId: string, prefs: UserPreferences): void {
  localStorage.setItem(`${PREFS_KEY_PREFIX}${userId}`, JSON.stringify(prefs));
}

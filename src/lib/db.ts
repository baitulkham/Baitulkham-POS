import { SEED, cleanSeedExpenses } from '../data/seed';
import type { AppState, ShopUser } from './types';

const KEY = 'misk-erp-demo-v2';
const OLD_KEY = 'misk-erp-demo-v1';
const SESSION_KEY = 'misk-erp-session-user';

function ensureUsers(state: AppState): AppState {
  if (Array.isArray(state.users) && state.users.length > 0) {
    return {
      ...state,
      sales: (state.sales ?? []).map((s) => ({
        ...s,
        soldByUserId: s.soldByUserId ?? null,
      })),
    };
  }
  return {
    ...state,
    users: structuredClone(SEED.users),
    sales: (state.sales ?? []).map((s) => ({
      ...s,
      soldByUserId: s.soldByUserId ?? null,
    })),
  };
}

export function loadState(): AppState {
  try {
    const raw = localStorage.getItem(KEY) ?? localStorage.getItem(OLD_KEY);
    if (!raw) {
      const seeded = cleanSeedExpenses(structuredClone(SEED));
      saveState(seeded);
      return seeded;
    }
    const parsed = ensureUsers(JSON.parse(raw) as AppState);
    saveState(parsed);
    return parsed;
  } catch {
    const seeded = cleanSeedExpenses(structuredClone(SEED));
    saveState(seeded);
    return seeded;
  }
}

export function saveState(state: AppState) {
  localStorage.setItem(KEY, JSON.stringify(state));
}

export function resetState(): AppState {
  const seeded = cleanSeedExpenses(structuredClone(SEED));
  saveState(seeded);
  return seeded;
}

export function loadSessionUserId(): string | null {
  return localStorage.getItem(SESSION_KEY);
}

export function saveSessionUserId(id: string | null) {
  if (!id) localStorage.removeItem(SESSION_KEY);
  else localStorage.setItem(SESSION_KEY, id);
}

export function resolveSessionUser(users: ShopUser[], id: string | null) {
  if (!id) return null;
  const u = users.find((x) => x.id === id && x.active);
  return u ?? null;
}

export function uid(prefix: string) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export function isSameDay(iso: string, ref = new Date()) {
  const d = new Date(iso);
  return (
    d.getFullYear() === ref.getFullYear() &&
    d.getMonth() === ref.getMonth() &&
    d.getDate() === ref.getDate()
  );
}

export function formatRs(n: number) {
  return `Rs. ${Math.round(n).toLocaleString('en-PK')}`;
}

export function todayLabel() {
  return new Date().toLocaleDateString('en-PK', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

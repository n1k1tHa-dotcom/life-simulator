import type { StoreShape } from "./types";

const STORAGE_KEY = "lifeos.store.v1";

/** Each account keeps its own local store; guests share the unsuffixed key. */
export function storeKey(scope: string | null): string {
  return scope ? `${STORAGE_KEY}:${scope}` : STORAGE_KEY;
}

export function emptyStore(): StoreShape {
  return {
    version: 1,
    profile: null,
    decisions: [],
    paths: [],
    savedFutures: [],
    diaryEntries: [],
    media: [],
    editions: [],
    treeNodes: [],
  };
}

function normalize(raw: unknown): StoreShape | null {
  if (!raw || typeof raw !== "object") return null;
  const value = raw as Partial<StoreShape>;
  if (value.version !== 1) return null;
  const base = emptyStore();
  return {
    ...base,
    ...value,
    version: 1,
    decisions: Array.isArray(value.decisions) ? value.decisions : [],
    paths: Array.isArray(value.paths) ? value.paths : [],
    savedFutures: Array.isArray(value.savedFutures) ? value.savedFutures : [],
    diaryEntries: Array.isArray(value.diaryEntries) ? value.diaryEntries : [],
    media: Array.isArray(value.media) ? value.media : [],
    editions: Array.isArray(value.editions) ? value.editions : [],
    treeNodes: Array.isArray(value.treeNodes) ? value.treeNodes : [],
    profile: value.profile ?? null,
  };
}

export function loadStore(scope: string | null = null): StoreShape | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(storeKey(scope));
    if (!raw) return null;
    return normalize(JSON.parse(raw));
  } catch {
    return null;
  }
}

/**
 * Write the whole store. Returns false when the browser refuses — usually a
 * full storage quota. Callers must keep the last saved state and tell the
 * person, so nothing disappears without a word.
 */
export function saveStore(store: StoreShape, scope: string | null = null): boolean {
  if (typeof window === "undefined") return false;
  try {
    window.localStorage.setItem(storeKey(scope), JSON.stringify(store));
    return true;
  } catch {
    return false;
  }
}

/** Give a brand-new account the work already done in guest mode. */
export function adoptGuestStore(account: { id: string; email: string }): void {
  if (typeof window === "undefined") return;
  try {
    const target = storeKey(account.id);
    if (window.localStorage.getItem(target)) return;
    const guest = loadStore(null);
    if (!guest) return;
    const next: StoreShape = guest.profile
      ? {
          ...guest,
          profile: {
            ...guest.profile,
            id: account.id,
            email: account.email,
            isDemo: false,
            updatedAt: new Date().toISOString(),
          },
        }
      : guest;
    window.localStorage.setItem(target, JSON.stringify(next));
  } catch {
    // Ignore: the account simply starts empty.
  }
}

export function clearStore(scope: string | null = null): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(storeKey(scope));
  } catch {
    // ignore
  }
}

export function newId(prefix = ""): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return `${prefix}${crypto.randomUUID()}`;
  }
  return `${prefix}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;
}

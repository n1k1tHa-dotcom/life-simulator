import { hashPassword } from "./password";
import { apiUrl } from "./site";
import type { StoreShape } from "./types";

/**
 * Browser side of the account sync. The app stays usable offline: every change
 * is written to this browser first, then pushed to the account on the server.
 */

const AUTH_KEY = "lifeos.sync.v1";
const PENDING_PREFIX = "lifeos.sync.pending.v1:";

export interface SyncAuth {
  token: string;
  accountId: string;
}

export interface RemoteAccount {
  id: string;
  name: string;
  email: string;
  salt: string;
  createdAt: string;
}

export function getSyncAuth(): SyncAuth | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(AUTH_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SyncAuth>;
    if (!parsed || !parsed.token || !parsed.accountId) return null;
    return { token: parsed.token, accountId: parsed.accountId };
  } catch {
    return null;
  }
}

export function setSyncAuth(auth: SyncAuth | null): void {
  if (typeof window === "undefined") return;
  try {
    if (!auth) window.localStorage.removeItem(AUTH_KEY);
    else window.localStorage.setItem(AUTH_KEY, JSON.stringify(auth));
  } catch {
    // Ignore: the next sign-in sets it again.
  }
}

/** A change is still waiting to reach the server. */
export function markPending(accountId: string | null): void {
  if (typeof window === "undefined" || !accountId) return;
  try {
    window.localStorage.setItem(`${PENDING_PREFIX}${accountId}`, "1");
  } catch {
    // ignore
  }
}

export function clearPending(accountId: string | null): void {
  if (typeof window === "undefined" || !accountId) return;
  try {
    window.localStorage.removeItem(`${PENDING_PREFIX}${accountId}`);
  } catch {
    // ignore
  }
}

export function hasPending(accountId: string | null): boolean {
  if (typeof window === "undefined" || !accountId) return false;
  try {
    return window.localStorage.getItem(`${PENDING_PREFIX}${accountId}`) === "1";
  } catch {
    return false;
  }
}

// ── transport ───────────────────────────────────────────────────────────────

interface Rpc<T> {
  ok: boolean;
  status: number;
  data: T | null;
}

async function rpc<T>(path: string, init: RequestInit): Promise<Rpc<T> | null> {
  try {
    const response = await fetch(apiUrl(path), { cache: "no-store", ...init });
    const data = (await response.json().catch(() => null)) as T | null;
    return { ok: response.ok, status: response.status, data };
  } catch {
    return null; // offline or the server is down
  }
}

function post(body: unknown, token?: string): RequestInit {
  return {
    method: "POST",
    headers: {
      "content-type": "application/json",
      ...(token ? { authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(body),
  };
}

interface AccountResponse {
  account?: RemoteAccount;
  token?: string;
  store?: StoreShape | null;
  error?: string;
  message?: string;
}

export type SignUpOutcome =
  | { status: "ok"; account: RemoteAccount; token: string }
  | { status: "duplicate" }
  | { status: "offline" }
  | { status: "error"; message: string };

export async function signUpRemote(input: {
  name: string;
  email: string;
  salt: string;
  hash: string;
}): Promise<SignUpOutcome> {
  const result = await rpc<AccountResponse>("/api/account", post({ action: "signup", ...input }));
  if (!result) return { status: "offline" };
  if (result.ok && result.data?.account && result.data.token) {
    return { status: "ok", account: result.data.account, token: result.data.token };
  }
  if (result.data?.error === "duplicate" || result.status === 409) return { status: "duplicate" };
  return { status: "error", message: result.data?.message ?? "Could not create the account. Try again." };
}

export type SignInOutcome =
  | { status: "ok"; account: RemoteAccount; token: string; store: StoreShape | null; hash: string }
  | { status: "no-account" | "bad-password" | "offline" }
  | { status: "error"; message: string };

/**
 * Two steps: fetch the salt, hash on this device, then send only the hash. The
 * password never leaves the browser and the server does no slow hashing.
 */
export async function signInRemote(email: string, password: string): Promise<SignInOutcome> {
  const challenge = await rpc<{ salt?: string; error?: string }>(
    "/api/account",
    post({ action: "signin", email })
  );
  if (!challenge) return { status: "offline" };
  if (challenge.data?.error === "no-account") return { status: "no-account" };
  if (!challenge.ok || !challenge.data?.salt) {
    return { status: "error", message: "Could not sign in. Try again." };
  }

  const hash = await hashPassword(password, challenge.data.salt);
  const result = await rpc<AccountResponse>("/api/account", post({ action: "signin", email, hash }));
  if (!result) return { status: "offline" };
  if (result.ok && result.data?.account && result.data.token) {
    return {
      status: "ok",
      account: result.data.account,
      token: result.data.token,
      store: result.data.store ?? null,
      hash,
    };
  }
  if (result.data?.error === "no-account") return { status: "no-account" };
  if (result.data?.error === "bad-password") return { status: "bad-password" };
  return { status: "error", message: result.data?.message ?? "Could not sign in. Try again." };
}

export type AdoptOutcome =
  | { status: "ok"; account: RemoteAccount; token: string; store: StoreShape | null }
  | { status: "duplicate" };

/** Move an account that only exists in this browser onto the server. */
export async function adoptRemote(account: {
  id: string;
  name: string;
  email: string;
  salt: string;
  hash: string;
}): Promise<AdoptOutcome | null> {
  const result = await rpc<AccountResponse>("/api/account", post({ action: "adopt", ...account }));
  if (!result) return null;
  if (result.ok && result.data?.account && result.data.token) {
    return {
      status: "ok",
      account: result.data.account,
      token: result.data.token,
      store: result.data.store ?? null,
    };
  }
  if (result.data?.error === "duplicate") return { status: "duplicate" };
  return null;
}

export type PullOutcome = { status: "ok"; store: StoreShape } | { status: "empty" } | { status: "error" };

export async function pullRemote(): Promise<PullOutcome> {
  const auth = getSyncAuth();
  if (!auth) return { status: "error" };
  const result = await rpc<{ store: StoreShape | null }>("/api/store", {
    headers: { authorization: `Bearer ${auth.token}` },
  });
  if (!result) return { status: "error" };
  if (result.status === 401) {
    setSyncAuth(null);
    return { status: "error" };
  }
  if (!result.ok) return { status: "error" };
  return result.data?.store ? { status: "ok", store: result.data.store } : { status: "empty" };
}

let lastPushed = "";

/** Push the whole store. Returns true when the server has this exact version. */
export async function pushRemote(store: StoreShape): Promise<boolean> {
  const auth = getSyncAuth();
  if (!auth) return false;
  const body = JSON.stringify({ store });
  const key = `${auth.token}|${body}`;
  if (lastPushed === key) return true;

  const result = await rpc<{ ok?: boolean; skippedMedia?: number }>(
    "/api/store",
    post({ store }, auth.token)
  );
  if (!result || !result.ok) {
    if (result?.status === 401) setSyncAuth(null);
    return false;
  }
  if (result.data?.skippedMedia) {
    console.warn(`[lifeos] ${result.data.skippedMedia} photo(s) are too large to sync and stay on this device.`);
  }
  lastPushed = key;
  return true;
}

export async function signOutRemote(): Promise<void> {
  const auth = getSyncAuth();
  if (!auth) return;
  const init = post({ action: "signout" }, auth.token);
  try {
    await fetch(apiUrl("/api/account"), { ...init, keepalive: true });
  } catch {
    // Signing out locally is enough.
  }
  setSyncAuth(null);
}

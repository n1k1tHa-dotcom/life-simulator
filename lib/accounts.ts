import { adoptGuestStore, newId, saveStore } from "./store";
import { hashPassword, randomSalt } from "./password";
import { adoptRemote, getSyncAuth, setSyncAuth, signInRemote, signUpRemote } from "./sync";
import { STATIC_SITE } from "./site";

/**
 * Accounts. The email and the salted PBKDF2 hash live on the app's own server
 * (D1), so the same account opens the same decisions and diary on every
 * device. This browser keeps a copy for fast, offline sign-in; the password
 * itself is never stored anywhere.
 */
export interface Account {
  id: string;
  name: string;
  email: string;
  salt: string;
  hash: string;
  createdAt: string;
}

const ACCOUNTS_KEY = "lifeos.accounts.v1";
const SESSION_KEY = "lifeos.session.v1";
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function readAccounts(): Account[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(ACCOUNTS_KEY);
    const parsed = raw ? (JSON.parse(raw) as unknown) : [];
    return Array.isArray(parsed) ? (parsed as Account[]) : [];
  } catch {
    return [];
  }
}

function writeAccounts(accounts: Account[]): boolean {
  try {
    window.localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
    return true;
  } catch {
    return false;
  }
}

function normalizeEmail(value: string): string {
  return value.trim().toLowerCase();
}

export function getSessionId(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(SESSION_KEY);
}

export function getSessionAccount(): Account | null {
  const id = getSessionId();
  if (!id) return null;
  return readAccounts().find((account) => account.id === id) ?? null;
}

function remember(account: Account): void {
  const others = readAccounts().filter(
    (item) => item.id !== account.id && item.email !== account.email
  );
  if (!writeAccounts([...others, account])) {
    throw new Error("This browser is out of space. Free some storage and try again.");
  }
}

export async function createAccount(input: {
  name: string;
  email: string;
  password: string;
}): Promise<Account> {
  const email = normalizeEmail(input.email);
  if (!EMAIL_RE.test(email)) {
    throw new Error("Enter a complete email address.");
  }
  if (input.password.length < 6) {
    throw new Error("Use at least 6 characters for the password.");
  }
  if (readAccounts().some((account) => account.email === email)) {
    throw new Error("An account with this email already exists. Sign in instead.");
  }

  const salt = randomSalt();

  // Static GitHub Pages build: no account server, so the account lives in
  // this browser only. It still has a salted password hash for local sign-in.
  if (STATIC_SITE) {
    const id = newId("usr_");
    const account: Account = {
      id,
      name: input.name.trim() || email.split("@")[0] || "Explorer",
      email,
      salt,
      hash: await hashPassword(input.password, salt),
      createdAt: new Date().toISOString(),
    };
    remember(account);
    adoptGuestStore(account);
    window.localStorage.setItem(SESSION_KEY, account.id);
    return account;
  }

  const outcome = await signUpRemote({
    name: input.name,
    email,
    salt,
    hash: await hashPassword(input.password, salt),
  });
  if (outcome.status === "duplicate") {
    throw new Error("An account with this email already exists. Sign in instead.");
  }
  if (outcome.status === "offline") {
    throw new Error("Cannot reach the account server. Check your connection and try again.");
  }
  if (outcome.status === "error") throw new Error(outcome.message);

  const account: Account = {
    id: outcome.account.id,
    name: outcome.account.name,
    email: outcome.account.email,
    salt: outcome.account.salt,
    hash: await hashPassword(input.password, outcome.account.salt),
    createdAt: outcome.account.createdAt,
  };

  remember(account);
  setSyncAuth({ token: outcome.token, accountId: account.id });
  adoptGuestStore(account);
  window.localStorage.setItem(SESSION_KEY, account.id);
  return account;
}

export async function signInLocal(emailInput: string, password: string): Promise<Account> {
  const email = normalizeEmail(emailInput);
  const local = readAccounts().find((item) => item.email === email);

  // Fast local check first, so a wrong password never reaches the server.
  if (local && (await hashPassword(password, local.salt)) !== local.hash) {
    throw new Error("That password does not match.");
  }

  if (STATIC_SITE) {
    if (!local) {
      throw new Error(
        "No account with that email on this device. Create an account instead."
      );
    }
    window.localStorage.setItem(SESSION_KEY, local.id);
    return local;
  }

  const remote = await signInRemote(email, password);

  if (remote.status === "bad-password") throw new Error("That password does not match.");
  if (remote.status === "error") throw new Error(remote.message);

  if (remote.status === "ok") {
    // The server copy is the truth: it holds what every other device saved.
    const account: Account = {
      id: remote.account.id,
      name: remote.account.name,
      email: remote.account.email,
      salt: remote.account.salt,
      hash: remote.hash,
      createdAt: remote.account.createdAt,
    };
    remember(account);
    setSyncAuth({ token: remote.token, accountId: account.id });
    if (remote.store) saveStore(remote.store, account.id);
    window.localStorage.setItem(SESSION_KEY, account.id);
    return account;
  }

  if (remote.status === "no-account") {
    if (!local) {
      throw new Error(
        "This account is not on the server yet. Open LIFE/OS once on the device that has your diary, then sign in here. New here? Create an account."
      );
    }
    // An account made before sync existed: move it onto the server.
    const adopted = await adoptRemote(local);
    if (adopted?.status === "ok") {
      setSyncAuth({ token: adopted.token, accountId: adopted.account.id });
      if (adopted.store) saveStore(adopted.store, local.id);
    }
    window.localStorage.setItem(SESSION_KEY, local.id);
    return local;
  }

  // Offline: open the copy this device already has.
  if (!local) throw new Error("Cannot reach the account server. Check your connection and try again.");
  setSyncAuth(null);
  window.localStorage.setItem(SESSION_KEY, local.id);
  return local;
}

/** Attach an account that still only lives in this browser to the server. */
export async function restoreSync(account: Account): Promise<boolean> {
  if (STATIC_SITE) return false;
  if (getSyncAuth()?.accountId === account.id) return true;
  const outcome = await adoptRemote(account);
  if (outcome?.status !== "ok") return false;
  setSyncAuth({ token: outcome.token, accountId: outcome.account.id });
  if (outcome.store) saveStore(outcome.store, account.id);
  return true;
}

export function signOutLocal(): void {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(SESSION_KEY);
}

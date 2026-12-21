import { getCloudflareContext } from "@opennextjs/cloudflare";
import type { StoreShape } from "./types";

/**
 * Server-side sync store on the site's own D1 database.
 *
 * The whole account lives here: the email/password hash, the session tokens,
 * and every section of the store (decisions, paths, diary entries, photos as
 * compressed data URLs, editions). Nothing is shared between accounts.
 */

/** Minimal D1 shapes, so the app does not need the Workers type package. */
export interface D1Statement {
  bind(...values: unknown[]): D1Statement;
  first<T>(): Promise<T | null>;
  all<T>(): Promise<{ results: T[] }>;
  run(): Promise<unknown>;
}

export interface D1Like {
  prepare(sql: string): D1Statement;
  batch(statements: D1Statement[]): Promise<unknown>;
}

export interface AccountRow {
  id: string;
  name: string;
  email: string;
  salt: string;
  hash: string;
  created_at: string;
}

export interface PublicAccount {
  id: string;
  name: string;
  email: string;
  salt: string;
  createdAt: string;
}

const SECTIONS = [
  "profile",
  "decisions",
  "paths",
  "savedFutures",
  "treeNodes",
  "diaryEntries",
  "editions",
] as const;

/** A single media row stays far below the D1 row limit. */
const MAX_MEDIA_ROW = 1_500_000;
export const MAX_STORE_BODY = 25_000_000;

const SCHEMA = [
  `create table if not exists accounts (
     id text primary key,
     name text not null,
     email text not null unique,
     salt text not null,
     hash text not null,
     created_at text not null
   )`,
  `create table if not exists sessions (
     token text primary key,
     account_id text not null references accounts (id) on delete cascade,
     created_at text not null
   )`,
  `create table if not exists store_sections (
     account_id text not null,
     section text not null,
     payload text not null,
     updated_at text not null,
     primary key (account_id, section)
   )`,
  `create table if not exists media_items (
     account_id text not null,
     id text not null,
     payload text not null,
     updated_at text not null,
     primary key (account_id, id)
   )`,
];

export function getDb(): D1Like | null {
  try {
    const { env } = getCloudflareContext();
    const db = (env as unknown as Record<string, unknown>).DB;
    return db ? (db as D1Like) : null;
  } catch {
    return null;
  }
}

let schemaReady: Promise<void> | null = null;

function ensureSchema(db: D1Like): Promise<void> {
  if (!schemaReady) {
    schemaReady = db
      .batch(SCHEMA.map((sql) => db.prepare(sql)))
      .then(() => undefined)
      .catch((error: unknown) => {
        schemaReady = null;
        throw error;
      });
  }
  return schemaReady;
}

/** The database, with its tables in place. Null when the binding is missing. */
export async function database(): Promise<D1Like | null> {
  const db = getDb();
  if (!db) return null;
  await ensureSchema(db);
  return db;
}

// ── tokens ──────────────────────────────────────────────────────────

export function newToken(): string {
  return Array.from(crypto.getRandomValues(new Uint8Array(32)), (byte) =>
    byte.toString(16).padStart(2, "0")
  ).join("");
}

export function newAccountId(): string {
  return `usr_${crypto.randomUUID()}`;
}

// ── accounts and sessions ───────────────────────────────────────────────────

export function publicAccount(row: AccountRow): PublicAccount {
  return { id: row.id, name: row.name, email: row.email, salt: row.salt, createdAt: row.created_at };
}

export function findAccountByEmail(db: D1Like, email: string): Promise<AccountRow | null> {
  return db.prepare("select * from accounts where email = ?").bind(email).first<AccountRow>();
}

export async function createSession(db: D1Like, accountId: string): Promise<string> {
  const token = newToken();
  await db
    .prepare("insert into sessions (token, account_id, created_at) values (?, ?, ?)")
    .bind(token, accountId, new Date().toISOString())
    .run();
  return token;
}

export function deleteSession(db: D1Like, token: string): Promise<unknown> {
  return db.prepare("delete from sessions where token = ?").bind(token).run();
}

export async function accountForToken(db: D1Like, token: string): Promise<AccountRow | null> {
  const row = await db
    .prepare(
      "select a.* from sessions s join accounts a on a.id = s.account_id where s.token = ?"
    )
    .bind(token)
    .first<AccountRow>();
  return row ?? null;
}

// ── request helpers ─────────────────────────────────────────────────────────

export function bearerToken(request: Request): string | null {
  const header = request.headers.get("authorization");
  if (!header || !header.toLowerCase().startsWith("bearer ")) return null;
  const token = header.slice(7).trim();
  return token || null;
}

/** Origins other than the app's own host that may call the account API. */
const EXTRA_ALLOWED_ORIGINS = ["https://n1k1tha-dotcom.github.io"];

function allowedOrigins(): string[] {
  const fromEnv = (process.env.ALLOWED_ORIGINS ?? "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
  return [...EXTRA_ALLOWED_ORIGINS, ...fromEnv];
}

/** Writes only ever come from the app's own pages or the GitHub Pages copy. */
export function isSameOriginRequest(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return true; // no cookies are used, so a missing origin is safe
  try {
    const host = request.headers.get("host") ?? new URL(request.url).host;
    if (new URL(origin).host === host) return true;
    return allowedOrigins().includes(origin);
  } catch {
    return false;
  }
}

/** CORS headers for the allowed browser origins; empty for everyone else. */
export function corsHeaders(request: Request): Record<string, string> {
  const origin = request.headers.get("origin");
  if (!origin) return {};
  const host = request.headers.get("host") ?? new URL(request.url).host;
  let allowed = false;
  try {
    allowed = new URL(origin).host === host || allowedOrigins().includes(origin);
  } catch {
    allowed = false;
  }
  if (!allowed) return {};
  return {
    "access-control-allow-origin": origin,
    "access-control-allow-methods": "GET, POST, OPTIONS",
    "access-control-allow-headers": "content-type, authorization",
    "access-control-max-age": "86400",
    vary: "Origin",
  };
}

// ── the store ───────────────────────────────────────────────────────────────

function parse(value: string): unknown {
  try {
    return JSON.parse(value);
  } catch {
    return null;
  }
}

function arrayOf<T>(value: unknown): T[] {
  return Array.isArray(value) ? (value as T[]) : [];
}

export async function readStore(db: D1Like, accountId: string): Promise<StoreShape | null> {
  const sections = await db
    .prepare("select section, payload from store_sections where account_id = ?")
    .bind(accountId)
    .all<{ section: string; payload: string }>();

  if (!sections.results?.length) return null;

  const values: Record<string, unknown> = {};
  for (const row of sections.results) {
    values[row.section] = parse(row.payload);
  }

  const media = await db
    .prepare("select payload from media_items where account_id = ?")
    .bind(accountId)
    .all<{ payload: string }>();

  const mediaItems: StoreShape["media"] = [];
  for (const row of media.results ?? []) {
    const item = parse(row.payload);
    if (item && typeof item === "object") mediaItems.push(item as StoreShape["media"][number]);
  }

  const profile = values.profile;
  return {
    version: 1,
    profile:
      profile && typeof profile === "object" && typeof (profile as { id?: unknown }).id === "string"
        ? (profile as StoreShape["profile"])
        : null,
    decisions: arrayOf(values.decisions),
    paths: arrayOf(values.paths),
    savedFutures: arrayOf(values.savedFutures),
    treeNodes: arrayOf(values.treeNodes),
    diaryEntries: arrayOf(values.diaryEntries),
    editions: arrayOf(values.editions),
    media: mediaItems,
  };
}

/**
 * Replace the account's whole store. Sections and media are written in
 * batches, so a large diary does not hit the statement limit.
 */
export async function writeStore(
  db: D1Like,
  accountId: string,
  store: StoreShape
): Promise<{ skippedMedia: number }> {
  const now = new Date().toISOString();
  const statements: D1Statement[] = [
    db.prepare("delete from store_sections where account_id = ?").bind(accountId),
    db.prepare("delete from media_items where account_id = ?").bind(accountId),
  ];

  for (const section of SECTIONS) {
    const payload = store[section];
    statements.push(
      db
        .prepare(
          "insert into store_sections (account_id, section, payload, updated_at) values (?, ?, ?, ?)"
        )
        .bind(accountId, section, JSON.stringify(payload), now)
    );
  }

  let skippedMedia = 0;
  for (const item of store.media) {
    const payload = JSON.stringify(item);
    if (payload.length > MAX_MEDIA_ROW) {
      skippedMedia += 1;
      continue;
    }
    statements.push(
      db
        .prepare(
          "insert into media_items (account_id, id, payload, updated_at) values (?, ?, ?, ?)"
        )
        .bind(accountId, item.id, payload, now)
    );
  }

  for (let index = 0; index < statements.length; index += 40) {
    await db.batch(statements.slice(index, index + 40));
  }

  return { skippedMedia };
}

/** Guard the incoming body before anything reaches SQL. */
export function normalizeStoreInput(raw: unknown): StoreShape | null {
  if (!raw || typeof raw !== "object") return null;
  const value = raw as Record<string, unknown>;
  const profile = value.profile;
  if (profile !== null && profile !== undefined) {
    if (typeof profile !== "object" || typeof (profile as { id?: unknown }).id !== "string") {
      return null;
    }
  }
  return {
    version: 1,
    profile: (profile ?? null) as StoreShape["profile"],
    decisions: arrayOf(value.decisions),
    paths: arrayOf(value.paths),
    savedFutures: arrayOf(value.savedFutures),
    treeNodes: arrayOf(value.treeNodes),
    diaryEntries: arrayOf(value.diaryEntries),
    editions: arrayOf(value.editions),
    media: arrayOf<StoreShape["media"][number]>(value.media).filter(
      (item) =>
        Boolean(item) &&
        typeof item === "object" &&
        typeof (item as { id?: unknown }).id === "string" &&
        typeof (item as { storagePath?: unknown }).storagePath === "string"
    ),
  };
}

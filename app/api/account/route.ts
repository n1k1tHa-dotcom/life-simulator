import { NextResponse } from "next/server";
import {
  accountForToken,
  bearerToken,
  corsHeaders,
  createSession,
  database,
  deleteSession,
  findAccountByEmail,
  isSameOriginRequest,
  newAccountId,
  readStore,
  publicAccount,
  type AccountRow,
  type D1Like,
} from "@/lib/sync-server";
import { sameHash } from "@/lib/password";

export const dynamic = "force-dynamic";

function json(request: Request, body: unknown, status = 200): NextResponse {
  return NextResponse.json(body, {
    status,
    headers: { "cache-control": "no-store", ...corsHeaders(request) },
  });
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function normalizeEmail(value: unknown): string {
  return typeof value === "string" ? value.trim().toLowerCase() : "";
}

function text(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function duplicate(request: Request): NextResponse {
  return json(
    request,
    {
      error: "duplicate",
      message: "An account with this email already exists. Sign in instead.",
    },
    409
  );
}

async function insertAccount(
  db: D1Like,
  row: { id: string; name: string; email: string; salt: string; hash: string; createdAt: string }
): Promise<boolean> {
  try {
    await db
      .prepare("insert into accounts (id, name, email, salt, hash, created_at) values (?, ?, ?, ?, ?, ?)")
      .bind(row.id, row.name, row.email, row.salt, row.hash, row.createdAt)
      .run();
    return true;
  } catch {
    return false;
  }
}

function accountBody(row: AccountRow): Record<string, unknown> {
  return { account: publicAccount(row) };
}

/** Preflight for the GitHub Pages copy and any other allowed origin. */
export function OPTIONS(request: Request) {
  return new NextResponse(null, { status: 204, headers: corsHeaders(request) });
}

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) return json(request, { error: "forbidden" }, 403);

  const db = await database();
  if (!db) {
    return json(request, { error: "unavailable", message: "The account server is not ready." }, 503);
  }

  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return json(request, { error: "bad-request" }, 400);
  const action = body.action;

  if (action === "signout") {
    const token = bearerToken(request);
    if (token) await deleteSession(db, token);
    return json(request, { ok: true });
  }

  if (action === "signup") {
    const email = normalizeEmail(body.email);
    const salt = text(body.salt);
    const hash = text(body.hash);
    const name = text(body.name).trim() || email.split("@")[0] || "Explorer";
    if (!EMAIL_RE.test(email)) {
      return json(request, { error: "bad-email", message: "Enter a complete email address." }, 400);
    }
    // The browser hashes the password, so the server never sees a password.
    if (salt.length < 16 || hash.length < 32) {
      return json(request, { error: "bad-credentials" }, 400);
    }
    if (await findAccountByEmail(db, email)) return duplicate(request);

    const row = {
      id: newAccountId(),
      name,
      email,
      salt,
      hash,
      createdAt: new Date().toISOString(),
    };
    if (!(await insertAccount(db, row))) return duplicate(request);
    const token = await createSession(db, row.id);
    return json(request, {
      account: { id: row.id, name: row.name, email: row.email, salt: row.salt, createdAt: row.createdAt },
      token,
      store: null,
    });
  }

  if (action === "signin") {
    const email = normalizeEmail(body.email);
    const hash = text(body.hash);
    const row = await findAccountByEmail(db, email);
    if (!row) {
      return json(
        request,
        { error: "no-account", message: "No account with that email. Create one instead." },
        404
      );
    }
    // Step one of sign-in: hand out the salt so the browser can hash.
    if (!hash) return json(request, { salt: row.salt });
    if (!sameHash(hash, row.hash)) {
      return json(request, { error: "bad-password", message: "That password does not match." }, 401);
    }
    const token = await createSession(db, row.id);
    return json(request, { ...accountBody(row), token, store: await readStore(db, row.id) });
  }

  if (action === "adopt") {
    const id = text(body.id);
    const email = normalizeEmail(body.email);
    const salt = text(body.salt);
    const hash = text(body.hash);
    const name = text(body.name).trim() || email.split("@")[0] || "Explorer";
    if (!id || !EMAIL_RE.test(email) || !salt || !hash) {
      return json(request, { error: "bad-request" }, 400);
    }

    const existing = await findAccountByEmail(db, email);
    if (existing) {
      // Same credentials already on the server: this device just needs a token.
      if (existing.id === id && existing.hash === hash) {
        const token = await createSession(db, existing.id);
        return json(request, {
          ...accountBody(existing),
          token,
          store: await readStore(db, existing.id),
        });
      }
      return json(
        request,
        {
          error: "duplicate",
          message: "This email already has an account on the server. Sign in again to sync it.",
        },
        409
      );
    }

    const row = { id, name, email, salt, hash, createdAt: new Date().toISOString() };
    if (!(await insertAccount(db, row))) return duplicate(request);
    const token = await createSession(db, id);
    return json(request, {
      account: { id, name, email, salt, createdAt: row.createdAt },
      token,
      store: null,
    });
  }

  if (action === "session") {
    const token = bearerToken(request);
    const row = token ? await accountForToken(db, token) : null;
    if (!row) return json(request, { error: "unauthorized" }, 401);
    return json(request, accountBody(row));
  }

  return json(request, { error: "bad-request" }, 400);
}

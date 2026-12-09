import { NextResponse } from "next/server";
import {
  accountForToken,
  bearerToken,
  database,
  isSameOriginRequest,
  MAX_STORE_BODY,
  normalizeStoreInput,
  readStore,
  writeStore,
} from "@/lib/sync-server";

export const dynamic = "force-dynamic";

function json(body: unknown, status = 200): NextResponse {
  return NextResponse.json(body, { status, headers: { "cache-control": "no-store" } });
}

async function signedIn(request: Request) {
  const token = bearerToken(request);
  if (!token) return null;
  const db = await database();
  if (!db) return null;
  const account = await accountForToken(db, token);
  if (!account) return null;
  return { db, account };
}

export async function GET(request: Request) {
  const session = await signedIn(request);
  if (!session) return json({ error: "unauthorized" }, 401);
  return json({ store: await readStore(session.db, session.account.id) });
}

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) return json({ error: "forbidden" }, 403);

  const session = await signedIn(request);
  if (!session) return json({ error: "unauthorized" }, 401);

  const raw = await request.text();
  if (raw.length > MAX_STORE_BODY) {
    return json({ error: "too-large", message: "This account holds too much data to sync." }, 413);
  }

  let body: unknown = null;
  try {
    body = JSON.parse(raw);
  } catch {
    return json({ error: "bad-request" }, 400);
  }

  const store = normalizeStoreInput((body as { store?: unknown } | null)?.store);
  if (!store) return json({ error: "bad-request" }, 400);

  const result = await writeStore(session.db, session.account.id, store);
  return json({ ok: true, skippedMedia: result.skippedMedia });
}

import { NextResponse } from "next/server";
import {
  accountForToken,
  bearerToken,
  corsHeaders,
  database,
  isSameOriginRequest,
  MAX_STORE_BODY,
  normalizeStoreInput,
  readStore,
  writeStore,
} from "@/lib/sync-server";

export const dynamic = "force-dynamic";

function json(request: Request, body: unknown, status = 200): NextResponse {
  return NextResponse.json(body, {
    status,
    headers: { "cache-control": "no-store", ...corsHeaders(request) },
  });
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

/** Preflight for the GitHub Pages copy and any other allowed origin. */
export function OPTIONS(request: Request) {
  return new NextResponse(null, { status: 204, headers: corsHeaders(request) });
}

export async function GET(request: Request) {
  const session = await signedIn(request);
  if (!session) return json(request, { error: "unauthorized" }, 401);
  return json(request, { store: await readStore(session.db, session.account.id) });
}

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) return json(request, { error: "forbidden" }, 403);

  const session = await signedIn(request);
  if (!session) return json(request, { error: "unauthorized" }, 401);

  const raw = await request.text();
  if (raw.length > MAX_STORE_BODY) {
    return json(
      request,
      { error: "too-large", message: "This account holds too much data to sync." },
      413
    );
  }

  let body: unknown = null;
  try {
    body = JSON.parse(raw);
  } catch {
    return json(request, { error: "bad-request" }, 400);
  }

  const store = normalizeStoreInput((body as { store?: unknown } | null)?.store);
  if (!store) return json(request, { error: "bad-request" }, 400);

  const result = await writeStore(session.db, session.account.id, store);
  return json(request, { ok: true, skippedMedia: result.skippedMedia });
}

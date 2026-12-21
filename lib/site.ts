/**
 * Build-time site info. The same source builds two ways:
 *  - the full server app (freebuff.site), where BASE_PATH is "" and accounts
 *    sync through /api/account and /api/store on the same host
 *  - the static GitHub Pages export (GITHUB_PAGES=1), served under
 *    /life-simulator. It has no server of its own, so it calls the account
 *    server at API_BASE (the freebuff.site deploy) for sign up, sign in and
 *    sync of the store.
 */
export const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

/** True for the static GitHub Pages build. */
export const STATIC_SITE = process.env.NEXT_PUBLIC_STATIC_SITE === "1";

/** Account server for the static build; empty means the same origin. */
export const API_BASE = (process.env.NEXT_PUBLIC_API_BASE ?? "").replace(/\/$/, "");

/** Address of an account API route on the account server. */
export function apiUrl(path: string): string {
  if (!API_BASE) return path;
  return `${API_BASE}${path.startsWith("/") ? path : `/${path}`}`;
}

/** Prefix a public file path (image, icon, worker) with the site base path. */
export function withBase(path: string): string {
  if (!BASE_PATH) return path;
  return `${BASE_PATH}${path.startsWith("/") ? path : `/${path}`}`;
}

/** Full-page navigation that also works under a base path. */
export function go(path: string): void {
  if (typeof window === "undefined") return;
  window.location.replace(withBase(path));
}

/** Address of one scenario's compare screen. Static hosting cannot pre-build
 *  /futures/<id> for ids made at runtime, so the id travels in the query. */
export function futureHref(decisionId: string): string {
  return `/futures/view/?id=${encodeURIComponent(decisionId)}`;
}

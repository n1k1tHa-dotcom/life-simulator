// Builds the static export that GitHub Pages hosts.
//
// GitHub Pages serves files only, so the two API routes (app/api) cannot be
// part of this build. They are moved out of app/ for the duration of
// `next build` and put back right after, so the server build stays intact.
//
// Output: out/  (index.html, home/index.html, _next/static/..., sw.js, ...)
// The site expects to live under /life-simulator (see next.config.ts).

import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, renameSync, rmSync } from "node:fs";
import path from "node:path";

const root = process.cwd();
const apiDir = path.join(root, "app", "api");
const stashRoot = path.join(root, ".pages-build-stash");
const stashDir = path.join(stashRoot, "api");
const outDir = path.join(root, "out");

if (!existsSync(apiDir)) {
  console.error("app/api is missing; nothing to stash. Run from the project root.");
  process.exit(1);
}

rmSync(outDir, { recursive: true, force: true });
// Start from a clean .next: old route types (the removed /futures/[id] page,
// the API routes) would otherwise fail the type check during the export.
rmSync(path.join(root, ".next"), { recursive: true, force: true });
rmSync(stashRoot, { recursive: true, force: true });
mkdirSync(stashRoot, { recursive: true });
renameSync(apiDir, stashDir);

let status = 1;
try {
  // Run Next's own CLI entry with this Node binary: works the same on
  // Windows, macOS and Linux, with or without bun.
  const nextCli = path.join(root, "node_modules", "next", "dist", "bin", "next");
  const result = spawnSync(process.execPath, [nextCli, "build"], {
    stdio: "inherit",
    env: { ...process.env, GITHUB_PAGES: "1" },
  });
  status = result.status ?? 1;
} finally {
  renameSync(stashDir, apiDir);
  rmSync(stashRoot, { recursive: true, force: true });
}

if (status !== 0) {
  console.error("Static export failed.");
  process.exit(status);
}
console.log("Static export written to out/");

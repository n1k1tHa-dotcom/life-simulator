"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { useApp } from "@/lib/app-context";
import { FutureDetail } from "@/components/FutureDetail";

/**
 * One scenario's compare screen at /futures/view/?id=<decision id>.
 * The id is a query value so the page is a fixed static route that works on
 * both the server deploy and the static GitHub Pages export.
 */
export default function FutureViewPage() {
  const { ready, profile } = useApp();
  if (!ready || !profile) return null;
  return (
    <Suspense fallback={null}>
      <Viewer />
    </Suspense>
  );
}

function Viewer() {
  const { profile } = useApp();
  const id = useSearchParams().get("id") ?? "";
  if (!profile) return null;
  return <FutureDetail profile={profile} id={id} />;
}

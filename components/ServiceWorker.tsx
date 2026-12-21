"use client";

import { useEffect } from "react";
import { withBase } from "@/lib/site";

/** Registers the static-cache service worker in production builds only. */
export function ServiceWorker() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") return;
    if (!("serviceWorker" in navigator)) return;
    const timer = window.setTimeout(() => {
      navigator.serviceWorker.register(withBase("/sw.js")).catch(() => undefined);
    }, 1200);
    return () => window.clearTimeout(timer);
  }, []);

  return null;
}

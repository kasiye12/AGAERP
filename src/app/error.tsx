"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle, RotateCcw, Home } from "lucide-react";

export default function GlobalErrorBoundary({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Global app error boundary caught:", error);
    // Auto-reload on chunk load failures if not already retried
    const isChunkError =
      error?.message?.includes("Failed to load chunk") ||
      error?.name === "ChunkLoadError" ||
      error?.message?.includes("Loading chunk") ||
      error?.message?.includes("undefined is not an object (evaluating 'e.call')");

    if (isChunkError && typeof window !== "undefined") {
      const retryKey = "chunk_error_retry_" + (error.digest || error.message);
      if (!sessionStorage.getItem(retryKey)) {
        sessionStorage.setItem(retryKey, "true");
        window.location.reload();
      }
    }
  }, [error]);

  const handleReload = async () => {
    if (typeof window !== "undefined") {
      try {
        sessionStorage.clear();
        if ("caches" in window) {
          const cacheKeys = await caches.keys();
          await Promise.all(cacheKeys.map((key) => caches.delete(key)));
        }
        if ("serviceWorker" in navigator) {
          const registrations = await navigator.serviceWorker.getRegistrations();
          await Promise.all(registrations.map((r) => r.unregister()));
        }
      } catch (e) {
        console.warn("Failed to clear caches on reload:", e);
      }
      window.location.href = window.location.pathname + window.location.search;
    } else {
      reset();
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 dark:bg-slate-900 flex flex-col items-center justify-center p-4 text-slate-800 dark:text-slate-200">
      <div className="max-w-md w-full bg-white dark:bg-slate-800 p-8 rounded-2xl shadow-xl border border-slate-200 dark:border-slate-700 text-center space-y-4">
        <div className="w-14 h-14 rounded-2xl bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 mx-auto flex items-center justify-center shadow-xs">
          <AlertTriangle className="w-7 h-7" />
        </div>

        <h2 className="text-lg font-bold text-slate-900 dark:text-white">
          Application Interface Reload Required
        </h2>

        <p className="text-xs text-slate-500 dark:text-slate-400">
          The requested interface encountered a temporary runtime condition or cache update. Click below to reload or return to the main dashboard.
        </p>

        {error.message && (
          <div className="p-3 bg-slate-50 dark:bg-slate-900 rounded-lg text-[11px] font-mono text-slate-600 dark:text-slate-400 text-left overflow-x-auto max-h-24">
            {error.message}
          </div>
        )}

        <div className="pt-2 flex items-center justify-center gap-3">
          <button
            onClick={handleReload}
            className="px-4 py-2 bg-blue-600 text-white rounded-xl text-xs font-semibold hover:bg-blue-700 shadow-md flex items-center gap-1.5 transition-all cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reload Page</span>
          </button>

          <Link
            href="/"
            className="px-4 py-2 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 flex items-center gap-1.5 transition-all"
          >
            <Home className="w-3.5 h-3.5" />
            <span>Command Center</span>
          </Link>
        </div>
      </div>
    </div>
  );
}

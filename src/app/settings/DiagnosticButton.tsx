"use client";

import { useState, useTransition } from "react";
import { Activity, CheckCircle2, AlertCircle, RefreshCw } from "lucide-react";
import { runSystemDiagnostic } from "./actions";

export default function DiagnosticButton() {
  const [isPending, startTransition] = useTransition();
  const [result, setResult] = useState<{
    success: boolean;
    latencyMs: number;
    message: string;
  } | null>(null);

  const handleRun = () => {
    startTransition(async () => {
      const res = await runSystemDiagnostic();
      setResult(res);
      setTimeout(() => setResult(null), 6000);
    });
  };

  return (
    <div className="space-y-3">
      <button
        onClick={handleRun}
        disabled={isPending}
        className="w-full inline-flex items-center justify-center gap-2 rounded-lg border border-blue-600 dark:border-blue-500 bg-blue-50 dark:bg-blue-950/40 px-4 py-2.5 text-sm font-medium text-blue-700 dark:text-blue-300 shadow-sm hover:bg-blue-100 dark:hover:bg-blue-900/50 transition-colors disabled:opacity-50"
      >
        {isPending ? (
          <>
            <RefreshCw className="w-4 h-4 animate-spin text-blue-600" />
            Running Diagnostic...
          </>
        ) : (
          <>
            <Activity className="w-4 h-4 text-blue-600 dark:text-blue-400" />
            Run DB Integrity Diagnostic
          </>
        )}
      </button>

      {result && (
        <div
          className={`p-3 rounded-lg text-xs font-medium flex items-center gap-2 ${
            result.success
              ? "bg-green-50 dark:bg-green-950/50 text-green-700 dark:text-green-300 border border-green-200 dark:border-green-800"
              : "bg-red-50 dark:bg-red-950/50 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-800"
          }`}
        >
          {result.success ? (
            <CheckCircle2 className="w-4 h-4 text-green-600 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
          )}
          <span>{result.message}</span>
        </div>
      )}
    </div>
  );
}

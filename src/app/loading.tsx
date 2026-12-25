export default function GlobalLoading() {
  return (
    <div className="p-4 sm:p-6 max-w-[1440px] mx-auto space-y-5 animate-pulse" aria-busy="true" aria-label="Loading page">
      {/* Top shimmer bar */}
      <div className="fixed top-0 left-0 right-0 h-0.5 z-50 overflow-hidden bg-emerald-100/40 dark:bg-emerald-950/40">
        <div className="h-full w-1/3 bg-gradient-to-r from-emerald-500 via-sky-500 to-emerald-500 animate-[pulse_0.9s_ease-in-out_infinite]" />
      </div>

      {/* Header skeleton */}
      <div className="h-28 rounded-2xl bg-slate-200/80 dark:bg-slate-800/70 border border-slate-200/60 dark:border-slate-700/60 p-5 flex flex-col justify-between">
        <div className="space-y-2">
          <div className="h-3 w-40 rounded bg-slate-300/80 dark:bg-slate-700" />
          <div className="h-6 w-72 rounded bg-slate-300/90 dark:bg-slate-700" />
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="h-8 rounded-lg bg-slate-300/60 dark:bg-slate-700/60" />
          <div className="h-8 rounded-lg bg-slate-300/60 dark:bg-slate-700/60" />
          <div className="h-8 rounded-lg bg-slate-300/60 dark:bg-slate-700/60" />
          <div className="h-8 rounded-lg bg-slate-300/60 dark:bg-slate-700/60" />
        </div>
      </div>

      {/* Content table skeleton */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-3">
        <div className="flex gap-3">
          <div className="h-8 w-48 rounded-lg bg-slate-200 dark:bg-slate-800" />
          <div className="h-8 w-36 rounded-lg bg-slate-200 dark:bg-slate-800" />
          <div className="h-8 w-36 rounded-lg bg-slate-200 dark:bg-slate-800" />
        </div>
        <div className="space-y-2.5 pt-2">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-10 rounded-lg bg-slate-100 dark:bg-slate-800/60" />
          ))}
        </div>
      </div>
    </div>
  );
}

"use client";

import { useState, useEffect, useMemo } from "react";
import {
  Database,
  Download,
  FileCode2,
  FileJson,
  FolderArchive,
  RefreshCw,
  Search,
  CheckSquare,
  Square,
  ShieldCheck,
  AlertCircle,
  CheckCircle2,
  Lock,
  Loader2,
  HardDrive,
} from "lucide-react";

interface TableCatalogItem {
  tableName: string;
  schemaName: string;
  totalRows: number;
  totalKb: number;
}

interface CatalogResponse {
  success: boolean;
  engineLabel: string;
  versionDetail: string;
  databaseName: string;
  schemaName: string;
  totalTables: number;
  totalRows: number;
  totalKb: number;
  tables: TableCatalogItem[];
}

type ExportFormat = "json.gz" | "json" | "sql.gz" | "sql" | "csv-zip";

export function DatabaseExportPanel() {
  const [catalog, setCatalog] = useState<CatalogResponse | null>(null);
  const [loadingCatalog, setLoadingCatalog] = useState(false);
  const [catalogError, setCatalogError] = useState<string | null>(null);

  const [format, setFormat] = useState<ExportFormat>("json.gz");
  const [scopeMode, setScopeMode] = useState<"ALL" | "SELECT">("ALL");
  const [selectedTables, setSelectedTables] = useState<Set<string>>(new Set());
  const [tableSearch, setTableSearch] = useState("");
  const [nonEmptyOnly, setNonEmptyOnly] = useState(false);
  const [redactSecrets, setRedactSecrets] = useState(true);

  const [exporting, setExporting] = useState(false);
  const [exportFeedback, setExportFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const loadCatalog = async () => {
    setLoadingCatalog(true);
    setCatalogError(null);
    try {
      const res = await fetch("/api/settings/db-export?mode=catalog", {
        cache: "no-store",
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error || "Failed to inspect SQL Server schema catalog.");
      }
      setCatalog(json);
    } catch (err: any) {
      setCatalogError(err?.message || "Unable to load SQL Server table catalog.");
    } finally {
      setLoadingCatalog(false);
    }
  };

  useEffect(() => {
    loadCatalog();
  }, []);

  const filteredTables = useMemo(() => {
    if (!catalog) return [];
    const q = tableSearch.trim().toLowerCase();
    return catalog.tables.filter((t) => {
      if (nonEmptyOnly && t.totalRows === 0) return false;
      if (q && !t.tableName.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [catalog, tableSearch, nonEmptyOnly]);

  const toggleTable = (name: string) => {
    setSelectedTables((prev) => {
      const next = new Set(prev);
      if (next.has(name)) next.delete(name);
      else next.add(name);
      return next;
    });
  };

  const selectNonEmptyTables = () => {
    if (!catalog) return;
    setScopeMode("SELECT");
    setSelectedTables(
      new Set(catalog.tables.filter((t) => t.totalRows > 0).map((t) => t.tableName))
    );
  };

  const selectFilteredTables = () => {
    setScopeMode("SELECT");
    setSelectedTables(new Set(filteredTables.map((t) => t.tableName)));
  };

  const clearSelection = () => {
    setSelectedTables(new Set());
  };

  const handleExport = async () => {
    if (scopeMode === "SELECT" && selectedTables.size === 0) {
      setExportFeedback({
        type: "error",
        text: "Select at least one SQL Server table, or switch to Full Database.",
      });
      return;
    }

    setExporting(true);
    setExportFeedback(null);

    try {
      const params = new URLSearchParams({
        mode: "export",
        format,
        redactSecrets: String(redactSecrets),
      });
      if (scopeMode === "SELECT") {
        params.set("tables", Array.from(selectedTables).join(","));
      }

      const res = await fetch(`/api/settings/db-export?${params.toString()}`);
      if (!res.ok) {
        let msg = `Export failed (${res.status})`;
        try {
          const errJson = await res.json();
          if (errJson?.error) msg = errJson.error;
        } catch {}
        throw new Error(msg);
      }

      const blob = await res.blob();
      const disposition = res.headers.get("Content-Disposition") || "";
      const match = disposition.match(/filename="?([^"]+)"?/i);
      const extFallback = format === "csv-zip" ? "zip" : format;
      const filename =
        match?.[1] ||
        `${catalog?.databaseName || "tnt_erp"}_export_${new Date().toISOString().slice(0, 10)}.${extFallback}`;

      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      const sizeMb = (blob.size / (1024 * 1024)).toFixed(2);
      setExportFeedback({
        type: "success",
        text: `Downloaded ${filename} (${sizeMb} MB) cleanly from SQL Server and recorded audit event.`,
      });
    } catch (err: any) {
      setExportFeedback({
        type: "error",
        text: err?.message || "Failed to generate full database export.",
      });
    } finally {
      setExporting(false);
    }
  };

  const formatOptions: Array<{
    id: ExportFormat;
    label: string;
    ext: string;
    desc: string;
    icon: typeof FileJson;
  }> = [
    {
      id: "json.gz",
      label: "Compressed JSON Backup",
      ext: ".json.gz",
      desc: "Full structured snapshot across all tables with metadata (smallest size)",
      icon: FileJson,
    },
    {
      id: "sql.gz",
      label: "Compressed T-SQL Dump",
      ext: ".sql.gz",
      desc: "SQL Server INSERT script with IDENTITY_INSERT & Unicode N'...' literals",
      icon: FileCode2,
    },
    {
      id: "csv-zip",
      label: "Multi-Table CSV ZIP",
      ext: ".zip",
      desc: "Excel-ready UTF-8 CSV per table plus manifest.json & summary index",
      icon: FolderArchive,
    },
    {
      id: "json",
      label: "Plain JSON Snapshot",
      ext: ".json",
      desc: "Uncompressed JSON snapshot for direct inspection & pipelines",
      icon: FileJson,
    },
    {
      id: "sql",
      label: "Plain T-SQL Script",
      ext: ".sql",
      desc: "Direct SSMS / sqlcmd executable Microsoft SQL Server script",
      icon: FileCode2,
    },
  ];

  return (
    <div
      id="database-export-studio"
      className="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-gray-200 dark:border-slate-800 p-6 space-y-6"
    >
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-gray-100 dark:border-slate-800 pb-4">
        <div className="flex items-start gap-3">
          <div className="p-2.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-900">
            <HardDrive className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-base font-black text-gray-900 dark:text-white">
                Full SQL Server Database Export &amp; Backup Center
              </h3>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                {catalog?.engineLabel || "SQL Server"}
              </span>
            </div>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
              Export the complete Microsoft SQL Server database or selected tables into compressed JSON, T-SQL restore dumps, or a multi-table CSV ZIP bundle.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={loadCatalog}
            disabled={loadingCatalog}
            className="px-3 py-2 rounded-xl border border-gray-200 dark:border-slate-700 text-xs font-bold text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-slate-800 flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loadingCatalog ? "animate-spin" : ""}`} />
            Refresh Schema
          </button>
          <button
            type="button"
            onClick={handleExport}
            disabled={exporting || loadingCatalog}
            className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-black shadow-sm flex items-center gap-2 cursor-pointer disabled:opacity-60"
          >
            {exporting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Generating Export...
              </>
            ) : (
              <>
                <Download className="w-4 h-4" />
                Export {scopeMode === "ALL" ? `All (${catalog?.totalTables || "DB"})` : `${selectedTables.size} Tables`}
              </>
            )}
          </button>
        </div>
      </div>

      {/* Live Database Summary Bar */}
      {catalog && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800">
            <span className="text-slate-500 block text-[11px]">Active Database</span>
            <strong className="font-mono text-slate-900 dark:text-white text-sm">
              [{catalog.schemaName}].[{catalog.databaseName}]
            </strong>
          </div>
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800">
            <span className="text-slate-500 block text-[11px]">SQL Tables Discovered</span>
            <strong className="text-indigo-600 dark:text-indigo-400 text-sm font-black">
              {catalog.totalTables} Tables
            </strong>
          </div>
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800">
            <span className="text-slate-500 block text-[11px]">Total Live Rows</span>
            <strong className="text-emerald-600 dark:text-emerald-400 text-sm font-black">
              {catalog.totalRows.toLocaleString()} Rows
            </strong>
          </div>
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800">
            <span className="text-slate-500 block text-[11px]">Allocated Storage</span>
            <strong className="text-slate-900 dark:text-white text-sm font-black">
              {(catalog.totalKb / 1024).toFixed(2)} MB
            </strong>
          </div>
        </div>
      )}

      {catalogError && (
        <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{catalogError}</span>
        </div>
      )}

      {exportFeedback && (
        <div
          className={`p-3 rounded-xl border text-xs font-semibold flex items-center gap-2 ${
            exportFeedback.type === "success"
              ? "bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300"
              : "bg-rose-50 dark:bg-rose-950/50 border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-300"
          }`}
        >
          {exportFeedback.type === "success" ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0" />
          )}
          <span>{exportFeedback.text}</span>
        </div>
      )}

      {/* Format Selection */}
      <div className="space-y-2.5">
        <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-300">
          1. Select Export Format
        </label>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
          {formatOptions.map((opt) => {
            const Icon = opt.icon;
            const active = format === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setFormat(opt.id)}
                className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between ${
                  active
                    ? "bg-indigo-50/90 dark:bg-indigo-950/50 border-indigo-600 dark:border-indigo-500 ring-1 ring-indigo-600/30"
                    : "bg-gray-50/60 dark:bg-slate-800/40 border-gray-200 dark:border-slate-800 hover:border-gray-300"
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <Icon
                    className={`w-4 h-4 ${
                      active ? "text-indigo-600 dark:text-indigo-400" : "text-gray-500"
                    }`}
                  />
                  <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-700 text-gray-700 dark:text-gray-300">
                    {opt.ext}
                  </span>
                </div>
                <div>
                  <div className="text-xs font-bold text-gray-900 dark:text-white">
                    {opt.label}
                  </div>
                  <div className="text-[10px] text-gray-500 dark:text-gray-400 mt-0.5 leading-snug">
                    {opt.desc}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Security & Scope Controls */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-center bg-slate-50 dark:bg-slate-800/40 p-4 rounded-xl border border-slate-200 dark:border-slate-800">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-300 mr-2">
            2. Scope:
          </span>
          <button
            type="button"
            onClick={() => setScopeMode("ALL")}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
              scopeMode === "ALL"
                ? "bg-indigo-600 text-white"
                : "bg-white dark:bg-slate-900 text-gray-700 dark:text-gray-300 border border-gray-200 dark:border-slate-700"
            }`}
          >
            Full Database ({catalog?.totalTables || 0} Tables)
          </button>
          <button
            type="button"
            onClick={() => setScopeMode("SELECT")}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
              scopeMode === "SELECT"
                ? "bg-indigo-600 text-white"
                : "bg-white dark:bg-slate-900 text-gray-700 dark:text-gray-300 border border-gray-200 dark:border-slate-700"
            }`}
          >
            Custom Table Selection ({selectedTables.size})
          </button>
        </div>

        <label className="flex items-center justify-between lg:justify-end gap-2.5 text-xs cursor-pointer">
          <span className="flex items-center gap-1.5 font-semibold text-gray-700 dark:text-gray-200">
            <Lock className="w-3.5 h-3.5 text-amber-600" />
            Mask sensitive credential hashes (`passwordHash`, API tokens)
          </span>
          <input
            type="checkbox"
            checked={redactSecrets}
            onChange={(e) => setRedactSecrets(e.target.checked)}
            className="w-4 h-4 rounded accent-indigo-600 cursor-pointer"
          />
        </label>
      </div>

      {/* Selective Table Browser (always visible when SELECT mode chosen, or collapsible preview) */}
      {scopeMode === "SELECT" && catalog && (
        <div className="border border-gray-200 dark:border-slate-800 rounded-xl overflow-hidden">
          <div className="p-3 bg-gray-50 dark:bg-slate-800/60 border-b border-gray-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 flex-1 min-w-[200px]">
              <div className="relative flex-1 max-w-xs">
                <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                  value={tableSearch}
                  onChange={(e) => setTableSearch(e.target.value)}
                  placeholder="Filter SQL Server tables..."
                  className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                />
              </div>
              <label className="flex items-center gap-1.5 text-xs text-gray-600 dark:text-gray-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={nonEmptyOnly}
                  onChange={(e) => setNonEmptyOnly(e.target.checked)}
                  className="rounded accent-indigo-600"
                />
                Non-empty only
              </label>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold">
              <button
                type="button"
                onClick={selectNonEmptyTables}
                className="px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 cursor-pointer"
              >
                Select Non-Empty
              </button>
              <button
                type="button"
                onClick={selectFilteredTables}
                className="px-2.5 py-1 rounded-lg bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800 cursor-pointer"
              >
                Select Shown ({filteredTables.length})
              </button>
              <button
                type="button"
                onClick={clearSelection}
                className="px-2.5 py-1 rounded-lg bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-gray-300 border border-gray-200 dark:border-slate-700 cursor-pointer"
              >
                Clear
              </button>
            </div>
          </div>

          <div className="max-h-72 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 divide-y sm:divide-y-0 gap-px bg-gray-100 dark:bg-slate-800">
            {filteredTables.map((t) => {
              const checked = selectedTables.has(t.tableName);
              return (
                <button
                  key={t.tableName}
                  type="button"
                  onClick={() => toggleTable(t.tableName)}
                  className={`p-2.5 text-left flex items-center justify-between gap-2 bg-white dark:bg-slate-900 hover:bg-indigo-50/40 dark:hover:bg-indigo-950/20 cursor-pointer ${
                    checked ? "bg-indigo-50/70 dark:bg-indigo-950/30" : ""
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    {checked ? (
                      <CheckSquare className="w-4 h-4 text-indigo-600 shrink-0" />
                    ) : (
                      <Square className="w-4 h-4 text-gray-400 shrink-0" />
                    )}
                    <span className="font-mono text-xs text-gray-900 dark:text-white truncate">
                      {t.tableName}
                    </span>
                  </div>
                  <span className="text-[10px] font-mono text-gray-500 shrink-0">
                    {t.totalRows} rows
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Governance & Audit Attribution Note */}
      <div className="flex items-center justify-between text-[11px] text-gray-500 dark:text-gray-400 pt-1">
        <span className="flex items-center gap-1.5">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
          Protected by System Administrator RBAC &bull; Every export writes an immutable <code className="font-mono">DATABASE_EXPORT</code> entry to AuditLog.
        </span>
        <span className="font-mono hidden sm:inline">
          <Database className="w-3 h-3 inline mr-1" />
          Engine: {catalog?.engineLabel || "SQL Server"}
        </span>
      </div>
    </div>
  );
}

"use client";

import React, { useState, useTransition, useMemo } from "react";
import { useRouter } from "next/navigation";
import ExcelJS from "exceljs";
import {
  FileSpreadsheet,
  Upload,
  Download,
  X,
  CheckCircle2,
  AlertTriangle,
  HardHat,
} from "lucide-react";
import { SearchableSelect } from "@/components/common/SearchableSelect";
import { parseExcelOrCsvRows } from "@/lib/excelImportUtils";
import { importDailyWorkersFromExcel } from "../workerActions";
import type { DailyWorkerExcelImportRow } from "../workerTypes";

interface ParsedWorkerPreview {
  row: DailyWorkerExcelImportRow;
  valid: boolean;
  issue?: string;
}

export function ImportDailyWorkersExcelModal() {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [duplicateMode, setDuplicateMode] = useState<"SKIP" | "UPDATE">("SKIP");
  const [fileName, setFileName] = useState("");
  const [previews, setPreviews] = useState<ParsedWorkerPreview[]>([]);
  const [parseError, setParseError] = useState<string | null>(null);
  const [result, setResult] = useState<{
    success: boolean;
    message: string;
    errors: string[];
  } | null>(null);

  const validCount = useMemo(
    () => previews.filter((p) => p.valid).length,
    [previews]
  );

  const handleDownloadTemplate = async () => {
    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet("Daily Workers Template");
    ws.columns = [
      { header: "Worker Code", key: "workerCode", width: 14 },
      { header: "Full Name*", key: "fullName", width: 24 },
      { header: "Amharic Name", key: "fullNameAmharic", width: 22 },
      { header: "Phone", key: "phone", width: 16 },
      { header: "National ID", key: "nationalId", width: 16 },
      { header: "Trade*", key: "trade", width: 26 },
      { header: "Skill Level (SKILLED/SEMI_SKILLED/UNSKILLED)", key: "skillLevel", width: 32 },
      { header: "Department*", key: "department", width: 28 },
      { header: "Location*", key: "location", width: 30 },
      { header: "Project Code", key: "projectCode", width: 15 },
      { header: "Daily Wage Rate (ETB)*", key: "dailyWageRate", width: 20 },
      { header: "OT Hourly Rate (ETB)", key: "overtimeHourlyRate", width: 18 },
      { header: "Hire Date (YYYY-MM-DD)", key: "hireDate", width: 20 },
    ];
    ws.getRow(1).font = { bold: true, color: { argb: "FFFFFFFF" } };
    ws.getRow(1).fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FFD97706" },
    };

    ws.addRow({
      workerCode: "DW-2001",
      fullName: "Yonas Mekonnen Tulu",
      fullNameAmharic: "ዮናስ መኮንን ቱሉ",
      phone: "0911-334455",
      nationalId: "ETH-AA-112233",
      trade: "Mason (ግንበኛ)",
      skillLevel: "SKILLED",
      department: "Finishing & Masonry Works",
      location: "Bishoftu Ethiopian Airlines 340 Villa Site",
      projectCode: "0096",
      dailyWageRate: 650,
      overtimeHourlyRate: 110,
      hireDate: "2026-12-18",
    });

    const buf = await wb.xlsx.writeBuffer();
    const blob = new Blob([buf], {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "TNT_Daily_Labor_Workers_Template.xlsx";
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setParseError(null);
    setResult(null);
    setFileName(file.name);

    try {
      const rawRows = await parseExcelOrCsvRows(file);
      const parsed: ParsedWorkerPreview[] = rawRows.map(({ rowNumber, data }) => {
        const pick = (...keys: string[]) => {
          for (const k of keys) {
            if (data[k] !== undefined && data[k] !== "") return data[k];
          }
          return "";
        };

        const fullName = pick("full_name", "fullname", "worker_name", "name");
        const rateStr = pick("daily_wage_rate_etb", "daily_wage_rate", "daily_rate", "wage_rate").replace(/,/g, "");
        const dailyWageRate = parseFloat(rateStr);
        const otStr = pick("ot_hourly_rate_etb", "overtime_hourly_rate", "ot_rate").replace(/,/g, "");
        const overtimeHourlyRate = otStr ? parseFloat(otStr) : 0;

        const row: DailyWorkerExcelImportRow = {
          rowNumber,
          workerCode: pick("worker_code", "code", "id") || undefined,
          fullName,
          fullNameAmharic: pick("amharic_name", "full_name_amharic") || null,
          phone: pick("phone", "phone_number", "mobile") || null,
          nationalId: pick("national_id", "id_no") || null,
          trade: pick("trade", "role", "occupation") || "Daily Laborer (የቀን ሠራተኛ)",
          skillLevel: pick("skill_level_skilled_semi_skilled_unskilled", "skill_level", "skill") || "UNSKILLED",
          department: pick("department", "dept") || "Site Operations",
          location: pick("location", "site") || "Addis Ababa Head Office",
          projectCodeOrName: pick("project_code", "project", "project_name") || null,
          dailyWageRate: Number.isFinite(dailyWageRate) ? dailyWageRate : 0,
          overtimeHourlyRate: Number.isFinite(overtimeHourlyRate) ? overtimeHourlyRate : 0,
          hireDate: pick("hire_date_yyyy_mm_dd", "hire_date") || null,
        };

        if (!fullName) {
          return { row, valid: false, issue: "Missing Full Name" };
        }
        if (!Number.isFinite(dailyWageRate) || dailyWageRate < 0) {
          return { row, valid: false, issue: "Invalid Daily Wage Rate" };
        }
        return { row, valid: true };
      });
      setPreviews(parsed);
    } catch (err: any) {
      setParseError(err?.message || "Could not parse Excel/CSV file.");
      setPreviews([]);
    }
  };

  const handleImport = () => {
    const validRows = previews.filter((p) => p.valid).map((p) => p.row);
    if (!validRows.length) return;
    startTransition(async () => {
      const res = await importDailyWorkersFromExcel({ rows: validRows, duplicateMode });
      setResult({ success: res.success, message: res.message, errors: res.errors || [] });
      if (res.importedCount + res.updatedCount > 0) {
        router.refresh();
      }
    });
  };

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setIsOpen(true);
          setResult(null);
          setParseError(null);
        }}
        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs cursor-pointer"
      >
        <FileSpreadsheet className="w-4 h-4" />
        Import Daily Workers Excel
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-3xl w-full p-6 shadow-2xl border border-gray-200 dark:border-slate-800 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <HardHat className="w-5 h-5 text-amber-600" />
                <div>
                  <h3 className="text-base font-bold text-gray-900 dark:text-white">
                    Import Daily Manpower Workers via Excel
                  </h3>
                  <p className="text-xs text-gray-500">
                    Upload `.xlsx` or `.csv` daily worker rosters with trade, site location, department, project, and daily wage rates.
                  </p>
                </div>
              </div>
              <button type="button" onClick={() => setIsOpen(false)} className="text-gray-400 hover:text-gray-600 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-gray-50 dark:bg-slate-800/50 p-3.5 rounded-xl border border-gray-200 dark:border-slate-800">
              <div>
                <label className="block text-[10px] font-bold uppercase text-gray-500 mb-1">
                  Duplicate Worker Code Rule
                </label>
                <SearchableSelect
                  size="sm"
                  clearable={false}
                  value={duplicateMode}
                  onChange={(v) => setDuplicateMode((v as "SKIP" | "UPDATE") || "SKIP")}
                  options={[
                    { value: "SKIP", label: "Skip Existing Worker Codes" },
                    { value: "UPDATE", label: "Update Matching Worker Codes" },
                  ]}
                />
              </div>
              <div className="flex items-end">
                <button
                  type="button"
                  onClick={handleDownloadTemplate}
                  className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold bg-white dark:bg-slate-900 border border-amber-300 text-amber-700 hover:bg-amber-50 cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  Download Sample .xlsx Template
                </button>
              </div>
            </div>

            <label className="flex flex-col items-center justify-center gap-2 border-2 border-dashed border-gray-300 dark:border-slate-700 rounded-2xl p-5 text-center hover:border-emerald-500 cursor-pointer">
              <Upload className="w-6 h-6 text-emerald-600" />
              <div className="text-xs font-bold">
                {fileName ? `Loaded: ${fileName}` : "Click to upload Excel (.xlsx) or CSV (.csv)"}
              </div>
              <input
                type="file"
                accept=".xlsx,.csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/csv"
                onChange={handleFileChange}
                className="hidden"
              />
            </label>

            {parseError && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{parseError}</span>
              </div>
            )}

            {result && (
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{result.message}</span>
              </div>
            )}

            {previews.length > 0 && (
              <div className="max-h-56 overflow-auto border border-gray-200 dark:border-slate-800 rounded-xl">
                <table className="w-full text-[11px] text-left">
                  <thead className="bg-gray-50 dark:bg-slate-800 text-[10px] font-bold uppercase text-gray-500 sticky top-0">
                    <tr>
                      <th className="py-2 px-3">Row</th>
                      <th className="py-2 px-3">Worker Name</th>
                      <th className="py-2 px-3">Trade</th>
                      <th className="py-2 px-3">Location / Dept</th>
                      <th className="py-2 px-3 text-right">Daily Rate</th>
                      <th className="py-2 px-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                    {previews.slice(0, 50).map(({ row, valid, issue }) => (
                      <tr key={row.rowNumber}>
                        <td className="py-1.5 px-3 font-mono">{row.rowNumber}</td>
                        <td className="py-1.5 px-3 font-semibold">{row.fullName}</td>
                        <td className="py-1.5 px-3">{row.trade}</td>
                        <td className="py-1.5 px-3">{row.location} • {row.department}</td>
                        <td className="py-1.5 px-3 text-right font-mono">{row.dailyWageRate} ETB</td>
                        <td className="py-1.5 px-3">
                          {valid ? (
                            <span className="text-emerald-600 font-bold">Ready</span>
                          ) : (
                            <span className="text-rose-600 font-bold">{issue}</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <div className="flex justify-end gap-2 pt-3 border-t border-gray-100 dark:border-slate-800">
              <button type="button" onClick={() => setIsOpen(false)} className="px-4 py-2 rounded-lg text-xs font-semibold text-gray-600 hover:bg-gray-100 cursor-pointer">
                Close
              </button>
              <button
                type="button"
                disabled={isPending || validCount === 0}
                onClick={handleImport}
                className="px-5 py-2 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer disabled:opacity-50"
              >
                {isPending ? "Importing..." : `Import ${validCount} Worker(s)`}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

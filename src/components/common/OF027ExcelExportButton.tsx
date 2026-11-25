"use client";

import React, { useState } from "react";
import { FileSpreadsheet, Download } from "lucide-react";
import {
  buildCannibalizationReportExcelXml,
  downloadStyledExcelFile,
  CompanySettingInfo,
} from "@/lib/styledExcelExport";

export interface OF027ExcelExportButtonProps {
  records: any[];
  companySettings: CompanySettingInfo;
  className?: string;
}

export function OF027ExcelExportButton({
  records,
  companySettings,
  className = "",
}: OF027ExcelExportButtonProps) {
  const [isExporting, setIsExporting] = useState(false);

  const handleExport = () => {
    if (!records || records.length === 0) {
      alert("No cannibalization vouchers available to export.");
      return;
    }

    try {
      setIsExporting(true);
      const xml = buildCannibalizationReportExcelXml(records, companySettings);
      const filename = `OF_AGA_EAMD_027_Cannibalization_Voucher_${records[0]?.requestNo?.replace(/\//g, "-") || "Report"}.xls`;
      downloadStyledExcelFile(xml, filename);
    } catch (err) {
      console.error("Failed to export styled Excel file:", err);
      alert("Error generating designed Excel file. Please try again.");
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <button
      type="button"
      onClick={handleExport}
      disabled={isExporting}
      className={`inline-flex items-center gap-1.5 px-3.5 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg text-xs font-semibold shadow-xs transition-colors cursor-pointer print:hidden ${className}`}
      title="Export official OF/AGA/EAMD/027 voucher with ISO corporate design and print layout"
    >
      <FileSpreadsheet className="w-4 h-4" />
      <span>{isExporting ? "Generating Excel..." : "Export Designed Excel (OF-027)"}</span>
    </button>
  );
}

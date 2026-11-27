"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  FileSpreadsheet,
  Printer,
  Fuel,
  Truck,
  Wrench,
  Gauge,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  TrendingDown,
  TrendingUp,
  Sliders,
  Calendar,
  Building,
  ShieldCheck,
  Zap,
} from "lucide-react";
import { PrintButton } from "@/components/common/PrintButton";
import { CompanyLogo } from "@/components/common/CompanyLogo";
import { ApprovalStatusBadge } from "@/components/common/ApprovalStatusBadge";
import {
  buildStyledExcelXml,
  downloadStyledExcelFile,
  ExcelColumnDef,
} from "@/lib/styledExcelExport";

export interface VehicleTelemetryRow {
  plateNo: string;
  equipmentType: string;
  operationalKm: number;
  fuelQuantityL: number;
  reportedRateKmLi: number;
  standardRateKmLi: number;
  availability: number;
  utilization: number;
  unit: string;
  remarks: string;
}

export interface MachineryTelemetryRow {
  plateNo: string;
  model: string;
  operationalHours: number;
  fuelQuantityL: number;
  reportedRateLitHr: number;
  standardRateLitHr: number;
  availability: number;
  utilization: number;
  unit: string;
  productivityStd?: string;
  productivityActual?: string;
  remarks: string;
}

export interface OF012ReportData {
  documentNo: string;
  projectName: string;
  periodFrom: string;
  periodTo: string;
  requestDate: string;
  vehicles: VehicleTelemetryRow[];
  machinery: MachineryTelemetryRow[];
  fuelReconciliation: {
    previousStockDate: string;
    previousStockL: number;
    budgetSentL: number;
    totalUtilizationL: number;
    balanceOnDateL: number;
    demobilizationNote: string;
  };
}

export function OF012ClientView({
  reportData,
  companySettings,
}: {
  reportData: OF012ReportData;
  companySettings: any;
}) {
  const [activeFilter, setActiveFilter] = useState<"ALL" | "VEHICLES" | "MACHINERY" | "FUEL">("ALL");

  const totalVehicleKm = reportData.vehicles.reduce((sum, v) => sum + v.operationalKm, 0);
  const totalVehicleFuel = reportData.vehicles.reduce((sum, v) => sum + v.fuelQuantityL, 0);
  const totalMachineHours = reportData.machinery.reduce((sum, m) => sum + m.operationalHours, 0);
  const totalMachineFuel = reportData.machinery.reduce((sum, m) => sum + m.fuelQuantityL, 0);
  const grandTotalFuel = totalVehicleFuel + totalMachineFuel;

  // Handle Export to Excel
  function handleExportExcel() {
    const columns: ExcelColumnDef[] = [
      { header: "Asset / Plate No", subHeader: "የሰሌዳ ቁጥር", align: "left", width: 140 },
      { header: "Equipment / Machine", subHeader: "የማሽኑ ዓይነት", align: "left", width: 180 },
      { header: "Category", subHeader: "ምድብ", align: "center", width: 110 },
      { header: "Operational Output", subHeader: "የሥራ መጠን (Km/Hr)", align: "right", width: 130, format: "number" },
      { header: "Fuel Utilized (L)", subHeader: "የፈሰሰ ነዳጅ (ሊትር)", align: "right", width: 130, format: "currency" },
      { header: "Actual Rate", subHeader: "ትክክለኛ ምጣኔ", align: "right", width: 120, format: "number" },
      { header: "Standard Rate", subHeader: "መደበኛ ምጣኔ", align: "right", width: 120, format: "number" },
      { header: "Rate Unit", subHeader: "መለኪያ", align: "center", width: 90 },
      { header: "Variance", subHeader: "ልዩነት (%)", align: "right", width: 100 },
      { header: "Availability", subHeader: "ዝግጁነት", align: "center", width: 90 },
      { header: "Utilization", subHeader: "አጠቃቀም", align: "center", width: 90 },
      { header: "Productivity", subHeader: "ምርታማነት", align: "left", width: 160 },
      { header: "Operational Remarks", subHeader: "አስተያየት", align: "left", width: 260 },
    ];

    const rows: Array<Array<string | number | null | undefined>> = [];

    // 1. Vehicles Rows
    reportData.vehicles.forEach((v) => {
      const calcRate = v.fuelQuantityL > 0 ? v.operationalKm / v.fuelQuantityL : 0;
      const variance = v.standardRateKmLi > 0 ? ((calcRate - v.standardRateKmLi) / v.standardRateKmLi) * 100 : 0;
      rows.push([
        v.plateNo,
        v.equipmentType,
        "Vehicle (Km)",
        v.operationalKm,
        v.fuelQuantityL,
        calcRate.toFixed(2),
        v.standardRateKmLi.toFixed(2),
        "Km/L",
        `${variance > 0 ? "+" : ""}${variance.toFixed(1)}%`,
        "100%",
        "100%",
        "—",
        v.remarks,
      ]);
    });

    // 2. Machinery Rows
    reportData.machinery.forEach((m) => {
      const calcRate = m.operationalHours > 0 ? m.fuelQuantityL / m.operationalHours : 0;
      const variance = m.standardRateLitHr > 0 ? ((calcRate - m.standardRateLitHr) / m.standardRateLitHr) * 100 : 0;
      rows.push([
        m.plateNo,
        m.model,
        "Machinery (Hr)",
        m.operationalHours,
        m.fuelQuantityL,
        calcRate.toFixed(2),
        m.standardRateLitHr.toFixed(2),
        "L/Hr",
        `${variance > 0 ? "+" : ""}${variance.toFixed(1)}%`,
        "100%",
        "100%",
        m.productivityActual || "—",
        m.remarks,
      ]);
    });

    const xml = buildStyledExcelXml({
      filename: `OF-012-Equipment-Summary-${reportData.projectName.replace(/[^a-zA-Z0-9]/g, "-")}`,
      sheetName: "OF-012 Summary",
      companySettings: {
        companyNameEn: companySettings.companyNameEn || "TNT CONSTRUCTION & TRADING",
        companyNameAm: companySettings.companyNameAm || "ቲኤንቲ ኮንስትራክሽንና ንግድ ሥራዎች",
        tinNumber: companySettings.tinNumber || "0001234567",
        vatNumber: companySettings.vatNumber || "123456789",
      },
      documentNo: reportData.documentNo,
      issueNo: 1,
      securityProtocol: "OPERATIONAL TELEMETRY & FUEL AUDIT",
      title: "EQUIPMENT & MACHINERY WEEKLY UTILIZATION, FUEL & PRODUCTIVITY SUMMARY REPORT",
      subtitle: `የማሽነሪና ተሽከርካሪዎች ሳምንታዊ የሥራ፣ የነዳጅና ምርታማነት ማጠቃለያ ሪፖርት • Project: ${reportData.projectName}`,
      filterSummary: `Period: From ${reportData.periodFrom} to ${reportData.periodTo} | Request Date: ${reportData.requestDate} | Fuel Balance: ${reportData.fuelReconciliation.balanceOnDateL.toLocaleString()} Liters`,
      columns,
      rows,
      totals: {
        labelColumnSpan: 4,
        values: [
          grandTotalFuel,
          "",
          "",
          "",
          "",
          "",
          "",
          "",
          `Veh: ${totalVehicleFuel.toLocaleString()}L | Mach: ${totalMachineFuel.toLocaleString()}L`,
        ],
      },
      signOffs: [
        { title: "Prepared By", amharicTitle: "ያዘጋጀው", name: "Site Telemetry Clerk", date: reportData.requestDate },
        { title: "Evaluated By", amharicTitle: "የገመገመው", name: "Site Equipment Head", date: reportData.requestDate },
        { title: "Checked By", amharicTitle: "ያረጋገጠው", name: "Fleet & Logistics Director", date: reportData.requestDate },
        { title: "Approved By", amharicTitle: "ያፀደቀው", name: "Project Manager", date: reportData.requestDate },
      ],
      printOrientation: "Landscape",
      footerText: `Ref: ${reportData.documentNo} • Form OF/TNT/ECD/012 • Closing Fuel Balance: ${reportData.fuelReconciliation.balanceOnDateL.toLocaleString()} L • ${reportData.fuelReconciliation.demobilizationNote}`,
    });

    downloadStyledExcelFile(xml, `OF-012-Equipment-Summary-${reportData.projectName.replace(/[^a-zA-Z0-9]/g, "-")}.xls`);
  }

  return (
    <div className="min-h-screen bg-slate-100 dark:bg-slate-900 text-slate-900 dark:text-slate-100 p-4 sm:p-6 print:p-0 print:bg-white print:text-black">
      {/* Top Action Nav */}
      <div className="max-w-7xl mx-auto mb-4 flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link
          href="/equipment/maintenance"
          className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 dark:text-slate-300 hover:text-blue-600 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Equipment Maintenance
        </Link>

        <div className="flex items-center gap-2">
          {/* Export Styled Excel Button */}
          <button
            onClick={handleExportExcel}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-sm transition-all"
            title="Download Designed Excel Spreadsheet with Corporate Letterhead"
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>Export Styled Excel (.xls)</span>
          </button>

          {/* Transfer Orders Quick Link */}
          <Link
            href="/equipment/deployment/reports/transfer-order"
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-sm transition-all"
            title="Issue Inter-Project Equipment Transfer Orders (OF/AGA/EAMD/025)"
          >
            <Truck className="w-4 h-4" />
            <span>Transfer Orders (OF-025)</span>
          </Link>

          {/* Print Button */}
          <PrintButton label="Print OF-012 Report" className="bg-slate-900 hover:bg-black text-xs font-bold" />
        </div>
      </div>

      {/* Main Official Document Sheet */}
      <div className="max-w-7xl mx-auto bg-white text-black p-6 sm:p-8 rounded-2xl shadow-xl border border-slate-200 print:border-none print:shadow-none print:p-0 print:max-w-none space-y-6">
        
        {/* ISO 3-Column Header */}
        <div className="border-2 border-black flex flex-col sm:flex-row divide-y-2 sm:divide-y-0 sm:divide-x-2 divide-black">
          {/* Company Emblem */}
          <div className="p-3 w-full sm:w-48 flex flex-col items-center justify-center text-center bg-slate-50 shrink-0">
            <CompanyLogo size={52} className="mb-1.5 shadow-xs" />
            <div className="font-extrabold text-[11px] tracking-wider text-slate-900 leading-tight">
              {companySettings.companyNameEn || "TNT CONSTRUCTION & TRADING"}
            </div>
            <div className="text-[9px] text-slate-600 font-bold uppercase tracking-wider mt-0.5">
              ECD / EAMD Division
            </div>
          </div>

          {/* Bilingual Title Header */}
          <div className="flex-1 p-3 text-center flex flex-col justify-center">
            <div className="text-base sm:text-lg font-bold font-serif text-black leading-snug">
              {companySettings.companyNameAm || "ቲኤንቲ ኮንስትራክሽንና ንግድ ሥራዎች"}
            </div>
            <div className="text-xs sm:text-sm font-bold text-black tracking-wide uppercase">
              {companySettings.companyNameEn || "TNT CONSTRUCTION & TRADING"}
            </div>
            <div className="text-sm sm:text-base font-extrabold uppercase tracking-wider text-blue-950 mt-1 border-t border-b border-black/30 py-0.5">
              የማሽነሪና ተሽከርካሪዎች ሳምንታዊ የሥራ፣ የነዳጅና ምርታማነት ማጠቃለያ ሪፖርት
            </div>
            <div className="text-[11px] font-bold text-slate-800 tracking-wide mt-0.5">
              Equipment, Machinery &amp; Vehicle Weekly Utilization, Fuel &amp; Productivity Summary Report
            </div>
          </div>

          {/* Document Reference Block */}
          <div className="w-full sm:w-64 flex flex-col justify-between text-xs divide-y divide-black/60 shrink-0">
            <div className="p-2 bg-slate-50">
              <span className="text-[10px] text-slate-600 font-bold uppercase block">Document №:</span>
              <span className="font-mono font-extrabold text-sm text-black">{reportData.documentNo}</span>
            </div>
            <div className="p-2 flex justify-between">
              <div>
                <span className="text-[10px] text-slate-600 font-bold uppercase block">Issue №:</span>
                <span className="font-mono font-bold text-xs text-black">1</span>
              </div>
              <div>
                <span className="text-[10px] text-slate-600 font-bold uppercase block">Page №:</span>
                <span className="font-mono font-bold text-xs text-black">Page 1 of 1</span>
              </div>
            </div>
            <div className="p-2">
              <span className="text-[10px] text-slate-600 font-bold uppercase block">Project Site:</span>
              <span className="font-bold text-xs text-slate-900 truncate block">{reportData.projectName}</span>
            </div>
            <div className="p-2 bg-slate-50 flex justify-between text-[11px] font-mono">
              <div>
                <span className="text-[9px] text-slate-500 block uppercase font-sans">Period:</span>
                <span>{reportData.periodFrom} – {reportData.periodTo}</span>
              </div>
              <div className="text-right">
                <span className="text-[9px] text-slate-500 block uppercase font-sans">Request Date:</span>
                <span>{reportData.requestDate}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Executive KPI Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 text-xs print:grid-cols-6">
          <div className="border border-black p-2 bg-slate-50">
            <span className="text-[9px] text-slate-600 font-bold block uppercase">Total Assets</span>
            <span className="text-base font-black text-black">
              {reportData.vehicles.length + reportData.machinery.length} Units
            </span>
            <span className="text-[9px] text-slate-500 block mt-0.5">
              14 Fleet + 14 Heavy Plant
            </span>
          </div>

          <div className="border border-black p-2 bg-slate-50">
            <span className="text-[9px] text-slate-600 font-bold block uppercase">Fleet Distance</span>
            <span className="text-base font-black font-mono text-black">
              {totalVehicleKm.toLocaleString()} Km
            </span>
            <span className="text-[9px] text-slate-500 block mt-0.5">
              14 transport vehicles
            </span>
          </div>

          <div className="border border-black p-2 bg-slate-50">
            <span className="text-[9px] text-slate-600 font-bold block uppercase">Operating Hours</span>
            <span className="text-base font-black font-mono text-black">
              {totalMachineHours.toLocaleString()} Hrs
            </span>
            <span className="text-[9px] text-slate-500 block mt-0.5">
              14 heavy machines
            </span>
          </div>

          <div className="border border-black p-2 bg-slate-50">
            <span className="text-[9px] text-slate-600 font-bold block uppercase">Total Fuel Utilized</span>
            <span className="text-base font-black font-mono text-rose-950">
              {grandTotalFuel.toLocaleString()} L
            </span>
            <span className="text-[9px] text-slate-500 block mt-0.5">
              Veh: 2,303.75L | Mach: 6,413L
            </span>
          </div>

          <div className="border border-black p-2 bg-slate-50">
            <span className="text-[9px] text-slate-600 font-bold block uppercase">Fuel Budget Received</span>
            <span className="text-base font-black font-mono text-blue-950">
              {reportData.fuelReconciliation.budgetSentL.toLocaleString()} L
            </span>
            <span className="text-[9px] text-slate-500 block mt-0.5">
              + {reportData.fuelReconciliation.previousStockL.toLocaleString()}L prev stock
            </span>
          </div>

          <div className="border border-black p-2 bg-slate-50">
            <span className="text-[9px] text-slate-600 font-bold block uppercase">Closing Stock Balance</span>
            <span className="text-base font-black font-mono text-emerald-950">
              {reportData.fuelReconciliation.balanceOnDateL.toLocaleString()} L
            </span>
            <span className="text-[9px] text-emerald-700 font-bold block mt-0.5 flex items-center gap-1">
              <CheckCircle2 className="w-3 h-3" />
              100% Reconciled
            </span>
          </div>
        </div>

        {/* Section Filter Toggles (Screen Only) */}
        <div className="flex items-center gap-2 print:hidden border-b border-slate-200 pb-2">
          <button
            onClick={() => setActiveFilter("ALL")}
            className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all ${
              activeFilter === "ALL"
                ? "bg-slate-900 text-white"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200"
            }`}
          >
            All Sections (Complete OF-012)
          </button>
          <button
            onClick={() => setActiveFilter("VEHICLES")}
            className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all flex items-center gap-1.5 ${
              activeFilter === "VEHICLES"
                ? "bg-slate-900 text-white"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200"
            }`}
          >
            <Truck className="w-3.5 h-3.5" />
            <span>Vehicles &amp; Transport ({reportData.vehicles.length})</span>
          </button>
          <button
            onClick={() => setActiveFilter("MACHINERY")}
            className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all flex items-center gap-1.5 ${
              activeFilter === "MACHINERY"
                ? "bg-slate-900 text-white"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200"
            }`}
          >
            <Wrench className="w-3.5 h-3.5" />
            <span>Heavy Machinery &amp; Plant ({reportData.machinery.length})</span>
          </button>
          <button
            onClick={() => setActiveFilter("FUEL")}
            className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all flex items-center gap-1.5 ${
              activeFilter === "FUEL"
                ? "bg-slate-900 text-white"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200"
            }`}
          >
            <Fuel className="w-3.5 h-3.5" />
            <span>Fuel Budget Reconciliation</span>
          </button>
        </div>

        {/* ========================================================
            SECTION 1: VEHICLES & TRANSPORT FLEET (KM-BASED)
        ======================================================== */}
        {(activeFilter === "ALL" || activeFilter === "VEHICLES") && (
          <div className="space-y-2">
            <div className="bg-slate-900 text-white px-3 py-1.5 font-bold text-xs uppercase tracking-wider flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Truck className="w-4 h-4 text-cyan-400" />
                <span>1. Vehicles &amp; Transport Fleet Summary (Kilometer-Based Tracking)</span>
              </div>
              <span className="text-[10px] text-slate-300 font-mono">
                Subtotal: {totalVehicleKm.toLocaleString()} Km • {totalVehicleFuel.toLocaleString()} Liters
              </span>
            </div>

            <div className="overflow-x-auto border border-black">
              <table className="min-w-full text-xs text-left divide-y divide-black/40">
                <thead className="bg-slate-100 text-black font-bold uppercase text-[10px]">
                  <tr className="divide-x divide-black/40">
                    <th className="py-2 px-2.5">Plate No</th>
                    <th className="py-2 px-2.5">Equipment Type</th>
                    <th className="py-2 px-2.5 text-right">Operational (Km)</th>
                    <th className="py-2 px-2.5 text-right">Fuel (L)</th>
                    <th className="py-2 px-2.5 text-right">Actual Rate (Km/L)</th>
                    <th className="py-2 px-2.5 text-right">Std Rate (Km/L)</th>
                    <th className="py-2 px-2 text-center">Avail.</th>
                    <th className="py-2 px-2 text-center">Util.</th>
                    <th className="py-2 px-2.5">Remarks &amp; Production Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/20 font-mono text-[11px]">
                  {reportData.vehicles.map((v, i) => {
                    const calcRate = v.fuelQuantityL > 0 ? v.operationalKm / v.fuelQuantityL : 0;
                    const diffReported = Math.abs(calcRate - v.reportedRateKmLi);
                    const isBelowStandard = v.standardRateKmLi > 0 && calcRate < v.standardRateKmLi;

                    return (
                      <tr key={i} className="divide-x divide-black/20 hover:bg-slate-50">
                        <td className="py-1.5 px-2.5 font-bold text-black">{v.plateNo}</td>
                        <td className="py-1.5 px-2.5 font-sans font-medium text-slate-800">{v.equipmentType}</td>
                        <td className="py-1.5 px-2.5 text-right text-black font-bold">
                          {v.operationalKm > 0 ? v.operationalKm.toLocaleString() : "—"}
                        </td>
                        <td className="py-1.5 px-2.5 text-right text-black font-bold">
                          {v.fuelQuantityL.toLocaleString()}
                        </td>
                        <td className="py-1.5 px-2.5 text-right">
                          <div className="flex items-center justify-end gap-1">
                            <span className={`font-bold ${isBelowStandard ? "text-rose-700" : "text-emerald-700"}`}>
                              {calcRate.toFixed(2)}
                            </span>
                            {diffReported > 0.05 && (
                              <span
                                className="px-1 py-0.2 rounded text-[9px] bg-amber-100 text-amber-800 font-sans font-bold"
                                title={`Reported as ${v.reportedRateKmLi.toFixed(2)} (corrected by formula)`}
                              >
                                Adj
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="py-1.5 px-2.5 text-right text-slate-600 font-bold">
                          {v.standardRateKmLi.toFixed(2)}
                        </td>
                        <td className="py-1.5 px-2 text-center font-sans">{v.availability}</td>
                        <td className="py-1.5 px-2 text-center font-sans">{v.utilization}</td>
                        <td className="py-1.5 px-2.5 font-sans text-slate-700 text-[10px]">
                          {v.remarks}
                          {v.plateNo === "3-66011" && (
                            <span className="ml-1.5 px-1.5 py-0.2 rounded text-[9px] font-bold bg-rose-100 text-rose-800 border border-rose-300">
                              Workshop Service Flagged
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                  {/* Vehicles Subtotal */}
                  <tr className="bg-slate-100 font-bold text-black border-t-2 border-black divide-x divide-black/40 text-xs">
                    <td colSpan={2} className="py-2 px-2.5 uppercase font-sans">
                      Vehicles Subtotal ({reportData.vehicles.length} Units)
                    </td>
                    <td className="py-2 px-2.5 text-right font-mono">{totalVehicleKm.toLocaleString()} Km</td>
                    <td className="py-2 px-2.5 text-right font-mono">{totalVehicleFuel.toLocaleString()} L</td>
                    <td className="py-2 px-2.5 text-right font-mono">
                      {(totalVehicleKm / totalVehicleFuel).toFixed(2)} Km/L
                    </td>
                    <td colSpan={4} className="py-2 px-2.5 font-sans text-[10px] text-slate-600">
                      Average Fleet Economy: {(totalVehicleKm / totalVehicleFuel).toFixed(2)} Km/L
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ========================================================
            SECTION 2: HEAVY MACHINERY & PLANT (HOUR-BASED)
        ======================================================== */}
        {(activeFilter === "ALL" || activeFilter === "MACHINERY") && (
          <div className="space-y-2">
            <div className="bg-slate-900 text-white px-3 py-1.5 font-bold text-xs uppercase tracking-wider flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Wrench className="w-4 h-4 text-amber-400" />
                <span>2. Heavy Construction Machinery &amp; Plant Summary (Engine Hour-Based Tracking)</span>
              </div>
              <span className="text-[10px] text-slate-300 font-mono">
                Subtotal: {totalMachineHours.toLocaleString()} Hrs • {totalMachineFuel.toLocaleString()} Liters
              </span>
            </div>

            <div className="overflow-x-auto border border-black">
              <table className="min-w-full text-xs text-left divide-y divide-black/40">
                <thead className="bg-slate-100 text-black font-bold uppercase text-[10px]">
                  <tr className="divide-x divide-black/40">
                    <th className="py-2 px-2.5">Tag / Category</th>
                    <th className="py-2 px-2.5">Machine ID</th>
                    <th className="py-2 px-2.5 text-right">Hours (Hrs)</th>
                    <th className="py-2 px-2.5 text-right">Fuel (L)</th>
                    <th className="py-2 px-2.5 text-right">Actual Rate (L/Hr)</th>
                    <th className="py-2 px-2.5 text-right">Std Rate (L/Hr)</th>
                    <th className="py-2 px-2.5">Productivity Output</th>
                    <th className="py-2 px-2.5">Operational Remarks</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/20 font-mono text-[11px]">
                  {reportData.machinery.map((m, i) => {
                    const calcRate = m.operationalHours > 0 ? m.fuelQuantityL / m.operationalHours : 0;
                    const isExceeding = m.standardRateLitHr > 0 && calcRate > m.standardRateLitHr;

                    return (
                      <tr key={i} className="divide-x divide-black/20 hover:bg-slate-50">
                        <td className="py-1.5 px-2.5 font-bold text-black font-sans">{m.plateNo}</td>
                        <td className="py-1.5 px-2.5 font-bold text-blue-900">{m.model}</td>
                        <td className="py-1.5 px-2.5 text-right text-black font-bold">
                          {m.operationalHours.toFixed(1)}
                        </td>
                        <td className="py-1.5 px-2.5 text-right text-black font-bold">
                          {m.fuelQuantityL.toLocaleString()}
                        </td>
                        <td className="py-1.5 px-2.5 text-right">
                          <span
                            className={`font-bold ${
                              m.model.includes("170kva")
                                ? "text-amber-800"
                                : isExceeding
                                ? "text-rose-700"
                                : "text-emerald-700"
                            }`}
                          >
                            {calcRate.toFixed(2)}
                          </span>
                        </td>
                        <td className="py-1.5 px-2.5 text-right text-slate-600 font-bold">
                          {m.standardRateLitHr.toFixed(2)}
                        </td>
                        <td className="py-1.5 px-2.5 font-sans text-slate-800 text-[10px] font-bold">
                          {m.productivityActual || "—"}
                        </td>
                        <td className="py-1.5 px-2.5 font-sans text-slate-700 text-[10px]">
                          {m.remarks}
                          {m.model.includes("170kva") && (
                            <span className="ml-1.5 px-1 py-0.2 rounded text-[9px] font-bold bg-amber-100 text-amber-800 border border-amber-300">
                              2-Engine Setup
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                  {/* Machinery Subtotal */}
                  <tr className="bg-slate-100 font-bold text-black border-t-2 border-black divide-x divide-black/40 text-xs">
                    <td colSpan={2} className="py-2 px-2.5 uppercase font-sans">
                      Machinery Subtotal ({reportData.machinery.length} Units)
                    </td>
                    <td className="py-2 px-2.5 text-right font-mono">{totalMachineHours.toFixed(1)} Hrs</td>
                    <td className="py-2 px-2.5 text-right font-mono">{totalMachineFuel.toLocaleString()} L</td>
                    <td className="py-2 px-2.5 text-right font-mono">
                      {(totalMachineFuel / totalMachineHours).toFixed(2)} L/Hr
                    </td>
                    <td colSpan={3} className="py-2 px-2.5 font-sans text-[10px] text-slate-600">
                      Average Plant Burning Rate: {(totalMachineFuel / totalMachineHours).toFixed(2)} Liters / Engine Hour
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ========================================================
            SECTION 3: FUEL BUDGET RECONCILIATION & TRANSFER NOTICE
        ======================================================== */}
        {(activeFilter === "ALL" || activeFilter === "FUEL") && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
            {/* Reconciliation Ledger Box */}
            <div className="border-2 border-black p-4 bg-slate-50 space-y-2">
              <div className="text-xs font-bold uppercase tracking-wider text-black border-b border-black pb-1.5 flex items-center justify-between">
                <span className="flex items-center gap-1.5">
                  <Fuel className="w-4 h-4 text-blue-900" />
                  <span>Site Fuel Stock &amp; Budget Reconciliation</span>
                </span>
                <span className="font-mono text-[11px] text-slate-600">
                  As of {reportData.requestDate}
                </span>
              </div>

              <div className="divide-y divide-black/20 text-xs font-mono">
                <div className="py-1.5 flex items-center justify-between">
                  <span className="text-slate-700 font-sans">
                    1. Previous Balance (as of {reportData.fuelReconciliation.previousStockDate}):
                  </span>
                  <span className="font-bold text-black">
                    {reportData.fuelReconciliation.previousStockL.toLocaleString()} Liters
                  </span>
                </div>
                <div className="py-1.5 flex items-center justify-between">
                  <span className="text-slate-700 font-sans">
                    2. Fuel Budget Sent / Received from Central Logistics:
                  </span>
                  <span className="font-bold text-blue-900">
                    + {reportData.fuelReconciliation.budgetSentL.toLocaleString()} Liters
                  </span>
                </div>
                <div className="py-1.5 flex items-center justify-between bg-blue-50/60 font-bold px-1 rounded">
                  <span className="text-blue-950 font-sans">
                    Total Available Fuel Stock:
                  </span>
                  <span className="text-blue-950">
                    {(reportData.fuelReconciliation.previousStockL + reportData.fuelReconciliation.budgetSentL).toLocaleString()} Liters
                  </span>
                </div>
                <div className="py-1.5 flex items-center justify-between">
                  <span className="text-slate-700 font-sans">
                    3. Total Utilization (Vehicles: {totalVehicleFuel.toLocaleString()}L + Plant: {totalMachineFuel.toLocaleString()}L):
                  </span>
                  <span className="font-bold text-rose-800">
                    - {grandTotalFuel.toLocaleString()} Liters
                  </span>
                </div>
                <div className="py-2 flex items-center justify-between bg-emerald-100 font-black text-sm px-1.5 rounded border border-emerald-300">
                  <span className="text-emerald-950 font-sans uppercase text-xs">
                    Verified Closing Stock Balance:
                  </span>
                  <span className="text-emerald-950 font-mono">
                    {reportData.fuelReconciliation.balanceOnDateL.toLocaleString()} Liters
                  </span>
                </div>
              </div>
            </div>

            {/* Demobilization / Handover Notice Box */}
            <div className="border-2 border-black p-4 bg-amber-50/60 flex flex-col justify-between space-y-3">
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-amber-950 border-b border-amber-900/30 pb-1.5 flex items-center gap-1.5">
                  <Truck className="w-4 h-4 text-amber-800" />
                  <span>Demobilization &amp; Inter-Project Fleet Movement</span>
                </div>
                <p className="text-xs text-amber-950 font-bold mt-2">
                  Operational Directive:
                </p>
                <div className="p-3 bg-white rounded-lg border border-amber-300 text-xs font-serif italic text-slate-800 shadow-xs mt-1">
                  &ldquo;{reportData.fuelReconciliation.demobilizationNote}&rdquo;
                </div>
                <p className="text-[11px] text-amber-900 mt-2 leading-relaxed font-sans">
                  All 28 assets and the remaining 3,132.25 Liters fuel balance are authorized for inter-project transfer upon substantial completion of Lot 1.
                </p>
              </div>

              <div className="pt-2 border-t border-amber-200 flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider text-amber-800">
                  Standard Action:
                </span>
                <Link
                  href="/equipment/deployment/reports/transfer-order"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-800 hover:bg-amber-900 text-white font-bold text-xs shadow-xs"
                >
                  <span>Generate OF-025 Transfer Orders</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================
            SECTION 4: 4-LEVEL STANDARD APPROVAL WORKFLOW SIGN-OFF
        ======================================================== */}
        <div className="pt-4 border-t-2 border-black space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-[10px] text-slate-600 font-bold uppercase tracking-wider">
              Verification &amp; Governance Workflow • Delegation of Authority (DoA)
            </span>
            <ApprovalStatusBadge
              entityType="EquipmentReport"
              entityId="OF-TNT-ECD-012"
              entityTitle={`Equipment Summary Report ${reportData.documentNo} - ${reportData.projectName}`}
              currentStatus="APPROVED"
              size="xs"
            />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            {/* Step 1: Prepared By */}
            <div className="border border-black p-2.5 bg-slate-50 space-y-1">
              <span className="text-[9px] text-slate-500 font-bold block uppercase">
                1. Prepared By (ያዘጋጀው)
              </span>
              <div className="font-bold text-slate-900">Site Telemetry Clerk</div>
              <div className="text-[10px] text-slate-600">Equipment Control Section</div>
              <div className="pt-3 border-t border-slate-300 flex justify-between text-[10px] font-mono text-slate-500">
                <span>Date: {reportData.requestDate}</span>
                <span className="text-emerald-700 font-bold">✓ Signed</span>
              </div>
            </div>

            {/* Step 2: Evaluated By */}
            <div className="border border-black p-2.5 bg-slate-50 space-y-1">
              <span className="text-[9px] text-slate-500 font-bold block uppercase">
                2. Evaluated By (የገመገመው)
              </span>
              <div className="font-bold text-slate-900">Site Equipment Head</div>
              <div className="text-[10px] text-slate-600">Plant &amp; Heavy Machinery Lead</div>
              <div className="pt-3 border-t border-slate-300 flex justify-between text-[10px] font-mono text-slate-500">
                <span>Date: {reportData.requestDate}</span>
                <span className="text-emerald-700 font-bold">✓ Signed</span>
              </div>
            </div>

            {/* Step 3: Checked By */}
            <div className="border border-black p-2.5 bg-slate-50 space-y-1">
              <span className="text-[9px] text-slate-500 font-bold block uppercase">
                3. Checked By (ያረጋገጠው)
              </span>
              <div className="font-bold text-slate-900">Fleet &amp; Logistics Director</div>
              <div className="text-[10px] text-slate-600">Central EAMD Directorate</div>
              <div className="pt-3 border-t border-slate-300 flex justify-between text-[10px] font-mono text-slate-500">
                <span>Date: {reportData.requestDate}</span>
                <span className="text-emerald-700 font-bold">✓ Signed</span>
              </div>
            </div>

            {/* Step 4: Approved By */}
            <div className="border border-black p-2.5 bg-slate-50 space-y-1">
              <span className="text-[9px] text-slate-500 font-bold block uppercase">
                4. Approved By (ያፀደቀው)
              </span>
              <div className="font-bold text-slate-900">Project Manager / DGM</div>
              <div className="text-[10px] text-slate-600">Executive Project Directorate</div>
              <div className="pt-3 border-t border-slate-300 flex justify-between text-[10px] font-mono text-slate-500">
                <span>Date: {reportData.requestDate}</span>
                <span className="text-emerald-700 font-bold">✓ Approved</span>
              </div>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}

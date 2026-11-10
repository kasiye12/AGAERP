"use client";

import React, { useState } from "react";
import {
  Printer,
  X,
  Download,
  Share2,
  Check,
  Building,
  Truck,
  Calendar,
  AlertTriangle,
  BadgeCheck,
  FileText,
  Clock,
  Sparkles,
  ArrowRightLeft,
  DollarSign,
  Fuel,
  Users,
  Compass,
  CheckCircle2,
} from "lucide-react";
import { formatEthiopianDate } from "@/lib/ethiopianCalendar";
import { CompanyLogo } from "@/components/common/CompanyLogo";
import { useCompanySettings } from "@/components/common/useCompanySettings";
import { formatDeterministicDate } from "@/lib/dateUtils";
import { formatAmountInWordsEn, formatAmountInWordsAm } from "@/lib/amountInWords";

export interface EquipmentShiftLogData {
  id: string;
  logDate: string;
  shiftType: string;
  workingStation: string | null;
  operatorName: string;
  operatorId: string | null;
  activityDesc: string;
  openingSmu: number;
  closingSmu: number;
  totalHours: number;
  workingHours: number;
  idleHours: number;
  idleReason: string | null;
  breakdownHours: number;
  breakdownReason: string | null;
  fuelCouponNo: string | null;
  fuelLiters: number;
  dispenserRef: string | null;
  fuelBurnRate: number | null;
  tripsCount: number;
  hauledDistanceKm: number | null;
  status: string;
  verifiedBy: string | null;
  approvedBy: string | null;
  remarks: string | null;
  equipmentId: string;
  equipmentCode?: string;
  equipmentName?: string;
  plateNumber?: string | null;
  category?: string;
  projectCode?: string;
  projectName?: string;
  projectLocation?: string | null;
}

interface EquipmentShiftLogModalProps {
  log: EquipmentShiftLogData | null;
  isOpen: boolean;
  onClose: () => void;
  allLogs?: EquipmentShiftLogData[];
  onSelectLog?: (log: EquipmentShiftLogData) => void;
  initialMode?: "ER_01" | "FR_01";
}

export function EquipmentShiftLogModal({
  log,
  isOpen,
  onClose,
  allLogs = [],
  onSelectLog,
  initialMode = "ER_01",
}: EquipmentShiftLogModalProps) {
  const [docMode, setDocMode] = useState<"ER_01" | "FR_01">(initialMode);
  const [copied, setCopied] = useState(false);
  const settings = useCompanySettings();

  if (!isOpen || !log) return null;

  const logDateObj = new Date(log.logDate);
  const ethiopianDateStr = formatEthiopianDate(logDateObj, "long");
  const gregorianDateStr = formatDeterministicDate(logDateObj);

  // Financial approximation of fuel for Model FR-01 (EPSE rate ~76.80 ETB/L)
  const fuelLiters = Number(log.fuelLiters || 0);
  const fuelUnitPrice = 76.80;
  const totalFuelCost = fuelLiters * fuelUnitPrice;
  const fuelCostWordsEn = totalFuelCost > 0 ? formatAmountInWordsEn(totalFuelCost) : null;
  const fuelCostWordsAm = totalFuelCost > 0 ? formatAmountInWordsAm(totalFuelCost) : null;

  const handlePrint = () => {
    window.print();
  };

  const handleCopyLink = () => {
    if (typeof window !== "undefined") {
      navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleExportCSV = () => {
    const headers = [
      "Log ID",
      "Document Model",
      "Date",
      "Shift",
      "Equipment Code",
      "Asset Name",
      "Plate Number",
      "Operator Name",
      "Working Station",
      "Activity Description",
      "Opening SMU",
      "Closing SMU",
      "Total Shift Hours",
      "Working Hours",
      "Idle Hours",
      "Idle Reason",
      "Breakdown Hours",
      "Breakdown Reason",
      "Fuel Coupon No",
      "Fuel Liters (L)",
      "Fuel Burn Rate (L/hr)",
      "Trips Count",
      "Haulage Distance (KM)",
      "Status",
      "Verified By",
      "Approved By",
    ];

    const row = [
      log.id,
      docMode === "ER_01" ? "Model ER-01 (Shift Log)" : "Model FR-01 (Fuel Voucher)",
      gregorianDateStr,
      log.shiftType,
      log.equipmentCode || "N/A",
      log.equipmentName || "N/A",
      log.plateNumber || "N/A",
      log.operatorName,
      log.workingStation || "General Site",
      log.activityDesc,
      Number(log.openingSmu).toFixed(1),
      Number(log.closingSmu).toFixed(1),
      Number(log.totalHours).toFixed(1),
      Number(log.workingHours).toFixed(1),
      Number(log.idleHours).toFixed(1),
      log.idleReason || "None",
      Number(log.breakdownHours).toFixed(1),
      log.breakdownReason || "None",
      log.fuelCouponNo || "N/A",
      fuelLiters.toFixed(1),
      (log.fuelBurnRate ? Number(log.fuelBurnRate) : 0).toFixed(1),
      log.tripsCount.toString(),
      (log.hauledDistanceKm ? Number(log.hauledDistanceKm) : 0).toFixed(1),
      log.status,
      log.verifiedBy || "N/A",
      log.approvedBy || "N/A",
    ];

    const escapeCsv = (str: string) => `"${(str || "").replace(/"/g, '""')}"`;
    const csvContent =
      "data:text/csv;charset=utf-8," +
      headers.map(escapeCsv).join(",") +
      "\n" +
      row.map(escapeCsv).join(",") +
      "\n";

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute(
      "download",
      `aga_equipment_${docMode.toLowerCase()}_${log.equipmentCode}_${log.logDate.slice(0, 10)}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 overflow-y-auto">
      <div className="relative w-full max-w-4xl bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-gray-200 dark:border-slate-800 my-auto overflow-hidden transition-all text-gray-900 dark:text-gray-100 print:m-0 print:p-0 print:border-none print:shadow-none print:max-w-none print:w-full print:rounded-none">
        {/* Sticky Action Ribbon (Screen Only) */}
        <div className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-3 px-6 py-4 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-gray-200 dark:border-slate-800 print:hidden">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-amber-50 dark:bg-amber-950/60 rounded-xl text-amber-600 dark:text-amber-400 border border-amber-200 dark:border-amber-800/80">
              {docMode === "ER_01" ? <Clock className="w-5 h-5" /> : <Fuel className="w-5 h-5" />}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold font-mono px-2 py-0.5 rounded bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
                  {docMode === "ER_01" ? "MODEL ER-01" : "MODEL FR-01"}
                </span>
                <span className="text-xs font-semibold text-gray-500 dark:text-gray-400">
                  {docMode === "ER_01" ? "ሞዴል ኢአር 01" : "ሞዴል ኤፍአር 01"}
                </span>
                <span
                  className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                    log.status === "APPROVED"
                      ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                      : "bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300"
                  }`}
                >
                  {log.status}
                </span>
              </div>
              <h2 className="text-sm font-bold text-gray-900 dark:text-white mt-0.5">
                {docMode === "ER_01"
                  ? "Project Equipment Daily Shift Log Sheet"
                  : "Daily Site Fuel Requisition & Issuance Voucher"}
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Mode Switcher Buttons */}
            <div className="inline-flex rounded-lg border border-gray-200 dark:border-slate-700 p-0.5 bg-gray-100 dark:bg-slate-800 text-xs">
              <button
                onClick={() => setDocMode("ER_01")}
                className={`px-3 py-1 font-bold rounded-md transition-colors ${
                  docMode === "ER_01"
                    ? "bg-white dark:bg-slate-900 text-amber-700 dark:text-amber-300 shadow-2xs"
                    : "text-gray-600 dark:text-gray-400 hover:text-gray-900"
                }`}
              >
                Shift Log (ER-01)
              </button>
              <button
                onClick={() => setDocMode("FR_01")}
                className={`px-3 py-1 font-bold rounded-md transition-colors ${
                  docMode === "FR_01"
                    ? "bg-white dark:bg-slate-900 text-amber-700 dark:text-amber-300 shadow-2xs"
                    : "text-gray-600 dark:text-gray-400 hover:text-gray-900"
                }`}
              >
                Fuel Voucher (FR-01)
              </button>
            </div>

            {/* Quick Switcher dropdown if allLogs provided */}
            {allLogs.length > 1 && onSelectLog && (
              <select
                value={log.id}
                onChange={(e) => {
                  const target = allLogs.find((l) => l.id === e.target.value);
                  if (target) onSelectLog(target);
                }}
                className="text-xs px-2.5 py-1.5 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-800 dark:text-gray-200 font-medium max-w-[170px] truncate"
              >
                {allLogs.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.equipmentCode} ({l.shiftType} - {l.logDate.slice(0, 10)})
                  </option>
                ))}
              </select>
            )}

            <button
              onClick={handleExportCSV}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-lg shadow-xs transition-colors"
              title="Export to CSV"
            >
              <Download className="w-3.5 h-3.5" />
              <span>CSV</span>
            </button>

            <button
              onClick={handlePrint}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold rounded-lg shadow-xs transition-colors"
              title="Print official certificate"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print / PDF</span>
            </button>

            <button
              onClick={handleCopyLink}
              className="p-1.5 rounded-lg text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors"
              title="Copy link"
            >
              {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Share2 className="w-4 h-4" />}
            </button>

            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors"
              title="Close modal"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Printable Document Body */}
        <div className="p-6 sm:p-8 space-y-6 print:p-0 print:space-y-4">
          {/* ========================================================= */}
          {/* 3-COLUMN BOUNDED OFFICIAL HEADER                          */}
          {/* ========================================================= */}
          <div className="border-2 border-gray-900 dark:border-white p-4 rounded-xl print:border-black print:rounded-none">
            <div className="grid grid-cols-12 gap-3 items-center">
              {/* Left Column: Corporate Logo */}
              <div className="col-span-3 flex flex-col items-center sm:items-start text-center sm:text-left border-b sm:border-b-0 sm:border-r border-gray-300 dark:border-slate-700 pr-3 pb-3 sm:pb-0">
                <div className="flex items-center gap-2">
                  <CompanyLogo size={44} className="shrink-0 shadow-xs" />
                  <div>
                    <span className="font-extrabold text-sm tracking-tight block text-gray-900 dark:text-white leading-tight">
                      {settings.companyNameEn}
                    </span>
                    <span className="text-[10px] text-gray-500 dark:text-gray-400 block font-semibold">
                      {settings.grade}
                    </span>
                  </div>
                </div>
                <div className="mt-2 text-[9px] text-gray-500 dark:text-gray-400 leading-tight">
                  <div>TIN: <strong>{settings.tinNumber}</strong> | VAT: <strong>{settings.vatNumber}</strong></div>
                  <div>Plant & Equipment Directorate</div>
                </div>
              </div>

              {/* Center Column: Bilingual Amharic/English Title */}
              <div className="col-span-6 text-center px-2">
                <h1 className="text-base sm:text-lg font-black tracking-tight text-gray-900 dark:text-white uppercase">
                  {settings.companyNameAm}
                </h1>
                <h2 className="text-xs sm:text-sm font-bold text-amber-700 dark:text-amber-400 uppercase tracking-wide mt-0.5">
                  {docMode === "ER_01"
                    ? "የማሽነሪ የዕለት ሥራና የሰዓት መቆጣጠሪያ ሰነድ"
                    : "የቦታው የነዳጅ መጠየቂያና የወጪ ማረጋገጫ ሰነድ"}
                </h2>
                <div className="text-[11px] font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wider mt-0.5">
                  {docMode === "ER_01"
                    ? "Project Machinery Daily Shift Log Sheet"
                    : "Daily Site Fuel Requisition & Consumption Voucher"}
                </div>
                <div className="inline-flex items-center gap-2 mt-1 px-3 py-0.5 rounded-full bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800 text-[10px] font-mono font-bold text-amber-800 dark:text-amber-300">
                  <span>{docMode === "ER_01" ? "MODEL ER-01" : "MODEL FR-01"}</span>
                  <span>•</span>
                  <span>{docMode === "ER_01" ? "ሞዴል ኢአር 01" : "ሞዴል ኤፍአር 01"}</span>
                </div>
              </div>

              {/* Right Column: Metadata Box */}
              <div className="col-span-3 text-right text-[10px] font-mono space-y-1 border-t sm:border-t-0 sm:border-l border-gray-300 dark:border-slate-700 pl-3 pt-3 sm:pt-0">
                <div>
                  <span className="text-gray-500">Doc No: </span>
                  <strong className="text-gray-900 dark:text-white">
                    {docMode === "ER_01" ? "OF/AGA/EQ/ER-01" : "OF/AGA/EQ/FR-01"}
                  </strong>
                </div>
                <div>
                  <span className="text-gray-500">Log Ref: </span>
                  <strong className="text-amber-600 dark:text-amber-400 font-bold">
                    {docMode === "ER_01"
                      ? `SL-${log.id.slice(0, 8).toUpperCase()}`
                      : log.fuelCouponNo || `FC-${log.id.slice(0, 8).toUpperCase()}`}
                  </strong>
                </div>
                <div>
                  <span className="text-gray-500">Date (G.C): </span>
                  <strong className="text-gray-800 dark:text-gray-200">{gregorianDateStr}</strong>
                </div>
                <div>
                  <span className="text-gray-500">Date (E.C): </span>
                  <strong className="text-amber-700 dark:text-amber-300">{ethiopianDateStr}</strong>
                </div>
              </div>
            </div>
          </div>

          {/* ========================================================= */}
          {/* SECTION 1: EQUIPMENT, OPERATOR & SITE STATION METADATA    */}
          {/* ========================================================= */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Machinery Specifications */}
            <div className="p-4 rounded-xl border border-gray-200 dark:border-slate-800 bg-gray-50/50 dark:bg-slate-800/40 space-y-2 text-xs">
              <div className="flex items-center gap-1.5 pb-1.5 border-b border-gray-200 dark:border-slate-700 text-amber-700 dark:text-amber-400 font-bold uppercase text-[11px]">
                <Truck className="w-3.5 h-3.5" />
                <span>1. Plant & Machinery Identification</span>
              </div>
              <div className="grid grid-cols-3 gap-1">
                <span className="text-gray-500">Equipment Code:</span>
                <span className="col-span-2 font-mono font-bold text-blue-600 dark:text-blue-400">
                  {log.equipmentCode || "EQ-EXC-001"}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-1">
                <span className="text-gray-500">Asset / Model:</span>
                <span className="col-span-2 font-semibold text-gray-900 dark:text-white">
                  {log.equipmentName || "Heavy Machinery"}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-1">
                <span className="text-gray-500">Plate / Serial No:</span>
                <span className="col-span-2 font-mono font-bold text-gray-800 dark:text-gray-200">
                  {log.plateNumber || "ET-01234"}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-1">
                <span className="text-gray-500">Machine Category:</span>
                <span className="col-span-2 text-gray-700 dark:text-gray-300">
                  {log.category || "Heavy Construction Equipment"}
                </span>
              </div>
            </div>

            {/* Operator, Station & Shift Details */}
            <div className="p-4 rounded-xl border border-gray-200 dark:border-slate-800 bg-gray-50/50 dark:bg-slate-800/40 space-y-2 text-xs">
              <div className="flex items-center gap-1.5 pb-1.5 border-b border-gray-200 dark:border-slate-700 text-amber-700 dark:text-amber-400 font-bold uppercase text-[11px]">
                <Users className="w-3.5 h-3.5" />
                <span>2. Assigned Operator & Work Location</span>
              </div>
              <div className="grid grid-cols-3 gap-1">
                <span className="text-gray-500">Assigned Operator:</span>
                <span className="col-span-2 font-bold text-gray-900 dark:text-white">
                  {log.operatorName} {log.operatorId ? `(${log.operatorId})` : ""}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-1">
                <span className="text-gray-500">Shift Execution:</span>
                <span className="col-span-2 font-semibold text-purple-700 dark:text-purple-300">
                  {log.shiftType === "DAY" ? "Day Shift (07:30 - 17:00)" : log.shiftType === "NIGHT" ? "Night Shift Overtime" : "Special Shift"}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-1">
                <span className="text-gray-500">Chainage / Station:</span>
                <span className="col-span-2 text-gray-800 dark:text-gray-200 font-medium">
                  {log.workingStation || "Central Construction Site"}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-1">
                <span className="text-gray-500">Project Site:</span>
                <span className="col-span-2 text-gray-700 dark:text-gray-300">
                  [{log.projectCode || "PRJ"}] {log.projectName || "Awash Bridge Project"}
                </span>
              </div>
            </div>
          </div>

          {/* ========================================================= */}
          {/* SECTION 2 (MODEL ER-01): SMU HOUR METER & TIME TELEMETRY   */}
          {/* ========================================================= */}
          {docMode === "ER_01" && (
            <div className="p-4 rounded-xl border-2 border-amber-200 dark:border-amber-900/60 bg-amber-50/30 dark:bg-amber-950/20 space-y-4">
              <div className="flex items-center justify-between pb-2 border-b border-amber-200 dark:border-amber-800/60">
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                  <h3 className="font-bold text-xs uppercase tracking-wider text-amber-900 dark:text-amber-200">
                    3. Service Meter Unit (SMU) Hour Telemetry & Work Activity
                  </h3>
                </div>
                <span className="text-[10px] font-mono text-amber-700 dark:text-amber-300 font-semibold">
                  ERA Standard Specification 1200 / FIDIC 14
                </span>
              </div>

              {/* 4 SMU Telemetry Boxes */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
                <div className="p-3 bg-white dark:bg-slate-900 rounded-lg border border-amber-100 dark:border-amber-900">
                  <span className="text-[10px] text-gray-400 uppercase font-bold block">Opening SMU</span>
                  <span className="text-lg font-mono font-black text-gray-900 dark:text-white mt-0.5 block">
                    {Number(log.openingSmu).toFixed(1)} hrs
                  </span>
                  <span className="text-[9px] text-gray-400">Shift start reading</span>
                </div>

                <div className="p-3 bg-white dark:bg-slate-900 rounded-lg border border-amber-100 dark:border-amber-900">
                  <span className="text-[10px] text-gray-400 uppercase font-bold block">Closing SMU</span>
                  <span className="text-lg font-mono font-black text-gray-900 dark:text-white mt-0.5 block">
                    {Number(log.closingSmu).toFixed(1)} hrs
                  </span>
                  <span className="text-[9px] text-gray-400">Shift close reading</span>
                </div>

                <div className="p-3 bg-white dark:bg-slate-900 rounded-lg border border-amber-100 dark:border-amber-900">
                  <span className="text-[10px] text-emerald-600 dark:text-emerald-400 uppercase font-bold block">
                    Working Hours
                  </span>
                  <span className="text-lg font-mono font-black text-emerald-600 dark:text-emerald-400 mt-0.5 block">
                    {Number(log.workingHours).toFixed(1)} hrs
                  </span>
                  <span className="text-[9px] text-emerald-600 dark:text-emerald-400 font-semibold">
                    Net effective work
                  </span>
                </div>

                <div className="p-3 bg-white dark:bg-slate-900 rounded-lg border border-amber-100 dark:border-amber-900">
                  <span className="text-[10px] text-amber-600 dark:text-amber-400 uppercase font-bold block">
                    Idle / Breakdown
                  </span>
                  <span className="text-lg font-mono font-black text-amber-600 dark:text-amber-400 mt-0.5 block">
                    {(Number(log.idleHours) + Number(log.breakdownHours)).toFixed(1)} hrs
                  </span>
                  <span className="text-[9px] text-gray-400">
                    Standby ({Number(log.idleHours)}h) + BD ({Number(log.breakdownHours)}h)
                  </span>
                </div>
              </div>

              {/* Activity Narrative & Reasons */}
              <div className="p-3.5 bg-white dark:bg-slate-900 rounded-lg border border-amber-100 dark:border-amber-900 text-xs space-y-2">
                <div>
                  <span className="text-gray-500 font-semibold block text-[11px]">Work Scope & Execution Narrative:</span>
                  <p className="font-medium text-gray-900 dark:text-white mt-0.5 leading-relaxed">
                    {log.activityDesc}
                  </p>
                </div>

                {log.idleHours > 0 && log.idleReason && (
                  <div className="pt-2 border-t border-gray-100 dark:border-slate-800 text-[11px]">
                    <span className="text-amber-600 font-bold">Idle / Standby Explanation ({log.idleHours} hrs): </span>
                    <span className="text-gray-700 dark:text-gray-300">{log.idleReason}</span>
                  </div>
                )}

                {log.breakdownHours > 0 && log.breakdownReason && (
                  <div className="pt-1.5 border-t border-gray-100 dark:border-slate-800 text-[11px]">
                    <span className="text-red-600 font-bold">Mechanical Breakdown Downtime ({log.breakdownHours} hrs): </span>
                    <span className="text-gray-700 dark:text-gray-300">{log.breakdownReason}</span>
                  </div>
                )}

                {(log.tripsCount > 0 || (log.hauledDistanceKm && log.hauledDistanceKm > 0)) && (
                  <div className="pt-2 border-t border-gray-100 dark:border-slate-800 flex items-center gap-4 text-[11px] font-mono">
                    <span className="text-purple-600 font-bold">Haulage Telemetry:</span>
                    {log.tripsCount > 0 && <span><strong>{log.tripsCount}</strong> Round Trips</span>}
                    {log.hauledDistanceKm && <span><strong>{Number(log.hauledDistanceKm).toFixed(1)}</strong> Kilometers Total</span>}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ========================================================= */}
          {/* SECTION 2 (MODEL FR-01): FUEL REQUISITION & RECONCILIATION */}
          {/* ========================================================= */}
          {docMode === "FR_01" && (
            <div className="p-4 rounded-xl border-2 border-amber-200 dark:border-amber-900/60 bg-amber-50/30 dark:bg-amber-950/20 space-y-4">
              <div className="flex items-center justify-between pb-2 border-b border-amber-200 dark:border-amber-800/60">
                <div className="flex items-center gap-2">
                  <Fuel className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                  <h3 className="font-bold text-xs uppercase tracking-wider text-amber-900 dark:text-amber-200">
                    3. Fuel Dispensation, Telemetry & Cost Accounting
                  </h3>
                </div>
                <span className="text-[10px] font-mono text-amber-700 dark:text-amber-300 font-semibold">
                  EPSE Directives / MoTL Fuel Audit
                </span>
              </div>

              {/* 3 Fuel Telemetry Boxes */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-center">
                <div className="p-3 bg-white dark:bg-slate-900 rounded-lg border border-amber-100 dark:border-amber-900">
                  <span className="text-[10px] text-gray-500 uppercase font-bold block">Volume Dispensed</span>
                  <span className="text-xl font-mono font-black text-amber-600 dark:text-amber-400 mt-0.5 block">
                    {fuelLiters.toFixed(1)} Liters
                  </span>
                  <span className="text-[9px] text-gray-400">Diesel Gas Oil (0.05% S)</span>
                </div>

                <div className="p-3 bg-white dark:bg-slate-900 rounded-lg border border-amber-100 dark:border-amber-900">
                  <span className="text-[10px] text-gray-500 uppercase font-bold block">Burn Rate Telemetry</span>
                  <span className="text-xl font-mono font-black text-blue-600 dark:text-blue-400 mt-0.5 block">
                    {(log.fuelBurnRate ? Number(log.fuelBurnRate) : 0).toFixed(1)} L/hr
                  </span>
                  <span className="text-[9px] text-gray-400">Consumption per working hour</span>
                </div>

                <div className="p-3 bg-white dark:bg-slate-900 rounded-lg border border-amber-100 dark:border-amber-900">
                  <span className="text-[10px] text-gray-500 uppercase font-bold block">Financial Valuation</span>
                  <span className="text-xl font-mono font-black text-emerald-600 dark:text-emerald-400 mt-0.5 block">
                    {totalFuelCost.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ETB
                  </span>
                  <span className="text-[9px] text-gray-400">@ {fuelUnitPrice.toFixed(2)} ETB/L</span>
                </div>
              </div>

              {/* Fuel Dispenser & Coupon Reference */}
              <div className="p-3.5 bg-white dark:bg-slate-900 rounded-lg border border-amber-100 dark:border-amber-900 text-xs space-y-2">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-gray-700 dark:text-gray-300">
                  <div>
                    <span className="text-gray-400 text-[10px] block">Fuel Requisition Coupon:</span>
                    <span className="font-mono font-bold text-amber-700 dark:text-amber-400 text-sm">
                      {log.fuelCouponNo || "FR-2024-DIRECT-DEPOT"}
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-400 text-[10px] block">Dispenser / Bowser Ref:</span>
                    <span className="font-semibold text-gray-900 dark:text-white">
                      {log.dispenserRef || "Mobile Fuel Bowser Truck #FB-02"}
                    </span>
                  </div>
                </div>

                {fuelCostWordsEn && (
                  <div className="pt-2 border-t border-gray-100 dark:border-slate-800 text-[11px] text-gray-600 dark:text-gray-400">
                    <div>
                      <strong>Amount in Words (EN):</strong> <span className="italic">{fuelCostWordsEn}</span>
                    </div>
                    {fuelCostWordsAm && (
                      <div className="font-serif text-amber-900 dark:text-amber-300 mt-0.5">
                        <strong>የነዳጅ ወጪ በፊደል (አማርኛ):</strong> {fuelCostWordsAm}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ========================================================= */}
          {/* SECTION 4: SITE VERIFICATION & REMARKS                    */}
          {/* ========================================================= */}
          {log.remarks && (
            <div className="p-3.5 rounded-xl border border-gray-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs">
              <span className="text-[10px] font-bold text-gray-400 uppercase block">Site Inspection Remarks:</span>
              <p className="text-gray-700 dark:text-gray-300 mt-0.5 leading-relaxed">{log.remarks}</p>
            </div>
          )}

          {/* ========================================================= */}
          {/* SECTION 5: 3-PARTY SITE SIGN-OFF MATRIX WITH CIRCULAR STAMP */}
          {/* ========================================================= */}
          <div className="pt-2">
            <div className="grid grid-cols-3 gap-4 text-center text-xs">
              {/* Signatory 1: Operator */}
              <div className="p-3 bg-gray-50/70 dark:bg-slate-850 rounded-xl border border-gray-200 dark:border-slate-800 flex flex-col justify-between h-28">
                <div>
                  <span className="text-[10px] text-gray-400 uppercase font-semibold block">
                    Machine Operator
                  </span>
                  <span className="text-[11px] font-bold text-gray-800 dark:text-gray-200 mt-0.5 block">
                    {log.operatorName}
                  </span>
                </div>
                <div className="border-t border-dashed border-gray-300 dark:border-slate-700 pt-1 text-[9px] text-gray-500">
                  Signature & Date
                </div>
              </div>

              {/* Signatory 2: Site Timekeeper / Fuel Checker */}
              <div className="p-3 bg-gray-50/70 dark:bg-slate-850 rounded-xl border border-gray-200 dark:border-slate-800 flex flex-col justify-between h-28">
                <div>
                  <span className="text-[10px] text-gray-400 uppercase font-semibold block">
                    {docMode === "ER_01" ? "Site Timekeeper" : "Fuel Dispenser Attendant"}
                  </span>
                  <span className="text-[11px] font-bold text-gray-800 dark:text-gray-200 mt-0.5 block">
                    {log.verifiedBy || "Kassahun Mengistu"}
                  </span>
                </div>
                <div className="border-t border-dashed border-gray-300 dark:border-slate-700 pt-1 text-[9px] text-gray-500">
                  Signature & Date
                </div>
              </div>

              {/* Signatory 3: Site Engineer / Superintendent with Stamp */}
              <div className="p-3 bg-amber-50/40 dark:bg-amber-950/20 rounded-xl border border-amber-200 dark:border-amber-800 flex flex-col justify-between h-28 relative overflow-hidden">
                <div>
                  <span className="text-[10px] text-amber-700 dark:text-amber-400 uppercase font-bold block">
                    Resident Site Engineer
                  </span>
                  <span className="text-[11px] font-bold text-gray-900 dark:text-white mt-0.5 block">
                    {log.approvedBy || "Resident Project Engineer"}
                  </span>
                </div>

                {/* Circular digital stamp watermark */}
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-85">
                  <div className="w-20 h-20 rounded-full border-2 border-amber-700 dark:border-amber-400 flex flex-col items-center justify-center text-[6px] text-center font-bold font-mono text-amber-800 dark:text-amber-300 rotate-[-10deg] shadow-xs">
                    <span className="text-[5px]">★ {settings.companyNameEn} ★</span>
                    <span className="text-[7px] font-black my-0.5">
                      {docMode === "ER_01" ? "SHIFT VERIFIED" : "FUEL AUDITED"}
                    </span>
                    <span className="text-[6px]">PLANT SITE</span>
                    <span className="text-[5px] mt-0.5">2016 ዓ.ም</span>
                  </div>
                </div>

                <div className="border-t border-dashed border-amber-300 dark:border-amber-700 pt-1 text-[9px] text-amber-700 dark:text-amber-300 font-semibold">
                  Official Stamp & Approval
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

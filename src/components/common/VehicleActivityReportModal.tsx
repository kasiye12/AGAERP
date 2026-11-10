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
  TrendingUp,
} from "lucide-react";
import { formatEthiopianDate } from "@/lib/ethiopianCalendar";
import { formatDeterministicDate } from "@/lib/dateUtils";
import { formatAmountInWordsEn, formatAmountInWordsAm } from "@/lib/amountInWords";
import { CompanyLogo } from "@/components/common/CompanyLogo";
import { useCompanySettings } from "@/components/common/useCompanySettings";

export interface VehicleActivityReportData {
  reportDate: string;
  reportRefNo: string;
  reportingPeriod: string;
  projectSiteName?: string;
  // Deployments (Commercial Rental Agreements)
  deployments: Array<{
    id: string;
    agreementDate: string | null;
    deployDate: string;
    vehicleType: string;
    model: string;
    plateNumber: string | null;
    equipmentCode: string;
    customerName: string;
    licenseNumber: string | null;
    customerTin: string | null;
    durationDays: number | null;
    location: string | null;
    hourlyRate: number | null;
    dailyRate: number | null;
    agreementCost: number | null;
    workingHours: number;
    vatPercent: number;
    whtPercent: number;
    grossAmount: number;
    vatAmount: number;
    whtAmount: number;
    netPayable: number;
    status: string;
  }>;
  // Shift Logs (Daily Activity Telemetry)
  shiftLogs: Array<{
    id: string;
    logDate: string;
    shiftType: string;
    vehicleModel: string;
    plateNumber: string | null;
    equipmentCode: string;
    operatorName: string;
    workingStation: string | null;
    openingSmu: number;
    closingSmu: number;
    workingHours: number;
    idleHours: number;
    idleReason: string | null;
    breakdownHours: number;
    breakdownReason: string | null;
    fuelCouponNo: string | null;
    fuelLiters: number;
    fuelBurnRate: number | null;
    tripsCount: number;
    hauledDistanceKm: number | null;
  }>;
}

interface VehicleActivityReportModalProps {
  data: VehicleActivityReportData | null;
  isOpen: boolean;
  onClose: () => void;
}

export function VehicleActivityReportModal({
  data,
  isOpen,
  onClose,
}: VehicleActivityReportModalProps) {
  const [copied, setCopied] = useState(false);
  const settings = useCompanySettings();

  if (!isOpen || !data) return null;

  const reportDateObj = new Date(data.reportDate);
  const ethiopianDateStr = formatEthiopianDate(reportDateObj, "long");
  const gregorianDateStr = formatDeterministicDate(reportDateObj);

  // Computations
  const totalRentals = data.deployments.length;
  const totalCommercialGross = data.deployments.reduce((acc, d) => acc + d.grossAmount, 0);
  const totalCommercialVat = data.deployments.reduce((acc, d) => acc + d.vatAmount, 0);
  const totalCommercialWht = data.deployments.reduce((acc, d) => acc + d.whtAmount, 0);
  const totalCommercialNet = data.deployments.reduce((acc, d) => acc + d.netPayable, 0);

  const totalShiftLogs = data.shiftLogs.length;
  const totalWorkingHours = data.shiftLogs.reduce((acc, s) => acc + s.workingHours, 0);
  const totalIdleHours = data.shiftLogs.reduce((acc, s) => acc + s.idleHours, 0);
  const totalBreakdownHours = data.shiftLogs.reduce((acc, s) => acc + s.breakdownHours, 0);
  const totalFuelLiters = data.shiftLogs.reduce((acc, s) => acc + s.fuelLiters, 0);
  const totalTrips = data.shiftLogs.reduce((acc, s) => acc + s.tripsCount, 0);
  const totalKm = data.shiftLogs.reduce((acc, s) => acc + (s.hauledDistanceKm || 0), 0);

  const avgBurnRate =
    totalWorkingHours > 0 && totalFuelLiters > 0
      ? parseFloat((totalFuelLiters / totalWorkingHours).toFixed(2))
      : 0;

  const fuelCostPerLiter = 76.8;
  const totalFuelValuation = totalFuelLiters * fuelCostPerLiter;

  const netAmountWordsEn = totalCommercialNet > 0 ? formatAmountInWordsEn(totalCommercialNet) : "Zero Birr Only";
  const netAmountWordsAm = totalCommercialNet > 0 ? formatAmountInWordsAm(totalCommercialNet) : "ዜሮ ብር ብቻ";

  const handlePrint = () => {
    window.print();
  };

  const handleCopyLink = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleExportCSV = () => {
    const headers = [
      "Type",
      "Date",
      "Equipment Code",
      "Model",
      "Plate Number",
      "Customer / Operator",
      "Location / Station",
      "Working Hours",
      "Idle Hours",
      "Breakdown Hours",
      "Fuel Liters",
      "Burn Rate (L/hr)",
      "Trips",
      "KM",
      "Gross ETB",
      "Net Payable ETB",
    ];

    const rows: string[][] = [];

    // Add rental agreements
    data.deployments.forEach((d) => {
      rows.push([
        "COMMERCIAL_RENTAL",
        d.agreementDate || d.deployDate,
        d.equipmentCode,
        `"${d.model}"`,
        d.plateNumber || "N/A",
        `"${d.customerName}"`,
        `"${d.location || "Site"}"`,
        d.workingHours.toString(),
        "0",
        "0",
        "0",
        "0",
        "0",
        "0",
        d.grossAmount.toFixed(2),
        d.netPayable.toFixed(2),
      ]);
    });

    // Add shift logs
    data.shiftLogs.forEach((s) => {
      rows.push([
        `SHIFT_${s.shiftType}`,
        s.logDate,
        s.equipmentCode,
        `"${s.vehicleModel}"`,
        s.plateNumber || "N/A",
        `"${s.operatorName}"`,
        `"${s.workingStation || "Station"}"`,
        s.workingHours.toString(),
        s.idleHours.toString(),
        s.breakdownHours.toString(),
        s.fuelLiters.toString(),
        (s.fuelBurnRate || 0).toString(),
        s.tripsCount.toString(),
        (s.hauledDistanceKm || 0).toString(),
        "0",
        "0",
      ]);
    });

    const csvContent =
      "data:text/csv;charset=utf-8," +
      [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `AGA_VAR_01_REPORT_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 overflow-y-auto animate-in fade-in duration-200 print:p-0 print:bg-white print:static print:inset-auto">
      {/* Top Floating Action Bar */}
      <div className="fixed top-4 right-4 z-50 flex items-center gap-2 print:hidden bg-white/95 dark:bg-slate-900/95 p-2 rounded-2xl shadow-2xl border border-gray-200 dark:border-slate-800">
        <button
          onClick={handlePrint}
          className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-xl bg-blue-600 hover:bg-blue-700 text-white transition shadow-sm"
          title="Print official Model VAR-01 Report (Ctrl+P)"
        >
          <Printer className="w-4 h-4" />
          <span>Print VAR-01</span>
        </button>
        <button
          onClick={handleExportCSV}
          className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white transition shadow-sm"
          title="Export CSV data"
        >
          <Download className="w-4 h-4" />
          <span>Export CSV</span>
        </button>
        <button
          onClick={handleCopyLink}
          className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-xl bg-gray-100 dark:bg-slate-800 hover:bg-gray-200 dark:hover:bg-slate-700 text-gray-700 dark:text-gray-300 transition"
        >
          {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Share2 className="w-4 h-4" />}
          <span>{copied ? "Copied!" : "Share"}</span>
        </button>
        <button
          onClick={onClose}
          className="p-1.5 rounded-xl hover:bg-gray-100 dark:hover:bg-slate-800 text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 transition"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* A4 Printable Document Container */}
      <div className="relative bg-white dark:bg-slate-900 text-gray-900 dark:text-gray-100 w-full max-w-4xl p-8 rounded-2xl shadow-2xl border border-gray-200 dark:border-slate-800 my-8 print:m-0 print:p-0 print:border-none print:shadow-none print:max-w-none print:w-full print:text-black">
        {/* ========================================================================= */}
        {/* 1. 3-COLUMN BOUNDED HEADER                                               */}
        {/* ========================================================================= */}
        <div className="border-2 border-gray-900 dark:border-white mb-6">
          <div className="grid grid-cols-12 divide-x-2 divide-gray-900 dark:divide-white">
            {/* Column 1: Logo & Company Name */}
            <div className="col-span-3 p-3 flex flex-col items-center justify-center text-center">
              <CompanyLogo size={48} className="mb-1 shadow-xs" />
              <div className="font-extrabold text-xs tracking-tight text-gray-900 dark:text-white uppercase">
                {settings.companyNameAm}
              </div>
              <div className="text-[9px] font-semibold text-gray-500 uppercase tracking-widest">
                {settings.companyNameEn}
              </div>
              <div className="text-[8px] text-gray-400 font-mono mt-0.5">
                TIN: {settings.tinNumber} &bull; VAT: {settings.vatNumber}
              </div>
            </div>

            {/* Column 2: Document Title */}
            <div className="col-span-6 p-3 flex flex-col items-center justify-center text-center bg-gray-50/50 dark:bg-slate-800/40">
              <span className="px-2 py-0.5 rounded text-[10px] font-extrabold uppercase bg-amber-100 text-amber-900 dark:bg-amber-950/60 dark:text-amber-300 border border-amber-300 dark:border-amber-800 mb-1">
                ሞዴል ቪኤአር 01 &bull; MODEL VAR-01
              </span>
              <h1 className="text-sm md:text-base font-black uppercase tracking-tight text-gray-900 dark:text-white leading-tight">
                የተሸከርካሪና ማሽነሪ የዕለት እንቅስቃሴ፣ የነዳጅ አጠቃቀምና የኪራይ አፈጻጸም ሪፖርት
              </h1>
              <h2 className="text-[11px] md:text-xs font-bold uppercase tracking-wider text-blue-800 dark:text-blue-400 mt-0.5">
                VEHICLE &amp; MACHINERY ACTIVITY, FUEL UTILIZATION &amp; LEASE REPORT
              </h2>
              <div className="text-[9px] text-gray-500 mt-1 font-medium">
                ERA Div. 1200 &bull; Commercial Code Art. 2896 &bull; MoREV Directives
              </div>
            </div>

            {/* Column 3: Control Block */}
            <div className="col-span-3 p-3 flex flex-col justify-between text-[10px] font-mono">
              <div className="border-b border-gray-200 dark:border-slate-800 pb-1">
                <span className="text-gray-400 text-[8px] block uppercase">Report Ref:</span>
                <span className="font-bold text-gray-900 dark:text-white">{data.reportRefNo}</span>
              </div>
              <div className="border-b border-gray-200 dark:border-slate-800 py-1">
                <span className="text-gray-400 text-[8px] block uppercase">Ethiopian Date:</span>
                <span className="font-semibold text-amber-800 dark:text-amber-400">{ethiopianDateStr}</span>
              </div>
              <div className="pt-1">
                <span className="text-gray-400 text-[8px] block uppercase">Gregorian Date:</span>
                <span className="font-semibold text-gray-900 dark:text-white">{gregorianDateStr}</span>
              </div>
            </div>
          </div>
        </div>

        {/* ========================================================================= */}
        {/* 2. EXECUTIVE KPI SUMMARY TILES                                            */}
        {/* ========================================================================= */}
        <div className="grid grid-cols-4 gap-3 mb-6">
          <div className="p-3 bg-blue-50/60 dark:bg-blue-950/30 rounded-xl border border-blue-200 dark:border-blue-900">
            <span className="text-[10px] font-bold uppercase tracking-wider text-blue-700 dark:text-blue-300 block">
              Commercial Rentals
            </span>
            <span className="text-lg font-black text-blue-900 dark:text-blue-100 font-mono">
              {totalRentals} <span className="text-xs font-normal">Agreements</span>
            </span>
            <div className="text-[9px] text-blue-600 dark:text-blue-400 mt-0.5">
              Net: {totalCommercialNet.toLocaleString(undefined, { maximumFractionDigits: 0 })} ETB
            </div>
          </div>

          <div className="p-3 bg-emerald-50/60 dark:bg-emerald-950/30 rounded-xl border border-emerald-200 dark:border-emerald-900">
            <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300 block">
              Operating SMU Hours
            </span>
            <span className="text-lg font-black text-emerald-900 dark:text-emerald-100 font-mono">
              {totalWorkingHours.toFixed(1)} <span className="text-xs font-normal">Hrs</span>
            </span>
            <div className="text-[9px] text-emerald-600 dark:text-emerald-400 mt-0.5">
              Idle: {totalIdleHours.toFixed(1)}h | Brk: {totalBreakdownHours.toFixed(1)}h
            </div>
          </div>

          <div className="p-3 bg-indigo-50/60 dark:bg-indigo-950/30 rounded-xl border border-indigo-200 dark:border-indigo-900">
            <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-700 dark:text-indigo-300 block">
              Diesel Requisitioned
            </span>
            <span className="text-lg font-black text-indigo-900 dark:text-indigo-100 font-mono">
              {totalFuelLiters.toLocaleString()} <span className="text-xs font-normal">L</span>
            </span>
            <div className="text-[9px] text-indigo-600 dark:text-indigo-400 mt-0.5">
              Avg Burn: {avgBurnRate} L/hr (~{Math.round(totalFuelValuation).toLocaleString()} ETB)
            </div>
          </div>

          <div className="p-3 bg-purple-50/60 dark:bg-purple-950/30 rounded-xl border border-purple-200 dark:border-purple-900">
            <span className="text-[10px] font-bold uppercase tracking-wider text-purple-700 dark:text-purple-300 block">
              Haulage Output
            </span>
            <span className="text-lg font-black text-purple-900 dark:text-purple-100 font-mono">
              {totalTrips} <span className="text-xs font-normal">Trips</span>
            </span>
            <div className="text-[9px] text-purple-600 dark:text-purple-400 mt-0.5">
              Distance: {totalKm.toLocaleString()} KM
            </div>
          </div>
        </div>

        {/* ========================================================================= */}
        {/* 3. SECTION 1: COMMERCIAL RENTALS & LEASE AGREEMENTS                       */}
        {/* ========================================================================= */}
        <div className="mb-6">
          <div className="flex items-center justify-between pb-1.5 border-b border-gray-900 dark:border-slate-700 mb-2">
            <h3 className="text-xs font-black uppercase tracking-wider text-gray-900 dark:text-white flex items-center gap-1.5">
              <BadgeCheck className="w-3.5 h-3.5 text-blue-600" />
              ክፍል 1፡ የከባድ ማሽነሪ ኪራይ ውሎችና ገቢ አፈጻጸም (Section 1: Commercial Rental Agreements &amp; Yield)
            </h3>
            <span className="text-[10px] font-mono text-gray-500">
              {data.deployments.length} Active Contracts
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-[10px]">
              <thead>
                <tr className="bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-gray-300 font-bold uppercase tracking-wider text-[9px] border border-gray-300 dark:border-slate-700">
                  <th className="p-1.5">Agreement Date</th>
                  <th className="p-1.5">Vehicle Type &amp; Model</th>
                  <th className="p-1.5">Plate Number</th>
                  <th className="p-1.5">Customer Name &amp; License</th>
                  <th className="p-1.5 text-center">Duration</th>
                  <th className="p-1.5">Location</th>
                  <th className="p-1.5 text-right">Agreed Rate</th>
                  <th className="p-1.5 text-right">Tax (VAT/WHT)</th>
                  <th className="p-1.5 text-right">Net Payable</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 dark:divide-slate-800 border border-gray-300 dark:border-slate-700">
                {data.deployments.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="p-4 text-center text-gray-400 italic">
                      No commercial equipment rental agreements logged for this period.
                    </td>
                  </tr>
                ) : (
                  data.deployments.map((d, i) => (
                    <tr key={i} className="hover:bg-gray-50/50 dark:hover:bg-slate-800/40">
                      <td className="p-1.5 font-mono whitespace-nowrap">
                        {d.agreementDate ? formatDeterministicDate(d.agreementDate) : formatDeterministicDate(d.deployDate)}
                      </td>
                      <td className="p-1.5">
                        <div className="font-bold text-gray-900 dark:text-white">{d.model}</div>
                        <div className="text-[8px] text-gray-500 font-mono">{d.equipmentCode} &bull; {d.vehicleType}</div>
                      </td>
                      <td className="p-1.5 font-mono font-bold whitespace-nowrap">
                        {d.plateNumber || "NO-PLATE"}
                      </td>
                      <td className="p-1.5">
                        <div className="font-semibold text-gray-900 dark:text-white">{d.customerName}</div>
                        <div className="text-[8px] text-gray-500 font-mono">
                          Lic: {d.licenseNumber || "N/A"} &bull; TIN: {d.customerTin || "N/A"}
                        </div>
                      </td>
                      <td className="p-1.5 text-center font-mono font-semibold">
                        {d.durationDays || 30} Days
                      </td>
                      <td className="p-1.5 text-gray-700 dark:text-gray-300 truncate max-w-[120px]">
                        {d.location || "Site"}
                      </td>
                      <td className="p-1.5 text-right font-mono font-semibold whitespace-nowrap">
                        {d.hourlyRate ? `${d.hourlyRate.toLocaleString()} ETB/h` : `${(d.dailyRate || 0).toLocaleString()} ETB/d`}
                      </td>
                      <td className="p-1.5 text-right font-mono text-[9px] text-gray-500 whitespace-nowrap">
                        +{d.vatAmount.toLocaleString(undefined, { maximumFractionDigits: 0 })} / -{d.whtAmount.toLocaleString(undefined, { maximumFractionDigits: 0 })}
                      </td>
                      <td className="p-1.5 text-right font-mono font-bold text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
                        {d.netPayable.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* ========================================================================= */}
        {/* 4. SECTION 2: FLEET DAILY SHIFT ACTIVITY & TELEMETRY                      */}
        {/* ========================================================================= */}
        <div className="mb-6">
          <div className="flex items-center justify-between pb-1.5 border-b border-gray-900 dark:border-slate-700 mb-2">
            <h3 className="text-xs font-black uppercase tracking-wider text-gray-900 dark:text-white flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-amber-600" />
              ክፍል 2፡ የተሸከርካሪና ማሽነሪ የዕለት ፈረቃና ቴሌሜትሪ (Section 2: Daily Shift Activity &amp; Field Telemetry)
            </h3>
            <span className="text-[10px] font-mono text-gray-500">
              Trip, KM, Day &amp; Fuel Telemetry
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-[10px]">
              <thead>
                <tr className="bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-gray-300 font-bold uppercase tracking-wider text-[9px] border border-gray-300 dark:border-slate-700">
                  <th className="p-1.5">Day &amp; Shift</th>
                  <th className="p-1.5">Vehicle / Model</th>
                  <th className="p-1.5">Operator</th>
                  <th className="p-1.5">Working Station</th>
                  <th className="p-1.5 text-right">SMU Meter</th>
                  <th className="p-1.5 text-right">Work (Hrs)</th>
                  <th className="p-1.5 text-right">Idle / Brk</th>
                  <th className="p-1.5 text-right">Fuel (L &amp; Rate)</th>
                  <th className="p-1.5 text-right">Haulage (Trips / KM)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 dark:divide-slate-800 border border-gray-300 dark:border-slate-700">
                {data.shiftLogs.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="p-4 text-center text-gray-400 italic">
                      No machinery daily shift logs recorded for this period.
                    </td>
                  </tr>
                ) : (
                  data.shiftLogs.map((s, i) => (
                    <tr key={i} className="hover:bg-gray-50/50 dark:hover:bg-slate-800/40">
                      <td className="p-1.5 font-mono whitespace-nowrap">
                        <div className="font-semibold text-gray-900 dark:text-white">
                          {formatDeterministicDate(s.logDate)}
                        </div>
                        <span className={`inline-block px-1 rounded text-[8px] font-bold ${
                          s.shiftType === "DAY" ? "bg-amber-100 text-amber-800" : "bg-indigo-100 text-indigo-800"
                        }`}>
                          {s.shiftType}
                        </span>
                      </td>
                      <td className="p-1.5">
                        <div className="font-bold text-gray-900 dark:text-white">{s.vehicleModel}</div>
                        <div className="text-[8px] text-gray-500 font-mono">
                          {s.equipmentCode} &bull; {s.plateNumber || "NO-PLATE"}
                        </div>
                      </td>
                      <td className="p-1.5 text-gray-800 dark:text-gray-200 whitespace-nowrap">
                        {s.operatorName}
                      </td>
                      <td className="p-1.5 text-gray-600 dark:text-gray-400 truncate max-w-[140px]">
                        {s.workingStation || "Jobsite Route"}
                      </td>
                      <td className="p-1.5 text-right font-mono text-[9px] text-gray-500 whitespace-nowrap">
                        {s.openingSmu.toFixed(1)} ➔ {s.closingSmu.toFixed(1)}
                      </td>
                      <td className="p-1.5 text-right font-mono font-bold text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
                        {s.workingHours.toFixed(1)} h
                      </td>
                      <td className="p-1.5 text-right font-mono text-[9px] whitespace-nowrap">
                        <span className="text-amber-600 font-semibold">{s.idleHours.toFixed(1)}h</span>
                        {" / "}
                        <span className="text-red-600 font-semibold">{s.breakdownHours.toFixed(1)}h</span>
                      </td>
                      <td className="p-1.5 text-right font-mono whitespace-nowrap">
                        <div className="font-bold text-blue-700 dark:text-blue-400">{s.fuelLiters} L</div>
                        <div className="text-[8px] text-gray-400">
                          {s.fuelBurnRate ? `${s.fuelBurnRate} L/h` : "-"}
                          {s.fuelCouponNo && ` &bull; #${s.fuelCouponNo}`}
                        </div>
                      </td>
                      <td className="p-1.5 text-right font-mono whitespace-nowrap">
                        <div className="font-semibold text-gray-900 dark:text-white">{s.tripsCount} trips</div>
                        <div className="text-[8px] text-gray-500">{s.hauledDistanceKm ? `${s.hauledDistanceKm} KM` : "-"}</div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* ========================================================================= */}
        {/* 5. FINANCIAL WORDS & COMPLIANCE FOOTER                                     */}
        {/* ========================================================================= */}
        <div className="p-3 bg-gray-50 dark:bg-slate-800/60 rounded-xl border border-gray-200 dark:border-slate-700 mb-6 text-xs">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-[10px]">
            <div>
              <span className="font-bold uppercase text-gray-500 block text-[9px]">
                Net Certified Commercial Billing in Words (English):
              </span>
              <span className="font-semibold text-blue-900 dark:text-blue-300 font-serif italic">
                {netAmountWordsEn}
              </span>
            </div>
            <div>
              <span className="font-bold uppercase text-gray-500 block text-[9px]">
                የተጣራ የኪራይ ገቢ በፊደል (አማርኛ):
              </span>
              <span className="font-semibold text-blue-900 dark:text-blue-300 font-serif">
                {netAmountWordsAm}
              </span>
            </div>
          </div>
        </div>

        {/* ========================================================================= */}
        {/* 6. 4-PARTY SIGN-OFF MATRIX WITH CIRCULAR DIGITAL STAMP                     */}
        {/* ========================================================================= */}
        <div className="relative pt-2">
          {/* Circular Stamp Watermark */}
          <div className="absolute right-12 -top-3 w-28 h-28 rounded-full border-4 border-dashed border-blue-600/30 flex flex-col items-center justify-center text-center rotate-[-12deg] pointer-events-none print:opacity-40">
            <span className="text-[8px] font-black text-blue-700 uppercase tracking-widest leading-none">
              ★ {settings.companyNameEn} ★
            </span>
            <span className="text-[9px] font-black text-blue-800 uppercase tracking-tighter my-0.5">
              ACTIVITY &amp; RENT
            </span>
            <span className="text-[7px] font-bold text-blue-600 font-mono">
              VERIFIED 2016 ዓ.ም
            </span>
          </div>

          <div className="grid grid-cols-4 gap-4 text-center text-[10px]">
            {/* Signatory 1 */}
            <div className="flex flex-col justify-between h-24 border border-gray-300 dark:border-slate-700 p-2 rounded-xl bg-gray-50/40 dark:bg-slate-800/30">
              <span className="font-bold uppercase text-gray-700 dark:text-gray-300 text-[9px]">
                Site Equipment Inspector
              </span>
              <div className="border-b border-gray-400 dark:border-slate-600 my-1 font-serif italic text-gray-600 dark:text-gray-400 text-xs">
                Ato Dawit Tadesse
              </div>
              <span className="text-[8px] text-gray-400">Signature &amp; Date</span>
            </div>

            {/* Signatory 2 */}
            <div className="flex flex-col justify-between h-24 border border-gray-300 dark:border-slate-700 p-2 rounded-xl bg-gray-50/40 dark:bg-slate-800/30">
              <span className="font-bold uppercase text-gray-700 dark:text-gray-300 text-[9px]">
                Transport / Fleet Coordinator
              </span>
              <div className="border-b border-gray-400 dark:border-slate-600 my-1 font-serif italic text-gray-600 dark:text-gray-400 text-xs">
                Ato Yonas Belay
              </div>
              <span className="text-[8px] text-gray-400">Signature &amp; Date</span>
            </div>

            {/* Signatory 3 */}
            <div className="flex flex-col justify-between h-24 border border-gray-300 dark:border-slate-700 p-2 rounded-xl bg-gray-50/40 dark:bg-slate-800/30">
              <span className="font-bold uppercase text-gray-700 dark:text-gray-300 text-[9px]">
                Plant &amp; Fleet Operations Director
              </span>
              <div className="border-b border-gray-400 dark:border-slate-600 my-1 font-serif italic text-gray-600 dark:text-gray-400 text-xs">
                Eng. Solomon Girma
              </div>
              <span className="text-[8px] text-gray-400">Signature &amp; Date</span>
            </div>

            {/* Signatory 4 */}
            <div className="flex flex-col justify-between h-24 border border-gray-300 dark:border-slate-700 p-2 rounded-xl bg-gray-50/40 dark:bg-slate-800/30">
              <span className="font-bold uppercase text-gray-700 dark:text-gray-300 text-[9px]">
                Commercial Finance Controller
              </span>
              <div className="border-b border-gray-400 dark:border-slate-600 my-1 font-serif italic text-gray-600 dark:text-gray-400 text-xs">
                Authorized Controller
              </div>
              <span className="text-[8px] text-gray-400">Signature &amp; Date</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

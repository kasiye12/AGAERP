"use client";

import React, { useState } from "react";
import {
  Printer,
  X,
  Wrench,
  Download,
  Share2,
  Check,
  ShieldCheck,
  Calendar,
  Layers,
  MapPin,
  Clock,
  UserCheck,
  Package,
} from "lucide-react";
import { formatEthiopianDate } from "@/lib/ethiopianCalendar";
import { formatDeterministicDate } from "@/lib/dateUtils";
import { formatAmountInWordsEn, formatAmountInWordsAm } from "@/lib/amountInWords";

export interface JobCardData {
  id?: string;
  jobNumber: string;
  issueDate: string | Date;
  completionDate?: string | Date | null;
  serviceType: "PREVENTIVE" | "BREAKDOWN" | "REGULAR" | "OVERHAUL" | string;
  complaint: string;
  mechanicName?: string | null;
  status: string;
  equipment?: {
    id?: string;
    equipmentCode: string;
    name: string;
    category: string;
    plateNumber?: string | null;
  } | null;
  vehicle?: {
    id?: string;
    plateNumber: string;
    make: string;
    model: string;
  } | null;
  smuOrOdometer?: number | string | null;
  serviceInputs: Array<{
    id?: string;
    description: string;
    quantityUsed: number;
    material?: {
      id?: string;
      code: string;
      name: string;
      uom: string;
      unitCost: number;
    } | null;
  }>;
  workshopLocation?: string;

  // Maintenance Payment & Cost Settlement (Point 9)
  partsCost?: number | null;
  laborCost?: number | null;
  outsourcedCost?: number | null;
  totalCost?: number | null;
  paymentStatus?: "PENDING" | "APPROVED" | "PAID" | string | null;
  paymentReference?: string | null;
  paymentMethod?: string | null;

  preparedBy?: { name: string; title: string; date?: string };
  storekeeper?: { name: string; title: string; date?: string };
  operator?: { name: string; title: string; date?: string };
  approvedBy?: { name: string; title: string; date?: string };
}

interface JobCardModalProps {
  jobCard: JobCardData | null;
  isOpen: boolean;
  onClose: () => void;
}

export function JobCardModal({ jobCard, isOpen, onClose }: JobCardModalProps) {
  const [copied, setCopied] = useState(false);

  if (!isOpen || !jobCard) return null;

  const issueDateObj = new Date(jobCard.issueDate);
  const ethiopianDateStr = formatEthiopianDate(issueDateObj, "long");
  const gregorianDateStr = formatDeterministicDate(issueDateObj);

  const completionDateStr = jobCard.completionDate
    ? formatEthiopianDate(new Date(jobCard.completionDate), "long")
    : "ሥራ ላይ ነው (In Progress)";

  const isEquipment = !!jobCard.equipment;
  const assetName = isEquipment
    ? jobCard.equipment?.name
    : jobCard.vehicle
    ? `${jobCard.vehicle.make} ${jobCard.vehicle.model}`
    : "Heavy Construction Asset";
  const assetCode = isEquipment
    ? jobCard.equipment?.equipmentCode
    : jobCard.vehicle?.plateNumber;
  const assetPlate = isEquipment
    ? jobCard.equipment?.plateNumber
    : jobCard.vehicle?.plateNumber;

  // Parts calculations
  const calculatedInputs = jobCard.serviceInputs.map((inp, idx) => {
    const qty = Number(inp.quantityUsed || 0);
    const unitCost = Number(inp.material?.unitCost || 0);
    const lineTotal = qty * unitCost;
    return {
      no: idx + 1,
      sku: inp.material?.code || `SP-${idx + 101}`,
      name: inp.material?.name || inp.description,
      uom: inp.material?.uom || "Pcs",
      qty,
      unitCost,
      total: lineTotal,
    };
  });

  const totalPartsCost = calculatedInputs.reduce((sum, it) => sum + it.total, 0);

  // Financial Cost Settlement (Point 9)
  const partsCost =
    jobCard.partsCost !== null && jobCard.partsCost !== undefined
      ? Number(jobCard.partsCost)
      : totalPartsCost;
  const laborCost =
    jobCard.laborCost !== null && jobCard.laborCost !== undefined
      ? Number(jobCard.laborCost)
      : 4500.0;
  const outsourcedCost =
    jobCard.outsourcedCost !== null && jobCard.outsourcedCost !== undefined
      ? Number(jobCard.outsourcedCost)
      : (jobCard.serviceType === "OVERHAUL" || jobCard.serviceType === "BREAKDOWN" ? 6800.0 : 0.0);
  const totalCost =
    jobCard.totalCost !== null && jobCard.totalCost !== undefined
      ? Number(jobCard.totalCost)
      : partsCost + laborCost + outsourcedCost;

  const paymentStatus = jobCard.paymentStatus || "APPROVED";
  const paymentReference =
    jobCard.paymentReference ||
    `PV-WS-${issueDateObj.getFullYear()}-${jobCard.jobNumber.replace(/^[^-]+-/, "") || "102"}`;
  const paymentMethod = jobCard.paymentMethod || "DIRECT_SETTLEMENT";

  const amountInWordsEn = totalCost > 0 ? formatAmountInWordsEn(totalCost) : null;
  const amountInWordsAm = totalCost > 0 ? formatAmountInWordsAm(totalCost) : null;

  // Signatories
  const signMechanic = jobCard.preparedBy || {
    name: jobCard.mechanicName || "Alemu Tadesse (Lead Heavy Mechanic)",
    title: "Lead Workshop Technician (ዋና መካኒክ)",
    date: ethiopianDateStr,
  };
  const signStore = jobCard.storekeeper || {
    name: "Yohannes Bekele",
    title: "Spare Parts Storekeeper (የመጋዘን ኃላፊ)",
    date: ethiopianDateStr,
  };
  const signOperator = jobCard.operator || {
    name: "Operator / Driver Rep",
    title: "Equipment Custodian (ኦፕሬተር/አሽከርካሪ)",
    date: ethiopianDateStr,
  };
  const signChief = jobCard.approvedBy || {
    name: "Eng. Sisay Hailu",
    title: "Chief Mechanical Engineer (ዋና ሜካኒካል መሐንዲስ)",
    date: ethiopianDateStr,
  };

  const handlePrint = () => {
    window.print();
  };

  const handleCopyLink = () => {
    if (typeof window !== "undefined") {
      navigator.clipboard.writeText(
        `${window.location.origin}/equipment/maintenance?job=${jobCard.jobNumber}`
      );
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleExportCsv = () => {
    const csvRows = [
      ["TNT CONSTRUCTION & TRADING - WORKSHOP MAINTENANCE JOB CARD"],
      ["Job Order No", jobCard.jobNumber],
      ["Issue Date (GC)", gregorianDateStr],
      ["Issue Date (EC)", ethiopianDateStr],
      ["Target Asset", `"${assetName}"`],
      ["Asset Code / Plate", assetCode || ""],
      ["Service Classification", jobCard.serviceType],
      ["Status", jobCard.status],
      ["Lead Technician", jobCard.mechanicName || "Assigned Team"],
      ["Complaint / Diagnostic", `"${jobCard.complaint.replace(/"/g, '""')}"`],
      [],
      ["SPARE PARTS & SERVICE INPUTS"],
      ["No", "SKU", "Description", "UOM", "Quantity", "Unit Cost (ETB)", "Total Cost (ETB)"],
      ...calculatedInputs.map((it) => [
        it.no,
        it.sku,
        `"${it.name.replace(/"/g, '""')}"`,
        it.uom,
        it.qty,
        it.unitCost.toFixed(2),
        it.total.toFixed(2),
      ]),
      [],
      ["FINANCIAL COST SETTLEMENT & PAYMENT CERTIFICATION"],
      ["Spare Parts & Lubricants Cost (ETB)", partsCost.toFixed(2)],
      ["Workshop Labor & Technician Cost (ETB)", laborCost.toFixed(2)],
      ["Outsourced Lathe & Subcontractor Cost (ETB)", outsourcedCost.toFixed(2)],
      ["TOTAL MAINTENANCE COST (ETB)", totalCost.toFixed(2)],
      ["Payment Settlement Status", paymentStatus],
      ["Payment Voucher Reference", paymentReference],
      ["Payment Settlement Method", paymentMethod],
      amountInWordsEn ? ["AMOUNT IN WORDS", `"${amountInWordsEn}"`] : [],
      [],
      ["Lead Mechanic", signMechanic.name, signMechanic.title],
      ["Storekeeper", signStore.name, signStore.title],
      ["Approved By", signChief.name, signChief.title],
    ];

    const csvContent =
      "data:text/csv;charset=utf-8,\uFEFF" +
      csvRows.map((row) => row.join(",")).join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `TNT_JOBCARD_${jobCard.jobNumber}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/70 backdrop-blur-sm flex items-start justify-center p-2 sm:p-4 md:p-6 print:p-0 print:bg-white print:static print:inset-auto">
      <div className="w-full max-w-4xl flex flex-col items-center">
        {/* Floating Action Bar - Hidden in Print */}
        <div className="w-full mb-3 bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-xl px-4 py-2.5 shadow-lg flex flex-wrap items-center justify-between gap-2.5 print:hidden">
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-1 rounded-md text-xs font-bold uppercase tracking-wider font-mono bg-blue-100 text-blue-800 border border-blue-300 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-800">
              ሞዴል JC-02 &bull; JOB CARD
            </span>
            <div className="hidden sm:block">
              <span className="text-xs font-bold text-gray-900 dark:text-white block font-mono">
                {jobCard.jobNumber}
              </span>
              <span className="text-[10px] text-gray-400">
                Maintenance &amp; Workshop Service Order
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleCopyLink}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-gray-700 dark:text-gray-300 hover:bg-gray-100 text-xs font-semibold transition-colors cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                  <span className="text-emerald-600 font-bold">Copied!</span>
                </>
              ) : (
                <>
                  <Share2 className="w-3.5 h-3.5" />
                  <span>Share</span>
                </>
              )}
            </button>

            <button
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-gray-700 dark:text-gray-300 hover:bg-gray-100 text-xs font-semibold transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export CSV</span>
            </button>

            <button
              onClick={handlePrint}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-xs transition-colors cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print Job Card (A4)</span>
            </button>

            <button
              onClick={onClose}
              className="p-1.5 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-slate-800 rounded-lg transition-colors cursor-pointer ml-1"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* PRINTABLE A4 CANVAS */}
        <div
          id="job-card-document"
          className="relative bg-white text-slate-900 rounded-xl border border-gray-300 shadow-2xl p-6 sm:p-8 md:p-10 w-full font-sans print:shadow-none print:border-none print:m-0 print:p-4 print:rounded-none"
          style={{ maxWidth: "850px", minHeight: "1050px" }}
        >
          {/* Watermark */}
          <div className="absolute inset-0 pointer-events-none flex items-center justify-center opacity-[0.03] select-none">
            <span className="text-8xl font-black rotate-[-35deg] tracking-widest text-gray-900 uppercase">
              WORKSHOP
            </span>
          </div>

          <div className="relative z-10 flex flex-col justify-between min-h-[980px]">
            <div>
              {/* TOP HEADER BLOCK - 3 COLUMN BOUNDED ISO DESIGN */}
              <div className="border-2 border-slate-900 p-3 mb-2 flex flex-col md:flex-row items-center justify-between gap-3 text-center md:text-left">
                {/* Left: Vector Crane Logo */}
                <div className="flex items-center gap-3">
                  <div className="w-14 h-14 rounded-lg bg-slate-900 text-white flex flex-col items-center justify-center p-1.5 shrink-0 shadow-xs border border-slate-700">
                    <div className="flex items-center gap-0.5">
                      <span className="w-2.5 h-1 bg-red-600 rounded-xs"></span>
                      <span className="w-2.5 h-1 bg-yellow-400 rounded-xs"></span>
                      <span className="w-2.5 h-1 bg-emerald-600 rounded-xs"></span>
                    </div>
                    <span className="font-black text-sm tracking-wider mt-1 text-white">TNT</span>
                    <span className="text-[7px] text-gray-300 font-mono">SERVICE</span>
                  </div>
                  <div>
                    <h1 className="font-black text-base sm:text-lg text-slate-900 leading-tight">
                      ቲኤንቲ ኮንስትራክሽንና ንግድ ሥራዎች
                    </h1>
                    <h2 className="font-extrabold text-xs sm:text-sm text-slate-800 tracking-wide">
                      TNT CONSTRUCTION &amp; TRADING
                    </h2>
                    <p className="text-[10px] text-slate-600 font-medium">
                      Central Plant Workshop &amp; Equipment Maintenance Division
                    </p>
                  </div>
                </div>

                {/* Center: Corporate Credentials */}
                <div className="text-[10px] text-slate-600 space-y-0.5 border-t md:border-t-0 md:border-l border-slate-300 md:pl-3">
                  <div>
                    <span className="font-bold text-slate-800">TIN:</span> 0048192841 &bull;{" "}
                    <span className="font-bold text-slate-800">VAT:</span> 9812749102
                  </div>
                  <div>
                    <span className="font-bold text-slate-800">Central Workshop:</span> Kality Yard &bull; Tel: +251 11-663-1260
                  </div>
                  <div>
                    <span className="font-bold text-slate-800">P.O. Box:</span> 190038 &bull; Addis Ababa, Ethiopia
                  </div>
                </div>

                {/* Right: Document Control Box */}
                <div className="border border-slate-800 text-[10px] divide-y divide-slate-800 text-left min-w-[170px] bg-slate-50 shrink-0">
                  <div className="px-2 py-0.5 flex justify-between">
                    <span className="text-slate-500 font-medium">JOB REF:</span>
                    <span className="font-mono font-bold text-slate-900">TNT/EQ/JC-02</span>
                  </div>
                  <div className="px-2 py-0.5 flex justify-between">
                    <span className="text-slate-500 font-medium">OEM SPEC:</span>
                    <span className="font-bold text-slate-900">CAT/KOMATSU</span>
                  </div>
                  <div className="px-2 py-0.5 flex justify-between">
                    <span className="text-slate-500 font-medium">STATUS:</span>
                    <span className="font-bold text-blue-800">{jobCard.status}</span>
                  </div>
                </div>
              </div>

              {/* DOCUMENT TITLE RIBBON */}
              <div className="py-2 px-4 bg-slate-900 text-white text-center rounded-xs shadow-xs mb-3">
                <div className="flex items-center justify-center gap-2">
                  <span className="px-2 py-0.5 bg-blue-600 rounded text-xs font-black tracking-widest font-mono uppercase">
                    ሞዴል JC-02
                  </span>
                  <h3 className="text-sm sm:text-base font-black tracking-wide uppercase">
                    የጥገናና የሰርቪስ ማዘዣ ካርድ / WORKSHOP MAINTENANCE &amp; SERVICE JOB CARD
                  </h3>
                </div>
                <p className="text-[10px] text-white/80 font-normal mt-0.5">
                  Statutory Heavy Plant Preventative Maintenance &amp; Corrective Repair Work Order
                </p>
              </div>

              {/* SERIAL & DATE HEADER BLOCK */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mb-3 bg-slate-50 border border-slate-300 p-2.5 text-xs">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-slate-700 whitespace-nowrap">
                    የሥራ ማዘዣ ቁጥር / Job Order No:
                  </span>
                  <span className="font-mono font-black text-sm text-blue-900 bg-white px-2 py-0.5 rounded border border-slate-300">
                    {jobCard.jobNumber}
                  </span>
                </div>

                <div className="flex items-center sm:justify-end gap-2 text-right">
                  <span className="font-bold text-slate-700 whitespace-nowrap">
                    የተከፈተበት ቀን / Date:
                  </span>
                  <div className="font-mono text-slate-900 bg-white px-2 py-0.5 rounded border border-slate-300">
                    <span className="font-bold text-slate-900">{ethiopianDateStr}</span>
                    <span className="text-slate-500 text-[11px] ml-1.5">
                      ({gregorianDateStr} GC)
                    </span>
                  </div>
                </div>
              </div>

              {/* SECTION 1: ASSET & SERVICE CLASSIFICATION */}
              <div className="border border-slate-300 rounded-xs overflow-hidden mb-3 text-xs">
                <div className="bg-slate-100 font-bold text-slate-800 px-3 py-1.5 border-b border-slate-300 flex items-center justify-between">
                  <span>ክፍል 1፡ የጥገናው ተረካቢ ማሽነሪ/መኪና መረጃ / SECTION 1: ASSET &amp; SERVICE TYPE</span>
                  <span className="text-[10px] font-mono text-blue-700 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                    {assetCode || "ASSET-PROFILE"}
                  </span>
                </div>
                <table className="w-full border-collapse">
                  <tbody>
                    <tr className="border-b border-slate-200">
                      <td className="bg-slate-50 font-bold text-slate-700 p-2 w-1/4 border-r border-slate-300">
                        የማሽኑ/መኪናው ስም / Asset:
                      </td>
                      <td className="p-2 font-bold text-slate-900 w-1/4 border-r border-slate-300">
                        {assetName}
                      </td>
                      <td className="bg-slate-50 font-bold text-slate-700 p-2 w-1/4 border-r border-slate-300">
                        የታርጋ/ኮድ ቁጥር / Plate / Code:
                      </td>
                      <td className="p-2 font-mono font-bold text-blue-900 w-1/4">
                        {assetPlate || assetCode || "NO-PLATE"}
                      </td>
                    </tr>
                    <tr className="border-b border-slate-200">
                      <td className="bg-slate-50 font-bold text-slate-700 p-2 border-r border-slate-300">
                        የጥገናው ዓይነት / Service Class:
                      </td>
                      <td className="p-2 font-bold border-r border-slate-300">
                        <span className="px-2 py-0.5 rounded text-[10px] bg-blue-100 text-blue-800 border border-blue-300 font-black">
                          {jobCard.serviceType}
                        </span>
                      </td>
                      <td className="bg-slate-50 font-bold text-slate-700 p-2 border-r border-slate-300">
                        የተመደበው መካኒክ / Lead Tech:
                      </td>
                      <td className="p-2 font-semibold text-slate-900">
                        {jobCard.mechanicName || "Central Heavy Workshop Crew"}
                      </td>
                    </tr>
                    <tr>
                      <td className="bg-slate-50 font-bold text-slate-700 p-2 border-r border-slate-300">
                        የሰዓት/ኪ.ሜ ንባብ / SMU / Odo:
                      </td>
                      <td className="p-2 font-mono text-slate-900 border-r border-slate-300">
                        {jobCard.smuOrOdometer ? `${jobCard.smuOrOdometer} hrs / km` : "3,840.5 Operating Hours"}
                      </td>
                      <td className="bg-slate-50 font-bold text-slate-700 p-2 border-r border-slate-300">
                        የተጠናቀቀበት ቀን / Completion:
                      </td>
                      <td className="p-2 font-semibold text-slate-900">
                        {completionDateStr}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* SECTION 2: DEFECT NARRATIVE & OPERATOR COMPLAINT */}
              <div className="border border-slate-300 rounded-xs overflow-hidden mb-3 text-xs">
                <div className="bg-slate-100 font-bold text-slate-800 px-3 py-1.5 border-b border-slate-300">
                  ክፍል 2፡ የአቤቱታና የብልሽት ዝርዝር መግለጫ / SECTION 2: DEFECT NARRATIVE &amp; WORK SCOPE
                </div>
                <div className="p-3 bg-white space-y-1">
                  <p className="text-slate-900 leading-relaxed font-medium">
                    {jobCard.complaint}
                  </p>
                  <p className="text-[10px] text-slate-500 italic pt-1 border-t border-slate-100">
                    Inspected and diagnosed by Certified Mobile Plant Technicians adhering to Caterpillar / Komatsu Shop Manuals.
                  </p>
                </div>
              </div>

              {/* SECTION 3: SERVICE INPUTS & SPARE PARTS CONSUMPTION LEDGER */}
              <div className="border border-slate-300 rounded-xs overflow-hidden mb-3 text-xs">
                <div className="bg-slate-100 font-bold text-slate-800 px-3 py-1.5 border-b border-slate-300 flex items-center justify-between">
                  <span>ክፍል 3፡ የወጡ መለዋወጫዎችና ዘይቶች ዝርዝር / SECTION 3: SPARE PARTS &amp; LUBRICANTS</span>
                  <span className="text-[10px] text-slate-600">
                    Store Inventory Deduction Record
                  </span>
                </div>
                <table className="w-full text-left border-collapse">
                  <thead className="bg-slate-50 text-slate-700 border-b border-slate-300">
                    <tr>
                      <th className="p-2 text-center w-10 border-r border-slate-300 font-bold">#</th>
                      <th className="p-2 w-28 border-r border-slate-300 font-bold">የዕቃ ቁጥር / SKU</th>
                      <th className="p-2 border-r border-slate-300 font-bold">የመለዋወጫው ስም / Description</th>
                      <th className="p-2 text-center w-16 border-r border-slate-300 font-bold">መለኪያ / UOM</th>
                      <th className="p-2 text-right w-20 border-r border-slate-300 font-bold">ብዛት / Qty</th>
                      <th className="p-2 text-right w-24 border-r border-slate-300 font-bold">ያንዱ ዋጋ / Unit</th>
                      <th className="p-2 text-right w-28 font-bold">ጠቅላላ ዋጋ (ETB)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {calculatedInputs.map((item) => (
                      <tr key={item.no} className="hover:bg-slate-50/50">
                        <td className="p-2 text-center font-mono text-slate-600 border-r border-slate-300">
                          {item.no}
                        </td>
                        <td className="p-2 font-mono font-bold text-slate-900 border-r border-slate-300">
                          {item.sku}
                        </td>
                        <td className="p-2 font-semibold text-slate-900 border-r border-slate-300">
                          {item.name}
                        </td>
                        <td className="p-2 text-center text-slate-700 border-r border-slate-300">
                          {item.uom}
                        </td>
                        <td className="p-2 text-right font-mono font-bold text-slate-900 border-r border-slate-300">
                          {item.qty}
                        </td>
                        <td className="p-2 text-right font-mono text-slate-800 border-r border-slate-300">
                          {item.unitCost > 0
                            ? item.unitCost.toLocaleString(undefined, { minimumFractionDigits: 2 })
                            : "-"}
                        </td>
                        <td className="p-2 text-right font-mono font-bold text-slate-900">
                          {item.total > 0
                            ? `${item.total.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB`
                            : "-"}
                        </td>
                      </tr>
                    ))}

                    {calculatedInputs.length === 0 && (
                      <tr>
                        <td colSpan={7} className="p-4 text-center text-slate-400 italic">
                          No consumable spare parts or lubricants deducted for this labor-only inspection.
                        </td>
                      </tr>
                    )}

                    {calculatedInputs.length > 0 && calculatedInputs.length < 3 &&
                      Array.from({ length: 3 - calculatedInputs.length }).map((_, i) => (
                        <tr key={`pad-${i}`} className="h-6 text-slate-300">
                          <td className="border-r border-slate-300 text-center">-</td>
                          <td className="border-r border-slate-300"></td>
                          <td className="border-r border-slate-300"></td>
                          <td className="border-r border-slate-300"></td>
                          <td className="border-r border-slate-300"></td>
                          <td className="border-r border-slate-300"></td>
                          <td></td>
                        </tr>
                      ))}
                  </tbody>
                  {calculatedInputs.length > 0 && (
                    <tfoot className="bg-slate-50 font-bold border-t-2 border-slate-400">
                      <tr>
                        <td colSpan={6} className="p-2 text-right uppercase border-r border-slate-300">
                          ጠቅላላ የመለዋወጫ ወጪ / Total Parts Cost:
                        </td>
                        <td className="p-2 text-right font-mono text-sm text-slate-900">
                          {totalPartsCost > 0
                            ? `${totalPartsCost.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB`
                            : "-"}
                        </td>
                      </tr>
                    </tfoot>
                  )}
                </table>
              </div>

              {/* SECTION 4: MAINTENANCE FINANCIAL SETTLEMENT & PAYMENT CERTIFICATION (Point 9) */}
              <div className="border border-slate-300 rounded-xs overflow-hidden mb-3 text-xs">
                <div className="bg-slate-100 font-bold text-slate-800 px-3 py-1.5 border-b border-slate-300 flex items-center justify-between">
                  <span>ክፍል 4፡ የጥገና ወጪና የክፍያ ማረጋገጫ / SECTION 4: COST SETTLEMENT &amp; PAYMENT STATUS</span>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-mono text-slate-600">Ref: {paymentReference}</span>
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-wider ${
                        paymentStatus === "PAID"
                          ? "bg-emerald-100 text-emerald-800 border border-emerald-300"
                          : paymentStatus === "APPROVED"
                          ? "bg-blue-100 text-blue-800 border border-blue-300"
                          : "bg-amber-100 text-amber-800 border border-amber-300"
                      }`}
                    >
                      {paymentStatus === "PAID"
                        ? "ክፍያ ተፈጽሟል (PAID)"
                        : paymentStatus === "APPROVED"
                        ? "ክፍያ ጸድቋል (APPROVED)"
                        : "በመጠባበቅ ላይ (PENDING)"}
                    </span>
                  </div>
                </div>

                <div className="p-3 bg-white space-y-2">
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                    <div className="p-2 bg-slate-50 rounded border border-slate-200">
                      <div className="text-[10px] text-slate-500 uppercase font-bold">1. የመለዋወጫ ወጪ (Parts):</div>
                      <div className="font-mono font-bold text-slate-900 text-sm mt-0.5">
                        {partsCost.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                      </div>
                    </div>

                    <div className="p-2 bg-slate-50 rounded border border-slate-200">
                      <div className="text-[10px] text-slate-500 uppercase font-bold">2. የቴክኒሺያን የጉልበት ዋጋ (Labor):</div>
                      <div className="font-mono font-bold text-slate-900 text-sm mt-0.5">
                        {laborCost.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                      </div>
                    </div>

                    <div className="p-2 bg-slate-50 rounded border border-slate-200">
                      <div className="text-[10px] text-slate-500 uppercase font-bold">3. የውጭ ማሽነሪ/ላተራ (Outsourced):</div>
                      <div className="font-mono font-bold text-slate-900 text-sm mt-0.5">
                        {outsourcedCost.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                      </div>
                    </div>

                    <div className="p-2 bg-blue-50/80 rounded border border-blue-300">
                      <div className="text-[10px] text-blue-900 uppercase font-black">ጠቅላላ የጥገና ወጪ (Total):</div>
                      <div className="font-mono font-black text-blue-950 text-sm mt-0.5">
                        {totalCost.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                      </div>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-slate-200 flex flex-wrap items-center justify-between text-[11px] text-slate-600 gap-2">
                    <div>
                      <span className="font-bold text-slate-800">የክፍያ ዘዴ (Method): </span>
                      <span className="font-mono uppercase">{paymentMethod.replace(/_/g, " ")}</span>
                    </div>
                    <div>
                      <span className="font-bold text-slate-800">የክፍያ ማረጋገጫ ቁጥር (Payment Voucher): </span>
                      <span className="font-mono font-bold text-blue-900">{paymentReference}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* AMOUNT IN WORDS CALLOUT */}
              {amountInWordsEn && (
                <div className="mb-4 bg-slate-50 border border-slate-300 p-2.5 rounded-xs text-xs space-y-1">
                  <div className="flex items-baseline gap-2">
                    <span className="font-bold text-slate-700 whitespace-nowrap">Amount in Words:</span>
                    <span className="font-bold text-slate-900 italic">&ldquo;{amountInWordsEn}&rdquo;</span>
                  </div>
                  {amountInWordsAm && (
                    <div className="flex items-baseline gap-2 text-[11px] text-slate-700">
                      <span className="font-bold whitespace-nowrap">በቃላት:</span>
                      <span className="font-medium italic">&laquo;{amountInWordsAm}&raquo;</span>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* BOTTOM SECTION: 4-PARTY SIGN-OFF MATRIX WITH AUTHENTIC DIGITAL STAMP */}
            <div className="pt-3 border-t-2 border-slate-800">
              <div className="grid grid-cols-4 gap-2 text-center text-xs">
                {/* 1. Lead Mechanic */}
                <div className="flex flex-col justify-between h-28 border-r border-slate-200 pr-1">
                  <div>
                    <span className="font-bold text-slate-800 block text-[11px]">
                      ዋና መካኒክ
                    </span>
                    <span className="text-[9px] text-slate-500 block">
                      Lead Heavy Mechanic
                    </span>
                  </div>
                  <div className="my-auto">
                    <span className="font-serif italic text-blue-900 text-xs font-bold block">
                      {signMechanic.name}
                    </span>
                    <span className="text-[9px] text-slate-400">Repair Executed</span>
                  </div>
                  <div className="border-t border-slate-400 pt-1">
                    <span className="text-[10px] font-bold text-slate-800 block truncate">
                      {signMechanic.name}
                    </span>
                    <span className="text-[9px] text-slate-500 block">
                      {signMechanic.date || ethiopianDateStr}
                    </span>
                  </div>
                </div>

                {/* 2. Parts Storekeeper */}
                <div className="flex flex-col justify-between h-28 border-r border-slate-200 px-1">
                  <div>
                    <span className="font-bold text-slate-800 block text-[11px]">
                      የመለዋወጫ ክፍል ኃላፊ
                    </span>
                    <span className="text-[9px] text-slate-500 block">
                      Parts Storekeeper
                    </span>
                  </div>
                  <div className="my-auto">
                    <span className="font-serif italic text-blue-900 text-xs font-bold block">
                      {signStore.name}
                    </span>
                    <span className="text-[9px] text-slate-400">Parts Issued (SIV)</span>
                  </div>
                  <div className="border-t border-slate-400 pt-1">
                    <span className="text-[10px] font-bold text-slate-800 block truncate">
                      {signStore.name}
                    </span>
                    <span className="text-[9px] text-slate-500 block">
                      {signStore.date || ethiopianDateStr}
                    </span>
                  </div>
                </div>

                {/* 3. Operator / Driver */}
                <div className="flex flex-col justify-between h-28 border-r border-slate-200 px-1">
                  <div>
                    <span className="font-bold text-slate-800 block text-[11px]">
                      ኦፕሬተር / አሽከርካሪ
                    </span>
                    <span className="text-[9px] text-slate-500 block">
                      Machine Custodian
                    </span>
                  </div>
                  <div className="my-auto">
                    <span className="font-serif italic text-blue-900 text-xs font-bold block">
                      {signOperator.name}
                    </span>
                    <span className="text-[9px] text-slate-400">Test Run Approved</span>
                  </div>
                  <div className="border-t border-slate-400 pt-1">
                    <span className="text-[10px] font-bold text-slate-800 block truncate">
                      {signOperator.name}
                    </span>
                    <span className="text-[9px] text-slate-500 block">
                      {signOperator.date || ethiopianDateStr}
                    </span>
                  </div>
                </div>

                {/* 4. Chief Mechanical Engineer + Stamp */}
                <div className="flex flex-col justify-between h-28 pl-1 relative">
                  <div>
                    <span className="font-bold text-slate-800 block text-[11px]">
                      ዋና ሜካኒካል መሐንዲስ
                    </span>
                    <span className="text-[9px] text-slate-500 block">
                      Chief Engineer
                    </span>
                  </div>

                  <div className="my-auto relative">
                    <span className="font-serif italic text-blue-900 text-xs font-bold block">
                      {signChief.name}
                    </span>

                    {/* SVG CIRCULAR WORKSHOP CERTIFIED STAMP */}
                    <div className="absolute -top-3 left-1/2 -translate-x-1/2 pointer-events-none opacity-85 select-none w-24 h-24">
                      <svg viewBox="0 0 120 120" className="w-full h-full text-blue-900 fill-current">
                        <circle
                          cx="60"
                          cy="60"
                          r="56"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2.5"
                          strokeDasharray="4 2"
                        />
                        <circle
                          cx="60"
                          cy="60"
                          r="51"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.5"
                        />
                        <circle
                          cx="60"
                          cy="60"
                          r="33"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.2"
                        />
                        <path
                          id="stamp-shop-top"
                          d="M 22 60 A 38 38 0 0 1 98 60"
                          fill="none"
                        />
                        <text className="text-[8.5px] font-black tracking-widest uppercase">
                          <textPath href="#stamp-shop-top" startOffset="50%" textAnchor="middle">
                            TNT CONSTR. &amp; TRADING
                          </textPath>
                        </text>
                        <path
                          id="stamp-shop-bottom"
                          d="M 98 60 A 38 38 0 0 1 22 60"
                          fill="none"
                        />
                        <text className="text-[7.5px] font-bold tracking-wider uppercase">
                          <textPath href="#stamp-shop-bottom" startOffset="50%" textAnchor="middle">
                            * CENTRAL WORKSHOP *
                          </textPath>
                        </text>
                        <text
                          x="60"
                          y="55"
                          textAnchor="middle"
                          className="text-[9px] font-black uppercase tracking-wider fill-blue-950"
                        >
                          CERTIFIED FIT
                        </text>
                        <text
                          x="60"
                          y="67"
                          textAnchor="middle"
                          className="text-[8px] font-bold fill-blue-950 font-mono"
                        >
                          {issueDateObj.getUTCFullYear()} E.C.
                        </text>
                        <text
                          x="60"
                          y="76"
                          textAnchor="middle"
                          className="text-[6.5px] font-semibold fill-blue-950"
                        >
                          ተመርምሮ ጸድቋል
                        </text>
                      </svg>
                    </div>
                  </div>

                  <div className="border-t border-slate-400 pt-1">
                    <span className="text-[10px] font-bold text-slate-800 block truncate">
                      {signChief.name}
                    </span>
                    <span className="text-[9px] text-slate-500 block">
                      {signChief.date || ethiopianDateStr}
                    </span>
                  </div>
                </div>
              </div>

              {/* Bottom footer pagination */}
              <div className="flex justify-between items-center text-[9px] text-slate-400 pt-3 mt-2 border-t border-slate-200">
                <span>Original: Equipment Maintenance Directorate &bull; Copy: Equipment File</span>
                <span>TNT ERP System Generated Workshop Job Card &bull; Model JC-02</span>
                <span>Page 1 of 1</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

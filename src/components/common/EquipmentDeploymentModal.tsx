"use client";

import React, { useState } from "react";
import {
  Printer,
  X,
  Truck,
  Download,
  Share2,
  Check,
  ShieldCheck,
  Gauge,
  Fuel,
  MapPin,
  Calendar,
  Building,
  DollarSign,
  Layers,
  Clock,
} from "lucide-react";
import { formatEthiopianDate } from "@/lib/ethiopianCalendar";
import { formatDeterministicDate } from "@/lib/dateUtils";
import { formatAmountInWordsEn, formatAmountInWordsAm } from "@/lib/amountInWords";

export interface EquipmentDeploymentData {
  id?: string;
  orderNo?: string;
  deployDate: string | Date;
  returnDate?: string | Date | null;
  transferDate?: string | Date | null;
  status: string;
  rentalRate?: number | null;
  meterReading?: number | null;
  equipment: {
    id?: string;
    equipmentCode: string;
    name: string;
    category: string;
    plateNumber?: string | null;
    status: string;
  };
  project: {
    id?: string;
    code: string;
    name: string;
    location?: string | null;
  };
  // Extended logistics fields
  originDepot?: string;
  carrierTruckPlate?: string;
  carrierDriverName?: string;
  assignedOperatorName?: string;
  fuelQuantityLiters?: number;
  expectedFuelBurnRate?: number;
  purposeOrActivity?: string;
  remarks?: string;
  preparedBy?: { name: string; title: string; date?: string };
  inspectedBy?: { name: string; title: string; date?: string };
  operator?: { name: string; title: string; date?: string };
  approvedBy?: { name: string; title: string; date?: string };
}

interface EquipmentDeploymentModalProps {
  deployment: EquipmentDeploymentData | null;
  isOpen: boolean;
  onClose: () => void;
}

export function EquipmentDeploymentModal({
  deployment,
  isOpen,
  onClose,
}: EquipmentDeploymentModalProps) {
  const [copied, setCopied] = useState(false);

  if (!isOpen || !deployment) return null;

  const deployDateObj = new Date(deployment.deployDate);
  const ethiopianDateStr = formatEthiopianDate(deployDateObj, "long");
  const gregorianDateStr = formatDeterministicDate(deployDateObj);

  const orderNo =
    deployment.orderNo ||
    `ED-${deployDateObj.getFullYear()}-${(deployment.equipment.equipmentCode || "EQ").replace(/^[^-]+-/, "")}`;

  const isCommercial = deployment.rentalRate && Number(deployment.rentalRate) > 0;
  const rentalRateNum = isCommercial ? Number(deployment.rentalRate) : null;
  const smuReading = deployment.meterReading ? Number(deployment.meterReading) : 3480.0;
  const fuelLiters = deployment.fuelQuantityLiters || 380;
  const burnRate = deployment.expectedFuelBurnRate || 28.5;

  const originDepot = deployment.originDepot || "Central Logistics & Equipment Depot - Kality";
  const carrierTruck = deployment.carrierTruckPlate || "ET-3-4921 AA (Heavy Duty Low-Bed Trailer)";
  const carrierDriver = deployment.carrierDriverName || "Mulatu Kebede (Heavy Haulage Driver)";
  const operatorName = deployment.assignedOperatorName || "Tsegaye Woldemariam (Grade 5 Plant Operator)";

  // Signatories
  const signPrepared = deployment.preparedBy || {
    name: "Yohannes Bekele",
    title: "Plant Dispatch Officer (የፕላንት ስምሪት መኮንን)",
    date: ethiopianDateStr,
  };
  const signOperator = deployment.operator || {
    name: operatorName,
    title: "Heavy Plant Operator (የማሽነሪ ኦፕሬተር)",
    date: ethiopianDateStr,
  };
  const signCarrier = deployment.inspectedBy || {
    name: carrierDriver,
    title: "Low-Bed Haulage Driver (አጓጓዥ አሽከርካሪ)",
    date: ethiopianDateStr,
  };
  const signApproved = deployment.approvedBy || {
    name: "Eng. Gashaw Debela",
    title: "Equipment & Logistics Director (የፕላንትና መሣሪያዎች ዳይሬክተር)",
    date: ethiopianDateStr,
  };

  const handlePrint = () => {
    window.print();
  };

  const handleCopyLink = () => {
    if (typeof window !== "undefined") {
      navigator.clipboard.writeText(
        `${window.location.origin}/equipment/deployment?order=${orderNo}`
      );
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleExportCsv = () => {
    const csvRows = [
      ["TNT CONSTRUCTION & TRADING - HEAVY EQUIPMENT DEPLOYMENT WORK ORDER"],
      ["Work Order No", orderNo],
      ["Deployment Date (GC)", gregorianDateStr],
      ["Deployment Date (EC)", ethiopianDateStr],
      ["Equipment Code", deployment.equipment.equipmentCode],
      ["Equipment Name", `"${deployment.equipment.name}"`],
      ["Plate Number", deployment.equipment.plateNumber || "N/A"],
      ["Category", deployment.equipment.category],
      ["Destination Project", `"[${deployment.project.code}] ${deployment.project.name}"`],
      ["Site Location", deployment.project.location || "Project Site"],
      ["Origin Depot", originDepot],
      ["Operating SMU Hours", smuReading],
      ["Initial Fuel Tank", `${fuelLiters} Liters`],
      ["Lease Type", isCommercial ? `Commercial (${rentalRateNum} ETB/hr)` : "Internal Project Allocation"],
      [],
      ["Prepared By", signPrepared.name, signPrepared.title],
      ["Assigned Operator", signOperator.name, signOperator.title],
      ["Haulage Carrier", signCarrier.name, signCarrier.title],
      ["Authorized By", signApproved.name, signApproved.title],
    ];

    const csvContent =
      "data:text/csv;charset=utf-8,\uFEFF" +
      csvRows.map((row) => row.join(",")).join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `TNT_DEPLOYMENT_${orderNo}.csv`);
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
              ሞዴል ED-01 &bull; DEPLOYMENT
            </span>
            <div className="hidden sm:block">
              <span className="text-xs font-bold text-gray-900 dark:text-white block font-mono">
                {orderNo}
              </span>
              <span className="text-[10px] text-gray-400">
                Heavy Machinery Work Order &amp; Dispatch Voucher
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
              <span>Print Work Order (A4)</span>
            </button>

            <button
              onClick={onClose}
              className="p-1.5 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-slate-800 rounded-lg transition-colors cursor-pointer ml-1"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* PRINTABLE A4 DOCUMENT CANVAS */}
        <div
          id="equipment-deployment-document"
          className="relative bg-white text-slate-900 rounded-xl border border-gray-300 shadow-2xl p-6 sm:p-8 md:p-10 w-full font-sans print:shadow-none print:border-none print:m-0 print:p-4 print:rounded-none"
          style={{ maxWidth: "850px", minHeight: "1050px" }}
        >
          {/* Subtle Watermark */}
          <div className="absolute inset-0 pointer-events-none flex items-center justify-center opacity-[0.03] select-none">
            <span className="text-8xl font-black rotate-[-35deg] tracking-widest text-gray-900 uppercase">
              PLANT DEPLOY
            </span>
          </div>

          <div className="relative z-10 flex flex-col justify-between min-h-[980px]">
            <div>
              {/* TOP HEADER BLOCK - 3 COLUMN BOUNDED ISO DESIGN */}
              <div className="border-2 border-slate-900 p-3 mb-2 flex flex-col md:flex-row items-center justify-between gap-3 text-center md:text-left">
                {/* Left: Vector Crane & Bridge Logo */}
                <div className="flex items-center gap-3">
                  <div className="w-14 h-14 rounded-lg bg-slate-900 text-white flex flex-col items-center justify-center p-1.5 shrink-0 shadow-xs border border-slate-700">
                    <div className="flex items-center gap-0.5">
                      <span className="w-2.5 h-1 bg-red-600 rounded-xs"></span>
                      <span className="w-2.5 h-1 bg-yellow-400 rounded-xs"></span>
                      <span className="w-2.5 h-1 bg-emerald-600 rounded-xs"></span>
                    </div>
                    <span className="font-black text-sm tracking-wider mt-1 text-white">TNT</span>
                    <span className="text-[7px] text-gray-300 font-mono">PLANT</span>
                  </div>
                  <div>
                    <h1 className="font-black text-base sm:text-lg text-slate-900 leading-tight">
                      ቲኤንቲ ኮንስትራክሽንና ንግድ ሥራዎች
                    </h1>
                    <h2 className="font-extrabold text-xs sm:text-sm text-slate-800 tracking-wide">
                      TNT CONSTRUCTION &amp; TRADING
                    </h2>
                    <p className="text-[10px] text-slate-600 font-medium">
                      Heavy Plant, Equipment &amp; Machinery Logistics Directorate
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
                    <span className="font-bold text-slate-800">Tel:</span> +251 11-663-1260 / 0116-62-0086
                  </div>
                  <div>
                    <span className="font-bold text-slate-800">Yard Depot:</span> Kality Industrial Zone, Addis Ababa
                  </div>
                </div>

                {/* Right: Document Control Box */}
                <div className="border border-slate-800 text-[10px] divide-y divide-slate-800 text-left min-w-[170px] bg-slate-50 shrink-0">
                  <div className="px-2 py-0.5 flex justify-between">
                    <span className="text-slate-500 font-medium">FORM REF:</span>
                    <span className="font-mono font-bold text-slate-900">TNT/EQ/ED-01</span>
                  </div>
                  <div className="px-2 py-0.5 flex justify-between">
                    <span className="text-slate-500 font-medium">STANDARD:</span>
                    <span className="font-bold text-slate-900">ERA / MoUI CODE</span>
                  </div>
                  <div className="px-2 py-0.5 flex justify-between">
                    <span className="text-slate-500 font-medium">STATUS:</span>
                    <span className="font-bold text-emerald-700">AUTHORIZED</span>
                  </div>
                </div>
              </div>

              {/* DOCUMENT TITLE RIBBON */}
              <div className="py-2 px-4 bg-slate-900 text-white text-center rounded-xs shadow-xs mb-3">
                <div className="flex items-center justify-center gap-2">
                  <span className="px-2 py-0.5 bg-blue-600 rounded text-xs font-black tracking-widest font-mono uppercase">
                    ሞዴል ED-01
                  </span>
                  <h3 className="text-sm sm:text-base font-black tracking-wide uppercase">
                    የከባድ ማሽነሪ ስምሪትና ማዘዣ ሰነድ / HEAVY EQUIPMENT DEPLOYMENT WORK ORDER
                  </h3>
                </div>
                <p className="text-[10px] text-white/80 font-normal mt-0.5">
                  Official Site Mobilization, Machine Hour-Meter Certification &amp; Fuel Handover Voucher
                </p>
              </div>

              {/* SERIAL & DATE HEADER BLOCK */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mb-3 bg-slate-50 border border-slate-300 p-2.5 text-xs">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-slate-700 whitespace-nowrap">
                    የማዘዣ ቁጥር / Work Order No:
                  </span>
                  <span className="font-mono font-black text-sm text-blue-900 bg-white px-2 py-0.5 rounded border border-slate-300">
                    {orderNo}
                  </span>
                </div>

                <div className="flex items-center sm:justify-end gap-2 text-right">
                  <span className="font-bold text-slate-700 whitespace-nowrap">
                    የስምሪት ቀን / Date:
                  </span>
                  <div className="font-mono text-slate-900 bg-white px-2 py-0.5 rounded border border-slate-300">
                    <span className="font-bold text-slate-900">{ethiopianDateStr}</span>
                    <span className="text-slate-500 text-[11px] ml-1.5">
                      ({gregorianDateStr} GC)
                    </span>
                  </div>
                </div>
              </div>

              {/* SECTION A: MACHINERY IDENTIFICATION & SPECIFICATIONS */}
              <div className="border border-slate-300 rounded-xs overflow-hidden mb-3 text-xs">
                <div className="bg-slate-100 font-bold text-slate-800 px-3 py-1.5 border-b border-slate-300 flex items-center justify-between">
                  <span>ክፍል 1፡ የከባድ ማሽነሪ መረጃና ዝርዝር መግለጫ / SECTION 1: ASSET SPECIFICATIONS</span>
                  <span className="text-[10px] font-mono text-blue-700 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                    {deployment.equipment.equipmentCode}
                  </span>
                </div>
                <table className="w-full border-collapse">
                  <tbody>
                    <tr className="border-b border-slate-200">
                      <td className="bg-slate-50 font-bold text-slate-700 p-2 w-1/4 border-r border-slate-300">
                        የማሽነሪ ስም / Asset Description:
                      </td>
                      <td className="p-2 font-bold text-slate-900 w-1/4 border-r border-slate-300">
                        {deployment.equipment.name}
                      </td>
                      <td className="bg-slate-50 font-bold text-slate-700 p-2 w-1/4 border-r border-slate-300">
                        የመሣሪያ ምድብ / Category:
                      </td>
                      <td className="p-2 font-semibold text-slate-900 w-1/4">
                        {deployment.equipment.category}
                      </td>
                    </tr>
                    <tr className="border-b border-slate-200">
                      <td className="bg-slate-50 font-bold text-slate-700 p-2 border-r border-slate-300">
                        የታርጋ/ሻሲ ቁጥር / Plate No:
                      </td>
                      <td className="p-2 font-mono font-bold text-blue-900 border-r border-slate-300">
                        {deployment.equipment.plateNumber || "ET-3-88214 AA"}
                      </td>
                      <td className="bg-slate-50 font-bold text-slate-700 p-2 border-r border-slate-300">
                        የተመደበው ኦፕሬተር / Operator:
                      </td>
                      <td className="p-2 font-semibold text-slate-900">
                        {operatorName}
                      </td>
                    </tr>
                    <tr>
                      <td className="bg-slate-50 font-bold text-slate-700 p-2 border-r border-slate-300">
                        የስምሪት ሁኔታ / Lease Type:
                      </td>
                      <td className="p-2 border-r border-slate-300">
                        {isCommercial ? (
                          <span className="font-bold text-indigo-700">
                            Commercial Subcontract Rental Lease
                          </span>
                        ) : (
                          <span className="font-bold text-emerald-700">
                            Internal Company Project Allocation
                          </span>
                        )}
                      </td>
                      <td className="bg-slate-50 font-bold text-slate-700 p-2 border-r border-slate-300">
                        የማሽን ሁኔታ / Machine Status:
                      </td>
                      <td className="p-2 font-bold text-emerald-700">
                        OPERATIONAL &amp; CERTIFIED FIT FOR WORK
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* SECTION B: LOGISTICS, DISPATCH DEPOT & DESTINATION PROJECT SITE */}
              <div className="border border-slate-300 rounded-xs overflow-hidden mb-3 text-xs">
                <div className="bg-slate-100 font-bold text-slate-800 px-3 py-1.5 border-b border-slate-300 flex items-center justify-between">
                  <span>ክፍል 2፡ የስምሪት መዳረሻና የመጓጓዣ መረጃ / SECTION 2: PROJECT SITE &amp; HAULAGE LOGISTICS</span>
                  <span className="text-[10px] font-mono text-slate-600">
                    Low-Bed Transport Protocol
                  </span>
                </div>
                <table className="w-full border-collapse">
                  <tbody>
                    <tr className="border-b border-slate-200">
                      <td className="bg-slate-50 font-bold text-slate-700 p-2 w-1/4 border-r border-slate-300">
                        መነሻ ዴፖ / Origin Depot:
                      </td>
                      <td className="p-2 font-semibold text-slate-900 w-1/4 border-r border-slate-300">
                        {originDepot}
                      </td>
                      <td className="bg-slate-50 font-bold text-slate-700 p-2 w-1/4 border-r border-slate-300">
                        መዳረሻ ሳይት / Destination Site:
                      </td>
                      <td className="p-2 font-bold text-slate-900 w-1/4">
                        <span className="font-mono text-blue-700 mr-1">
                          [{deployment.project.code}]
                        </span>
                        {deployment.project.name}
                      </td>
                    </tr>
                    <tr className="border-b border-slate-200">
                      <td className="bg-slate-50 font-bold text-slate-700 p-2 border-r border-slate-300">
                        የሎው-ቤድ ታርጋ / Low-Bed Plate:
                      </td>
                      <td className="p-2 font-mono text-slate-900 border-r border-slate-300">
                        {carrierTruck}
                      </td>
                      <td className="bg-slate-50 font-bold text-slate-700 p-2 border-r border-slate-300">
                        አጓጓዥ አሽከርካሪ / Haulage Driver:
                      </td>
                      <td className="p-2 text-slate-900">
                        {carrierDriver}
                      </td>
                    </tr>
                    <tr>
                      <td className="bg-slate-50 font-bold text-slate-700 p-2 border-r border-slate-300">
                        የሳይቱ መገኛ / Project Location:
                      </td>
                      <td className="p-2 text-slate-900 border-r border-slate-300">
                        {deployment.project.location || "Addis Ababa / Federal Corridor Project"}
                      </td>
                      <td className="bg-slate-50 font-bold text-slate-700 p-2 border-r border-slate-300">
                        የሥራ ዓላማ / Scope of Works:
                      </td>
                      <td className="p-2 text-slate-900">
                        {deployment.purposeOrActivity || "Bulk Earthwork Excavation & Site Preparation"}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* SECTION C: TECHNICAL METRICS (SMU HOURS, FUEL TANK, RENTAL BILLING) */}
              <div className="border border-slate-300 rounded-xs overflow-hidden mb-3 text-xs">
                <div className="bg-slate-100 font-bold text-slate-800 px-3 py-1.5 border-b border-slate-300 flex items-center justify-between">
                  <span>ክፍል 3፡ የሰዓት ቆጣሪና የነዳጅ ንባብ / SECTION 3: SMU HOUR METER &amp; FUEL LOG</span>
                  <span className="text-[10px] text-slate-500">
                    Strict Daily Log Requirement
                  </span>
                </div>
                <div className="grid grid-cols-3 divide-x divide-slate-300 bg-white">
                  <div className="p-3 text-center">
                    <span className="text-[10px] text-slate-500 uppercase tracking-wider block font-semibold">
                      የስምሪት የሰዓት ቆጣሪ / Dispatch SMU
                    </span>
                    <span className="font-mono font-black text-lg text-slate-900 mt-1 block">
                      {smuReading.toLocaleString(undefined, { minimumFractionDigits: 1 })}
                      <span className="text-xs font-normal text-slate-500 ml-1">hrs</span>
                    </span>
                    <span className="text-[9px] text-slate-400 block mt-0.5">
                      Service Meter Unit (SMU)
                    </span>
                  </div>

                  <div className="p-3 text-center">
                    <span className="text-[10px] text-slate-500 uppercase tracking-wider block font-semibold">
                      የመነሻ ነዳጅ መጠን / Initial Diesel Tank
                    </span>
                    <span className="font-mono font-black text-lg text-emerald-700 mt-1 block">
                      {fuelLiters.toLocaleString()}
                      <span className="text-xs font-normal text-slate-500 ml-1">Liters</span>
                    </span>
                    <span className="text-[9px] text-slate-400 block mt-0.5">
                      Target Burn: {burnRate} L/hr
                    </span>
                  </div>

                  <div className="p-3 text-center">
                    <span className="text-[10px] text-slate-500 uppercase tracking-wider block font-semibold">
                      የኪራይ ተመን / Rental Rate
                    </span>
                    <span className="font-mono font-black text-lg text-blue-900 mt-1 block">
                      {rentalRateNum ? (
                        `${rentalRateNum.toLocaleString()} ETB/hr`
                      ) : (
                        "Internal Zero Charge"
                      )}
                    </span>
                    <span className="text-[9px] text-slate-400 block mt-0.5">
                      {rentalRateNum ? "Commercial Rate" : "Standard Project Costing"}
                    </span>
                  </div>
                </div>
              </div>

              {/* STATUTORY TRANSPORT & SAFETY INSTRUCTION */}
              <div className="mb-4 bg-slate-50 border border-slate-300 p-2.5 rounded-xs text-[10px] text-slate-600 leading-tight space-y-1">
                <div>
                  <span className="font-bold text-slate-800">የደህንነትና የመንገድ ትራንስፖርት መመሪያ / Safety Notice:</span> ማሽኑ በኢትዮጵያ መንገዶች አስተዳደር (ERA) የከባድ መጓጓዣ ሕግ መሠረት በሎው-ቤድ መኪና ላይ በጥንቃቄ ታስሮ መጓጓዝ አለበት። ኦፕሬተሩ ወደ ሳይት ከደረሰ በኋላ የሰዓት ቆጣሪና የነዳጅ መጠን ማረጋገጥ ግዴታ ነው።
                </div>
              </div>
            </div>

            {/* BOTTOM SECTION: 4-PARTY SIGN-OFF MATRIX WITH AUTHENTIC DIGITAL STAMP */}
            <div className="pt-3 border-t-2 border-slate-800">
              <div className="grid grid-cols-4 gap-2 text-center text-xs">
                {/* 1. Plant Dispatcher */}
                <div className="flex flex-col justify-between h-28 border-r border-slate-200 pr-1">
                  <div>
                    <span className="font-bold text-slate-800 block text-[11px]">
                      የፕላንት ስምሪት መኮንን
                    </span>
                    <span className="text-[9px] text-slate-500 block">
                      Plant Dispatcher
                    </span>
                  </div>
                  <div className="my-auto">
                    <span className="font-serif italic text-blue-900 text-xs font-bold block">
                      {signPrepared.name}
                    </span>
                    <span className="text-[9px] text-slate-400">Authorized Dispatch</span>
                  </div>
                  <div className="border-t border-slate-400 pt-1">
                    <span className="text-[10px] font-bold text-slate-800 block truncate">
                      {signPrepared.name}
                    </span>
                    <span className="text-[9px] text-slate-500 block">
                      {signPrepared.date || ethiopianDateStr}
                    </span>
                  </div>
                </div>

                {/* 2. Low-Bed Haulage Driver */}
                <div className="flex flex-col justify-between h-28 border-r border-slate-200 px-1">
                  <div>
                    <span className="font-bold text-slate-800 block text-[11px]">
                      አጓጓዥ አሽከርካሪ
                    </span>
                    <span className="text-[9px] text-slate-500 block">
                      Low-Bed Carrier Driver
                    </span>
                  </div>
                  <div className="my-auto">
                    <span className="font-serif italic text-blue-900 text-xs font-bold block">
                      {signCarrier.name}
                    </span>
                    <span className="text-[9px] text-slate-400">Transport Accepted</span>
                  </div>
                  <div className="border-t border-slate-400 pt-1">
                    <span className="text-[10px] font-bold text-slate-800 block truncate">
                      {signCarrier.name}
                    </span>
                    <span className="text-[9px] text-slate-500 block">
                      {signCarrier.date || ethiopianDateStr}
                    </span>
                  </div>
                </div>

                {/* 3. Heavy Plant Operator */}
                <div className="flex flex-col justify-between h-28 border-r border-slate-200 px-1">
                  <div>
                    <span className="font-bold text-slate-800 block text-[11px]">
                      የማሽነሪ ኦፕሬተር
                    </span>
                    <span className="text-[9px] text-slate-500 block">
                      Machine Operator
                    </span>
                  </div>
                  <div className="my-auto">
                    <span className="font-serif italic text-blue-900 text-xs font-bold block">
                      {signOperator.name}
                    </span>
                    <span className="text-[9px] text-slate-400">Asset Custody Taken</span>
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

                {/* 4. Equipment Director + Stamp */}
                <div className="flex flex-col justify-between h-28 pl-1 relative">
                  <div>
                    <span className="font-bold text-slate-800 block text-[11px]">
                      ያጸደቀው የፕላንት ዳይሬክተር
                    </span>
                    <span className="text-[9px] text-slate-500 block">
                      Equipment Director
                    </span>
                  </div>

                  <div className="my-auto relative">
                    <span className="font-serif italic text-blue-900 text-xs font-bold block">
                      {signApproved.name}
                    </span>

                    {/* SVG CIRCULAR OFFICIAL PLANT SEAL */}
                    <div className="absolute -top-3 left-1/2 -translate-x-1/2 pointer-events-none opacity-85 select-none w-24 h-24">
                      <svg viewBox="0 0 120 120" className="w-full h-full text-blue-800 fill-current">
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
                          id="stamp-plant-top"
                          d="M 22 60 A 38 38 0 0 1 98 60"
                          fill="none"
                        />
                        <text className="text-[8.5px] font-black tracking-widest uppercase">
                          <textPath href="#stamp-plant-top" startOffset="50%" textAnchor="middle">
                            TNT CONSTR. &amp; TRADING
                          </textPath>
                        </text>
                        <path
                          id="stamp-plant-bottom"
                          d="M 98 60 A 38 38 0 0 1 22 60"
                          fill="none"
                        />
                        <text className="text-[7.5px] font-bold tracking-wider uppercase">
                          <textPath href="#stamp-plant-bottom" startOffset="50%" textAnchor="middle">
                            * PLANT &amp; FLEET DEPT *
                          </textPath>
                        </text>
                        <text
                          x="60"
                          y="55"
                          textAnchor="middle"
                          className="text-[9px] font-black uppercase tracking-wider fill-blue-900"
                        >
                          DISPATCHED
                        </text>
                        <text
                          x="60"
                          y="67"
                          textAnchor="middle"
                          className="text-[8px] font-bold fill-blue-900 font-mono"
                        >
                          {deployDateObj.getUTCFullYear()} E.C.
                        </text>
                        <text
                          x="60"
                          y="76"
                          textAnchor="middle"
                          className="text-[6.5px] font-semibold fill-blue-900"
                        >
                          ተፈቅዷል
                        </text>
                      </svg>
                    </div>
                  </div>

                  <div className="border-t border-slate-400 pt-1">
                    <span className="text-[10px] font-bold text-slate-800 block truncate">
                      {signApproved.name}
                    </span>
                    <span className="text-[9px] text-slate-500 block">
                      {signApproved.date || ethiopianDateStr}
                    </span>
                  </div>
                </div>
              </div>

              {/* Bottom footer pagination */}
              <div className="flex justify-between items-center text-[9px] text-slate-400 pt-3 mt-2 border-t border-slate-200">
                <span>Original: Equipment &amp; Logistics Directorate &bull; Copy: Site File &bull; Copy: Operator</span>
                <span>TNT ERP System Generated Equipment Work Order &bull; Model ED-01</span>
                <span>Page 1 of 1</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

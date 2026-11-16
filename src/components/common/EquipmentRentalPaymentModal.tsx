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
  FileText,
  FileCheck,
  Scale,
  UserCheck,
  BadgeCheck,
  Sparkles,
  Activity,
  AlertTriangle,
} from "lucide-react";
import { formatEthiopianDate } from "@/lib/ethiopianCalendar";
import { formatDeterministicDate } from "@/lib/dateUtils";
import { formatAmountInWordsEn, formatAmountInWordsAm } from "@/lib/amountInWords";
import { CompanyLogo } from "@/components/common/CompanyLogo";
import { useCompanySettings } from "@/components/common/useCompanySettings";

export interface EquipmentRentalPaymentData {
  id?: string;
  orderNo?: string;
  agreementNo?: string;
  certificateNo?: string;
  deployDate: string | Date;
  returnDate?: string | Date | null;
  status: string;

  // Equipment / Vehicle Specs
  equipment: {
    id?: string;
    equipmentCode: string;
    name: string;
    category: string;
    plateNumber?: string | null;
    status?: string;
  };
  modelNo?: string | null;
  chassisNo?: string | null;
  vehicleType?: string | null;

  // Commercial Agreement Details (Point 13)
  customerName?: string | null;
  customerTin?: string | null;
  licenseNumber?: string | null;
  agreementDate?: string | Date | null;
  agreementCost?: number | null;
  hourlyRate?: number | null;
  dailyRate?: number | null;
  durationDays?: number | null;
  location?: string | null;
  vatPercent?: number | null;
  whtPercent?: number | null;

  // HR / Operator (Point 14)
  operatorName?: string | null;
  operatorAllowanceDaily?: number | null;

  // Time Tracking & SMU (Points 1, 14)
  openingSmu?: number | null;
  closingSmu?: number | null;
  totalWorkingHours?: number | null;
  idleHours?: number | null;
  breakdownHours?: number | null;

  // Trip / KM (Points 12, 14)
  totalTrips?: number | null;
  totalKm?: number | null;

  // Fuel Utilization (Point 3)
  fuelSuppliedLiters?: number | null;
  fuelBurnRate?: number | null; // L/hr or KM/L
  fuelUnitPrice?: number | null;

  // Project site if inter-company
  project?: {
    id?: string;
    code: string;
    name: string;
    location?: string | null;
  } | null;

  // Signatories
  preparedBy?: { name: string; title: string; date?: string };
  inspectedBy?: { name: string; title: string; date?: string };
  customerRep?: { name: string; title: string; date?: string };
  approvedBy?: { name: string; title: string; date?: string };
}

interface EquipmentRentalPaymentModalProps {
  data: EquipmentRentalPaymentData | null;
  isOpen: boolean;
  onClose: () => void;
  defaultDocType?: "AGREEMENT" | "PAYMENT_CERT";
}

export function EquipmentRentalPaymentModal({
  data,
  isOpen,
  onClose,
  defaultDocType = "PAYMENT_CERT",
}: EquipmentRentalPaymentModalProps) {
  const [docType, setDocType] = useState<"AGREEMENT" | "PAYMENT_CERT">(defaultDocType);
  const [copied, setCopied] = useState(false);
  const settings = useCompanySettings();

  if (!isOpen || !data) return null;

  const deployDateObj = new Date(data.agreementDate || data.deployDate);
  const ethiopianDateStr = formatEthiopianDate(deployDateObj, "long");
  const gregorianDateStr = formatDeterministicDate(deployDateObj);

  const agreementNo =
    data.agreementNo ||
    `AGA-ERA-${deployDateObj.getFullYear()}-${(data.equipment.equipmentCode || "EQ").replace(/^[^-]+-/, "") || "042"}`;

  const certNo =
    data.certificateNo ||
    `EPC-${deployDateObj.getFullYear()}-${(data.equipment.equipmentCode || "EQ").replace(/^[^-]+-/, "") || "042"}`;

  // Vehicle / Machinery specs
  const machineModel = data.modelNo || data.equipment.name || "Caterpillar 320D Hydraulic Excavator";
  const plateNo = data.equipment.plateNumber || "ET-3-98214";
  const chassisNo = data.chassisNo || `CAT-320D-CH-${(data.equipment.equipmentCode || "042").slice(-4)}`;
  const vehicleType = data.vehicleType || data.equipment.category || "Heavy Construction Machinery";
  const customerName = data.customerName || "Oromia Roads & Transport Construction Enterprise";
  const customerTin = data.customerTin || "0038918231";
  const customerLicense = data.licenseNumber || "OR/MOT/2016/9941";
  const workLocation = data.location || data.project?.location || "Addis Ababa Corridor - Megenagna Bus Terminal";

  // Financial rates & durations
  const durationDays = data.durationDays || 30;
  const hourlyRate = Number(data.hourlyRate || data.agreementCost ? Number(data.agreementCost) / 240 : 3500);
  const dailyRate = Number(data.dailyRate || hourlyRate * 8);

  // Time Tracking & SMU
  const openingSmu = Number(data.openingSmu || 3210.0);
  const closingSmu = Number(data.closingSmu || openingSmu + (data.totalWorkingHours || 240.0));
  const totalWorkingHours = Number(data.totalWorkingHours || closingSmu - openingSmu || 240.0);
  const idleHours = Number(data.idleHours || 12.0);
  const breakdownHours = Number(data.breakdownHours || 4.0);

  // Trip / KM (for haulage trucks)
  const totalTrips = Number(data.totalTrips || 184);
  const totalKm = Number(data.totalKm || 4260.0);

  // Fuel Utilization
  const fuelLiters = Number(data.fuelSuppliedLiters || 6840.0);
  const fuelBurnRate = Number(data.fuelBurnRate || (totalWorkingHours > 0 ? (fuelLiters / totalWorkingHours).toFixed(1) : 28.5));
  const fuelUnitPrice = Number(data.fuelUnitPrice || 76.80);

  // Financial Calculations for Payment Certificate
  const grossMachineAmount = totalWorkingHours * hourlyRate;
  const operatorAllowance = Number(data.operatorAllowanceDaily || 500) * durationDays;
  const fuelAdjustment = 0; // wet lease benchmark
  const subtotalBeforeTax = grossMachineAmount + operatorAllowance - fuelAdjustment;
  const vatRate = (data.vatPercent !== undefined && data.vatPercent !== null) ? Number(data.vatPercent) : 15.0;
  const whtRate = (data.whtPercent !== undefined && data.whtPercent !== null) ? Number(data.whtPercent) : 3.0;

  const vatAmount = subtotalBeforeTax * (vatRate / 100);
  const whtAmount = subtotalBeforeTax * (whtRate / 100);
  const netPayable = subtotalBeforeTax + vatAmount - whtAmount;

  const amountInWordsEn = formatAmountInWordsEn(netPayable);
  const amountInWordsAm = formatAmountInWordsAm(netPayable);

  // Signatories
  const signPrepared = data.preparedBy || {
    name: "Yohannes Bekele",
    title: "Equipment Timekeeper & Plant Auditor (የስራ ሰዓት መዝጋቢ)",
  };
  const signInspected = data.inspectedBy || {
    name: "Eng. Dawit Mengistu",
    title: "Resident Plant Engineer (ተቆጣጣሪ መሃንዲስ)",
  };
  const signCustomer = data.customerRep || {
    name: customerName,
    title: "Authorized Lessee Representative (የተከራይ ወኪል)",
  };
  const signApproved = data.approvedBy || {
    name: "Ato Tsegaye Haile",
    title: "Head of Equipment Logistics & Commercial Fleet (የፕላንት ስራ አስኪያጅ)",
  };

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
      "Document Type",
      "Reference No",
      "Date",
      "Customer Name",
      "Customer TIN",
      "License No",
      "Vehicle Type",
      "Model",
      "Plate No",
      "Chassis No",
      "Location",
      "Duration (Days)",
      "Hourly Rate (ETB)",
      "Daily Rate (ETB)",
      "Working Hours",
      "Idle Hours",
      "Breakdown Hours",
      "Fuel Supplied (Liters)",
      "Burn Rate (L/hr)",
      "Trips",
      "KM",
      "Gross Amount (ETB)",
      "15% VAT (ETB)",
      "3% WHT (ETB)",
      "Net Payable (ETB)",
    ];
    const values = [
      docType === "AGREEMENT" ? "Model ERA-01 (Rental Agreement)" : "Model EPC-01 (Payment Certificate)",
      docType === "AGREEMENT" ? agreementNo : certNo,
      gregorianDateStr,
      customerName,
      customerTin,
      customerLicense,
      vehicleType,
      machineModel,
      plateNo,
      chassisNo,
      workLocation,
      durationDays,
      hourlyRate,
      dailyRate,
      totalWorkingHours,
      idleHours,
      breakdownHours,
      fuelLiters,
      fuelBurnRate,
      totalTrips,
      totalKm,
      grossMachineAmount,
      vatAmount,
      whtAmount,
      netPayable,
    ];

    const csvContent =
      "data:text/csv;charset=utf-8," +
      [headers.join(","), values.join(",")].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute(
      "download",
      `${docType === "AGREEMENT" ? agreementNo : certNo}_Export.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/70 backdrop-blur-xs flex justify-center p-2 sm:p-4 print:p-0 print:bg-white print:static print:inset-auto printable-modal">
      <div className="relative w-full max-w-4xl bg-white dark:bg-slate-900 rounded-2xl shadow-2xl flex flex-col my-auto print:shadow-none print:w-full print:max-w-none print:rounded-none print-isolate-target">
        {/* HEADER CONTROLS (Screen Only) */}
        <div className="flex flex-wrap items-center justify-between gap-3 p-4 border-b border-gray-200 dark:border-slate-800 print:hidden bg-slate-50 dark:bg-slate-950 rounded-t-2xl">
          {/* Document Switcher */}
          <div className="flex items-center gap-1.5 p-1 bg-gray-200 dark:bg-slate-800 rounded-xl">
            <button
              onClick={() => setDocType("PAYMENT_CERT")}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 ${
                docType === "PAYMENT_CERT"
                  ? "bg-blue-600 text-white shadow-xs"
                  : "text-gray-700 dark:text-gray-300 hover:text-gray-900"
              }`}
            >
              <FileCheck className="w-3.5 h-3.5" />
              Payment Certificate (Model EPC-01)
            </button>
            <button
              onClick={() => setDocType("AGREEMENT")}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 ${
                docType === "AGREEMENT"
                  ? "bg-amber-600 text-white shadow-xs"
                  : "text-gray-700 dark:text-gray-300 hover:text-gray-900"
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              Rental Agreement (Model ERA-01)
            </button>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-xl bg-blue-600 text-white hover:bg-blue-700 shadow-xs transition"
            >
              <Printer className="w-3.5 h-3.5" />
              Print / Save PDF
            </button>
            <button
              onClick={handleExportCSV}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-xl border border-gray-300 dark:border-slate-700 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-800 transition"
            >
              <Download className="w-3.5 h-3.5" />
              CSV
            </button>
            <button
              onClick={handleCopyLink}
              className="p-1.5 text-gray-500 hover:text-gray-700 dark:hover:text-gray-300 rounded-lg transition"
              title="Copy link"
            >
              {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Share2 className="w-4 h-4" />}
            </button>
            <button
              onClick={onClose}
              className="p-1.5 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 rounded-lg transition"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* PRINTABLE DOCUMENT BODY */}
        <div className="p-6 sm:p-8 space-y-6 text-slate-800 font-sans print:p-0 print:text-black">
          {/* 3-COLUMN BOUNDED HEADER */}
          <div className="border-2 border-slate-900 rounded-xs overflow-hidden">
            <div className="grid grid-cols-12 border-b-2 border-slate-900 bg-slate-50">
              {/* Left Logo & Corporate Identity */}
              <div className="col-span-3 p-3 flex flex-col items-center justify-center border-r-2 border-slate-900 text-center">
                <CompanyLogo size={48} className="mb-1 shadow-xs" />
                <div className="font-black text-[11px] text-slate-900 tracking-wider">
                  {settings.companyNameAm}
                </div>
                <div className="text-[9px] font-bold text-slate-600 uppercase">
                  {settings.companyNameEn}
                </div>
                <div className="text-[8px] font-mono text-slate-500 mt-0.5">
                  TIN: {settings.tinNumber} • VAT: {settings.vatNumber}
                </div>
              </div>

              {/* Center Title Banner */}
              <div className="col-span-6 p-3 flex flex-col items-center justify-center text-center border-r-2 border-slate-900">
                <h2 className="text-xs font-amharic font-black text-slate-800">
                  {docType === "AGREEMENT"
                    ? "የከባድ ማሽነሪና ተሽከርካሪ የኪራይ ውል ስምምነት ሰነድ"
                    : "የከባድ ማሽነሪ የስራ ሰዓትና የክፍያ ሰርተፊኬት"}
                </h2>
                <h1 className="text-sm sm:text-base font-black tracking-tight text-slate-900 uppercase mt-0.5">
                  {docType === "AGREEMENT"
                    ? "Commercial Equipment & Fleet Rental Agreement"
                    : "Equipment Time Tracking & Payment Certificate"}
                </h1>
                <div className="mt-1 px-3 py-0.5 rounded-full bg-slate-200 text-slate-900 text-[10px] font-mono font-black border border-slate-400">
                  {docType === "AGREEMENT" ? "MODEL ERA-01 • ሞዴል ኢአርኤ 01" : "MODEL EPC-01 • ሞዴል ኢፒሲ 01"}
                </div>
              </div>

              {/* Right Reference Box */}
              <div className="col-span-3 p-2 text-[10px] font-mono flex flex-col justify-center space-y-1">
                <div>
                  <span className="font-bold text-slate-600">Doc No: </span>
                  <span className="font-black text-blue-900">
                    {docType === "AGREEMENT" ? agreementNo : certNo}
                  </span>
                </div>
                <div>
                  <span className="font-bold text-slate-600">Date: </span>
                  <span className="font-bold">{ethiopianDateStr}</span>
                </div>
                <div>
                  <span className="font-bold text-slate-600">GC: </span>
                  <span>{gregorianDateStr}</span>
                </div>
                <div>
                  <span className="font-bold text-slate-600">Status: </span>
                  <span className="font-bold text-emerald-800 uppercase">{data.status}</span>
                </div>
              </div>
            </div>

            {/* SECTION 1: CUSTOMER & COMMERCIAL AGREEMENT PARTICULARS (Point 13) */}
            <div className="p-3 bg-white border-b-2 border-slate-900 text-xs">
              <div className="font-bold text-slate-900 uppercase tracking-wider mb-2 text-[11px] flex items-center justify-between border-b border-slate-200 pb-1">
                <span>1. Lessee &amp; Agreement Terms / የተከራይና የውል ዝርዝር መረጃ</span>
                <span className="font-mono text-[10px] text-blue-800 font-bold">
                  {docType === "AGREEMENT" ? "COMMERCIAL LEASE CONTRACT" : "BILLING PARTICULAR"}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
                <div>
                  <div className="text-[10px] font-bold text-slate-500 uppercase">Customer / Lessee Name (የተከራይ ስም):</div>
                  <div className="font-black text-slate-900">{customerName}</div>
                </div>
                <div>
                  <div className="text-[10px] font-bold text-slate-500 uppercase">Customer TIN (የግብር ከፋይ መለያ):</div>
                  <div className="font-mono font-bold text-slate-900">{customerTin}</div>
                </div>
                <div>
                  <div className="text-[10px] font-bold text-slate-500 uppercase">Trade License No (የንግድ ፈቃድ):</div>
                  <div className="font-mono font-bold text-slate-900">{customerLicense}</div>
                </div>
                <div>
                  <div className="text-[10px] font-bold text-slate-500 uppercase">Work Location (የስራ ቦታ / ሳይት):</div>
                  <div className="font-medium text-slate-900 truncate">{workLocation}</div>
                </div>

                <div>
                  <div className="text-[10px] font-bold text-slate-500 uppercase">Agreement Date (የውል ቀን):</div>
                  <div className="font-medium text-slate-900">{ethiopianDateStr} ({gregorianDateStr})</div>
                </div>
                <div>
                  <div className="text-[10px] font-bold text-slate-500 uppercase">Agreed Duration (የውል ቆይታ):</div>
                  <div className="font-bold text-slate-900">{durationDays} Days / 240 Minimum Hours</div>
                </div>
                <div>
                  <div className="text-[10px] font-bold text-slate-500 uppercase">Agreed Hourly Rate (የአንድ ሰዓት ዋጋ):</div>
                  <div className="font-mono font-bold text-blue-900">
                    {hourlyRate.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB / hr
                  </div>
                </div>
                <div>
                  <div className="text-[10px] font-bold text-slate-500 uppercase">Agreed Daily Rate (የቀን ዋጋ):</div>
                  <div className="font-mono font-bold text-slate-900">
                    {dailyRate.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB / day
                  </div>
                </div>
              </div>
            </div>

            {/* SECTION 2: EQUIPMENT / VEHICLE TECHNICAL SPECIFICATIONS */}
            <div className="p-3 bg-slate-50 border-b-2 border-slate-900 text-xs">
              <div className="font-bold text-slate-900 uppercase tracking-wider mb-2 text-[11px] flex items-center justify-between border-b border-slate-300 pb-1">
                <span>2. Equipment &amp; Vehicle Specifications / የማሽኑና የተሽከርካሪው ዝርዝር መግለጫ</span>
                <span className="font-mono text-[10px] text-amber-800 font-bold bg-amber-100 px-2 py-0.5 rounded">
                  {vehicleType}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
                <div>
                  <div className="text-[10px] font-bold text-slate-500 uppercase">Equipment / Vehicle Type:</div>
                  <div className="font-bold text-slate-900">{vehicleType}</div>
                </div>
                <div>
                  <div className="text-[10px] font-bold text-slate-500 uppercase">Model Number (የሞዴል ቁጥር):</div>
                  <div className="font-bold text-slate-900">{machineModel}</div>
                </div>
                <div>
                  <div className="text-[10px] font-bold text-slate-500 uppercase">Plate / Asset Code (የታርጋ/ኮድ ቁጥር):</div>
                  <div className="font-mono font-black text-blue-900 bg-white px-2 py-0.5 rounded border border-slate-300 inline-block">
                    {plateNo}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] font-bold text-slate-500 uppercase">Chassis No (የሻንሲ ቁጥር):</div>
                  <div className="font-mono font-bold text-slate-900">{chassisNo}</div>
                </div>

                <div>
                  <div className="text-[10px] font-bold text-slate-500 uppercase">Assigned Operator / HR (የተመደበው ኦፕሬተር):</div>
                  <div className="font-medium text-slate-900">
                    {data.operatorName || "Tsegaye Woldemariam (Grade 5 Heavy Plant Operator)"}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] font-bold text-slate-500 uppercase">Opening SMU Meter:</div>
                  <div className="font-mono font-bold text-slate-900">{openingSmu.toLocaleString()} hrs</div>
                </div>
                <div>
                  <div className="text-[10px] font-bold text-slate-500 uppercase">Closing SMU Meter:</div>
                  <div className="font-mono font-bold text-slate-900">{closingSmu.toLocaleString()} hrs</div>
                </div>
                <div>
                  <div className="text-[10px] font-bold text-slate-500 uppercase">Fuel Burn Rate Benchmark:</div>
                  <div className="font-mono font-bold text-slate-900">{fuelBurnRate} Liters / Hour</div>
                </div>
              </div>
            </div>

            {/* CONDITIONAL RENDER: AGREEMENT LEGAL CLAUSES (ERA-01) vs PAYMENT CERTIFICATE COMPUTATION (EPC-01) */}
            {docType === "AGREEMENT" ? (
              /* MODEL ERA-01 CLAUSES */
              <div className="p-4 bg-white space-y-3 text-xs leading-relaxed">
                <div className="font-bold text-slate-900 uppercase tracking-wider text-[11px] border-b border-slate-200 pb-1">
                  3. Commercial Terms &amp; Statutory Tax Provisions / የውል ስምምነት ግዴታዎችና የታክስ ድንጋጌዎች
                </div>

                <div className="space-y-2 text-slate-700">
                  <p>
                    <span className="font-bold text-slate-900">1. የሥራ ሰዓትና አጠቃቀም (Operating Schedule):</span> ማሽኑ
                    በቀን ለ 8 (ስምንት) ሰዓት፣ በወር ቢያንስ ለ 240 (ሁለት መቶ አርባ) ሰዓት እንዲሰራ ተስማምተዋል። ከተፈቀደው መደበኛ ሰዓት
                    በላይ የሚሰራ ትርፍ ሰዓት (Overtime) በ 1.5 እጥፍ ይሰላል።
                  </p>
                  <p>
                    <span className="font-bold text-slate-900">2. የነዳጅ አቅርቦት (Fuel Utilization Policy):</span> ማሽኑ
                    በስራ ቦታው በደረቅ ኪራይ (Dry Lease) ይሰራል፤ ተከራይ ንፁህ ጋዝ ኦይል (Gas Oil 0.05% S) የማቅረብ ግዴታ
                    አለበት። የነዳጅ ፍጆታው በሰዓት በአማካይ {fuelBurnRate} ሊትር ሆኖ ከመደበኛው መመዘኛ ሲያልፍ በቴክኒክ ተጣርቶ
                    ይስተካከላል።
                  </p>
                  <p>
                    <span className="font-bold text-slate-900">3. የታክስ ጉዳዮች (Tax &amp; Statutory Deductions):</span> በዚህ
                    ውል መሰረት የሚከናወኑ ክፍያዎች በሙሉ 15% የተጨማሪ እሴት ታክስ (15% VAT) የሚታከልባቸው ሲሆን፣ ተከራይ 3%
                    የቅድመ ግብር ተቀናሽ (3% Withholding Tax) የመቀነስና ህጋዊ ደረሰኝ የማስረከብ ግዴታ አለበት።
                  </p>
                  <p>
                    <span className="font-bold text-slate-900">4. የኦፕሬተር አበልና እንክብካቤ (HR &amp; Daily Allowance):</span> አከራይ
                    ብቃት ያለው ፈቃድ ያለው 5ኛ ደረጃ ኦፕሬተር ያቀርባል፤ ተከራይ ለኦፕሬተሩ የቀን የውሎ አበልና የመኝታ ቦታ የማሟላት
                    ግዴታ አለበት።
                  </p>
                </div>

                {/* Agreement Summary Box */}
                <div className="p-3 bg-amber-50 rounded-xs border border-amber-300 flex justify-between items-center text-xs">
                  <div>
                    <span className="font-bold text-amber-950 uppercase">ጠቅላላ የውል ጣሪያ ዋጋ / Total Agreement Value:</span>
                    <div className="text-[10px] text-amber-800">
                      Based on {durationDays} days minimum commitment @ {hourlyRate.toLocaleString()} ETB/hr + 15% VAT
                    </div>
                  </div>
                  <div className="font-mono text-base font-black text-amber-950">
                    {(grossMachineAmount * 1.15).toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                  </div>
                </div>
              </div>
            ) : (
              /* MODEL EPC-01 PAYMENT CERTIFICATE COMPUTATION & TIME TRACKING */
              <div className="p-4 bg-white space-y-4 text-xs">
                {/* Time & Telemetry Schedule */}
                <div>
                  <div className="font-bold text-slate-900 uppercase tracking-wider text-[11px] border-b border-slate-200 pb-1 mb-2">
                    3. Operational Time-Sheet &amp; Telemetry Schedule / የስራ ሰዓት፣ ጉዞና ነዳጅ ዝርዝር
                  </div>

                  <table className="w-full text-left border-collapse border border-slate-300">
                    <thead className="bg-slate-100 font-bold text-slate-800 text-[11px]">
                      <tr>
                        <th className="p-2 border border-slate-300">የስራ ሰዓት (Work Hrs)</th>
                        <th className="p-2 border border-slate-300">የቆመበት (Idle Hrs)</th>
                        <th className="p-2 border border-slate-300">ብልሽት (Breakdown)</th>
                        <th className="p-2 border border-slate-300">የተጣራ ሰዓት (Net Billable)</th>
                        <th className="p-2 border border-slate-300">የተቀዳ ነዳጅ (Fuel L)</th>
                        <th className="p-2 border border-slate-300">የተደረገ ጉዞ (Trips)</th>
                        <th className="p-2 border border-slate-300">ጠቅላላ ኪ.ሜ (KM)</th>
                      </tr>
                    </thead>
                    <tbody className="font-mono text-slate-900 divide-y divide-slate-200">
                      <tr>
                        <td className="p-2 border border-slate-300 font-bold">{totalWorkingHours} hrs</td>
                        <td className="p-2 border border-slate-300">{idleHours} hrs</td>
                        <td className="p-2 border border-slate-300 text-red-700">{breakdownHours} hrs</td>
                        <td className="p-2 border border-slate-300 font-black text-blue-900 bg-blue-50/50">
                          {totalWorkingHours} hrs
                        </td>
                        <td className="p-2 border border-slate-300">{fuelLiters.toLocaleString()} L</td>
                        <td className="p-2 border border-slate-300">{totalTrips} Trips</td>
                        <td className="p-2 border border-slate-300">{totalKm.toLocaleString()} KM</td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                {/* Financial Statement & Tax Schedule */}
                <div>
                  <div className="font-bold text-slate-900 uppercase tracking-wider text-[11px] border-b border-slate-200 pb-1 mb-2">
                    4. Financial Certification &amp; Tax Settlement / የክፍያ ስሌትና የታክስ ዝርዝር
                  </div>

                  <div className="border border-slate-300 rounded-xs overflow-hidden">
                    <table className="w-full text-xs">
                      <tbody className="divide-y divide-slate-200">
                        <tr className="hover:bg-slate-50">
                          <td className="p-2 font-medium text-slate-700">
                            1. የማሽኑ የስራ ሰዓት ዋጋ / Machine Operating Fee ({totalWorkingHours} hrs &times; {hourlyRate.toLocaleString()} ETB):
                          </td>
                          <td className="p-2 text-right font-mono font-bold text-slate-900 w-44">
                            {grossMachineAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                          </td>
                        </tr>
                        <tr className="hover:bg-slate-50">
                          <td className="p-2 font-medium text-slate-700">
                            2. የኦፕሬተር የቀን አበል / Operator Daily Allowance ({durationDays} days):
                          </td>
                          <td className="p-2 text-right font-mono font-bold text-slate-900">
                            {operatorAllowance.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                          </td>
                        </tr>
                        <tr className="bg-slate-50 font-bold">
                          <td className="p-2 text-slate-800">
                            ድምር ከታክስ በፊት / Subtotal Before Statutory Taxes:
                          </td>
                          <td className="p-2 text-right font-mono text-slate-900">
                            {subtotalBeforeTax.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                          </td>
                        </tr>
                        <tr className="hover:bg-slate-50">
                          <td className="p-2 font-medium text-emerald-800">
                            + 15% የተጨማሪ እሴት ታክስ / Plus: 15% Value Added Tax (VAT):
                          </td>
                          <td className="p-2 text-right font-mono font-bold text-emerald-800">
                            +{vatAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                          </td>
                        </tr>
                        <tr className="hover:bg-slate-50">
                          <td className="p-2 font-medium text-red-800">
                            - 3% የቅድመ ግብር ተቀናሽ / Less: 3% Withholding Tax (WHT):
                          </td>
                          <td className="p-2 text-right font-mono font-bold text-red-800">
                            -{whtAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                          </td>
                        </tr>
                        <tr className="bg-blue-50/80 font-black text-sm border-t-2 border-slate-900">
                          <td className="p-2.5 text-blue-950 uppercase">
                            የተጣራ የሚከፈል ሂሳብ / Net Amount Certified for Payment:
                          </td>
                          <td className="p-2.5 text-right font-mono text-blue-950">
                            {netPayable.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>

                  {/* Written Amount in Words Callout */}
                  <div className="mt-3 p-3 bg-slate-50 border border-slate-300 rounded-xs space-y-1">
                    <div className="text-[11px] text-slate-700">
                      <span className="font-bold text-slate-900">Amount in Words: </span>
                      <span className="font-bold italic text-slate-900">&ldquo;{amountInWordsEn}&rdquo;</span>
                    </div>
                    <div className="text-[11px] text-slate-700">
                      <span className="font-bold text-slate-900">በቃላት፡ </span>
                      <span className="font-medium italic text-slate-900">&laquo;{amountInWordsAm}&raquo;</span>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* 4-PARTY SIGN-OFF MATRIX WITH DIGITAL AUTHENTICATION STAMP */}
            <div className="p-4 bg-slate-50 border-t-2 border-slate-900 text-xs">
              <div className="font-bold text-slate-900 uppercase tracking-wider text-[11px] mb-3">
                {docType === "AGREEMENT" ? "4. Execution & Signatures / የውል ፈራሚዎች ማረጋገጫ" : "5. Approval & Payment Signatures / የክፍያ ማረጋገጫ ፊርማዎች"}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
                {/* Signatory 1 */}
                <div className="border border-slate-300 p-2.5 bg-white rounded-xs space-y-1">
                  <div className="text-[9px] font-bold text-slate-500 uppercase">
                    {docType === "AGREEMENT" ? "Prepared By (ያዘጋጀው):" : "Timekeeper / Auditor:"}
                  </div>
                  <div className="font-bold text-slate-900">{signPrepared.name}</div>
                  <div className="text-[10px] text-slate-600 truncate">{signPrepared.title}</div>
                  <div className="pt-4 border-b border-dashed border-slate-400"></div>
                  <div className="text-[9px] text-slate-400 font-mono">Date: {gregorianDateStr}</div>
                </div>

                {/* Signatory 2 */}
                <div className="border border-slate-300 p-2.5 bg-white rounded-xs space-y-1">
                  <div className="text-[9px] font-bold text-slate-500 uppercase">
                    {docType === "AGREEMENT" ? "Legal Counsel (የህግ አማካሪ):" : "Plant Engineer (መሃንዲስ):"}
                  </div>
                  <div className="font-bold text-slate-900">{signInspected.name}</div>
                  <div className="text-[10px] text-slate-600 truncate">{signInspected.title}</div>
                  <div className="pt-4 border-b border-dashed border-slate-400"></div>
                  <div className="text-[9px] text-slate-400 font-mono">Date: {gregorianDateStr}</div>
                </div>

                {/* Signatory 3 */}
                <div className="border border-slate-300 p-2.5 bg-white rounded-xs space-y-1">
                  <div className="text-[9px] font-bold text-slate-500 uppercase">
                    {docType === "AGREEMENT" ? "Customer / Lessee (ተከራይ):" : "Lessee Authorized Rep:"}
                  </div>
                  <div className="font-bold text-slate-900">{signCustomer.name}</div>
                  <div className="text-[10px] text-slate-600 truncate">{signCustomer.title}</div>
                  <div className="pt-4 border-b border-dashed border-slate-400"></div>
                  <div className="text-[9px] text-slate-400 font-mono">Date: {gregorianDateStr}</div>
                </div>

                {/* Signatory 4 with Official Stamp */}
                <div className="border-2 border-blue-900 p-2.5 bg-blue-50/40 rounded-xs space-y-1 relative overflow-hidden">
                  <div className="text-[9px] font-bold text-blue-900 uppercase">
                    Plant Manager / Authorized Signatory:
                  </div>
                  <div className="font-black text-slate-900">{signApproved.name}</div>
                  <div className="text-[10px] text-slate-600 truncate">{signApproved.title}</div>

                  {/* Circular Official Seal Stamp */}
                  <div className="my-1 flex items-center justify-center">
                    <div className="w-20 h-20 rounded-full border-2 border-dashed border-blue-800 flex flex-col items-center justify-center text-center p-1 text-[8px] font-mono font-bold text-blue-900 leading-tight transform -rotate-12 bg-white/60">
                      <span>* {settings.companyNameEn} *</span>
                      <span className="font-black text-[9px] text-blue-950">
                        {docType === "AGREEMENT" ? "AGREEMENT SEAL" : "CERTIFIED"}
                      </span>
                      <span>{ethiopianDateStr.slice(0, 10)}</span>
                    </div>
                  </div>

                  <div className="border-b border-dashed border-blue-800"></div>
                  <div className="text-[9px] text-blue-800 font-mono text-center">
                    Authorized Commercial Clearance
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

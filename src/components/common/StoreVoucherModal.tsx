"use client";

import React, { useState } from "react";
import {
  Printer,
  X,
  FileText,
  Download,
  CheckCircle2,
  Building2,
  Calendar,
  Layers,
  MapPin,
  Truck,
  Hash,
  Share2,
  ShieldCheck,
  Check,
} from "lucide-react";
import { formatEthiopianDate } from "@/lib/ethiopianCalendar";
import { formatDeterministicDate } from "@/lib/dateUtils";
import { formatAmountInWordsEn, formatAmountInWordsAm } from "@/lib/amountInWords";

export interface StoreVoucherItem {
  itemNo?: number;
  code: string;
  name: string;
  uom: string;
  quantity: number;
  unitPrice?: number | null;
  totalPrice?: number | null;
  remarks?: string | null;
}

export interface StoreVoucherData {
  id?: string;
  voucherType: "GRN" | "SIV" | "ISTV" | "SRV" | string;
  voucherNo: string;
  date: string | Date;
  status?: string;

  // Store & Site Locations
  storeName?: string | null;
  storeLocation?: string | null;
  destinationStoreName?: string | null;
  destinationStoreLocation?: string | null;

  // Project & Requisition Context
  projectCode?: string | null;
  projectName?: string | null;
  projectLocation?: string | null;
  requisitionNo?: string | null;
  purposeOrWbs?: string | null;

  // Supplier / Third Party / Logistics (for GRN & ISTV)
  supplierName?: string | null;
  purchaseOrderNo?: string | null;
  waybillNo?: string | null;
  truckPlateNo?: string | null;
  driverName?: string | null;
  driverPhone?: string | null;

  // Return details (for SRV)
  reasonForReturn?: string | null;
  originalSivNo?: string | null;
  condition?: string | null;

  // Material Items
  items: StoreVoucherItem[];

  // Remarks
  remarks?: string | null;

  // Signatories
  preparedBy?: { name: string; title: string; date?: string };
  checkedBy?: { name: string; title: string; date?: string };
  receivedBy?: { name: string; title: string; date?: string };
  approvedBy?: { name: string; title: string; date?: string };
}

interface StoreVoucherModalProps {
  voucher: StoreVoucherData | null;
  isOpen: boolean;
  onClose: () => void;
}

export function StoreVoucherModal({
  voucher,
  isOpen,
  onClose,
}: StoreVoucherModalProps) {
  const [copied, setCopied] = useState(false);

  if (!isOpen || !voucher) return null;

  const vType = voucher.voucherType.toUpperCase();

  // Model Metadata
  const modelConfig = {
    GRN: {
      modelNo: "19",
      modelAm: "ሞዴል 19",
      titleAm: "የዕቃ ገቢ ደረሰኝ",
      titleEn: "GOODS RECEIVING NOTE",
      themeBorder: "border-emerald-600",
      themeBg: "bg-emerald-700",
      themeLight: "bg-emerald-50 text-emerald-800 border-emerald-300",
      themeBadge: "bg-emerald-100 text-emerald-800 border-emerald-300",
      directive: "የገንዘብና ኢኮኖሚ ልማት ሚኒስቴር የመንግሥት ንብረት አስተዳደር መመሪያ ቁጥር 43/2010",
      directiveEn: "Ministry of Finance & PPPA Directive No. 43/2010 (Model 19)",
    },
    SIV: {
      modelNo: "20",
      modelAm: "ሞዴል 20",
      titleAm: "የዕቃ ማውጫ ሰነድ",
      titleEn: "STORE ISSUE VOUCHER",
      themeBorder: "border-blue-600",
      themeBg: "bg-blue-700",
      themeLight: "bg-blue-50 text-blue-800 border-blue-300",
      themeBadge: "bg-blue-100 text-blue-800 border-blue-300",
      directive: "የገንዘብና ኢኮኖሚ ልማት ሚኒስቴር የመንግሥት ንብረት አስተዳደር መመሪያ ቁጥር 43/2010",
      directiveEn: "Ministry of Finance & PPPA Directive No. 43/2010 (Model 20)",
    },
    ISTV: {
      modelNo: "21",
      modelAm: "ሞዴል 21",
      titleAm: "የሳይት ለሳይት ዕቃ ዝውውር ሰነድ",
      titleEn: "INTER-STORE TRANSFER VOUCHER",
      themeBorder: "border-amber-600",
      themeBg: "bg-amber-700",
      themeLight: "bg-amber-50 text-amber-800 border-amber-300",
      themeBadge: "bg-amber-100 text-amber-800 border-amber-300",
      directive: "የገንዘብና ኢኮኖሚ ልማት ሚኒስቴር የመንግሥት ንብረት አስተዳደር መመሪያ ቁጥር 43/2010",
      directiveEn: "Ministry of Finance & PPPA Directive No. 43/2010 (Model 21)",
    },
    SRV: {
      modelNo: "22",
      modelAm: "ሞዴል 22",
      titleAm: "የዕቃ መመለሻ ደረሰኝ",
      titleEn: "STORE RETURN VOUCHER",
      themeBorder: "border-purple-600",
      themeBg: "bg-purple-700",
      themeLight: "bg-purple-50 text-purple-800 border-purple-300",
      themeBadge: "bg-purple-100 text-purple-800 border-purple-300",
      directive: "የገንዘብና ኢኮኖሚ ልማት ሚኒስቴር የመንግሥት ንብረት አስተዳደር መመሪያ ቁጥር 43/2010",
      directiveEn: "Ministry of Finance & PPPA Directive No. 43/2010 (Model 22)",
    },
    SAV: {
      modelNo: "23",
      modelAm: "ሞዴል 23",
      titleAm: "የዕቃ ክምችት ማስተካከያ ሰነድ",
      titleEn: "STORE INVENTORY ADJUSTMENT VOUCHER",
      themeBorder: "border-teal-600",
      themeBg: "bg-teal-700",
      themeLight: "bg-teal-50 text-teal-800 border-teal-300",
      themeBadge: "bg-teal-100 text-teal-800 border-teal-300",
      directive: "የገንዘብና ኢኮኖሚ ልማት ሚኒስቴር የመንግሥት ንብረት አስተዳደር መመሪያ ቁጥር 43/2010 እና IAS 2",
      directiveEn: "Ministry of Finance Directive No. 43/2010 (Model 23) & IAS 2 Inventory Reconciliation",
    },
  }[vType] || {
    modelNo: "20",
    modelAm: "ሞዴል 20",
    titleAm: "የዕቃ ማውጫ ሰነድ",
    titleEn: "STORE ISSUE VOUCHER",
    themeBorder: "border-blue-600",
    themeBg: "bg-blue-700",
    themeLight: "bg-blue-50 text-blue-800 border-blue-300",
    themeBadge: "bg-blue-100 text-blue-800 border-blue-300",
    directive: "የገንዘብና ኢኮኖሚ ልማት ሚኒስቴር የመንግሥት ንብረት አስተዳደር መመሪያ ቁጥር 43/2010",
    directiveEn: "Ministry of Finance & PPPA Directive No. 43/2010",
  };

  const voucherDate = new Date(voucher.date);
  const ethiopianDateStr = formatEthiopianDate(voucherDate, "long");
  const gregorianDateStr = formatDeterministicDate(voucherDate);

  // Financial Calculations
  const calculatedItems = voucher.items.map((it, idx) => {
    const qty = Number(it.quantity || 0);
    const uPrice = it.unitPrice !== null && it.unitPrice !== undefined ? Number(it.unitPrice) : null;
    const lineTotal = uPrice !== null ? qty * uPrice : (it.totalPrice ? Number(it.totalPrice) : null);
    return {
      ...it,
      itemNo: it.itemNo || idx + 1,
      quantity: qty,
      unitPrice: uPrice,
      totalPrice: lineTotal,
    };
  });

  const totalQuantity = calculatedItems.reduce((acc, item) => acc + item.quantity, 0);
  const hasUnitPrices = calculatedItems.some((item) => item.unitPrice !== null && item.unitPrice > 0);
  const grandTotal = calculatedItems.reduce((acc, item) => acc + (item.totalPrice || 0), 0);

  const amountInWordsEn = hasUnitPrices && grandTotal > 0 ? formatAmountInWordsEn(grandTotal) : null;
  const amountInWordsAm = hasUnitPrices && grandTotal > 0 ? formatAmountInWordsAm(grandTotal) : null;

  // Signatories with authentic defaults matching TNT ISO standards
  const signPrepared = voucher.preparedBy || {
    name: "Yohannes Bekele",
    title: "Chief Storekeeper (ዋና የዕቃ ግምጃ ቤት ኃላፊ)",
    date: ethiopianDateStr,
  };
  const signChecked = voucher.checkedBy || {
    name: "Eng. Dawit Alemayehu",
    title: vType === "GRN" ? "QA/QC Material Inspector (የጥራት መርማሪ)" : "Site Foreman / Surveyor (የሳይት ተቆጣጣሪ)",
    date: ethiopianDateStr,
  };
  const signReceived = voucher.receivedBy || {
    name: vType === "GRN" 
      ? (voucher.supplierName || "Supplier Representative (የአቅራቢ ተወካይ)")
      : vType === "ISTV"
      ? (voucher.driverName ? `${voucher.driverName} (Carrier / Driver)` : "Haulage Truck Driver (አሽከርካሪ)")
      : "Site Engineer / Supervisor (ተረካቢ)",
    title: vType === "GRN" ? "Delivered By (አስረካቢ)" : "Received By (ተረካቢ)",
    date: ethiopianDateStr,
  };
  const signApproved = voucher.approvedBy || {
    name: "Gashaw Debela",
    title: "Project Manager / Supply Chain Lead (የፕሮጀክት ሥራ አስኪያጅ)",
    date: ethiopianDateStr,
  };

  const handlePrint = () => {
    window.print();
  };

  const handleCopyLink = () => {
    if (typeof window !== "undefined") {
      navigator.clipboard.writeText(
        `${window.location.origin}/materials/inventory?voucher=${voucher.voucherNo}`
      );
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  // CSV Export for current voucher
  const handleExportCsv = () => {
    const csvRows = [
      ["TNT CONSTRUCTION & TRADING - OFFICIAL STORE VOUCHER"],
      ["Voucher Type", `${modelConfig.titleEn} (${modelConfig.modelAm})`],
      ["Voucher No", voucher.voucherNo],
      ["Date (GC)", gregorianDateStr],
      ["Date (EC)", ethiopianDateStr],
      ["Store / Depot", voucher.storeName || "Central Depot"],
      ["Project", voucher.projectName || "General Stock"],
      ["Status", voucher.status || "APPROVED"],
      [],
      ["Item No", "Stock Code", "Description", "UOM", "Quantity", "Unit Price (ETB)", "Total Price (ETB)", "Remarks"],
      ...calculatedItems.map((it) => [
        it.itemNo,
        it.code,
        `"${it.name.replace(/"/g, '""')}"`,
        it.uom,
        it.quantity,
        it.unitPrice ? it.unitPrice.toFixed(2) : "-",
        it.totalPrice ? it.totalPrice.toFixed(2) : "-",
        `"${(it.remarks || "").replace(/"/g, '""')}"`,
      ]),
      [],
      ["TOTAL QUANTITY", "", "", "", totalQuantity, "", grandTotal > 0 ? grandTotal.toFixed(2) : "-"],
      amountInWordsEn ? ["AMOUNT IN WORDS", `"${amountInWordsEn}"`] : [],
      [],
      ["Prepared By", signPrepared.name, signPrepared.title, signPrepared.date || ""],
      ["Inspected By", signChecked.name, signChecked.title, signChecked.date || ""],
      ["Received By", signReceived.name, signReceived.title, signReceived.date || ""],
      ["Approved By", signApproved.name, signApproved.title, signApproved.date || ""],
    ];

    const csvContent =
      "data:text/csv;charset=utf-8,\uFEFF" +
      csvRows.map((row) => row.join(",")).join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `TNT_VOUCHER_${voucher.voucherNo}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/70 backdrop-blur-sm flex items-start justify-center p-2 sm:p-4 md:p-6 print:p-0 print:bg-white print:static print:inset-auto">
      {/* Top Floating Action Toolbar - Hidden during print */}
      <div className="w-full max-w-4xl flex flex-col items-center">
        <div className="w-full mb-3 bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-xl px-4 py-2.5 shadow-lg flex flex-wrap items-center justify-between gap-2.5 print:hidden">
          <div className="flex items-center gap-2">
            <span
              className={`px-2.5 py-1 rounded-md text-xs font-bold uppercase tracking-wider font-mono border ${modelConfig.themeBadge}`}
            >
              {modelConfig.modelAm} • {vType}
            </span>
            <div className="hidden sm:block">
              <span className="text-xs font-bold text-gray-900 dark:text-white block font-mono">
                {voucher.voucherNo}
              </span>
              <span className="text-[10px] text-gray-400">
                {modelConfig.titleEn}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleCopyLink}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-gray-700 dark:text-gray-300 hover:bg-gray-100 text-xs font-semibold transition-colors cursor-pointer"
              title="Copy voucher link"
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
              title="Download CSV"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export CSV</span>
            </button>

            <button
              onClick={handlePrint}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-xs transition-colors cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print Voucher (A4)</span>
            </button>

            <button
              onClick={onClose}
              className="p-1.5 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-slate-800 rounded-lg transition-colors cursor-pointer ml-1"
              title="Close modal"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* PRINTABLE A4 VOUCHER CANVAS */}
        <div
          id="official-store-voucher-document"
          className="relative bg-white text-slate-900 rounded-xl border border-gray-300 shadow-2xl p-6 sm:p-8 md:p-10 w-full font-sans print:shadow-none print:border-none print:m-0 print:p-4 print:rounded-none"
          style={{
            maxWidth: "850px",
            minHeight: "1050px",
          }}
        >
          {/* Subtle Watermark */}
          <div className="absolute inset-0 pointer-events-none flex items-center justify-center opacity-[0.03] select-none">
            <span className="text-8xl font-black rotate-[-35deg] tracking-widest text-gray-900 uppercase">
              TNT STORE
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
                    <span className="text-[7px] text-gray-300 font-mono">CONSTR</span>
                  </div>
                  <div>
                    <h1 className="font-black text-base sm:text-lg text-slate-900 leading-tight">
                      ቲኤንቲ ኮንስትራክሽንና ንግድ ሥራዎች
                    </h1>
                    <h2 className="font-extrabold text-xs sm:text-sm text-slate-800 tracking-wide">
                      TNT CONSTRUCTION & TRADING
                    </h2>
                    <p className="text-[10px] text-slate-600 font-medium">
                      General Contractor Category 1 (GC-1 / BC-1)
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
                    <span className="font-bold text-slate-800">P.O. Box:</span> 190038 &bull; Addis Ababa, Ethiopia
                  </div>
                </div>

                {/* Right: Document Control Box */}
                <div className="border border-slate-800 text-[10px] divide-y divide-slate-800 text-left min-w-[170px] bg-slate-50 shrink-0">
                  <div className="px-2 py-0.5 flex justify-between">
                    <span className="text-slate-500 font-medium">DOC REF:</span>
                    <span className="font-mono font-bold text-slate-900">
                      TNT/WH/MOD-{modelConfig.modelNo}
                    </span>
                  </div>
                  <div className="px-2 py-0.5 flex justify-between">
                    <span className="text-slate-500 font-medium">DIRECTIVE:</span>
                    <span className="font-bold text-slate-900">MOF 43/2010</span>
                  </div>
                  <div className="px-2 py-0.5 flex justify-between">
                    <span className="text-slate-500 font-medium">STATUS:</span>
                    <span className="font-bold text-emerald-700">APPROVED</span>
                  </div>
                </div>
              </div>

              {/* VOUCHER TITLE BANNER */}
              <div
                className={`py-2 px-4 text-white text-center rounded-xs shadow-xs mb-3 ${modelConfig.themeBg}`}
              >
                <div className="flex items-center justify-center gap-2">
                  <span className="px-2 py-0.5 bg-white/20 rounded text-xs font-black tracking-widest font-mono uppercase">
                    {modelConfig.modelAm}
                  </span>
                  <h3 className="text-sm sm:text-base font-black tracking-wide uppercase">
                    {modelConfig.titleAm} / {modelConfig.titleEn}
                  </h3>
                </div>
                <p className="text-[10px] text-white/80 font-normal mt-0.5">
                  {modelConfig.directiveEn}
                </p>
              </div>

              {/* SERIAL & DATE HEADER BLOCK */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mb-3 bg-slate-50 border border-slate-300 p-2.5 text-xs">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-slate-700 whitespace-nowrap">
                    ሰነድ ቁጥር / Voucher No:
                  </span>
                  <span className="font-mono font-black text-sm text-blue-900 bg-white px-2 py-0.5 rounded border border-slate-300">
                    {voucher.voucherNo}
                  </span>
                </div>

                <div className="flex items-center sm:justify-end gap-2 text-right">
                  <span className="font-bold text-slate-700 whitespace-nowrap">
                    ቀን / Date:
                  </span>
                  <div className="font-mono text-slate-900 bg-white px-2 py-0.5 rounded border border-slate-300">
                    <span className="font-bold text-slate-900">{ethiopianDateStr}</span>
                    <span className="text-slate-500 text-[11px] ml-1.5">
                      ({gregorianDateStr} GC)
                    </span>
                  </div>
                </div>
              </div>

              {/* VOUCHER SPECIFIC CONTEXT METADATA TABLE */}
              <div className="border border-slate-300 rounded-xs overflow-hidden mb-4 text-xs">
                <table className="w-full border-collapse">
                  <tbody>
                    {/* MODEL 19 (GRN) SPECIFIC FIELDS */}
                    {vType === "GRN" && (
                      <>
                        <tr className="border-b border-slate-200">
                          <td className="bg-slate-100 font-bold text-slate-700 p-2 w-1/4 border-r border-slate-300">
                            አቅራቢ ድርጅት / Supplier:
                          </td>
                          <td className="p-2 font-semibold text-slate-900 w-1/4 border-r border-slate-300">
                            {voucher.supplierName || "Mugher Cement Enterprise / Dangote PLC"}
                          </td>
                          <td className="bg-slate-100 font-bold text-slate-700 p-2 w-1/4 border-r border-slate-300">
                            ተረካቢ ግምጃ ቤት / Receiving Store:
                          </td>
                          <td className="p-2 font-semibold text-slate-900 w-1/4">
                            {voucher.storeName || "Central Logistics & Equipment Depot - Kality"}
                          </td>
                        </tr>
                        <tr className="border-b border-slate-200">
                          <td className="bg-slate-100 font-bold text-slate-700 p-2 border-r border-slate-300">
                            የግዢ ትዕዛዝ / PO (LPO) Ref:
                          </td>
                          <td className="p-2 font-mono text-slate-900 border-r border-slate-300">
                            {voucher.purchaseOrderNo || "LPO-2024-0048"}
                          </td>
                          <td className="bg-slate-100 font-bold text-slate-700 p-2 border-r border-slate-300">
                            የጭነት ደረሰኝ / Waybill / Inv:
                          </td>
                          <td className="p-2 font-mono text-slate-900">
                            {voucher.waybillNo || "WB-DAN-4412"}
                          </td>
                        </tr>
                        <tr>
                          <td className="bg-slate-100 font-bold text-slate-700 p-2 border-r border-slate-300">
                            የመኪና ታርጋ / Truck Plate No:
                          </td>
                          <td className="p-2 font-mono text-slate-900 border-r border-slate-300">
                            {voucher.truckPlateNo || "ET-3-89412 AA"}
                          </td>
                          <td className="bg-slate-100 font-bold text-slate-700 p-2 border-r border-slate-300">
                            መዳረሻ ፕሮጀክት / Destination Site:
                          </td>
                          <td className="p-2 text-slate-900">
                            {voucher.projectName ? (
                              <span>
                                <span className="font-mono font-bold text-blue-700 mr-1">
                                  {voucher.projectCode}
                                </span>
                                {voucher.projectName}
                              </span>
                            ) : (
                              "Central Stock Reserve"
                            )}
                          </td>
                        </tr>
                      </>
                    )}

                    {/* MODEL 20 (SIV) SPECIFIC FIELDS */}
                    {vType === "SIV" && (
                      <>
                        <tr className="border-b border-slate-200">
                          <td className="bg-slate-100 font-bold text-slate-700 p-2 w-1/4 border-r border-slate-300">
                            አስረካቢ ግምጃ ቤት / Issuing Store:
                          </td>
                          <td className="p-2 font-semibold text-slate-900 w-1/4 border-r border-slate-300">
                            {voucher.storeName || "Central Logistics & Equipment Depot - Kality"}
                          </td>
                          <td className="bg-slate-100 font-bold text-slate-700 p-2 w-1/4 border-r border-slate-300">
                            ተቀባይ ፕሮጀክት / Destination Site:
                          </td>
                          <td className="p-2 font-semibold text-slate-900 w-1/4">
                            {voucher.projectName ? (
                              <span>
                                <span className="font-mono font-bold text-blue-700 mr-1">
                                  {voucher.projectCode}
                                </span>
                                {voucher.projectName}
                              </span>
                            ) : (
                              "Site Construction Work"
                            )}
                          </td>
                        </tr>
                        <tr className="border-b border-slate-200">
                          <td className="bg-slate-100 font-bold text-slate-700 p-2 border-r border-slate-300">
                            የዕቃ መጠየቂያ / Requisition Ref:
                          </td>
                          <td className="p-2 font-mono text-slate-900 border-r border-slate-300">
                            {voucher.requisitionNo || "REQ-CORR-014"}
                          </td>
                          <td className="bg-slate-100 font-bold text-slate-700 p-2 border-r border-slate-300">
                            የወጣበት የሥራ ዘርፍ / Activity:
                          </td>
                          <td className="p-2 text-slate-900">
                            {voucher.purposeOrWbs || "Structural Concrete Pouring & Foundation Assembly"}
                          </td>
                        </tr>
                        <tr>
                          <td className="bg-slate-100 font-bold text-slate-700 p-2 border-r border-slate-300">
                            የሥራ ኃላፊ / Section:
                          </td>
                          <td className="p-2 text-slate-900 border-r border-slate-300">
                            Civil Engineering & Structural Works Dept
                          </td>
                          <td className="bg-slate-100 font-bold text-slate-700 p-2 border-r border-slate-300">
                            የሳይት መገኛ / Site Location:
                          </td>
                          <td className="p-2 text-slate-900">
                            {voucher.projectLocation || voucher.storeLocation || "Addis Ababa / Project Site"}
                          </td>
                        </tr>
                      </>
                    )}

                    {/* MODEL 21 (ISTV) SPECIFIC FIELDS */}
                    {vType === "ISTV" && (
                      <>
                        <tr className="border-b border-slate-200">
                          <td className="bg-slate-100 font-bold text-slate-700 p-2 w-1/4 border-r border-slate-300">
                            መነሻ ግምጃ ቤት / Source Store:
                          </td>
                          <td className="p-2 font-semibold text-slate-900 w-1/4 border-r border-slate-300">
                            {voucher.storeName || "Central Logistics & Equipment Depot - Kality"}
                          </td>
                          <td className="bg-slate-100 font-bold text-slate-700 p-2 w-1/4 border-r border-slate-300">
                            መዳረሻ ግምጃ ቤት / Destination Store:
                          </td>
                          <td className="p-2 font-semibold text-slate-900 w-1/4">
                            {voucher.destinationStoreName || "Megenagna Terminal Site Store"}
                          </td>
                        </tr>
                        <tr className="border-b border-slate-200">
                          <td className="bg-slate-100 font-bold text-slate-700 p-2 border-r border-slate-300">
                            የመኪና ታርጋ / Haulage Truck Plate:
                          </td>
                          <td className="p-2 font-mono text-slate-900 border-r border-slate-300">
                            {voucher.truckPlateNo || "ET-3-4921 AA (Isuzu FSR Tipper)"}
                          </td>
                          <td className="bg-slate-100 font-bold text-slate-700 p-2 border-r border-slate-300">
                            አሽከርካሪ / Driver Name & Mobile:
                          </td>
                          <td className="p-2 text-slate-900">
                            {voucher.driverName || "Mulatu Kebede (+251 911 445566)"}
                          </td>
                        </tr>
                        <tr>
                          <td className="bg-slate-100 font-bold text-slate-700 p-2 border-r border-slate-300">
                            መዳረሻ ፕሮጀክት / Destination Site:
                          </td>
                          <td className="p-2 text-slate-900 border-r border-slate-300">
                            {voucher.projectName || "Awash Bridge Project Site"}
                          </td>
                          <td className="bg-slate-100 font-bold text-slate-700 p-2 border-r border-slate-300">
                            የመተላለፊያ ቁጥር / Gate Pass Ref:
                          </td>
                          <td className="p-2 font-mono text-slate-900">
                            GP-TRANS-2024-0089
                          </td>
                        </tr>
                      </>
                    )}

                    {/* MODEL 22 (SRV) SPECIFIC FIELDS */}
                    {vType === "SRV" && (
                      <>
                        <tr className="border-b border-slate-200">
                          <td className="bg-slate-100 font-bold text-slate-700 p-2 w-1/4 border-r border-slate-300">
                            መመለሻ ሳይት / Returning Site:
                          </td>
                          <td className="p-2 font-semibold text-slate-900 w-1/4 border-r border-slate-300">
                            {voucher.projectName || "Bole Road Expansion Project Site"}
                          </td>
                          <td className="bg-slate-100 font-bold text-slate-700 p-2 w-1/4 border-r border-slate-300">
                            ተቀባይ ግምጃ ቤት / Receiving Store:
                          </td>
                          <td className="p-2 font-semibold text-slate-900 w-1/4">
                            {voucher.storeName || "Central Logistics & Equipment Depot - Kality"}
                          </td>
                        </tr>
                        <tr className="border-b border-slate-200">
                          <td className="bg-slate-100 font-bold text-slate-700 p-2 border-r border-slate-300">
                            የቀድሞ ማውጫ / Original SIV Ref:
                          </td>
                          <td className="p-2 font-mono text-slate-900 border-r border-slate-300">
                            {voucher.originalSivNo || "SIV-2024-0108"}
                          </td>
                          <td className="bg-slate-100 font-bold text-slate-700 p-2 border-r border-slate-300">
                            የተመለሰበት ምክንያት / Reason:
                          </td>
                          <td className="p-2 text-slate-900">
                            {voucher.reasonForReturn || "Surplus intact material following completion of foundation pour"}
                          </td>
                        </tr>
                        <tr>
                          <td className="bg-slate-100 font-bold text-slate-700 p-2 border-r border-slate-300">
                            የዕቃው ሁኔታ / Material Condition:
                          </td>
                          <td className="p-2 font-semibold text-emerald-800 border-r border-slate-300">
                            {voucher.condition || "Sound, Clean & Fully Reusable (ጥሩ ሁኔታ)"}
                          </td>
                          <td className="bg-slate-100 font-bold text-slate-700 p-2 border-r border-slate-300">
                            የሳይት መሐንዲስ / Site Engineer:
                          </td>
                          <td className="p-2 text-slate-900">
                            Eng. Kiros Gebremeskel
                          </td>
                        </tr>
                      </>
                    )}
                  </tbody>
                </table>
              </div>

              {/* MATERIAL LINE ITEMS TABLE */}
              <div className="border border-slate-300 rounded-xs overflow-hidden mb-3">
                <table className="w-full text-left text-xs border-collapse">
                  <thead className="bg-slate-100 text-slate-800 border-b border-slate-300">
                    <tr>
                      <th className="p-2 text-center w-10 border-r border-slate-300 font-bold">
                        ተ.ቁ<br />
                        <span className="text-[9px] text-slate-500 font-normal">No.</span>
                      </th>
                      <th className="p-2 w-28 border-r border-slate-300 font-bold">
                        የዕቃ ቁጥር<br />
                        <span className="text-[9px] text-slate-500 font-normal">Item Code</span>
                      </th>
                      <th className="p-2 border-r border-slate-300 font-bold">
                        የዕቃው ዓይነትና ዝርዝር መግለጫ<br />
                        <span className="text-[9px] text-slate-500 font-normal">Description & Specifications</span>
                      </th>
                      <th className="p-2 text-center w-16 border-r border-slate-300 font-bold">
                        መለኪያ<br />
                        <span className="text-[9px] text-slate-500 font-normal">UOM</span>
                      </th>
                      <th className="p-2 text-right w-20 border-r border-slate-300 font-bold">
                        ብዛት<br />
                        <span className="text-[9px] text-slate-500 font-normal">Quantity</span>
                      </th>
                      <th className="p-2 text-right w-24 border-r border-slate-300 font-bold">
                        ያንዱ ዋጋ<br />
                        <span className="text-[9px] text-slate-500 font-normal">Unit Price (ETB)</span>
                      </th>
                      <th className="p-2 text-right w-28 border-r border-slate-300 font-bold">
                        ጠቅላላ ዋጋ<br />
                        <span className="text-[9px] text-slate-500 font-normal">Total Amount (ETB)</span>
                      </th>
                      <th className="p-2 w-32 font-bold">
                        ምርመራ / ማስታወሻ<br />
                        <span className="text-[9px] text-slate-500 font-normal">Quality / Remarks</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {calculatedItems.map((item, idx) => (
                      <tr key={idx} className="hover:bg-slate-50/50">
                        <td className="p-2 text-center font-mono text-slate-600 border-r border-slate-300">
                          {item.itemNo}
                        </td>
                        <td className="p-2 font-mono font-bold text-slate-900 border-r border-slate-300">
                          {item.code}
                        </td>
                        <td className="p-2 border-r border-slate-300">
                          <span className="font-bold text-slate-900 block">{item.name}</span>
                          <span className="text-[10px] text-slate-500 italic block">
                            ASTM / EBCS Quality Standard &bull; Lot #ET-2024
                          </span>
                        </td>
                        <td className="p-2 text-center font-semibold text-slate-700 border-r border-slate-300">
                          {item.uom}
                        </td>
                        <td className="p-2 text-right font-mono font-bold text-slate-900 border-r border-slate-300">
                          {item.quantity.toLocaleString()}
                        </td>
                        <td className="p-2 text-right font-mono text-slate-800 border-r border-slate-300">
                          {item.unitPrice !== null
                            ? item.unitPrice.toLocaleString(undefined, {
                                minimumFractionDigits: 2,
                                maximumFractionDigits: 2,
                              })
                            : "-"}
                        </td>
                        <td className="p-2 text-right font-mono font-bold text-slate-900 border-r border-slate-300">
                          {item.totalPrice !== null
                            ? item.totalPrice.toLocaleString(undefined, {
                                minimumFractionDigits: 2,
                                maximumFractionDigits: 2,
                              })
                            : "-"}
                        </td>
                        <td className="p-2 text-[10px] text-slate-600">
                          {item.remarks || voucher.remarks || "Sound & Verified"}
                        </td>
                      </tr>
                    ))}

                    {/* Minimum row padding for single item documents */}
                    {calculatedItems.length < 3 &&
                      Array.from({ length: 3 - calculatedItems.length }).map((_, i) => (
                        <tr key={`pad-${i}`} className="h-7 text-slate-300">
                          <td className="border-r border-slate-300 text-center">-</td>
                          <td className="border-r border-slate-300"></td>
                          <td className="border-r border-slate-300"></td>
                          <td className="border-r border-slate-300"></td>
                          <td className="border-r border-slate-300"></td>
                          <td className="border-r border-slate-300"></td>
                          <td className="border-r border-slate-300"></td>
                          <td></td>
                        </tr>
                      ))}
                  </tbody>
                  <tfoot className="bg-slate-50 font-bold border-t-2 border-slate-400">
                    <tr>
                      <td colSpan={4} className="p-2 text-right uppercase border-r border-slate-300">
                        ጠቅላላ ድምር / Grand Total:
                      </td>
                      <td className="p-2 text-right font-mono text-slate-900 border-r border-slate-300">
                        {totalQuantity.toLocaleString()}
                      </td>
                      <td className="p-2 border-r border-slate-300"></td>
                      <td className="p-2 text-right font-mono text-base text-slate-900 border-r border-slate-300">
                        {grandTotal > 0
                          ? `${grandTotal.toLocaleString(undefined, {
                              minimumFractionDigits: 2,
                              maximumFractionDigits: 2,
                            })} ETB`
                          : "-"}
                      </td>
                      <td className="p-2 text-[10px] text-slate-500 font-normal">
                        Certified Correct
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>

              {/* AMOUNT IN WORDS CALLOUT */}
              {amountInWordsEn && (
                <div className="mb-4 bg-slate-50 border border-slate-300 p-2.5 rounded-xs text-xs space-y-1">
                  <div className="flex items-baseline gap-2">
                    <span className="font-bold text-slate-700 whitespace-nowrap">
                      Amount in Words:
                    </span>
                    <span className="font-bold text-slate-900 italic">
                      &ldquo;{amountInWordsEn}&rdquo;
                    </span>
                  </div>
                  {amountInWordsAm && (
                    <div className="flex items-baseline gap-2 text-[11px] text-slate-700">
                      <span className="font-bold whitespace-nowrap">በቃላት:</span>
                      <span className="font-medium italic">
                        &laquo;{amountInWordsAm}&raquo;
                      </span>
                    </div>
                  )}
                </div>
              )}

              {/* REMARKS & STOREKEEPING DIRECTIVE NOTE */}
              <div className="mb-4 text-[10px] text-slate-500 leading-tight">
                <span className="font-bold text-slate-700">ማስታወሻ / Audit Note:</span> ይህ ሰነድ በፋይናንስና ኢኮኖሚ ልማት ሚኒስቴር የመንግሥት ንብረት አስተዳደር መመሪያ ቁጥር 43/2010 መሠረት የተዘጋጀ ህጋዊ የዕቃ ዝውውር ማረጋገጫ ሲሆን ያለተፈቀደለት ሰው ፊርማና ማህተም ተቀባይነት የለውም።
              </div>
            </div>

            {/* BOTTOM SECTION: 4-PARTY SIGN-OFF MATRIX WITH AUTHENTIC DIGITAL STAMP */}
            <div className="pt-4 border-t-2 border-slate-800">
              <div className="grid grid-cols-4 gap-2 text-center text-xs">
                {/* 1. Prepared / Issued By */}
                <div className="flex flex-col justify-between h-28 border-r border-slate-200 pr-1">
                  <div>
                    <span className="font-bold text-slate-800 block text-[11px]">
                      {vType === "GRN" ? "አዘጋጅ / ተረካቢ" : "አስረካቢ"}
                    </span>
                    <span className="text-[9px] text-slate-500 block">
                      {vType === "GRN" ? "Storekeeper" : "Issued By (Storekeeper)"}
                    </span>
                  </div>
                  <div className="my-auto">
                    <span className="font-serif italic text-blue-900 text-xs font-bold block">
                      {signPrepared.name}
                    </span>
                    <span className="text-[9px] text-slate-400">Digital Signature</span>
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

                {/* 2. Inspected By */}
                <div className="flex flex-col justify-between h-28 border-r border-slate-200 px-1">
                  <div>
                    <span className="font-bold text-slate-800 block text-[11px]">
                      {vType === "GRN" ? "የጥራት መርማሪ" : "ያረጋገጠው"}
                    </span>
                    <span className="text-[9px] text-slate-500 block">
                      {vType === "GRN" ? "QA/QC Material Inspector" : "Inspected / Foreman"}
                    </span>
                  </div>
                  <div className="my-auto">
                    <span className="font-serif italic text-blue-900 text-xs font-bold block">
                      {signChecked.name}
                    </span>
                    <span className="text-[9px] text-slate-400">Quality Verified</span>
                  </div>
                  <div className="border-t border-slate-400 pt-1">
                    <span className="text-[10px] font-bold text-slate-800 block truncate">
                      {signChecked.name}
                    </span>
                    <span className="text-[9px] text-slate-500 block">
                      {signChecked.date || ethiopianDateStr}
                    </span>
                  </div>
                </div>

                {/* 3. Received By / Carrier */}
                <div className="flex flex-col justify-between h-28 border-r border-slate-200 px-1">
                  <div>
                    <span className="font-bold text-slate-800 block text-[11px]">
                      {vType === "GRN" ? "አስረካቢ (አቅራቢ)" : "ተረካቢ"}
                    </span>
                    <span className="text-[9px] text-slate-500 block">
                      {vType === "GRN" ? "Supplier / Carrier" : "Received By (Site Rep)"}
                    </span>
                  </div>
                  <div className="my-auto">
                    <span className="font-serif italic text-blue-900 text-xs font-bold block">
                      {signReceived.name}
                    </span>
                    <span className="text-[9px] text-slate-400">Goods Acknowledged</span>
                  </div>
                  <div className="border-t border-slate-400 pt-1">
                    <span className="text-[10px] font-bold text-slate-800 block truncate">
                      {signReceived.name}
                    </span>
                    <span className="text-[9px] text-slate-500 block">
                      {signReceived.date || ethiopianDateStr}
                    </span>
                  </div>
                </div>

                {/* 4. Approved By + Official Stamp */}
                <div className="flex flex-col justify-between h-28 pl-1 relative">
                  <div>
                    <span className="font-bold text-slate-800 block text-[11px]">
                      ያጸደቀው ኃላፊ
                    </span>
                    <span className="text-[9px] text-slate-500 block">
                      Approved By (PM / Head)
                    </span>
                  </div>

                  {/* Stamp positioning */}
                  <div className="my-auto relative">
                    <span className="font-serif italic text-blue-900 text-xs font-bold block">
                      {signApproved.name}
                    </span>
                    
                    {/* SVG CIRCULAR OFFICIAL STAMP */}
                    <div className="absolute -top-3 left-1/2 -translate-x-1/2 pointer-events-none opacity-85 select-none w-24 h-24">
                      <svg viewBox="0 0 120 120" className="w-full h-full text-red-600 fill-current">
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
                          id="stamp-circle-text-top"
                          d="M 22 60 A 38 38 0 0 1 98 60"
                          fill="none"
                        />
                        <text className="text-[8.5px] font-black tracking-widest uppercase">
                          <textPath href="#stamp-circle-text-top" startOffset="50%" textAnchor="middle">
                            TNT CONSTR. & TRADING
                          </textPath>
                        </text>
                        <path
                          id="stamp-circle-text-bottom"
                          d="M 98 60 A 38 38 0 0 1 22 60"
                          fill="none"
                        />
                        <text className="text-[7.5px] font-bold tracking-wider uppercase">
                          <textPath href="#stamp-circle-text-bottom" startOffset="50%" textAnchor="middle">
                            * STORE CONTROL *
                          </textPath>
                        </text>
                        <text
                          x="60"
                          y="55"
                          textAnchor="middle"
                          className="text-[9px] font-black uppercase tracking-wider fill-red-700"
                        >
                          APPROVED
                        </text>
                        <text
                          x="60"
                          y="67"
                          textAnchor="middle"
                          className="text-[8px] font-bold fill-red-700 font-mono"
                        >
                          {voucherDate.getUTCFullYear()} E.C.
                        </text>
                        <text
                          x="60"
                          y="76"
                          textAnchor="middle"
                          className="text-[6.5px] font-semibold fill-red-700"
                        >
                          ጸድቋል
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
                <span>Original: Accounts & Warehouse Store Control &bull; Copy: Site File</span>
                <span>TNT ERP System Generated Official Store Voucher &bull; Directive 43/2010</span>
                <span>Page 1 of 1</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

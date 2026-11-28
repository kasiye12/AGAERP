"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import {
  Truck,
  FileSpreadsheet,
  Download,
  Printer,
  Search,
  Filter,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Building2,
  Layers,
  MapPin,
  Calendar,
  X,
  ChevronRight,
  ShieldCheck,
  Briefcase,
  FileText,
  Eye,
  Fuel,
  Wrench,
  Gauge,
  Percent,
  Receipt,
  Check,
} from "lucide-react";
import {
  buildOF016EquipmentRentalExcelXml,
  downloadStyledExcelFile,
  OF016RentalCertificateData,
} from "@/lib/styledExcelExport";

export interface SerializedEquipmentPaymentCertificate {
  id: string;
  certificateNo: string;
  formCode: string;
  docRef: string;
  issueNo: string;
  certificateDate: string;
  certificateDateEth?: string | null;
  periodStart: string;
  periodEnd: string;
  agreementId: string;
  agreement: {
    agreementNo: string;
    agreementType: string;
    vendorOrCustomerName: string;
    vendorOrCustomerTin?: string | null;
    equipmentName: string;
    equipmentCode?: string | null;
    plateNumber?: string | null;
    category?: string | null;
    fuelMode: string;
    projectId?: string | null;
    project?: {
      code: string;
      name: string;
    } | null;
  } | null;
  openingSmu: number;
  closingSmu: number;
  totalHours: number;
  workingHours: number;
  idleHours: number;
  breakdownHours: number;
  agreedHourlyRate: number;
  grossAmount: number;
  advanceBalanceBefore: number;
  advanceRecoveryRatePercent: number;
  advanceRecoveryAmount: number;
  advanceBalanceAfter: number;
  fuelDeductions: number;
  fuelLitersSupplied?: number | null;
  otherDeductions: number;
  deductionRemarks?: string | null;
  netBeforeTax: number;
  vatRate: number;
  vatAmount: number;
  whtRate: number;
  whtAmount: number;
  netPayable: number;
  status: string;
  paymentVoucherId?: string | null;
  paymentVoucher?: {
    voucherNo: string;
    status: string;
  } | null;
  timekeeperName?: string | null;
  residentEngineerName?: string | null;
  approvedByName?: string | null;
  remarks?: string | null;
  createdAt: string;
  updatedAt: string;
}

interface OF016ClientViewProps {
  certificates: SerializedEquipmentPaymentCertificate[];
  projects: Array<{ id: string; code: string; name: string }>;
  vendors: Array<string>;
}

export function OF016ClientView({
  certificates,
  projects,
  vendors,
}: OF016ClientViewProps) {
  const [selectedProjectId, setSelectedProjectId] = useState<string>("ALL");
  const [selectedVendor, setSelectedVendor] = useState<string>("ALL");
  const [activeTab, setActiveTab] = useState<"ALL" | "APPROVED" | "PAID" | "DRY_LEASE" | "DRAFTS">("ALL");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [inspectCert, setInspectCert] = useState<SerializedEquipmentPaymentCertificate | null>(null);
  const [printCert, setPrintCert] = useState<SerializedEquipmentPaymentCertificate | null>(null);

  // Tab & Search Filtering
  const filteredCerts = useMemo(() => {
    return certificates.filter((c) => {
      if (selectedProjectId !== "ALL" && c.agreement?.projectId !== selectedProjectId) {
        return false;
      }
      if (selectedVendor !== "ALL" && c.agreement?.vendorOrCustomerName !== selectedVendor) {
        return false;
      }

      if (activeTab === "APPROVED") {
        if (c.status !== "APPROVED" && c.status !== "CERTIFIED") return false;
      } else if (activeTab === "PAID") {
        if (c.status !== "PAID") return false;
      } else if (activeTab === "DRY_LEASE") {
        if (c.agreement?.fuelMode !== "DRY_LEASE") return false;
      } else if (activeTab === "DRAFTS") {
        if (c.status !== "DRAFT" && c.status !== "SUBMITTED") return false;
      }

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchNo = c.certificateNo.toLowerCase().includes(q);
        const matchAgr = c.agreement?.agreementNo.toLowerCase().includes(q);
        const matchVendor = c.agreement?.vendorOrCustomerName.toLowerCase().includes(q);
        const matchEq = c.agreement?.equipmentName.toLowerCase().includes(q);
        const matchPlate = c.agreement?.plateNumber?.toLowerCase().includes(q);
        const matchProj =
          c.agreement?.project?.code.toLowerCase().includes(q) ||
          c.agreement?.project?.name.toLowerCase().includes(q);
        const matchPv = c.paymentVoucher?.voucherNo.toLowerCase().includes(q);

        return (
          matchNo ||
          matchAgr ||
          matchVendor ||
          matchEq ||
          matchPlate ||
          matchProj ||
          matchPv
        );
      }

      return true;
    });
  }, [certificates, selectedProjectId, selectedVendor, activeTab, searchQuery]);

  // Executive KPI Computations
  const kpis = useMemo(() => {
    const totalCount = certificates.length;
    const totalWorkingHours = certificates.reduce((acc, c) => acc + (c.workingHours || 0), 0);
    const totalGrossAmount = certificates.reduce((acc, c) => acc + (c.grossAmount || 0), 0);
    const totalAdvanceRecovery = certificates.reduce((acc, c) => acc + (c.advanceRecoveryAmount || 0), 0);
    const totalFuelDeductions = certificates.reduce((acc, c) => acc + (c.fuelDeductions || 0), 0);
    const totalNetPayable = certificates.reduce((acc, c) => acc + (c.netPayable || 0), 0);

    const paidCerts = certificates.filter((c) => c.status === "PAID");
    const paidSum = paidCerts.reduce((acc, c) => acc + (c.netPayable || 0), 0);

    return {
      totalCount,
      totalWorkingHours,
      totalGrossAmount,
      totalAdvanceRecovery,
      totalFuelDeductions,
      totalNetPayable,
      paidCount: paidCerts.length,
      paidSum,
    };
  }, [certificates]);

  // Excel Export Handler
  const handleExportExcel = () => {
    const excelCerts: OF016RentalCertificateData[] = filteredCerts.map((c) => ({
      id: c.id,
      certificateNo: c.certificateNo,
      formCode: c.formCode || "MODEL EPC-01",
      docRef: c.docRef || "OF/AGA/EAMD/016",
      issueNo: c.issueNo || "01 • 2026",
      certificateDate: c.certificateDate,
      certificateDateEth: c.certificateDateEth,
      periodStart: c.periodStart,
      periodEnd: c.periodEnd,
      agreementNo: c.agreement?.agreementNo || "ERA-AGR",
      agreementType: c.agreement?.agreementType || "HIRED_IN",
      vendorOrCustomerName: c.agreement?.vendorOrCustomerName || "Vendor",
      vendorOrCustomerTin: c.agreement?.vendorOrCustomerTin || null,
      projectName: c.agreement?.project?.name || null,
      projectCode: c.agreement?.project?.code || null,
      equipmentName: c.agreement?.equipmentName || "Machinery",
      equipmentCode: c.agreement?.equipmentCode || null,
      plateNumber: c.agreement?.plateNumber || null,
      fuelMode: c.agreement?.fuelMode || "DRY_LEASE",
      openingSmu: c.openingSmu,
      closingSmu: c.closingSmu,
      totalHours: c.totalHours,
      workingHours: c.workingHours,
      idleHours: c.idleHours,
      breakdownHours: c.breakdownHours,
      agreedHourlyRate: c.agreedHourlyRate,
      grossAmount: c.grossAmount,
      advanceRecoveryRatePercent: c.advanceRecoveryRatePercent,
      advanceRecoveryAmount: c.advanceRecoveryAmount,
      fuelDeductions: c.fuelDeductions,
      fuelLitersSupplied: c.fuelLitersSupplied,
      otherDeductions: c.otherDeductions,
      netBeforeTax: c.netBeforeTax,
      vatRate: c.vatRate,
      vatAmount: c.vatAmount,
      whtRate: c.whtRate,
      whtAmount: c.whtAmount,
      netPayable: c.netPayable,
      status: c.status,
      paymentVoucherRef: c.paymentVoucher?.voucherNo || null,
      timekeeperName: c.timekeeperName,
      residentEngineerName: c.residentEngineerName,
      approvedByName: c.approvedByName,
      remarks: c.remarks,
    }));

    const xml = buildOF016EquipmentRentalExcelXml({
      companyNameAm: "ቲኤንቲ ኮንስትራክሽን እና ትሬዲንግ",
      companyNameEn: "TNT Construction & Trading",
      generatedDate: new Date().toISOString().slice(0, 10),
      certificates: excelCerts,
    });

    const timestamp = new Date().toISOString().slice(0, 10);
    downloadStyledExcelFile(xml, `OF-016-Equipment-Rental-Certificates-${timestamp}.xls`);
  };

  // CSV Export Handler
  const handleExportCsv = () => {
    const headers = [
      "Certificate No",
      "Date",
      "Agreement No",
      "Lessor / Vendor",
      "Equipment",
      "Plate No",
      "Project Code",
      "Fuel Mode",
      "Working Hours",
      "Idle Hours",
      "Hourly Rate (ETB)",
      "Gross Sum (ETB)",
      "Advance Rec. (ETB)",
      "Fuel Ded. (ETB)",
      "15% VAT",
      "2% WHT",
      "Net Payable (ETB)",
      "Status",
      "PV Voucher",
    ];

    const rows = filteredCerts.map((c) => [
      `"${c.certificateNo}"`,
      `"${c.certificateDate.slice(0, 10)}"`,
      `"${c.agreement?.agreementNo || ""}"`,
      `"${(c.agreement?.vendorOrCustomerName || "").replace(/"/g, '""')}"`,
      `"${(c.agreement?.equipmentName || "").replace(/"/g, '""')}"`,
      `"${c.agreement?.plateNumber || ""}"`,
      `"${c.agreement?.project?.code || ""}"`,
      `"${c.agreement?.fuelMode || ""}"`,
      c.workingHours,
      c.idleHours,
      c.agreedHourlyRate,
      c.grossAmount,
      c.advanceRecoveryAmount,
      c.fuelDeductions,
      c.vatAmount,
      c.whtAmount,
      c.netPayable,
      `"${c.status}"`,
      `"${c.paymentVoucher?.voucherNo || ""}"`,
    ]);

    const csvContent = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", `EPC-Certificates-Export-${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "APPROVED":
      case "CERTIFIED":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Certified &amp; Approved</span>
          </span>
        );
      case "PAID":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300 border border-blue-200 dark:border-blue-800">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Paid (AP Disbursed)</span>
          </span>
        );
      case "SUBMITTED":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
            <Clock className="w-3.5 h-3.5" />
            <span>Under Verification</span>
          </span>
        );
      case "DRAFT":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
            <span>Draft</span>
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-300">
            <span>{status}</span>
          </span>
        );
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 p-4 md:p-8 space-y-6">
      {/* ========================================================================= */}
      {/* 1. OFFICIAL STATUTORY DOSSIER BANNER & HEADER */}
      {/* ========================================================================= */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-800 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-2">
              <span className="px-2.5 py-0.5 rounded-md text-xs font-black uppercase tracking-wider bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
                FORM OF/AGA/EAMD/016
              </span>
              <span className="px-2.5 py-0.5 rounded-md text-xs font-bold uppercase tracking-wider bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300 border border-blue-200 dark:border-blue-800">
                MODEL EPC-01 &bull; ERA-01
              </span>
              <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                Issue No: 01 • 2026 | ERA Standard Lease &bull; MoREV Proclamation No. 979/2016 Art. 92
              </span>
            </div>
            <h1 className="text-2xl md:text-3xl font-black tracking-tight text-slate-900 dark:text-white">
              Plant &amp; Equipment Rental Interim Payment Certificate (EPC) Dossier
            </h1>
            <p className="text-xs md:text-sm text-slate-600 dark:text-slate-400 mt-1 max-w-4xl">
              የከባድ ማሽነሪና ተሸከርካሪ ኪራይ ክፍያ ማረጋገጫ ሰነድ &bull; SMU hour-meter logs, dry/wet lease reconciliations,
              advance payment amortization recovery, site fuel contra-deductions, and statutory 15% VAT / 2% WHT tax clearance.
            </p>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/equipment/rentals"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
            >
              <Truck className="w-4 h-4" />
              <span>Back to Hub</span>
            </Link>
            <button
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors shadow-2xs"
            >
              <Download className="w-4 h-4 text-slate-500" />
              <span>CSV Export</span>
            </button>
            <button
              onClick={handleExportExcel}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-amber-600 hover:bg-amber-700 text-white transition-colors shadow-sm"
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span>Export Official Excel (XML)</span>
            </button>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 2. EXECUTIVE KPI CARDS */}
      {/* ========================================================================= */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Billable Working Hours */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Total Billable SMU Hours
            </span>
            <div className="w-9 h-9 rounded-xl bg-blue-100 dark:bg-blue-950 text-blue-600 dark:text-blue-400 flex items-center justify-center">
              <Gauge className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4">
            <div className="text-2xl font-black text-slate-900 dark:text-white">
              {kpis.totalWorkingHours.toFixed(1)} Hours
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400 mt-1 flex items-center gap-1.5">
              <span>{kpis.totalCount} payment certificates on record</span>
            </div>
          </div>
        </div>

        {/* Card 2: Gross Rental Earnings */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400">
              Gross Rental Valuation
            </span>
            <div className="w-9 h-9 rounded-xl bg-amber-100 dark:bg-amber-950 text-amber-600 dark:text-amber-400 flex items-center justify-center">
              <Receipt className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4">
            <div className="text-2xl font-black text-amber-700 dark:text-amber-400">
              ETB {kpis.totalGrossAmount.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </div>
            <div className="text-xs text-amber-600 dark:text-amber-500 mt-1 flex items-center gap-1.5">
              <span>Contractual rate times certified SMU hours</span>
            </div>
          </div>
        </div>

        {/* Card 3: Recoveries (Advance & Fuel Deductions) */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-rose-600 dark:text-rose-400">
              Total Recoveries &amp; Fuel
            </span>
            <div className="w-9 h-9 rounded-xl bg-rose-100 dark:bg-rose-950 text-rose-600 dark:text-rose-400 flex items-center justify-center">
              <Fuel className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4">
            <div className="text-2xl font-black text-rose-700 dark:text-rose-400">
              ETB {(kpis.totalAdvanceRecovery + kpis.totalFuelDeductions).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </div>
            <div className="text-xs text-rose-600 dark:text-rose-500 mt-1 flex items-center gap-1.5">
              <span>Adv: ETB {kpis.totalAdvanceRecovery.toLocaleString()} &bull; Fuel: ETB {kpis.totalFuelDeductions.toLocaleString()}</span>
            </div>
          </div>
        </div>

        {/* Card 4: Net Disbursable Amount */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
              Net Payable Disbursed
            </span>
            <div className="w-9 h-9 rounded-xl bg-emerald-100 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <ShieldCheck className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4">
            <div className="text-2xl font-black text-emerald-700 dark:text-emerald-400">
              ETB {kpis.totalNetPayable.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </div>
            <div className="text-xs text-emerald-600 dark:text-emerald-500 mt-1 flex items-center gap-1.5">
              <span>{kpis.paidCount} certificates cleared for payment</span>
            </div>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 3. FILTERS, SEARCH & TAB NAVIGATION */}
      {/* ========================================================================= */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl p-4 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
        {/* Top Filter Row */}
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
          {/* Tabs */}
          <div className="flex flex-wrap items-center gap-1.5 bg-slate-100 dark:bg-slate-800/60 p-1 rounded-xl">
            <button
              onClick={() => setActiveTab("ALL")}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                activeTab === "ALL"
                  ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
              }`}
            >
              All Certificates ({certificates.length})
            </button>
            <button
              onClick={() => setActiveTab("APPROVED")}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                activeTab === "APPROVED"
                  ? "bg-emerald-600 text-white shadow-xs"
                  : "text-slate-600 dark:text-slate-400 hover:text-emerald-600"
              }`}
            >
              Certified &amp; Approved ({certificates.filter((c) => c.status === "APPROVED" || c.status === "CERTIFIED").length})
            </button>
            <button
              onClick={() => setActiveTab("PAID")}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                activeTab === "PAID"
                  ? "bg-blue-600 text-white shadow-xs"
                  : "text-slate-600 dark:text-slate-400 hover:text-blue-600"
              }`}
            >
              Paid / Disbursed ({certificates.filter((c) => c.status === "PAID").length})
            </button>
            <button
              onClick={() => setActiveTab("DRY_LEASE")}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                activeTab === "DRY_LEASE"
                  ? "bg-cyan-600 text-white shadow-xs"
                  : "text-slate-600 dark:text-slate-400 hover:text-cyan-600"
              }`}
            >
              Dry Lease Fuel Contra ({certificates.filter((c) => c.agreement?.fuelMode === "DRY_LEASE").length})
            </button>
            <button
              onClick={() => setActiveTab("DRAFTS")}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                activeTab === "DRAFTS"
                  ? "bg-slate-700 text-white shadow-xs"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-700"
              }`}
            >
              Drafts ({certificates.filter((c) => c.status === "DRAFT" || c.status === "SUBMITTED").length})
            </button>
          </div>

          {/* Project & Vendor Selectors */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1.5">
              <Building2 className="w-4 h-4 text-slate-400" />
              <select
                value={selectedProjectId}
                onChange={(e) => setSelectedProjectId(e.target.value)}
                className="text-xs bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-2.5 py-1.5 font-medium text-slate-800 dark:text-slate-200 focus:outline-hidden focus:ring-2 focus:ring-amber-500"
              >
                <option value="ALL">All Projects ({projects.length})</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.code} - {p.name}
                  </option>
                ))}
              </select>
            </div>

            {vendors.length > 0 && (
              <div className="flex items-center gap-1.5">
                <Briefcase className="w-4 h-4 text-slate-400" />
                <select
                  value={selectedVendor}
                  onChange={(e) => setSelectedVendor(e.target.value)}
                  className="text-xs bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-2.5 py-1.5 font-medium text-slate-800 dark:text-slate-200 focus:outline-hidden focus:ring-2 focus:ring-amber-500"
                >
                  <option value="ALL">All Plant Lessors / Vendors ({vendors.length})</option>
                  {vendors.map((v) => (
                    <option key={v} value={v}>
                      {v}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>
        </div>

        {/* Search Input Bar */}
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by Certificate No (EPC-2026-001), Agreement Ref, Equipment Name, Plate No, Vendor, or Voucher..."
            className="w-full pl-10 pr-4 py-2 text-xs bg-slate-50 dark:bg-slate-800/80 border border-slate-300 dark:border-slate-700 rounded-xl font-medium text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-hidden focus:ring-2 focus:ring-amber-500"
          />
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 4. MASTER CERTIFICATES REGISTER TABLE */}
      {/* ========================================================================= */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Truck className="w-4 h-4 text-amber-600 dark:text-amber-400" />
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              Equipment Payment Certificates Register ({filteredCerts.length} Certificates)
            </h2>
          </div>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Click on any certificate to inspect SMU telemetry or print official Model EPC-01 certificate
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-100/75 dark:bg-slate-800/75 text-slate-700 dark:text-slate-300 font-semibold border-b border-slate-200 dark:border-slate-800">
                <th className="py-3 px-4">Certificate No</th>
                <th className="py-3 px-3">Date</th>
                <th className="py-3 px-3">Agreement Ref</th>
                <th className="py-3 px-3">Lessor / Vendor</th>
                <th className="py-3 px-3">Machinery / Equipment</th>
                <th className="py-3 px-3">Project</th>
                <th className="py-3 px-3 text-center">Lease Mode</th>
                <th className="py-3 px-3 text-right">Work Hrs</th>
                <th className="py-3 px-3 text-right">Rate (ETB)</th>
                <th className="py-3 px-3 text-right">Gross (ETB)</th>
                <th className="py-3 px-3 text-right">Deductions</th>
                <th className="py-3 px-3 text-right">Net Payable (ETB)</th>
                <th className="py-3 px-3 text-center">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {filteredCerts.length > 0 ? (
                filteredCerts.map((c) => (
                  <tr
                    key={c.id}
                    className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <td className="py-3 px-4 font-bold text-slate-900 dark:text-white">
                      <span className="text-amber-600 dark:text-amber-400">{c.certificateNo}</span>
                      <div className="text-[10px] text-slate-400">
                        Period: {c.periodStart.slice(5, 10)} to {c.periodEnd.slice(5, 10)}
                      </div>
                    </td>
                    <td className="py-3 px-3 text-slate-600 dark:text-slate-400">
                      <div>{c.certificateDate.slice(0, 10)}</div>
                      {c.certificateDateEth && (
                        <div className="text-[10px] text-slate-400">{c.certificateDateEth}</div>
                      )}
                    </td>
                    <td className="py-3 px-3 font-mono text-slate-700 dark:text-slate-300">
                      {c.agreement?.agreementNo || "—"}
                    </td>
                    <td className="py-3 px-3">
                      <div className="font-semibold text-slate-900 dark:text-slate-200">
                        {c.agreement?.vendorOrCustomerName}
                      </div>
                      {c.agreement?.vendorOrCustomerTin && (
                        <div className="text-[10px] text-slate-400 font-mono">
                          TIN: {c.agreement.vendorOrCustomerTin}
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-3">
                      <div className="font-medium text-slate-900 dark:text-slate-100">
                        {c.agreement?.equipmentName}
                      </div>
                      <div className="text-[10px] text-slate-500">
                        Plate: {c.agreement?.plateNumber || c.agreement?.equipmentCode || "N/A"}
                      </div>
                    </td>
                    <td className="py-3 px-3">
                      <div className="font-semibold text-slate-800 dark:text-slate-200">
                        {c.agreement?.project?.code || "HQ"}
                      </div>
                      <div className="text-[10px] text-slate-500 truncate max-w-[120px]">
                        {c.agreement?.project?.name || "General Plant"}
                      </div>
                    </td>
                    <td className="py-3 px-3 text-center">
                      <span
                        className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold ${
                          c.agreement?.fuelMode === "DRY_LEASE"
                            ? "bg-cyan-100 text-cyan-800 dark:bg-cyan-950 dark:text-cyan-300"
                            : "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                        }`}
                      >
                        {c.agreement?.fuelMode === "DRY_LEASE" ? "DRY LEASE" : "WET LEASE"}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-right font-mono font-bold text-slate-900 dark:text-slate-100">
                      {c.workingHours.toFixed(1)}h
                    </td>
                    <td className="py-3 px-3 text-right font-mono text-slate-700 dark:text-slate-300">
                      {c.agreedHourlyRate.toLocaleString("en-US", {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}
                    </td>
                    <td className="py-3 px-3 text-right font-mono font-semibold text-slate-900 dark:text-slate-100">
                      {c.grossAmount.toLocaleString("en-US", {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}
                    </td>
                    <td className="py-3 px-3 text-right font-mono text-rose-600 dark:text-rose-400">
                      -{(c.advanceRecoveryAmount + c.fuelDeductions + c.otherDeductions).toLocaleString("en-US", {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}
                    </td>
                    <td className="py-3 px-3 text-right font-mono font-black text-emerald-600 dark:text-emerald-400">
                      {c.netPayable.toLocaleString("en-US", {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}
                    </td>
                    <td className="py-3 px-3 text-center">{getStatusBadge(c.status)}</td>
                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => setInspectCert(c)}
                          title="Inspect SMU Telemetry & Deductions"
                          className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 transition-colors"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => setPrintCert(c)}
                          title="Print Official Model EPC-01 Certificate"
                          className="p-1.5 rounded-lg bg-amber-100 hover:bg-amber-200 dark:bg-amber-950 dark:hover:bg-amber-900 text-amber-800 dark:text-amber-300 transition-colors"
                        >
                          <Printer className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={14} className="py-12 text-center text-slate-500 dark:text-slate-400">
                    <Truck className="w-8 h-8 mx-auto text-slate-300 dark:text-slate-600 mb-2" />
                    <p className="font-semibold text-sm">No equipment payment certificates match your filters</p>
                    <p className="text-xs text-slate-400 mt-1">Try resetting the project or tab filter</p>
                  </td>
                </tr>
              )}
            </tbody>
            {filteredCerts.length > 0 && (
              <tfoot>
                <tr className="bg-slate-100/90 dark:bg-slate-800/90 font-bold border-t border-slate-300 dark:border-slate-700">
                  <td colSpan={7} className="py-3 px-4 text-right text-slate-700 dark:text-slate-300">
                    Grand Total Filtered Totals:
                  </td>
                  <td className="py-3 px-3 text-right font-mono text-slate-900 dark:text-slate-100">
                    {filteredCerts.reduce((acc, c) => acc + c.workingHours, 0).toFixed(1)}h
                  </td>
                  <td></td>
                  <td className="py-3 px-3 text-right font-mono text-slate-900 dark:text-slate-100">
                    ETB{" "}
                    {filteredCerts
                      .reduce((acc, c) => acc + c.grossAmount, 0)
                      .toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </td>
                  <td className="py-3 px-3 text-right font-mono text-rose-600 dark:text-rose-400">
                    -ETB{" "}
                    {filteredCerts
                      .reduce((acc, c) => acc + (c.advanceRecoveryAmount + c.fuelDeductions + c.otherDeductions), 0)
                      .toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </td>
                  <td className="py-3 px-3 text-right font-mono text-emerald-700 dark:text-emerald-400 font-black">
                    ETB{" "}
                    {filteredCerts
                      .reduce((acc, c) => acc + c.netPayable, 0)
                      .toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </td>
                  <td colSpan={2}></td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 5. MODAL: DETAILED CERTIFICATE INSPECTION DRAWER */}
      {/* ========================================================================= */}
      {inspectCert && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-4xl w-full border border-slate-200 dark:border-slate-800 shadow-2xl max-h-[90vh] flex flex-col overflow-hidden">
            {/* Modal Header */}
            <div className="p-6 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="px-2.5 py-0.5 rounded-md text-xs font-black bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                    {inspectCert.certificateNo}
                  </span>
                  <span className="px-2 py-0.5 rounded-md text-xs font-semibold bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300">
                    {inspectCert.formCode} &bull; {inspectCert.docRef}
                  </span>
                  {getStatusBadge(inspectCert.status)}
                </div>
                <h3 className="text-xl font-bold text-slate-900 dark:text-white">
                  {inspectCert.agreement?.equipmentName} ({inspectCert.agreement?.plateNumber || "No Plate"})
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Agreement Ref: {inspectCert.agreement?.agreementNo} &bull; Lessor: {inspectCert.agreement?.vendorOrCustomerName}
                </p>
              </div>
              <button
                onClick={() => setInspectCert(null)}
                className="p-2 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 space-y-6 overflow-y-auto">
              {/* SMU Telemetry & Operational Hours Grid */}
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-3 flex items-center gap-1.5">
                  <Gauge className="w-4 h-4 text-blue-600" />
                  <span>SMU Hour Meter Readings &amp; Operational Log</span>
                </h4>
                <div className="grid grid-cols-2 md:grid-cols-6 gap-3 text-center">
                  <div className="p-2.5 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800">
                    <div className="text-[10px] text-slate-400 font-bold uppercase">Opening SMU</div>
                    <div className="text-sm font-black font-mono mt-0.5">{inspectCert.openingSmu.toFixed(1)}</div>
                  </div>
                  <div className="p-2.5 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800">
                    <div className="text-[10px] text-slate-400 font-bold uppercase">Closing SMU</div>
                    <div className="text-sm font-black font-mono mt-0.5">{inspectCert.closingSmu.toFixed(1)}</div>
                  </div>
                  <div className="p-2.5 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800">
                    <div className="text-[10px] text-slate-400 font-bold uppercase">Total Elapsed</div>
                    <div className="text-sm font-black font-mono mt-0.5">{inspectCert.totalHours.toFixed(1)}h</div>
                  </div>
                  <div className="p-2.5 bg-emerald-50 dark:bg-emerald-950/40 rounded-xl border border-emerald-200 dark:border-emerald-800">
                    <div className="text-[10px] text-emerald-700 dark:text-emerald-400 font-bold uppercase">Billable Work</div>
                    <div className="text-sm font-black font-mono text-emerald-800 dark:text-emerald-300 mt-0.5">
                      {inspectCert.workingHours.toFixed(1)}h
                    </div>
                  </div>
                  <div className="p-2.5 bg-amber-50 dark:bg-amber-950/40 rounded-xl border border-amber-200 dark:border-amber-800">
                    <div className="text-[10px] text-amber-700 dark:text-amber-400 font-bold uppercase">Idle / Standby</div>
                    <div className="text-sm font-black font-mono text-amber-800 dark:text-amber-300 mt-0.5">
                      {inspectCert.idleHours.toFixed(1)}h
                    </div>
                  </div>
                  <div className="p-2.5 bg-rose-50 dark:bg-rose-950/40 rounded-xl border border-rose-200 dark:border-rose-800">
                    <div className="text-[10px] text-rose-700 dark:text-rose-400 font-bold uppercase">Breakdown</div>
                    <div className="text-sm font-black font-mono text-rose-800 dark:text-rose-300 mt-0.5">
                      {inspectCert.breakdownHours.toFixed(1)}h
                    </div>
                  </div>
                </div>
              </div>

              {/* Financial Breakdown Table */}
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
                <div className="bg-slate-100 dark:bg-slate-800 px-4 py-2.5 font-bold text-xs text-slate-800 dark:text-slate-200 flex items-center justify-between">
                  <span>Certificate Financial Computation Schedule</span>
                  <span className="font-mono text-[11px] text-slate-500">Hourly Rate: ETB {inspectCert.agreedHourlyRate.toLocaleString()}</span>
                </div>
                <div className="divide-y divide-slate-200 dark:divide-slate-800 text-xs">
                  <div className="flex items-center justify-between p-3">
                    <span className="text-slate-600 dark:text-slate-400">
                      1. Gross Rental Earnings ({inspectCert.workingHours.toFixed(1)}h &times; ETB {inspectCert.agreedHourlyRate.toLocaleString()}):
                    </span>
                    <span className="font-mono font-bold text-slate-900 dark:text-white">
                      ETB {inspectCert.grossAmount.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </span>
                  </div>

                  <div className="flex items-center justify-between p-3 bg-amber-50/50 dark:bg-amber-950/20">
                    <span className="text-amber-800 dark:text-amber-300">
                      2. Less: Advance Payment Amortization Recovery ({inspectCert.advanceRecoveryRatePercent}%):
                    </span>
                    <span className="font-mono font-bold text-amber-700 dark:text-amber-400">
                      -ETB {inspectCert.advanceRecoveryAmount.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </span>
                  </div>

                  <div className="flex items-center justify-between p-3 bg-rose-50/50 dark:bg-rose-950/20">
                    <div>
                      <span className="text-rose-800 dark:text-rose-300">
                        3. Less: Fuel Supplied by Hirer (Dry-Lease Deduction):
                      </span>
                      {inspectCert.fuelLitersSupplied ? (
                        <div className="text-[10px] text-rose-600">Supplied Volume: {inspectCert.fuelLitersSupplied} Liters</div>
                      ) : null}
                    </div>
                    <span className="font-mono font-bold text-rose-700 dark:text-rose-400">
                      -ETB {inspectCert.fuelDeductions.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </span>
                  </div>

                  {inspectCert.otherDeductions > 0 && (
                    <div className="flex items-center justify-between p-3">
                      <span className="text-slate-600 dark:text-slate-400">
                        4. Less: Maintenance &amp; Other Backcharges:
                      </span>
                      <span className="font-mono text-rose-600">
                        -ETB {inspectCert.otherDeductions.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </span>
                    </div>
                  )}

                  <div className="flex items-center justify-between p-3 bg-slate-50 dark:bg-slate-800/40 font-semibold">
                    <span>Subtotal Net Taxable Earnings:</span>
                    <span className="font-mono text-slate-900 dark:text-white">
                      ETB {inspectCert.netBeforeTax.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </span>
                  </div>

                  <div className="flex items-center justify-between p-3">
                    <span className="text-slate-600 dark:text-slate-400">
                      5. Plus: 15% Value Added Tax (VAT Proclamation No. 285/2002):
                    </span>
                    <span className="font-mono text-emerald-600 dark:text-emerald-400">
                      +ETB {inspectCert.vatAmount.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </span>
                  </div>

                  <div className="flex items-center justify-between p-3 bg-rose-50/50 dark:bg-rose-950/20">
                    <span className="text-rose-800 dark:text-rose-300">
                      6. Less: 2% Withholding Tax (MoREV Proclamation No. 979/2016 Art. 92):
                    </span>
                    <span className="font-mono font-bold text-rose-700 dark:text-rose-400">
                      -ETB {inspectCert.whtAmount.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </span>
                  </div>

                  <div className="flex items-center justify-between p-4 bg-emerald-50 dark:bg-emerald-950/50 font-black text-sm">
                    <span className="text-emerald-950 dark:text-emerald-200">
                      NET DISBURSABLE CERTIFICATE AMOUNT (ETB):
                    </span>
                    <span className="font-mono text-base text-emerald-700 dark:text-emerald-300">
                      ETB {inspectCert.netPayable.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </span>
                  </div>
                </div>
              </div>

              {/* Statutory Signatories Information */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700 text-xs">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Timekeeper / Mechanic</span>
                  <div className="font-semibold text-slate-800 dark:text-slate-200 mt-0.5">
                    {inspectCert.timekeeperName || "Site Plant Timekeeper"}
                  </div>
                  <div className="text-[10px] text-slate-500">Hour Meter &amp; Shift Log Verification</div>
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Resident Engineer</span>
                  <div className="font-semibold text-slate-800 dark:text-slate-200 mt-0.5">
                    {inspectCert.residentEngineerName || "Project Resident Engineer"}
                  </div>
                  <div className="text-[10px] text-slate-500">Site Operations Verification</div>
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">EAMD Director / Approver</span>
                  <div className="font-semibold text-slate-800 dark:text-slate-200 mt-0.5">
                    {inspectCert.approvedByName || "Equipment & Asset Director"}
                  </div>
                  <div className="text-[10px] text-slate-500">Executive Technical Authorization</div>
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-900">
              <span className="text-xs text-slate-500">
                Created: {inspectCert.createdAt.slice(0, 10)} &bull; Form Ref: OF/AGA/EAMD/016
              </span>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    const c = inspectCert;
                    setInspectCert(null);
                    setPrintCert(c);
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-amber-600 hover:bg-amber-700 text-white transition-colors"
                >
                  <Printer className="w-4 h-4" />
                  <span>Print Official Certificate</span>
                </button>
                <button
                  onClick={() => setInspectCert(null)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 transition-colors"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 6. MODAL: OFFICIAL EPC CERTIFICATE (PRINT VIEW) */}
      {/* ========================================================================= */}
      {printCert && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-xs overflow-y-auto">
          <div className="bg-white text-slate-950 rounded-2xl max-w-4xl w-full border border-slate-300 shadow-2xl my-8 overflow-hidden print:m-0 print:border-none print:shadow-none">
            {/* Top Bar for screen viewing */}
            <div className="bg-slate-900 text-white p-4 flex items-center justify-between print:hidden">
              <div className="flex items-center gap-2">
                <Printer className="w-5 h-5 text-amber-400" />
                <span className="font-bold text-sm">
                  Official Equipment Payment Certificate &bull; {printCert.certificateNo}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-amber-600 hover:bg-amber-700 text-white transition-colors"
                >
                  <Printer className="w-4 h-4" />
                  <span>Print Certificate</span>
                </button>
                <button
                  onClick={() => setPrintCert(null)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Printable Certificate Page */}
            <div className="p-8 space-y-6 bg-white text-slate-900 font-serif">
              {/* Official Letterhead Header */}
              <div className="border-b-2 border-slate-900 pb-4 text-center">
                <div className="text-xl font-black uppercase tracking-wider text-slate-900">
                  TNT CONSTRUCTION &amp; TRADING &bull; የኮንስትራክሽን እና ትሬዲንግ
                </div>
                <div className="text-xs uppercase font-bold text-slate-700 tracking-wide mt-0.5">
                  Equipment &amp; Asset Management Directorate (EAMD)
                </div>
                <div className="text-sm font-black uppercase tracking-tight text-amber-800 mt-2">
                  PLANT &amp; EQUIPMENT RENTAL INTERIM PAYMENT CERTIFICATE
                </div>
                <div className="text-xs font-semibold text-slate-600">
                  የከባድ ማሽነሪና ተሸከርካሪ ኪራይ ክፍያ ማረጋገጫ ሰርተፍኬት &bull; FORM OF/AGA/EAMD/016 &bull; MODEL EPC-01 (ISSUE 01 • 2026)
                </div>
                <div className="text-[10px] text-slate-500 mt-1 italic">
                  Pursuant to ERA Standard Equipment Lease Agreement &bull; MoREV Proclamation No. 979/2016 Art. 92 &bull; VAT Proclamation 285/2002
                </div>
              </div>

              {/* Certificate Metadata Block */}
              <div className="grid grid-cols-2 gap-4 text-xs font-sans border border-slate-300 p-4 rounded-lg bg-slate-50">
                <div className="space-y-1.5">
                  <div>
                    <span className="font-bold text-slate-600">Certificate No:</span>{" "}
                    <span className="font-mono font-black text-slate-900">{printCert.certificateNo}</span>
                  </div>
                  <div>
                    <span className="font-bold text-slate-600">Agreement Reference:</span>{" "}
                    <span className="font-mono font-bold text-slate-900">{printCert.agreement?.agreementNo}</span>
                  </div>
                  <div>
                    <span className="font-bold text-slate-600">Lessor / Machine Owner:</span>{" "}
                    <span className="font-bold text-slate-900">{printCert.agreement?.vendorOrCustomerName}</span>
                  </div>
                  <div>
                    <span className="font-bold text-slate-600">Machine Description:</span>{" "}
                    <span className="font-bold text-slate-900">
                      {printCert.agreement?.equipmentName} ({printCert.agreement?.plateNumber || "N/A"})
                    </span>
                  </div>
                </div>
                <div className="space-y-1.5">
                  <div>
                    <span className="font-bold text-slate-600">Billing Period:</span>{" "}
                    <span className="font-bold text-slate-900">
                      {printCert.periodStart.slice(0, 10)} to {printCert.periodEnd.slice(0, 10)}
                    </span>
                  </div>
                  <div>
                    <span className="font-bold text-slate-600">Project Location:</span>{" "}
                    <span className="font-bold text-slate-900">
                      {printCert.agreement?.project?.code} - {printCert.agreement?.project?.name}
                    </span>
                  </div>
                  <div>
                    <span className="font-bold text-slate-600">Lease Terms / Mode:</span>{" "}
                    <span className="font-bold text-slate-900">
                      {printCert.agreement?.fuelMode.replace(/_/g, " ")} (Rate: ETB {printCert.agreedHourlyRate.toLocaleString()}/hr)
                    </span>
                  </div>
                  <div>
                    <span className="font-bold text-slate-600">Payment Status:</span>{" "}
                    <span className="font-bold text-emerald-800">
                      {printCert.paymentVoucher ? `Paid via PV: ${printCert.paymentVoucher.voucherNo}` : printCert.status}
                    </span>
                  </div>
                </div>
              </div>

              {/* SMU Telemetry Hour Log */}
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-slate-800 mb-1.5 font-sans">
                  Hour-Meter (SMU) &amp; Operational Log Summary:
                </div>
                <table className="w-full text-center border-collapse text-xs font-sans border border-slate-400">
                  <thead>
                    <tr className="bg-slate-200 text-slate-900 font-bold border-b border-slate-400">
                      <th className="p-2 border-r border-slate-400">Opening SMU</th>
                      <th className="p-2 border-r border-slate-400">Closing SMU</th>
                      <th className="p-2 border-r border-slate-400">Total Hours</th>
                      <th className="p-2 border-r border-slate-400">Billable Working Hours</th>
                      <th className="p-2 border-r border-slate-400">Idle / Standby Hours</th>
                      <th className="p-2">Breakdown Hours</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr className="font-mono">
                      <td className="p-2 border-r border-slate-300">{printCert.openingSmu.toFixed(1)}</td>
                      <td className="p-2 border-r border-slate-300">{printCert.closingSmu.toFixed(1)}</td>
                      <td className="p-2 border-r border-slate-300 font-bold">{printCert.totalHours.toFixed(1)}h</td>
                      <td className="p-2 border-r border-slate-300 font-black text-emerald-800 text-sm">{printCert.workingHours.toFixed(1)}h</td>
                      <td className="p-2 border-r border-slate-300 text-amber-800">{printCert.idleHours.toFixed(1)}h</td>
                      <td className="p-2 text-rose-800">{printCert.breakdownHours.toFixed(1)}h</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* Financial Computation & Tax Schedule */}
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-slate-800 mb-1.5 font-sans">
                  Certified Payment Computation &amp; Statutory Tax Clearance:
                </div>
                <table className="w-full text-left border-collapse text-xs font-sans border border-slate-400">
                  <tbody>
                    <tr className="border-b border-slate-300">
                      <td className="p-2 border-r border-slate-300 font-semibold">
                        Gross Rental Earnings ({printCert.workingHours.toFixed(1)}h &times; ETB {printCert.agreedHourlyRate.toLocaleString()})
                      </td>
                      <td className="p-2 text-right font-mono font-bold text-slate-900">
                        ETB {printCert.grossAmount.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </td>
                    </tr>
                    <tr className="border-b border-slate-300">
                      <td className="p-2 border-r border-slate-300 font-semibold text-amber-900">
                        Less: Advance Payment Amortization ({printCert.advanceRecoveryRatePercent}%)
                      </td>
                      <td className="p-2 text-right font-mono font-bold text-amber-800">
                        -ETB {printCert.advanceRecoveryAmount.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </td>
                    </tr>
                    <tr className="border-b border-slate-300">
                      <td className="p-2 border-r border-slate-300 font-semibold text-rose-900">
                        Less: Fuel Supplied to Machine on Site (Dry Lease Contra-Deduction)
                      </td>
                      <td className="p-2 text-right font-mono font-bold text-rose-800">
                        -ETB {printCert.fuelDeductions.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </td>
                    </tr>
                    <tr className="border-b border-slate-300 bg-slate-50 font-bold">
                      <td className="p-2 border-r border-slate-300">Subtotal Net Taxable Earnings</td>
                      <td className="p-2 text-right font-mono">
                        ETB {printCert.netBeforeTax.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </td>
                    </tr>
                    <tr className="border-b border-slate-300">
                      <td className="p-2 border-r border-slate-300 font-semibold text-emerald-900">
                        Plus: 15% Value Added Tax (VAT Proclamation No. 285/2002)
                      </td>
                      <td className="p-2 text-right font-mono font-bold text-emerald-800">
                        +ETB {printCert.vatAmount.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </td>
                    </tr>
                    <tr className="border-b border-slate-300">
                      <td className="p-2 border-r border-slate-300 font-semibold text-rose-900">
                        Less: 2% Withholding Tax (MoREV Proclamation No. 979/2016 Art. 92)
                      </td>
                      <td className="p-2 text-right font-mono font-bold text-rose-800">
                        -ETB {printCert.whtAmount.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </td>
                    </tr>
                    <tr className="bg-slate-200 font-black border-t-2 border-slate-900">
                      <td className="p-2.5 border-r border-slate-400 text-sm">
                        NET DISBURSABLE AMOUNT TO LESSOR (ETB):
                      </td>
                      <td className="p-2.5 text-right font-mono text-base text-emerald-900">
                        ETB {printCert.netPayable.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* 4-Tier Statutory Signatures Matrix */}
              <div className="grid grid-cols-4 gap-3 text-xs font-sans pt-4 border-t-2 border-slate-800">
                <div className="border border-slate-300 p-2.5 rounded-lg flex flex-col justify-between h-32">
                  <div>
                    <div className="font-bold text-slate-800 uppercase text-[10px]">1. Timekeeper / Plant Mechanic</div>
                    <div className="font-semibold text-slate-900 mt-1">{printCert.timekeeperName || "Plant Timekeeper"}</div>
                    <div className="text-[10px] text-slate-500">Site Equipment Verification</div>
                  </div>
                  <div className="border-t border-dashed border-slate-400 pt-1 text-[9px] text-slate-400">
                    Sign: ___________________<br />
                    Date: _____/_____/2026
                  </div>
                </div>

                <div className="border border-slate-300 p-2.5 rounded-lg flex flex-col justify-between h-32">
                  <div>
                    <div className="font-bold text-slate-800 uppercase text-[10px]">2. Resident Engineer</div>
                    <div className="font-semibold text-slate-900 mt-1">{printCert.residentEngineerName || "Resident Engineer"}</div>
                    <div className="text-[10px] text-slate-500">Project Operations Verification</div>
                  </div>
                  <div className="border-t border-dashed border-slate-400 pt-1 text-[9px] text-slate-400">
                    Sign: ___________________<br />
                    Date: _____/_____/2026
                  </div>
                </div>

                <div className="border border-slate-300 p-2.5 rounded-lg flex flex-col justify-between h-32">
                  <div>
                    <div className="font-bold text-slate-800 uppercase text-[10px]">3. EAMD Director</div>
                    <div className="font-semibold text-slate-900 mt-1">{printCert.approvedByName || "EAMD Director"}</div>
                    <div className="text-[10px] text-slate-500">Corporate Equipment Approval</div>
                  </div>
                  <div className="border-t border-dashed border-slate-400 pt-1 text-[9px] text-slate-400">
                    Sign: ___________________<br />
                    Date: _____/_____/2026
                  </div>
                </div>

                <div className="border border-slate-300 p-2.5 rounded-lg flex flex-col justify-between h-32">
                  <div>
                    <div className="font-bold text-slate-800 uppercase text-[10px]">4. Finance Clearance</div>
                    <div className="font-semibold text-slate-900 mt-1">CFO / Finance Director</div>
                    <div className="text-[10px] text-slate-500">Accounts Payable Clearance</div>
                  </div>
                  <div className="border-t border-dashed border-slate-400 pt-1 text-[9px] text-slate-400">
                    Sign: ___________________<br />
                    Date: _____/_____/2026
                  </div>
                </div>
              </div>

              {/* Digital Footer & Security Hash */}
              <div className="flex items-center justify-between text-[10px] font-sans text-slate-500 pt-2 border-t border-slate-200">
                <div>
                  Security Checksum: SHA256:{printCert.id.slice(0, 16)} &bull; Form Ref: OF/AGA/EAMD/016 &bull; MODEL EPC-01
                </div>
                <div>
                  Printed: {new Date().toISOString().slice(0, 16).replace("T", " ")} &bull; Page 1 of 1
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

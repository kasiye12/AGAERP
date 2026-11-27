"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import {
  FileCheck,
  Calculator,
  ShieldCheck,
  AlertCircle,
  Building2,
  CheckCircle2,
  Clock,
  Printer,
  Download,
  Search,
  Filter,
  Plus,
  Trash2,
  ExternalLink,
  Award,
  Layers,
  Scale,
  CreditCard,
  Percent,
  TrendingUp,
  Receipt,
  FileSpreadsheet,
} from "lucide-react";
import {
  NewIpcModal,
  DeleteIpcModal,
  StatusUpdateModal,
  SubcontractorOption,
  ProjectOption,
} from "./CertificatesModals";

export function CertificatesClientView({
  certificates,
  subcontractors,
  projects,
}: {
  certificates: any[];
  subcontractors: SubcontractorOption[];
  projects: ProjectOption[];
}) {
  const [activeTab, setActiveTab] = useState<
    "register" | "ledger" | "deductions" | "protocol"
  >("register");
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedProject, setSelectedProject] = useState<string>("ALL");
  const [selectedStatus, setSelectedStatus] = useState<string>("ALL");

  // Modals state
  const [isNewModalOpen, setIsNewModalOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<any | null>(null);
  const [statusTarget, setStatusTarget] = useState<any | null>(null);

  // -----------------------------------------------------------
  // KPIs
  // -----------------------------------------------------------
  const totalGrossCertified = useMemo(() => {
    return certificates
      .filter((c) => c.status === "APPROVED" || c.status === "PAID")
      .reduce((sum, c) => sum + Number(c.grossAmount || c.amount || 0), 0);
  }, [certificates]);

  const totalAdvanceRecovered = useMemo(() => {
    return certificates
      .filter((c) => c.status === "APPROVED" || c.status === "PAID")
      .reduce((sum, c) => sum + Number(c.advanceDeduction || 0), 0);
  }, [certificates]);

  const totalRetentionWithheld = useMemo(() => {
    return certificates
      .filter((c) => c.status === "APPROVED" || c.status === "PAID")
      .reduce((sum, c) => sum + Number(c.retentionDeduction || 0), 0);
  }, [certificates]);

  const totalNetPayable = useMemo(() => {
    return certificates
      .filter((c) => c.status === "APPROVED" || c.status === "PAID")
      .reduce((sum, c) => sum + Number(c.netPayable || c.amount || 0), 0);
  }, [certificates]);

  const totalDeductionsAll = useMemo(() => {
    return (
      totalAdvanceRecovered +
      totalRetentionWithheld +
      certificates
        .filter((c) => c.status === "APPROVED" || c.status === "PAID")
        .reduce(
          (sum, c) =>
            sum +
            Number(c.materialFuelDeduction || 0) +
            Number(c.otherDeductions || 0) +
            Number(c.whtAmount || 0),
          0
        )
    );
  }, [certificates, totalAdvanceRecovered, totalRetentionWithheld]);

  // -----------------------------------------------------------
  // FILTERING
  // -----------------------------------------------------------
  const filteredCertificates = useMemo(() => {
    return certificates.filter((cert) => {
      const q = searchTerm.toLowerCase();
      const matchesSearch =
        cert.certificateNo?.toLowerCase().includes(q) ||
        cert.description?.toLowerCase().includes(q) ||
        cert.subContractor?.name?.toLowerCase().includes(q) ||
        cert.subContractor?.project?.name?.toLowerCase().includes(q);

      const matchesProject =
        selectedProject === "ALL" ||
        cert.subContractor?.projectId === selectedProject;

      const matchesStatus =
        selectedStatus === "ALL" || cert.status === selectedStatus;

      return matchesSearch && matchesProject && matchesStatus;
    });
  }, [certificates, searchTerm, selectedProject, selectedStatus]);

  // -----------------------------------------------------------
  // SUBCONTRACTOR LEDGER AGGREGATION
  // -----------------------------------------------------------
  const subLedgers = useMemo(() => {
    return subcontractors.map((sub) => {
      const subCerts = certificates.filter(
        (c) =>
          c.subContractorId === sub.id &&
          (c.status === "APPROVED" || c.status === "PAID")
      );
      const grossValuation = subCerts.reduce(
        (sum, c) => sum + Number(c.grossAmount || c.amount || 0),
        0
      );
      const netPaid = subCerts.reduce(
        (sum, c) => sum + Number(c.netPayable || c.amount || 0),
        0
      );
      const retentionSum = subCerts.reduce(
        (sum, c) => sum + Number(c.retentionDeduction || 0),
        0
      );
      const advanceSum = subCerts.reduce(
        (sum, c) => sum + Number(c.advanceDeduction || 0),
        0
      );
      const contractSum = Number(sub.contractSum || 0);
      const progressPct =
        contractSum > 0 ? (grossValuation / contractSum) * 100 : 0;
      const balanceRemaining = Math.max(0, contractSum - grossValuation);

      return {
        id: sub.id,
        name: sub.name,
        trade: sub.trade,
        projectName: sub.project?.name || "Site",
        contractSum,
        grossValuation,
        netPaid,
        retentionSum,
        advanceSum,
        progressPct,
        balanceRemaining,
        certCount: subCerts.length,
      };
    });
  }, [subcontractors, certificates]);

  // -----------------------------------------------------------
  // CSV EXPORT
  // -----------------------------------------------------------
  function handleExportCsv() {
    let csvContent = "data:text/csv;charset=utf-8,";
    csvContent += "AGA ERP - SUBCONTRACTOR INTERIM PAYMENT CERTIFICATES (FORM OF-060)\r\n";
    csvContent += `Generated: ${new Date().toISOString()} | Ref: OF/AGA/CON/060\r\n\r\n`;
    csvContent += "Certificate No,Subcontractor,Trade,Project,Description,Unit,Qty,Rate (ETB),Gross Amount (ETB),Advance Rec. (ETB),Retention (ETB),Contra/Fuel (ETB),WHT (ETB),Net Payable (ETB),Status,AP Voucher\r\n";

    certificates.forEach((c) => {
      const row = [
        `"${c.certificateNo || ""}"`,
        `"${c.subContractor?.name || ""}"`,
        `"${c.subContractor?.trade || ""}"`,
        `"${c.subContractor?.project?.name || ""}"`,
        `"${(c.description || "").replace(/"/g, '""')}"`,
        `"${c.unit || "LS"}"`,
        c.currentQty || 0,
        c.rate || 0,
        c.grossAmount || c.amount || 0,
        c.advanceDeduction || 0,
        c.retentionDeduction || 0,
        c.materialFuelDeduction || 0,
        c.whtAmount || 0,
        c.netPayable || 0,
        `"${c.status || "APPROVED"}"`,
        `"${c.paymentVoucher?.voucherNo || "N/A"}"`,
      ].join(",");
      csvContent += row + "\r\n";
    });

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute(
      "download",
      `AGA_Subcontractor_IPCs_${new Date().toISOString().slice(0, 10)}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  return (
    <div className="space-y-6">
      {/* Top Banner / Header */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-8 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="flex items-center gap-2.5">
              <span className="px-3 py-1 bg-blue-100 dark:bg-blue-950/70 text-blue-700 dark:text-blue-300 text-xs font-bold rounded-lg tracking-wider border border-blue-200 dark:border-blue-800">
                FORM OF-060 • OF/AGA/CON/060
              </span>
              <span className="px-2.5 py-0.5 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 text-xs font-medium rounded-md">
                FIDIC Subcontract 2011 Cl. 14 / MoWUD
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
              Subcontractor Interim Payment Certificates (IPC)
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400 max-w-3xl leading-relaxed">
              የወር የክፍያ ሰርተፊኬት • Certified measurement valuation, 20% advance recovery amortization, 5% retention guarantee reserve, statutory VAT/WHT reconciliation, and automated Model PV-01 Accounts Payable generation.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <Link
              href="/contracts/certificates/reports/of-042"
              className="px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs sm:text-sm font-semibold transition-colors flex items-center gap-2 shadow-xs cursor-pointer"
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span>Official OF-042 IPC Dossier</span>
            </Link>
            <button
              onClick={handleExportCsv}
              className="px-4 py-2.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-xl text-xs sm:text-sm font-semibold transition-colors flex items-center gap-2 shadow-xs cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>Export CSV</span>
            </button>
            {projects.length > 0 && (
              <Link
                href={`/projects/${selectedProject !== "ALL" ? selectedProject : projects[0].id}/subcontractors/new-cert`}
                className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs sm:text-sm font-semibold shadow-xs hover:shadow-md transition-all flex items-center gap-2"
                title="Create a multi-item payment certificate based on project BOQ items and prior payment cumulative tracking"
              >
                <Calculator className="w-4 h-4" />
                <span>BOQ Payment Builder</span>
              </Link>
            )}
            <button
              onClick={() => setIsNewModalOpen(true)}
              className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs sm:text-sm font-semibold shadow-md hover:shadow-lg transition-all flex items-center gap-2 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>New Interim Certificate (OF-060)</span>
            </button>
          </div>
        </div>

        {/* Strategic KPIs Bar */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-8 pt-6 border-t border-slate-200 dark:border-slate-800">
          <div className="bg-slate-50 dark:bg-slate-800/60 p-4 rounded-xl border border-slate-200/80 dark:border-slate-800">
            <div className="flex items-center justify-between text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">
              <span>Gross Certified Value</span>
              <Building2 className="w-4 h-4 text-blue-600" />
            </div>
            <div className="text-2xl font-extrabold text-slate-900 dark:text-white">
              ETB {totalGrossCertified.toLocaleString(undefined, { minimumFractionDigits: 2 })}
            </div>
            <div className="text-[11px] text-slate-500 mt-1">
              Cumulative work measurement executed
            </div>
          </div>

          <div className="bg-slate-50 dark:bg-slate-800/60 p-4 rounded-xl border border-slate-200/80 dark:border-slate-800">
            <div className="flex items-center justify-between text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">
              <span>Total Deductions & Taxes</span>
              <Scale className="w-4 h-4 text-amber-600" />
            </div>
            <div className="text-2xl font-extrabold text-amber-600 dark:text-amber-400">
              ETB {totalDeductionsAll.toLocaleString(undefined, { minimumFractionDigits: 2 })}
            </div>
            <div className="text-[11px] text-slate-500 mt-1">
              Advance, 5% Retention, Contra-charges & WHT
            </div>
          </div>

          <div className="bg-slate-50 dark:bg-slate-800/60 p-4 rounded-xl border border-slate-200/80 dark:border-slate-800">
            <div className="flex items-center justify-between text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">
              <span>Net Paid / Payable</span>
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            </div>
            <div className="text-2xl font-extrabold text-emerald-600 dark:text-emerald-400">
              ETB {totalNetPayable.toLocaleString(undefined, { minimumFractionDigits: 2 })}
            </div>
            <div className="text-[11px] text-slate-500 mt-1">
              Certified net disbursements due to partners
            </div>
          </div>

          <div className="bg-slate-50 dark:bg-slate-800/60 p-4 rounded-xl border border-slate-200/80 dark:border-slate-800">
            <div className="flex items-center justify-between text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">
              <span>Active IPCs & Vouchers</span>
              <Receipt className="w-4 h-4 text-indigo-600" />
            </div>
            <div className="text-2xl font-extrabold text-slate-900 dark:text-white">
              {certificates.length}{" "}
              <span className="text-xs font-normal text-slate-500">
                ({certificates.filter((c) => c.status === "APPROVED").length} Approved)
              </span>
            </div>
            <div className="text-[11px] text-slate-500 mt-1">
              100% synced with Accounts Payable
            </div>
          </div>
        </div>
      </div>

      {/* Tabs Navigation */}
      <div className="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800">
        <button
          onClick={() => setActiveTab("register")}
          className={`pb-3 px-4 text-sm font-semibold transition-colors border-b-2 flex items-center gap-2 ${
            activeTab === "register"
              ? "border-blue-600 text-blue-600 dark:text-blue-400 dark:border-blue-400"
              : "border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
          }`}
        >
          <FileCheck className="w-4 h-4" />
          <span>Master IPC Register ({filteredCertificates.length})</span>
        </button>

        <button
          onClick={() => setActiveTab("ledger")}
          className={`pb-3 px-4 text-sm font-semibold transition-colors border-b-2 flex items-center gap-2 ${
            activeTab === "ledger"
              ? "border-blue-600 text-blue-600 dark:text-blue-400 dark:border-blue-400"
              : "border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
          }`}
        >
          <TrendingUp className="w-4 h-4" />
          <span>Subcontractor Valuation Ledger ({subLedgers.length})</span>
        </button>

        <button
          onClick={() => setActiveTab("deductions")}
          className={`pb-3 px-4 text-sm font-semibold transition-colors border-b-2 flex items-center gap-2 ${
            activeTab === "deductions"
              ? "border-blue-600 text-blue-600 dark:text-blue-400 dark:border-blue-400"
              : "border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
          }`}
        >
          <Scale className="w-4 h-4" />
          <span>Statutory & Contract Deductions Matrix</span>
        </button>

        <button
          onClick={() => setActiveTab("protocol")}
          className={`pb-3 px-4 text-sm font-semibold transition-colors border-b-2 flex items-center gap-2 ${
            activeTab === "protocol"
              ? "border-blue-600 text-blue-600 dark:text-blue-400 dark:border-blue-400"
              : "border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
          }`}
        >
          <Award className="w-4 h-4" />
          <span>FIDIC Cl. 14 / Ethiopian PPA Protocol</span>
        </button>
      </div>

      {/* -------------------------------------------------------- */}
      {/* DESK 1: MASTER IPC REGISTER */}
      {/* -------------------------------------------------------- */}
      {activeTab === "register" && (
        <div className="space-y-4">
          {/* Filter Bar */}
          <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-3 flex-1">
              <div className="relative min-w-[240px] flex-1 sm:max-w-xs">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search certificate no, sub, project..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                />
              </div>

              <select
                value={selectedProject}
                onChange={(e) => setSelectedProject(e.target.value)}
                className="px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-xs sm:text-sm font-medium"
              >
                <option value="ALL">All Projects</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.code})
                  </option>
                ))}
              </select>

              <select
                value={selectedStatus}
                onChange={(e) => setSelectedStatus(e.target.value)}
                className="px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-xs sm:text-sm font-medium"
              >
                <option value="ALL">All Statuses</option>
                <option value="APPROVED">APPROVED</option>
                <option value="PAID">PAID</option>
                <option value="PENDING">PENDING</option>
              </select>
            </div>

            <div className="text-xs text-slate-500">
              Showing <span className="font-bold text-slate-700 dark:text-slate-300">{filteredCertificates.length}</span> of {certificates.length} certificates
            </div>
          </div>

          {/* Table */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 dark:bg-slate-800/80 text-xs uppercase tracking-wider text-slate-600 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
                  <tr>
                    <th className="px-4 py-3.5 font-bold">Certificate Ref</th>
                    <th className="px-4 py-3.5 font-bold">Subcontractor & Project</th>
                    <th className="px-4 py-3.5 font-bold">Scope / Measurement</th>
                    <th className="px-4 py-3.5 font-bold text-right">Gross Executed</th>
                    <th className="px-4 py-3.5 font-bold text-right">Deductions</th>
                    <th className="px-4 py-3.5 font-bold text-right">Net Payable</th>
                    <th className="px-4 py-3.5 font-bold text-center">AP Voucher</th>
                    <th className="px-4 py-3.5 font-bold text-center">Status</th>
                    <th className="px-4 py-3.5 font-bold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {filteredCertificates.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="px-4 py-12 text-center text-slate-500">
                        No interim payment certificates match your filter criteria.
                      </td>
                    </tr>
                  ) : (
                    filteredCertificates.map((cert) => {
                      const grossVal = Number(cert.grossAmount || cert.amount || 0);
                      const netVal = Number(cert.netPayable || cert.amount || 0);
                      const deductions =
                        Number(cert.advanceDeduction || 0) +
                        Number(cert.retentionDeduction || 0) +
                        Number(cert.materialFuelDeduction || 0) +
                        Number(cert.otherDeductions || 0) +
                        Number(cert.whtAmount || 0);

                      return (
                        <tr
                          key={cert.id}
                          className="hover:bg-slate-50/70 dark:hover:bg-slate-800/50 transition-colors"
                        >
                          {/* Cert Ref */}
                          <td className="px-4 py-3.5 font-semibold">
                            <div className="flex items-center gap-2">
                              <span className="font-mono text-blue-700 dark:text-blue-400 font-bold">
                                {cert.certificateNo}
                              </span>
                            </div>
                            <span className="text-[11px] text-slate-500 font-normal">
                              Form OF-060
                            </span>
                          </td>

                          {/* Subcontractor & Project */}
                          <td className="px-4 py-3.5">
                            <div className="font-semibold text-slate-900 dark:text-white">
                              {cert.subContractor?.name || "Subcontractor"}
                            </div>
                            <div className="text-xs text-slate-500">
                              {cert.subContractor?.trade} • {cert.subContractor?.project?.name}
                            </div>
                          </td>

                          {/* Scope / Measurement */}
                          <td className="px-4 py-3.5 max-w-xs">
                            <div className="text-xs text-slate-700 dark:text-slate-300 truncate" title={cert.description}>
                              {cert.description}
                            </div>
                            <div className="text-[11px] text-slate-500 font-mono">
                              {cert.items && cert.items.length > 0 ? (
                                <span className="inline-flex items-center gap-1 text-blue-600 dark:text-blue-400 font-semibold bg-blue-50 dark:bg-blue-950/50 px-1.5 py-0.5 rounded border border-blue-200 dark:border-blue-900/40">
                                  <Layers className="w-3 h-3" />
                                  {cert.items.length} BOQ Line {cert.items.length === 1 ? "Item" : "Items"}
                                </span>
                              ) : (
                                `${cert.currentQty} ${cert.unit} @ ETB ${Number(cert.rate).toLocaleString()}`
                              )}
                            </div>
                          </td>

                          {/* Gross Executed */}
                          <td className="px-4 py-3.5 text-right font-semibold text-slate-900 dark:text-white">
                            ETB {grossVal.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                          </td>

                          {/* Deductions */}
                          <td className="px-4 py-3.5 text-right text-xs text-amber-700 dark:text-amber-400 font-medium">
                            - ETB {deductions.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                            <div className="text-[10px] text-slate-500">
                              Adv: {Number(cert.advanceDeduction || 0).toLocaleString()} | Ret: {Number(cert.retentionDeduction || 0).toLocaleString()}
                            </div>
                          </td>

                          {/* Net Payable */}
                          <td className="px-4 py-3.5 text-right font-extrabold text-emerald-600 dark:text-emerald-400">
                            ETB {netVal.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                          </td>

                          {/* AP Voucher */}
                          <td className="px-4 py-3.5 text-center">
                            {cert.paymentVoucher ? (
                              <Link
                                href="/finance/payables"
                                className="inline-flex items-center gap-1 px-2 py-0.5 bg-purple-100 hover:bg-purple-200 dark:bg-purple-950 dark:hover:bg-purple-900 text-purple-800 dark:text-purple-300 rounded font-mono text-[11px] font-semibold transition-colors"
                              >
                                <CreditCard className="w-3 h-3" />
                                <span>{cert.paymentVoucher.voucherNo}</span>
                              </Link>
                            ) : (
                              <span className="text-slate-400 text-xs">—</span>
                            )}
                          </td>

                          {/* Status */}
                          <td className="px-4 py-3.5 text-center">
                            <button
                              onClick={() => setStatusTarget(cert)}
                              className={`px-2.5 py-1 rounded-full text-xs font-semibold uppercase tracking-wider cursor-pointer hover:opacity-85 transition-opacity ${
                                cert.status === "APPROVED"
                                  ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300"
                                  : cert.status === "PAID"
                                  ? "bg-blue-100 text-blue-800 dark:bg-blue-950/80 dark:text-blue-300"
                                  : "bg-amber-100 text-amber-800 dark:bg-amber-950/80 dark:text-amber-300"
                              }`}
                            >
                              {cert.status}
                            </button>
                          </td>

                          {/* Actions */}
                          <td className="px-4 py-3.5 text-right">
                            <div className="flex items-center justify-end gap-2">
                              <Link
                                href={`/contracts/certificates/${cert.id}`}
                                className="p-1.5 text-slate-600 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
                                title="Print Official Form OF-060 Sheet"
                              >
                                <Printer className="w-4 h-4" />
                              </Link>
                              <button
                                onClick={() => setDeleteTarget(cert)}
                                className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/50 rounded-lg transition-colors"
                                title="Delete Certificate"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* -------------------------------------------------------- */}
      {/* DESK 2: SUBCONTRACTOR VALUATION LEDGER */}
      {/* -------------------------------------------------------- */}
      {activeTab === "ledger" && (
        <div className="space-y-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden shadow-xs">
            <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div>
                <h3 className="font-bold text-slate-900 dark:text-white text-base">
                  Cumulative Subcontractor Valuation & Financial Ledger
                </h3>
                <p className="text-xs text-slate-500">
                  Track total executed progress against baseline contract sums, active retention balances, and remaining commitment caps.
                </p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 dark:bg-slate-800/80 text-xs uppercase tracking-wider text-slate-600 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
                  <tr>
                    <th className="px-4 py-3.5 font-bold">Subcontractor Partner</th>
                    <th className="px-4 py-3.5 font-bold">Project Site</th>
                    <th className="px-4 py-3.5 font-bold text-right">Agreed Contract Sum</th>
                    <th className="px-4 py-3.5 font-bold text-right">Gross Certified to Date</th>
                    <th className="px-4 py-3.5 font-bold text-center">Execution %</th>
                    <th className="px-4 py-3.5 font-bold text-right">Retention Held (5%)</th>
                    <th className="px-4 py-3.5 font-bold text-right">Advance Amortized</th>
                    <th className="px-4 py-3.5 font-bold text-right">Remaining Commitment</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {subLedgers.map((sub) => (
                    <tr key={sub.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/50">
                      <td className="px-4 py-3.5 font-semibold text-slate-900 dark:text-white">
                        <div>{sub.name}</div>
                        <div className="text-xs text-slate-500 font-normal">
                          {sub.trade} • {sub.certCount} IPCs
                        </div>
                      </td>

                      <td className="px-4 py-3.5 text-xs text-slate-600 dark:text-slate-400">
                        {sub.projectName}
                      </td>

                      <td className="px-4 py-3.5 text-right font-semibold text-slate-900 dark:text-white">
                        ETB {sub.contractSum.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </td>

                      <td className="px-4 py-3.5 text-right font-extrabold text-blue-700 dark:text-blue-400">
                        ETB {sub.grossValuation.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </td>

                      <td className="px-4 py-3.5 text-center">
                        <div className="flex flex-col items-center gap-1">
                          <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                            {sub.progressPct.toFixed(1)}%
                          </span>
                          <div className="w-20 bg-slate-200 dark:bg-slate-700 rounded-full h-1.5 overflow-hidden">
                            <div
                              className="bg-blue-600 h-1.5 rounded-full"
                              style={{ width: `${Math.min(100, sub.progressPct)}%` }}
                            />
                          </div>
                        </div>
                      </td>

                      <td className="px-4 py-3.5 text-right text-xs text-purple-700 dark:text-purple-400 font-semibold">
                        ETB {sub.retentionSum.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </td>

                      <td className="px-4 py-3.5 text-right text-xs text-amber-700 dark:text-amber-400 font-semibold">
                        ETB {sub.advanceSum.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </td>

                      <td className="px-4 py-3.5 text-right font-semibold text-slate-700 dark:text-slate-300">
                        ETB {sub.balanceRemaining.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* -------------------------------------------------------- */}
      {/* DESK 3: STATUTORY & CONTRACT DEDUCTIONS MATRIX */}
      {/* -------------------------------------------------------- */}
      {activeTab === "deductions" && (
        <div className="space-y-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden shadow-xs">
            <div className="p-4 border-b border-slate-200 dark:border-slate-800">
              <h3 className="font-bold text-slate-900 dark:text-white text-base">
                Statutory Taxes & Contract Deductions Detailed Breakdown
              </h3>
              <p className="text-xs text-slate-500">
                Full transparency across 15% VAT (Proc. 285/2002), 2% WHT (Proc. 979/2016 Art. 92), 20% Advance Recovery (FIDIC Cl. 14.2), and 5% Retention Reserve (FIDIC Cl. 14.9).
              </p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 dark:bg-slate-800/80 text-xs uppercase tracking-wider text-slate-600 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
                  <tr>
                    <th className="px-4 py-3 font-bold">IPC Ref</th>
                    <th className="px-4 py-3 font-bold">Subcontractor</th>
                    <th className="px-4 py-3 font-bold text-right">Gross Valuation</th>
                    <th className="px-4 py-3 font-bold text-right text-blue-600">VAT (15%)</th>
                    <th className="px-4 py-3 font-bold text-right text-amber-600">Advance (20%)</th>
                    <th className="px-4 py-3 font-bold text-right text-purple-600">Retention (5%)</th>
                    <th className="px-4 py-3 font-bold text-right text-slate-600">Contra/Fuel</th>
                    <th className="px-4 py-3 font-bold text-right text-red-600">WHT (2%)</th>
                    <th className="px-4 py-3 font-bold text-right text-emerald-600">Net Payable</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {certificates.map((c) => {
                    const gross = Number(c.grossAmount || c.amount || 0);
                    return (
                      <tr key={c.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/50">
                        <td className="px-4 py-3 font-mono font-bold text-blue-700 dark:text-blue-400 text-xs">
                          {c.certificateNo}
                        </td>
                        <td className="px-4 py-3 text-xs font-medium text-slate-900 dark:text-white">
                          {c.subContractor?.name}
                        </td>
                        <td className="px-4 py-3 text-right font-medium text-slate-900 dark:text-white">
                          {gross.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </td>
                        <td className="px-4 py-3 text-right text-blue-600 dark:text-blue-400 text-xs font-semibold">
                          +{Number(c.vatAmount || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </td>
                        <td className="px-4 py-3 text-right text-amber-600 dark:text-amber-400 text-xs font-semibold">
                          -{Number(c.advanceDeduction || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </td>
                        <td className="px-4 py-3 text-right text-purple-600 dark:text-purple-400 text-xs font-semibold">
                          -{Number(c.retentionDeduction || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </td>
                        <td className="px-4 py-3 text-right text-slate-600 dark:text-slate-400 text-xs">
                          -{Number(c.materialFuelDeduction || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </td>
                        <td className="px-4 py-3 text-right text-red-600 dark:text-red-400 text-xs font-semibold">
                          -{Number(c.whtAmount || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </td>
                        <td className="px-4 py-3 text-right text-emerald-600 dark:text-emerald-400 font-extrabold text-sm">
                          {Number(c.netPayable || c.amount || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* -------------------------------------------------------- */}
      {/* DESK 4: FIDIC CL. 14 / ETHIOPIAN PPA PROTOCOL */}
      {/* -------------------------------------------------------- */}
      {activeTab === "protocol" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-4">
            <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Award className="w-5 h-5 text-blue-600" />
              FIDIC Subcontract (2011) Clause 14 Valuation Framework
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              Interim valuations are regulated by Clause 14.3 of the FIDIC Subcontract Conditions. The Subcontractor submits monthly statements showing:
            </p>
            <ul className="space-y-2.5 text-xs text-slate-700 dark:text-slate-300">
              <li className="flex items-start gap-2">
                <span className="font-bold text-blue-600">1.</span>
                <span><strong>Contract Valuation:</strong> The estimated contract value of Subcontract Works executed up to the end of the month based on agreed unit rates.</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="font-bold text-blue-600">2.</span>
                <span><strong>Advance Payment Amortization:</strong> Deductions for the repayment of any mobilization advance under Clause 14.2 at 20% of certified gross.</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="font-bold text-blue-600">3.</span>
                <span><strong>Retention Guarantees:</strong> 5% of gross certified value withheld to secure performance through the Defect Liability Period under Clause 14.9.</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="font-bold text-blue-600">4.</span>
                <span><strong>Contra-Charges:</strong> Material debits, site fuel issuances, and plant hire backcharges as documented under Form OF-056.</span>
              </li>
            </ul>
          </div>

          <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-4">
            <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Scale className="w-5 h-5 text-indigo-600" />
              Ethiopian Ministry of Urban Works (MoWUD) & FPPA Compliance
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              Public and private construction projects in Ethiopia follow strict tax withholding and payment certification routines:
            </p>
            <ul className="space-y-2.5 text-xs text-slate-700 dark:text-slate-300">
              <li className="flex items-start gap-2">
                <span className="font-bold text-indigo-600">1.</span>
                <span><strong>Value Added Tax (15%):</strong> Applied on total gross executed work in accordance with Proclamation No. 285/2002.</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="font-bold text-indigo-600">2.</span>
                <span><strong>Withholding Tax (2%):</strong> Withheld by the main contractor on supply of services exceeding ETB 10,000 as per Proclamation No. 979/2016 Article 92.</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="font-bold text-indigo-600">3.</span>
                <span><strong>Accounts Payable Integration:</strong> Each certified IPC automatically triggers a Model PV-01 payment voucher for commercial auditing and audit trails.</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="font-bold text-indigo-600">4.</span>
                <span><strong>Multi-Tier Certification:</strong> Prepared by Site QS, verified by Resident Engineer, certified by Commercial Director, and approved by General Manager.</span>
              </li>
            </ul>
          </div>
        </div>
      )}

      {/* Modals */}
      <NewIpcModal
        isOpen={isNewModalOpen}
        onClose={() => setIsNewModalOpen(false)}
        subcontractors={subcontractors}
        projects={projects}
      />

      <DeleteIpcModal
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        ipc={deleteTarget}
      />

      <StatusUpdateModal
        isOpen={!!statusTarget}
        onClose={() => setStatusTarget(null)}
        ipc={statusTarget}
      />
    </div>
  );
}

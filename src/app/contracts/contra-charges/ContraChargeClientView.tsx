"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Scale,
  Plus,
  Search,
  Filter,
  Download,
  Printer,
  CheckCircle2,
  AlertTriangle,
  Package,
  Wrench,
  Fuel,
  HardHat,
  AlertOctagon,
  FileText,
  DollarSign,
  ArrowRight,
  TrendingDown,
  Building2,
  Eye,
  Trash2,
} from "lucide-react";
import { formatDeterministicDate } from "@/lib/dateUtils";
import {
  NewContraChargeModal,
  DeductFromIpcModal,
  AgreeContraChargeModal,
  OfficialContraChargePrintModal,
  ViewContraChargeModal,
  DeleteContraChargeModal,
  CONTRA_CATEGORY_META,
  CONTRA_STATUS_META,
} from "./ContraChargeModals";

export function ContraChargeClientView({
  charges,
  projects,
  subcontractors,
}: {
  charges: any[];
  projects: any[];
  subcontractors: any[];
}) {
  const [activeTab, setActiveTab] = useState<
    "all" | "materials" | "equipment" | "legal"
  >("all");

  // Filters
  const [searchQuery, setSearchQuery] = useState("");
  const [projectFilter, setProjectFilter] = useState("ALL");
  const [categoryFilter, setCategoryFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");

  // Modals
  const [isNewChargeOpen, setIsNewChargeOpen] = useState(false);
  const [isDeductOpen, setIsDeductOpen] = useState(false);
  const [isAgreeOpen, setIsAgreeOpen] = useState(false);
  const [isPrintOpen, setIsPrintOpen] = useState(false);
  const [isViewOpen, setIsViewOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);

  // Selected records
  const [selectedCharge, setSelectedCharge] = useState<any>(charges[0] || null);

  // Aggregate KPIs
  const totalNotifiedSum = charges.reduce(
    (acc, c) => acc + Number(c.totalChargeAmount),
    0
  );
  const agreedSum = charges
    .filter((c) => c.status === "AGREED" || c.status === "DEDUCTED_FROM_IPC")
    .reduce((acc, c) => acc + Number(c.totalChargeAmount), 0);
  const deductedSum = charges
    .filter((c) => c.status === "DEDUCTED_FROM_IPC")
    .reduce((acc, c) => acc + Number(c.totalChargeAmount), 0);
  const pendingOrDisputedSum = charges
    .filter((c) => c.status === "NOTIFIED" || c.status === "DISPUTED")
    .reduce((acc, c) => acc + Number(c.totalChargeAmount), 0);

  // Filtered charges
  const filteredCharges = charges.filter((c) => {
    const matchesTab =
      activeTab === "all" ||
      (activeTab === "materials" && c.chargeCategory === "MATERIAL_SUPPLY") ||
      (activeTab === "equipment" &&
        (c.chargeCategory === "EQUIPMENT_HIRE" || c.chargeCategory === "FUEL_DISPENSE"));

    const matchesSearch =
      c.chargeRef.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.subContractor?.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.project?.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.description.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesProject = projectFilter === "ALL" || c.projectId === projectFilter;
    const matchesCategory = categoryFilter === "ALL" || c.chargeCategory === categoryFilter;
    const matchesStatus = statusFilter === "ALL" || c.status === statusFilter;

    return matchesTab && matchesSearch && matchesProject && matchesCategory && matchesStatus;
  });

  // Export CSV
  function exportCSV() {
    const headers = [
      "Debit Ref",
      "Doc Ref",
      "Date",
      "Subcontractor",
      "Project Site",
      "Category",
      "Description",
      "Supporting Doc",
      "Quantity",
      "Unit",
      "Unit Rate (ETB)",
      "Gross Amount (ETB)",
      "Markup %",
      "Markup Amount (ETB)",
      "Total Debit Amount (ETB)",
      "Deducted IPC",
      "Status",
    ];
    const rows = filteredCharges.map((c) => [
      c.chargeRef,
      c.docRef,
      new Date(c.chargeDate).toISOString().slice(0, 10),
      `"${c.subContractor?.name}"`,
      `"${c.project?.name}"`,
      c.chargeCategory,
      `"${c.description.replace(/"/g, '""')}"`,
      c.supportingDocRef || "N/A",
      c.quantity,
      c.unitOfMeasure,
      c.unitRate,
      c.grossAmount,
      c.administrativeMarkup,
      c.markupAmount,
      c.totalChargeAmount,
      c.deductedFromIpcRef || "None",
      c.status,
    ]);
    const csvContent =
      "data:text/csv;charset=utf-8," +
      [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute(
      "download",
      `AGA_Subcontractor_Contra_Charges_${new Date().toISOString().slice(0, 10)}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  return (
    <div className="space-y-6">
      {/* 1. EXECUTIVE COMMAND BANNER */}
      <div className="bg-gradient-to-br from-slate-900 via-slate-850 to-slate-800 text-white p-6 sm:p-8 rounded-3xl shadow-xl border border-slate-700/60 relative overflow-hidden">
        <div className="absolute right-0 top-0 w-96 h-96 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 pb-6 border-b border-slate-700/80">
          <div className="space-y-1">
            <div className="flex items-center gap-2.5">
              <span className="px-3 py-1 rounded-full text-xs font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30">
                FIDIC Subcontract (2011) Cl. 13 & 15
              </span>
              <span className="text-xs text-slate-400">
                Backcharges, Material Debits & Contra Deductions (Form OF-056)
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
              Subcontractor Contra-Charges & Material Debits Hub
            </h1>
            <p className="text-sm text-slate-300 max-w-2xl">
              የንዑስ ኮንትራክተሮች የማካካሻ የዴቢት ኖት እና የወጪ ማቻቻያ አስተዳደር — Contractor-supplied bulk cement, heavy plant hire, fuel bowser issues, and third-party remedial defect offsets backcharged against subcontractor Interim Payment Certificates (IPCs).
            </p>
          </div>

          {/* Action Dispatcher */}
          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              href="/contracts/contra-charges/reports/of-056"
              className="px-3.5 py-2.5 text-xs font-bold bg-amber-500/20 hover:bg-amber-500/30 text-amber-200 border border-amber-500/40 rounded-xl transition flex items-center gap-1.5 shadow"
            >
              <FileText className="w-4 h-4 text-amber-400" />
              Official Dossier OF-056
            </Link>
            <button
              onClick={() => setIsNewChargeOpen(true)}
              className="px-4 py-2.5 text-xs font-bold bg-amber-600 hover:bg-amber-500 text-white rounded-xl shadow-lg transition flex items-center gap-2"
            >
              <Plus className="w-4 h-4" />
              Issue Contra-Charge (OF-056)
            </button>
            <button
              onClick={exportCSV}
              className="px-3 py-2.5 text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-600 rounded-xl transition flex items-center gap-1.5"
            >
              <Download className="w-4 h-4" />
              CSV
            </button>
          </div>
        </div>

        {/* 2. 4 EXECUTIVE KPI SUMMARY CARDS */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 pt-6">
          <div className="bg-slate-800/80 border border-slate-700/80 p-4 rounded-2xl">
            <div className="flex items-center justify-between text-slate-400 mb-1">
              <span className="text-xs uppercase font-bold tracking-wider">Total Notified Debits</span>
              <Scale className="w-4 h-4 text-amber-400" />
            </div>
            <div className="text-xl sm:text-2xl font-mono font-black text-white">
              {totalNotifiedSum.toLocaleString(undefined, { minimumFractionDigits: 2 })}
              <span className="text-xs font-sans text-slate-400 ml-1">ETB</span>
            </div>
            <div className="text-[11px] text-slate-400 mt-1 flex items-center gap-1">
              <span>{charges.length} backcharge debit notes issued</span>
            </div>
          </div>

          <div className="bg-slate-800/80 border border-slate-700/80 p-4 rounded-2xl">
            <div className="flex items-center justify-between text-slate-400 mb-1">
              <span className="text-xs uppercase font-bold tracking-wider">Agreed & Accepted</span>
              <CheckCircle2 className="w-4 h-4 text-purple-400" />
            </div>
            <div className="text-xl sm:text-2xl font-mono font-black text-purple-400">
              {agreedSum.toLocaleString(undefined, { minimumFractionDigits: 2 })}
              <span className="text-xs font-sans text-slate-400 ml-1">ETB</span>
            </div>
            <div className="text-[11px] text-purple-300 mt-1 flex items-center gap-1 font-semibold">
              <span>
                {totalNotifiedSum > 0 ? ((agreedSum / totalNotifiedSum) * 100).toFixed(1) : 0}% acceptance rate
              </span>
            </div>
          </div>

          <div className="bg-slate-800/80 border border-slate-700/80 p-4 rounded-2xl">
            <div className="flex items-center justify-between text-slate-400 mb-1">
              <span className="text-xs uppercase font-bold tracking-wider">Deducted from IPCs</span>
              <TrendingDown className="w-4 h-4 text-emerald-400" />
            </div>
            <div className="text-xl sm:text-2xl font-mono font-black text-emerald-400">
              {deductedSum.toLocaleString(undefined, { minimumFractionDigits: 2 })}
              <span className="text-xs font-sans text-slate-400 ml-1">ETB</span>
            </div>
            <div className="text-[11px] text-emerald-300 mt-1 flex items-center gap-1 font-semibold">
              <span>Liquidated from gross certified certificates</span>
            </div>
          </div>

          <div className="bg-slate-800/80 border border-slate-700/80 p-4 rounded-2xl">
            <div className="flex items-center justify-between text-slate-400 mb-1">
              <span className="text-xs uppercase font-bold tracking-wider">Pending / Under Dispute</span>
              <AlertTriangle className="w-4 h-4 text-amber-400" />
            </div>
            <div className="text-xl sm:text-2xl font-mono font-black text-amber-400">
              {pendingOrDisputedSum.toLocaleString(undefined, { minimumFractionDigits: 2 })}
              <span className="text-xs font-sans text-slate-400 ml-1">ETB</span>
            </div>
            <div className="text-[11px] text-slate-400 mt-1 flex items-center gap-1">
              <span>Awaiting subcontractor agent sign-off</span>
            </div>
          </div>
        </div>
      </div>

      {/* 3. DESK NAVIGATION TABS */}
      <div className="flex border-b border-slate-200 bg-white px-4 pt-2 rounded-2xl shadow-sm gap-2">
        <button
          onClick={() => setActiveTab("all")}
          className={`pb-3 px-4 text-xs font-bold border-b-2 transition flex items-center gap-2 ${
            activeTab === "all"
              ? "border-amber-600 text-amber-600"
              : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          <Scale className="w-4 h-4" />
          All Contra-Charges ({charges.length})
        </button>
        <button
          onClick={() => setActiveTab("materials")}
          className={`pb-3 px-4 text-xs font-bold border-b-2 transition flex items-center gap-2 ${
            activeTab === "materials"
              ? "border-blue-600 text-blue-600"
              : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          <Package className="w-4 h-4" />
          Material Supply Backcharges
        </button>
        <button
          onClick={() => setActiveTab("equipment")}
          className={`pb-3 px-4 text-xs font-bold border-b-2 transition flex items-center gap-2 ${
            activeTab === "equipment"
              ? "border-purple-600 text-purple-600"
              : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          <Wrench className="w-4 h-4" />
          Plant & Equipment Rentals
        </button>
        <button
          onClick={() => setActiveTab("legal")}
          className={`pb-3 px-4 text-xs font-bold border-b-2 transition flex items-center gap-2 ${
            activeTab === "legal"
              ? "border-emerald-600 text-emerald-600"
              : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          <FileText className="w-4 h-4" />
          FIDIC Subcontract Cl. 13 & 15 Offsetting Rules
        </button>
      </div>

      {/* 4. TAB 1, 2, 3: CONTRA-CHARGES REGISTER TABLE */}
      {activeTab !== "legal" && (
        <div className="space-y-4">
          {/* Search & Filter Bar */}
          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-3 flex-1 min-w-[280px]">
              <div className="relative flex-1">
                <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search by debit ref, subcontractor, project, or description..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-amber-500 text-xs"
                />
              </div>
              <select
                value={projectFilter}
                onChange={(e) => setProjectFilter(e.target.value)}
                className="border border-slate-200 rounded-xl px-3 py-2 bg-white text-xs font-medium text-slate-700"
              >
                <option value="ALL">All Project Sites</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="border border-slate-200 rounded-xl px-3 py-2 bg-white text-xs font-medium text-slate-700"
              >
                <option value="ALL">All Categories</option>
                {Object.entries(CONTRA_CATEGORY_META).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v.label}
                  </option>
                ))}
              </select>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="border border-slate-200 rounded-xl px-3 py-2 bg-white text-xs font-medium text-slate-700"
              >
                <option value="ALL">All Statuses</option>
                <option value="NOTIFIED">Notified to Subcontractor</option>
                <option value="AGREED">Agreed & Accepted</option>
                <option value="DEDUCTED_FROM_IPC">Deducted from IPC</option>
                <option value="DISPUTED">Disputed</option>
              </select>
            </div>
          </div>

          {/* Table */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden text-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-700 font-bold uppercase text-[10px] tracking-wider">
                  <tr>
                    <th className="p-3.5">Debit Ref & Date</th>
                    <th className="p-3.5">Subcontractor & Project</th>
                    <th className="p-3.5">Category</th>
                    <th className="p-3.5">Scope Description & Supporting Doc</th>
                    <th className="p-3.5 text-center">Qty & UoM</th>
                    <th className="p-3.5 text-right">Unit Rate</th>
                    <th className="p-3.5 text-right">Total Debit Sum</th>
                    <th className="p-3.5 text-center">Status</th>
                    <th className="p-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredCharges.map((charge) => {
                    const catMeta =
                      CONTRA_CATEGORY_META[charge.chargeCategory] || CONTRA_CATEGORY_META.OTHER;
                    const statusMeta =
                      CONTRA_STATUS_META[charge.status] || CONTRA_STATUS_META.NOTIFIED;
                    const CatIcon = catMeta.icon;

                    return (
                      <tr key={charge.id} className="hover:bg-slate-50/80 transition">
                        <td className="p-3.5">
                          <div className="font-mono font-bold text-amber-900">{charge.chargeRef}</div>
                          <div className="text-[10px] text-slate-500">
                            {formatDeterministicDate(charge.chargeDate)}
                          </div>
                          <div className="text-[9px] font-mono text-slate-400">{charge.docRef}</div>
                        </td>
                        <td className="p-3.5">
                          <div className="font-bold text-slate-900">{charge.subContractor?.name}</div>
                          <div className="text-[11px] text-slate-500">{charge.project?.name}</div>
                          <div className="text-[10px] text-slate-400 font-mono">
                            {charge.subContractor?.trade}
                          </div>
                        </td>
                        <td className="p-3.5">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold border inline-flex items-center gap-1 ${catMeta.color}`}
                          >
                            <CatIcon className="w-3 h-3" />
                            {catMeta.label}
                          </span>
                        </td>
                        <td className="p-3.5 max-w-xs">
                          <div className="font-medium text-slate-800 line-clamp-2">
                            {charge.description}
                          </div>
                          {charge.supportingDocRef && (
                            <div className="text-[10px] font-mono text-purple-700 mt-0.5">
                              Doc: {charge.supportingDocRef}
                            </div>
                          )}
                          {charge.deductedFromIpcRef && (
                            <div className="text-[10px] font-mono font-bold text-emerald-700 mt-0.5">
                              Offset: {charge.deductedFromIpcRef}
                            </div>
                          )}
                        </td>
                        <td className="p-3.5 text-center font-mono font-bold text-slate-700">
                          {Number(charge.quantity).toLocaleString()} {charge.unitOfMeasure || "LS"}
                        </td>
                        <td className="p-3.5 text-right font-mono text-slate-700">
                          {Number(charge.unitRate).toLocaleString()} ETB
                        </td>
                        <td className="p-3.5 text-right">
                          <div className="font-mono font-bold text-amber-950 text-sm">
                            {Number(charge.totalChargeAmount).toLocaleString()} ETB
                          </div>
                          {Number(charge.administrativeMarkup) > 0 && (
                            <div className="text-[10px] font-mono text-slate-500">
                              incl. {Number(charge.administrativeMarkup)}% markup
                            </div>
                          )}
                        </td>
                        <td className="p-3.5 text-center">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${statusMeta.color}`}
                          >
                            {statusMeta.label}
                          </span>
                        </td>
                        <td className="p-3.5 text-right space-x-1.5 whitespace-nowrap">
                          <button
                            onClick={() => {
                              setSelectedCharge(charge);
                              setIsViewOpen(true);
                            }}
                            title="View Debit Note Dossier"
                            className="p-1.5 text-slate-500 hover:text-amber-800 hover:bg-amber-50 rounded-lg transition inline-flex items-center"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                          {charge.status === "NOTIFIED" && (
                            <button
                              onClick={() => {
                                setSelectedCharge(charge);
                                setIsAgreeOpen(true);
                              }}
                              className="px-2 py-1 text-[11px] font-bold bg-purple-50 hover:bg-purple-100 text-purple-700 rounded-lg transition"
                            >
                              Agree
                            </button>
                          )}
                          {charge.status !== "DEDUCTED_FROM_IPC" && (
                            <button
                              onClick={() => {
                                setSelectedCharge(charge);
                                setIsDeductOpen(true);
                              }}
                              className="px-2 py-1 text-[11px] font-bold bg-emerald-50 hover:bg-emerald-100 text-emerald-700 rounded-lg transition"
                            >
                              Deduct IPC
                            </button>
                          )}
                          <button
                            onClick={() => {
                              setSelectedCharge(charge);
                              setIsPrintOpen(true);
                            }}
                            className="px-2 py-1 text-[11px] font-bold bg-amber-50 hover:bg-amber-100 text-amber-800 rounded-lg transition inline-flex items-center gap-1"
                          >
                            <Printer className="w-3 h-3" />
                            OF-056
                          </button>
                          <button
                            onClick={() => {
                              setSelectedCharge(charge);
                              setIsDeleteOpen(true);
                            }}
                            title="Delete Contra-Charge"
                            className="p-1.5 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition inline-flex items-center"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                  {filteredCharges.length === 0 && (
                    <tr>
                      <td colSpan={9} className="p-8 text-center text-slate-500 text-xs">
                        No contra-charge debit notes found matching your criteria.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* 5. TAB 4: FIDIC SUBCONTRACT (2011) CLAUSES 13 & 15 MATRIX */}
      {activeTab === "legal" && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center border border-blue-200">
                  <Package className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-sm">
                    FIDIC Subcontract (2011) Clause 13: Contractor's Equipment & Free-Issue Materials
                  </h3>
                  <p className="text-xs text-slate-500">Commercial Recovery & Handling Surcharges</p>
                </div>
              </div>
              <ul className="text-xs text-slate-700 space-y-2.5 leading-relaxed">
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-blue-600 flex-shrink-0 mt-0.5" />
                  <span>
                    <strong>Material Backcharge Pricing:</strong> Contractor-issued materials (e.g. cement, reinforcement steel, fuel) are charged at purchase invoice cost plus an administrative storage and handling fee (typically 10.00% to 15.00%).
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-blue-600 flex-shrink-0 mt-0.5" />
                  <span>
                    <strong>Plant Hire Hourly SMU:</strong> When the Main Contractor deploys heavy excavators, mobile cranes, or bowsers to support subcontractor trades, billable hours are audited against daily machine service meter units (SMU) and Form OF-033 fuel vouchers.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-blue-600 flex-shrink-0 mt-0.5" />
                  <span>
                    <strong>Prior Written Notification:</strong> Every contra-charge must be supported by an official Form OF-056 debit note delivered to the subcontractor's authorized site agent within 14 days of expenditure.
                  </span>
                </li>
              </ul>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center border border-rose-200">
                  <AlertOctagon className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-sm">
                    FIDIC Subcontract (2011) Clause 15: Remedial Works & Default Rectification
                  </h3>
                  <p className="text-xs text-slate-500">
                    Third-Party Remediation Cost Offsets Against Certified IPCs
                  </p>
                </div>
              </div>
              <ul className="text-xs text-slate-700 space-y-2.5 leading-relaxed">
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-rose-600 flex-shrink-0 mt-0.5" />
                  <span>
                    <strong>Notice of Rejection (NCR):</strong> If the subcontractor fails to rectify defective structural concrete, paving, or piling within the contractual 7-day cure period, the Main Contractor is empowered to engage third parties.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-rose-600 flex-shrink-0 mt-0.5" />
                  <span>
                    <strong>Direct IPC Deduction:</strong> Under Clause 15.2, all reasonable costs incurred by the Contractor in rectifying defects are certified by the Resident Engineer and deducted as a contra-charge from the subcontractor's gross IPC certificate.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-rose-600 flex-shrink-0 mt-0.5" />
                  <span>
                    <strong>Dispute Resolution Escalation:</strong> Disputed debit notes undergo joint technical review between Contractor Project Manager and Subcontractor Representative prior to final General Manager adjudication.
                  </span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* MODALS */}
      <NewContraChargeModal
        isOpen={isNewChargeOpen}
        onClose={() => setIsNewChargeOpen(false)}
        projects={projects}
        subcontractors={subcontractors}
      />

      {selectedCharge && (
        <>
          <ViewContraChargeModal
            isOpen={isViewOpen}
            onClose={() => setIsViewOpen(false)}
            charge={selectedCharge}
            onPrint={() => {
              setIsViewOpen(false);
              setIsPrintOpen(true);
            }}
          />

          <DeleteContraChargeModal
            isOpen={isDeleteOpen}
            onClose={() => setIsDeleteOpen(false)}
            charge={selectedCharge}
          />

          <DeductFromIpcModal
            isOpen={isDeductOpen}
            onClose={() => setIsDeductOpen(false)}
            charge={selectedCharge}
          />

          <AgreeContraChargeModal
            isOpen={isAgreeOpen}
            onClose={() => setIsAgreeOpen(false)}
            charge={selectedCharge}
          />

          <OfficialContraChargePrintModal
            isOpen={isPrintOpen}
            onClose={() => setIsPrintOpen(false)}
            charge={selectedCharge}
          />
        </>
      )}
    </div>
  );
}

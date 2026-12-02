"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import {
  PackageCheck,
  Plus,
  Warehouse,
  ArrowDownToLine,
  Activity,
  CheckCircle2,
  Clock,
  AlertTriangle,
  FileText,
  UserCheck,
  ArrowRight,
  ShieldCheck,
  Building,
  Search,
  Filter,
  Download,
  Printer,
  Grid,
  List,
  Calendar,
  Layers,
  Sparkles,
  Zap,
  Truck,
  RotateCcw,
  Check,
  XCircle,
  FileSpreadsheet,
} from "lucide-react";
import {
  StoreIssueModal,
  GoodsReceiptModal,
  ApproveRejectButtons,
  ViewMaterialRequestModal,
  EditMaterialRequestModal,
  DeleteMaterialRequestButton,
} from "./RequestModals";
import { formatDeterministicDate } from "@/lib/dateUtils";
import { ApprovalStatusBadge } from "@/components/common/ApprovalStatusBadge";

export interface SerializedMaterialRequestItem {
  id: string;
  quantity: number;
  materialId: string;
  material: {
    id: string;
    code: string;
    name: string;
    category: string;
    uom: string;
    unitCost: number;
    partNumber?: string | null;
    compatibleModels?: string | null;
  };
}

export interface SerializedMaterialRequest {
  id: string;
  requestNo: string;
  status: string;
  requestDate: string;
  requestType?: string | null;
  chassisNo?: string | null;
  modelNo?: string | null;
  plateNumber?: string | null;
  currentSmu?: number | null;
  purposeDescription?: string | null;
  projectId: string | null;
  requestorId: string;
  approverId: string | null;
  project: {
    id: string;
    code: string;
    name: string;
    location: string | null;
  } | null;
  requestor: {
    id: string;
    firstName: string;
    lastName: string;
    username: string;
  };
  approver: {
    id: string;
    firstName: string;
    lastName: string;
    username: string;
  } | null;
  items: SerializedMaterialRequestItem[];
}

export interface SerializedInventoryTransaction {
  id: string;
  voucherType: string;
  voucherNo: string;
  date: string;
  quantity: number;
  remarks: string | null;
  status: string;
  material: {
    id: string;
    code: string;
    name: string;
    uom: string;
  };
  project: {
    id: string;
    code: string;
    name: string;
  } | null;
  issuedBy: {
    id: string;
    firstName: string;
    lastName: string;
    username: string;
  } | null;
}

export interface StoreOption {
  id: string;
  name: string;
  location?: string | null;
}

export interface MaterialOption {
  id: string;
  code: string;
  name: string;
  uom: string;
}

export interface ProjectOption {
  id: string;
  name: string;
  code: string;
}

export interface MaterialRequestsClientViewProps {
  initialRequests: SerializedMaterialRequest[];
  initialTransactions: SerializedInventoryTransaction[];
  stores: StoreOption[];
  materials: MaterialOption[];
  projects: ProjectOption[];
  embedded?: boolean;
}

export default function MaterialRequestsClientView({
  initialRequests,
  initialTransactions,
  stores,
  materials,
  projects,
  embedded = false,
}: MaterialRequestsClientViewProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [projectFilter, setProjectFilter] = useState("ALL");
  const [typeFilter, setTypeFilter] = useState("ALL");
  const [viewMode, setViewMode] = useState<"table" | "cards">("table");
  const [activeTab, setActiveTab] = useState<"requests" | "siv" | "grn" | "standards">("requests");

  // Filtered Material Requests
  const filteredRequests = useMemo(() => {
    return initialRequests.filter((req) => {
      const matchesSearch =
        req.requestNo.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (req.project?.name || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
        (req.project?.code || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
        (req.chassisNo || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
        (req.modelNo || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
        (req.plateNumber || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
        req.items.some(
          (item) =>
            item.material.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
            item.material.code.toLowerCase().includes(searchTerm.toLowerCase()) ||
            (item.material.partNumber || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
            (item.material.compatibleModels || "").toLowerCase().includes(searchTerm.toLowerCase())
        ) ||
        `${req.requestor.firstName} ${req.requestor.lastName}`.toLowerCase().includes(searchTerm.toLowerCase());

      const matchesStatus =
        statusFilter === "ALL" ||
        (statusFilter === "PENDING" && (req.status === "PENDING" || req.status === "PENDING_PM" || req.status === "PENDING_FINANCE")) ||
        req.status === statusFilter;

      const matchesProject =
        projectFilter === "ALL" || req.projectId === projectFilter;

      const matchesType =
        typeFilter === "ALL" ||
        (typeFilter === "MR_EQ" && req.requestType === "MR_EQ") ||
        (typeFilter === "GENERAL" && req.requestType !== "MR_EQ");

      return matchesSearch && matchesStatus && matchesProject && matchesType;
    });
  }, [initialRequests, searchTerm, statusFilter, projectFilter, typeFilter]);

  // Filtered Transactions
  const sivTransactions = useMemo(
    () => initialTransactions.filter((tx) => tx.voucherType === "SIV"),
    [initialTransactions]
  );
  const grnTransactions = useMemo(
    () => initialTransactions.filter((tx) => tx.voucherType === "SRV"),
    [initialTransactions]
  );

  // Executive KPI Calculations
  const totalRequests = initialRequests.length;
  const pendingCount = initialRequests.filter(
    (r) => r.status === "PENDING" || r.status === "PENDING_PM" || r.status === "PENDING_FINANCE"
  ).length;
  const approvedCount = initialRequests.filter(
    (r) => r.status === "APPROVED" || r.status === "PENDING_STORE"
  ).length;
  const issuedCount = initialRequests.filter(
    (r) => r.status === "ISSUED" || r.status === "COMPLETED"
  ).length;

  const totalValueRequested = useMemo(() => {
    let sum = 0;
    initialRequests.forEach((req) => {
      req.items.forEach((item) => {
        sum += Number(item.quantity) * Number(item.material.unitCost || 0);
      });
    });
    return sum;
  }, [initialRequests]);

  // Export CSV
  const handleExportCSV = () => {
    const headers = [
      "Requisition No",
      "Date",
      "Status",
      "Project Code",
      "Project Name",
      "Requestor",
      "Approver",
      "Item Count",
      "Material Details",
    ];

    const rows = filteredRequests.map((r) => [
      r.requestNo,
      formatDeterministicDate(r.requestDate),
      r.status,
      r.project?.code || "N/A",
      `"${r.project?.name || "General Depot"}"`,
      `"${r.requestor.firstName} ${r.requestor.lastName}"`,
      r.approver ? `"${r.approver.firstName} ${r.approver.lastName}"` : "Pending",
      r.items.length,
      `"${r.items.map((i) => `${i.material.name} (${i.quantity} ${i.material.uom})`).join("; ")}"`,
    ]);

    const csvContent =
      "data:text/csv;charset=utf-8," +
      [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    const today = new Date().toISOString().split("T")[0].replace(/-/g, "");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `AGA_MATERIAL_REQUISITIONS_${today}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white dark:bg-slate-900 p-6 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-sm">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wider bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-400 border border-blue-200 dark:border-blue-800">
              MM-SIV &bull; Multi-Stage Material Requisitions &amp; Warehouse Dispatch
            </span>
          </div>
          <h1 className="text-2xl font-black text-gray-900 dark:text-white mt-1">
            Site Material Requisitions &amp; Store Issue Vouchers (SIV)
          </h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Multi-stage project approval, automated central depot inventory deduction, and Goods Received Notes (GRN) ingestion.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {!embedded && (
            <Link
              href="/materials/inventory"
              className="inline-flex items-center gap-1.5 px-3 py-2 bg-gray-100 hover:bg-gray-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-gray-700 dark:text-gray-300 rounded-xl font-medium text-xs shadow-xs transition-colors border border-gray-200 dark:border-slate-700"
            >
              <Warehouse className="w-4 h-4 text-blue-600 dark:text-blue-400" />
              <span>Store Stock</span>
            </Link>
          )}

          <GoodsReceiptModal stores={stores} materials={materials} projects={projects} />

          <Link
            href="/materials/requests/reports/of-008"
            className="inline-flex items-center gap-1.5 px-3 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl shadow-xs font-semibold text-xs tracking-wide transition-all"
            title="Official Form OF/AGA/MAT/008 - Material Purchase Requisition to GRN Dossier"
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>Official OF-008 Dossier</span>
          </Link>

          <Link
            href="/materials/requests/reports/requisition-slip"
            className="inline-flex items-center gap-1.5 px-3 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl shadow-xs font-semibold text-xs tracking-wide transition-all"
            title="Official Site Material Requisition Slip Engine (OF/AGA/MAT/012)"
          >
            <FileText className="w-4 h-4" />
            <span>Requisition Slip (OF-012)</span>
          </Link>

          <Link
            href="/materials/requests/new"
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl shadow-xs font-semibold text-xs tracking-wide transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>New Requisition</span>
          </Link>

          <button
            onClick={() => window.print()}
            className="p-2.5 bg-gray-100 hover:bg-gray-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-gray-700 dark:text-gray-300 rounded-xl transition border border-gray-200 dark:border-slate-700"
            title="Print Requisitions Summary"
          >
            <Printer className="w-4 h-4" />
          </button>

          <button
            onClick={handleExportCSV}
            className="p-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl shadow-xs transition"
            title="Export CSV Requisitions Register"
          >
            <Download className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* 4 Executive KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* KPI 1: Total Requisitions */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-sm relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
              Total Requisitions
            </span>
            <div className="p-2 rounded-xl bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 border border-blue-100 dark:border-blue-900">
              <PackageCheck className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 text-3xl font-black text-blue-600 dark:text-blue-400">
            {totalRequests} <span className="text-sm font-semibold text-gray-500">Orders</span>
          </div>
          <div className="mt-2 text-xs text-gray-500 dark:text-gray-400 flex items-center justify-between">
            <span>Requisitioned Value:</span>
            <span className="font-bold text-gray-900 dark:text-white font-mono">
              {(totalValueRequested / 1000).toFixed(1)}k ETB
            </span>
          </div>
          <div className="mt-2 text-[11px] text-blue-600 dark:text-blue-400 flex items-center gap-1 font-medium">
            <CheckCircle2 className="w-3.5 h-3.5" /> Project bill of quantities linked
          </div>
        </div>

        {/* KPI 2: Pending Approval Backlog */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-sm relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400">
              Pending PM Approval
            </span>
            <div className="p-2 rounded-xl bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 border border-amber-100 dark:border-amber-900">
              <Clock className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 text-3xl font-black text-amber-600 dark:text-amber-400">
            {pendingCount} <span className="text-sm font-semibold text-gray-500">Awaiting</span>
          </div>
          <div className="mt-2 text-xs text-gray-500 dark:text-gray-400 flex items-center justify-between">
            <span>Workflow Queue:</span>
            <span className="font-bold text-amber-600 dark:text-amber-400">Resident PM &amp; Finance</span>
          </div>
          <div className="mt-2 text-[11px] text-amber-600 dark:text-amber-400 flex items-center gap-1 font-medium">
            <Zap className="w-3.5 h-3.5" /> Action required to release materials
          </div>
        </div>

        {/* KPI 3: Approved & Ready for Dispatch */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-sm relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
              Ready for SIV Issue
            </span>
            <div className="p-2 rounded-xl bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 border border-indigo-100 dark:border-indigo-900">
              <Warehouse className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 text-3xl font-black text-indigo-600 dark:text-indigo-400">
            {approvedCount} <span className="text-sm font-semibold text-gray-500">Approved</span>
          </div>
          <div className="mt-2 text-xs text-gray-500 dark:text-gray-400 flex items-center justify-between">
            <span>Dispatch Store:</span>
            <span className="font-bold text-gray-900 dark:text-white">Central Kality Depot</span>
          </div>
          <div className="mt-2 text-[11px] text-indigo-600 dark:text-indigo-400 flex items-center gap-1 font-medium">
            <ArrowRight className="w-3.5 h-3.5" /> Click &ldquo;Issue SIV&rdquo; to dispatch
          </div>
        </div>

        {/* KPI 4: Dispatched Store Issue Vouchers */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-sm relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
              Dispatched SIV Orders
            </span>
            <div className="p-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 border border-emerald-100 dark:border-emerald-900">
              <CheckCircle2 className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 text-3xl font-black text-emerald-600 dark:text-emerald-400">
            {issuedCount} <span className="text-sm font-semibold text-gray-500">Dispatched</span>
          </div>
          <div className="mt-2 text-xs text-gray-500 dark:text-gray-400 flex items-center justify-between">
            <span>Delivery Status:</span>
            <span className="font-bold text-emerald-600 dark:text-emerald-400">Active Site Handover</span>
          </div>
          <div className="mt-2 text-[11px] text-emerald-600 dark:text-emerald-400 flex items-center gap-1 font-medium">
            <ShieldCheck className="w-3.5 h-3.5" /> Inventory ledger balance updated
          </div>
        </div>
      </div>

      {/* Official Voucher Suite Engine Banner */}
      <div className="bg-gradient-to-r from-blue-900 via-indigo-900 to-slate-900 text-white p-5 rounded-2xl shadow-sm border border-blue-800 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="bg-amber-400 text-blue-950 text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded font-mono">
              PPPA &amp; ISO 9001:2015
            </span>
            <span className="text-xs font-bold text-blue-200 uppercase tracking-wider">
              Official Site Material Requisition Voucher Suite
            </span>
          </div>
          <h2 className="text-lg font-black tracking-tight text-white flex items-center gap-2">
            የሳይት ዕቃ መጠየቂያ ሰነድ • Material Requisition Slip (OF/AGA/MAT/012)
          </h2>
          <p className="text-xs text-blue-200/80 max-w-2xl">
            Compliant 3-column ISO bounded corporate document engine with 4-tier signature matrix (Site Foreman, Materials Engineer, Project Manager, Storekeeper) and machine chassis/model telemetry.
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <Link
            href="/materials/requests/reports/of-008"
            className="inline-flex items-center gap-1.5 px-3 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl shadow-xs font-semibold text-xs tracking-wide transition-all"
            title="Official Form OF/AGA/MAT/008 - Material Purchase Requisition to GRN Dossier"
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>Official OF-008 Dossier</span>
          </Link>

          <Link
            href="/materials/requests/reports/requisition-slip"
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-500 hover:bg-blue-400 text-white text-xs font-bold rounded-xl transition shadow-sm"
          >
            <Printer className="w-4 h-4" />
            <span>Open Requisition Slip Engine</span>
          </Link>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-gray-200 dark:border-slate-800 pb-2">
        <div className="flex items-center gap-2 overflow-x-auto">
          <button
            onClick={() => setActiveTab("requests")}
            className={`px-4 py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider transition flex items-center gap-2 whitespace-nowrap ${
              activeTab === "requests"
                ? "bg-blue-600 text-white shadow-sm"
                : "bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-slate-700"
            }`}
          >
            <PackageCheck className="w-4 h-4" />
            <span>Requisitions Queue ({totalRequests})</span>
          </button>

          <button
            onClick={() => setActiveTab("siv")}
            className={`px-4 py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider transition flex items-center gap-2 whitespace-nowrap ${
              activeTab === "siv"
                ? "bg-blue-600 text-white shadow-sm"
                : "bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-slate-700"
            }`}
          >
            <ArrowRight className="w-4 h-4" />
            <span>Store Issue Vouchers (SIV Ledger)</span>
          </button>

          <button
            onClick={() => setActiveTab("grn")}
            className={`px-4 py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider transition flex items-center gap-2 whitespace-nowrap ${
              activeTab === "grn"
                ? "bg-blue-600 text-white shadow-sm"
                : "bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-slate-700"
            }`}
          >
            <ArrowDownToLine className="w-4 h-4" />
            <span>Goods Received Notes (GRN Ingestion)</span>
          </button>

          <button
            onClick={() => setActiveTab("standards")}
            className={`px-4 py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider transition flex items-center gap-2 whitespace-nowrap ${
              activeTab === "standards"
                ? "bg-blue-600 text-white shadow-sm"
                : "bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-slate-700"
            }`}
          >
            <ShieldCheck className="w-4 h-4" />
            <span>MoTI &amp; MoREV Warehouse Protocols</span>
          </button>
        </div>

        {/* View mode toggle */}
        {activeTab === "requests" && (
          <div className="flex items-center gap-1 bg-gray-100 dark:bg-slate-800 p-1 rounded-xl border border-gray-200 dark:border-slate-700">
            <button
              onClick={() => setViewMode("table")}
              className={`p-1.5 rounded-lg transition ${
                viewMode === "table"
                  ? "bg-white dark:bg-slate-900 text-blue-600 shadow-xs"
                  : "text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"
              }`}
              title="Table View"
            >
              <List className="w-4 h-4" />
            </button>
            <button
              onClick={() => setViewMode("cards")}
              className={`p-1.5 rounded-lg transition ${
                viewMode === "cards"
                  ? "bg-white dark:bg-slate-900 text-blue-600 shadow-xs"
                  : "text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"
              }`}
              title="Cards View"
            >
              <Grid className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>

      {/* Filter and Search Bar (Active for Requests Tab) */}
      {activeTab === "requests" && (
        <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-xs flex flex-col md:flex-row gap-3 items-center justify-between">
          <div className="relative w-full md:w-80">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="Search requisition no, project, material, user..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-3.5 py-2 text-xs rounded-xl border border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5 w-full md:w-auto">
            {/* Status Filter */}
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-2 text-xs rounded-xl border border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium"
            >
              <option value="ALL">All Statuses</option>
              <option value="PENDING">Pending Approval</option>
              <option value="APPROVED">Approved (Ready for SIV)</option>
              <option value="ISSUED">Issued (Dispatched)</option>
              <option value="REJECTED">Rejected</option>
            </select>

            {/* Category / Type Filter (MR-EQ vs General) */}
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="px-3 py-2 text-xs rounded-xl border border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium"
            >
              <option value="ALL">All Categories</option>
              <option value="MR_EQ">Equipment Spare Parts (MR-EQ)</option>
              <option value="GENERAL">General Civil Materials</option>
            </select>

            {/* Project Filter */}
            <select
              value={projectFilter}
              onChange={(e) => setProjectFilter(e.target.value)}
              className="px-3 py-2 text-xs rounded-xl border border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium"
            >
              <option value="ALL">All Project Sites</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  [{p.code}] {p.name}
                </option>
              ))}
            </select>

            {(searchTerm || statusFilter !== "ALL" || projectFilter !== "ALL") && (
              <button
                onClick={() => {
                  setSearchTerm("");
                  setStatusFilter("ALL");
                  setProjectFilter("ALL");
                }}
                className="px-3 py-2 text-xs font-semibold text-rose-600 dark:text-rose-400 hover:underline"
              >
                Reset
              </button>
            )}
          </div>
        </div>
      )}

      {/* TAB 1: REQUISITIONS & MULTI-STAGE APPROVALS */}
      {activeTab === "requests" && (
        <>
          {viewMode === "table" ? (
            <div className="bg-white dark:bg-slate-900 shadow-sm rounded-2xl border border-gray-200 dark:border-slate-800 overflow-hidden">
              <div className="p-5 border-b border-gray-100 dark:border-slate-800 flex justify-between items-center">
                <div>
                  <h3 className="text-base font-bold text-gray-900 dark:text-white flex items-center gap-2">
                    <PackageCheck className="w-5 h-5 text-blue-600" />
                    Material Requisitions Registry
                  </h3>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                    Project site material requirements, resident engineer sign-offs, and warehouse dispatch authorizations
                  </p>
                </div>
                <span className="text-xs font-semibold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/40 px-3 py-1 rounded-full border border-blue-200 dark:border-blue-800">
                  {filteredRequests.length} Requisitions
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="min-w-full text-xs text-left">
                  <thead className="bg-gray-50 dark:bg-slate-800/70 text-gray-600 dark:text-gray-300 font-semibold border-b border-gray-200 dark:border-slate-700 uppercase tracking-wider">
                    <tr>
                      <th className="py-3 px-4">Requisition No &amp; Date</th>
                      <th className="py-3 px-4">Project Site</th>
                      <th className="py-3 px-4">Requestor &amp; Approver</th>
                      <th className="py-3 px-4">Materials Requested</th>
                      <th className="py-3 px-4 text-center">Status</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                    {filteredRequests.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="py-8 text-center text-gray-500 dark:text-gray-400 italic">
                          No material requisitions matching your filter criteria.
                        </td>
                      </tr>
                    ) : (
                      filteredRequests.map((req) => {
                        const isPending =
                          req.status === "PENDING" ||
                          req.status === "PENDING_PM" ||
                          req.status === "PENDING_FINANCE";
                        const isApproved =
                          req.status === "APPROVED" || req.status === "PENDING_STORE";
                        const isIssued = req.status === "ISSUED" || req.status === "COMPLETED";

                        return (
                          <tr
                            key={req.id}
                            className="hover:bg-gray-50 dark:hover:bg-slate-800/50 transition"
                          >
                            {/* Requisition No & Date */}
                            <td className="py-3.5 px-4 whitespace-nowrap">
                              <div className="flex items-center gap-1.5">
                                <span className="font-mono font-bold text-gray-900 dark:text-white text-xs">
                                  {req.requestNo}
                                </span>
                                {req.requestType === "MR_EQ" && (
                                  <span className="text-[9px] font-mono font-bold px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-900/60 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-700">
                                    MR-EQ
                                  </span>
                                )}
                              </div>
                              <div className="text-[10px] text-gray-500 dark:text-gray-400 mt-0.5">
                                {formatDeterministicDate(req.requestDate)}
                              </div>
                            </td>

                            {/* Project Site & Equipment/Vehicle Identity (Points 5, 11) */}
                            <td className="py-3.5 px-4">
                              <div className="font-bold text-gray-900 dark:text-white">
                                {req.project?.name || "General Central Inventory"}
                              </div>
                              {req.project && (
                                <div className="text-[10px] text-gray-500 dark:text-gray-400 font-mono mt-0.5">
                                  {req.project.code} {req.project.location ? `• ${req.project.location}` : ""}
                                </div>
                              )}
                              {(req.requestType === "MR_EQ" || req.plateNumber || req.modelNo) && (
                                <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[10px] font-mono">
                                  {req.plateNumber && (
                                    <span className="bg-amber-100 dark:bg-amber-950 px-1.5 py-0.5 rounded font-bold text-amber-900 dark:text-amber-300 border border-amber-300 dark:border-amber-800">
                                      {req.plateNumber}
                                    </span>
                                  )}
                                  {req.modelNo && (
                                    <span className="font-semibold text-gray-800 dark:text-gray-200">
                                      {req.modelNo}
                                    </span>
                                  )}
                                  {req.chassisNo && (
                                    <span className="text-gray-500 dark:text-gray-400">
                                      Chassis: {req.chassisNo}
                                    </span>
                                  )}
                                  {req.currentSmu && (
                                    <span className="text-blue-600 dark:text-blue-400 font-bold">
                                      {req.currentSmu} hrs
                                    </span>
                                  )}
                                </div>
                              )}
                            </td>

                            {/* Requestor & Approver */}
                            <td className="py-3.5 px-4 whitespace-nowrap">
                              <div className="font-medium text-gray-900 dark:text-white">
                                {req.requestor.firstName} {req.requestor.lastName}
                              </div>
                              <div className="text-[10px] text-gray-500 dark:text-gray-400 mt-0.5">
                                Approver:{" "}
                                <span className="font-semibold text-gray-700 dark:text-gray-300">
                                  {req.approver ? `${req.approver.firstName} ${req.approver.lastName}` : "Pending Review"}
                                </span>
                              </div>
                            </td>

                            {/* Line Items with Disambiguation & Part Numbers (Points 6, 10) */}
                            <td className="py-3.5 px-4">
                              <div className="space-y-1">
                                {req.items.slice(0, 3).map((item) => (
                                  <div
                                    key={item.id}
                                    className="text-xs text-gray-700 dark:text-gray-300"
                                  >
                                    <div className="flex items-center gap-1.5">
                                      <span className="font-bold font-mono text-blue-600 dark:text-blue-400">
                                        {item.quantity} {item.material.uom}
                                      </span>
                                      <span>&bull;</span>
                                      <span className="truncate max-w-[200px] font-medium">{item.material.name}</span>
                                    </div>
                                    {(item.material.partNumber || item.material.compatibleModels) && (
                                      <div className="text-[10px] font-mono text-gray-500 pl-3">
                                        {item.material.partNumber && (
                                          <span className="text-purple-600 dark:text-purple-400">
                                            Part: {item.material.partNumber}{" "}
                                          </span>
                                        )}
                                        {item.material.compatibleModels && (
                                          <span className="text-amber-700 dark:text-amber-400">
                                            ({item.material.compatibleModels})
                                          </span>
                                        )}
                                      </div>
                                    )}
                                  </div>
                                ))}
                                {req.items.length > 3 && (
                                  <div className="text-[10px] font-semibold text-gray-500 italic">
                                    + {req.items.length - 3} additional items
                                  </div>
                                )}
                              </div>
                            </td>

                            {/* Status */}
                            <td className="py-3.5 px-4 text-center whitespace-nowrap">
                              <ApprovalStatusBadge
                                entityType="MATERIAL"
                                entityId={req.id}
                                entityTitle={req.requestNo}
                                currentStatus={req.status}
                              >
                                <span
                                  className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider ${
                                    isIssued
                                      ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800"
                                      : isApproved
                                      ? "bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-400 border border-blue-200 dark:border-blue-800"
                                      : isPending
                                      ? "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-400 border border-amber-200 dark:border-amber-800"
                                      : "bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-400 border border-rose-200 dark:border-rose-800"
                                  }`}
                                >
                                  {req.status}
                                </span>
                              </ApprovalStatusBadge>
                            </td>

                            {/* Actions */}
                            <td className="py-3.5 px-4 text-right whitespace-nowrap">
                              <div className="flex items-center justify-end gap-1.5">
                                <ViewMaterialRequestModal request={req} />
                                <EditMaterialRequestModal request={req} projects={projects} />

                                <Link
                                  href={`/materials/requests/reports/requisition-slip?id=${req.id}`}
                                  className="p-1.5 text-slate-500 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-slate-800 rounded-lg transition"
                                  title="Print Official Requisition Voucher (OF-012)"
                                >
                                  <Printer className="w-3.5 h-3.5" />
                                </Link>

                                <ApproveRejectButtons
                                  requestId={req.id}
                                  requestNo={req.requestNo}
                                  currentStatus={req.status}
                                  compact={true}
                                />
                                {isApproved && (
                                  <>
                                    <StoreIssueModal
                                      requestId={req.id}
                                      requestNo={req.requestNo}
                                      projectName={req.project?.name}
                                      items={req.items.map((i) => ({
                                        materialName: i.material.name,
                                        quantity: i.quantity,
                                        uom: i.material.uom,
                                      }))}
                                      stores={stores}
                                    />
                                    <Link
                                      href={`/procurement/requisitions?mrId=${req.id}`}
                                      className="px-2.5 py-1.5 text-xs font-semibold text-purple-600 dark:text-purple-400 bg-purple-50 dark:bg-purple-950/40 border border-purple-200 dark:border-purple-800 rounded-lg hover:bg-purple-100 dark:hover:bg-purple-900/60 transition flex items-center gap-1 shadow-2xs"
                                      title="Raise Purchase Requisition (PR) if store inventory is insufficient"
                                    >
                                      <span>Raise PR 📋</span>
                                    </Link>
                                  </>
                                )}

                                <DeleteMaterialRequestButton
                                  requestId={req.id}
                                  requestNo={req.requestNo}
                                  status={req.status}
                                />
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
          ) : (
            /* Cards View */
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredRequests.length === 0 ? (
                <div className="col-span-full py-12 text-center text-gray-500 dark:text-gray-400 italic bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800">
                  No material requisitions matching your criteria.
                </div>
              ) : (
                filteredRequests.map((req) => {
                  const isPending =
                    req.status === "PENDING" ||
                    req.status === "PENDING_PM" ||
                    req.status === "PENDING_FINANCE";
                  const isApproved =
                    req.status === "APPROVED" || req.status === "PENDING_STORE";
                  const isIssued = req.status === "ISSUED" || req.status === "COMPLETED";

                  return (
                    <div
                      key={req.id}
                      className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 p-5 shadow-xs flex flex-col justify-between hover:border-blue-300 dark:hover:border-blue-800 transition"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="flex items-center gap-1.5">
                              <span className="text-[10px] font-mono font-bold bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-gray-300 px-2 py-0.5 rounded">
                                {req.requestNo}
                              </span>
                              {req.requestType === "MR_EQ" && (
                                <span className="text-[9px] font-mono font-bold px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-900/60 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-700">
                                  MR-EQ
                                </span>
                              )}
                            </div>
                            <h4 className="text-base font-black text-gray-900 dark:text-white mt-1">
                              {req.project?.name || "General Central Inventory"}
                            </h4>
                            <p className="text-xs text-gray-500 dark:text-gray-400 font-mono">
                              Date: {formatDeterministicDate(req.requestDate)}
                            </p>
                            {(req.requestType === "MR_EQ" || req.plateNumber || req.modelNo) && (
                              <div className="mt-1.5 flex flex-wrap items-center gap-1 text-[10px] font-mono text-amber-800 dark:text-amber-300">
                                {req.plateNumber && (
                                  <span className="bg-amber-100 dark:bg-amber-950 px-1.5 py-0.5 rounded font-bold border border-amber-300 dark:border-amber-800">
                                    {req.plateNumber}
                                  </span>
                                )}
                                {req.modelNo && <span className="font-semibold text-gray-900 dark:text-gray-100">{req.modelNo}</span>}
                                {req.chassisNo && <span className="text-gray-500">Chassis: {req.chassisNo}</span>}
                                {req.currentSmu && <span className="text-blue-600 font-bold">{req.currentSmu} hrs</span>}
                              </div>
                            )}
                          </div>
                          <ApprovalStatusBadge
                            entityType="MATERIAL"
                            entityId={req.id}
                            entityTitle={req.requestNo}
                            currentStatus={req.status}
                          >
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider ${
                                isIssued
                                  ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-400"
                                  : isApproved
                                  ? "bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-400"
                                  : "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-400"
                              }`}
                            >
                              {req.status}
                            </span>
                          </ApprovalStatusBadge>
                        </div>

                        <div className="mt-4 p-3 bg-gray-50 dark:bg-slate-800/60 rounded-xl space-y-2 border border-gray-100 dark:border-slate-800 text-xs">
                          <div className="font-semibold text-gray-700 dark:text-gray-300 border-b border-gray-200 dark:border-slate-700 pb-1 flex justify-between items-center">
                            <span>Requisition Items ({req.items.length})</span>
                            <span className="text-[10px] text-gray-500 font-mono">
                              Est: {req.items.reduce((s, it) => s + (it.material.unitCost * it.quantity), 0).toLocaleString()} ETB
                            </span>
                          </div>
                          {req.items.map((i) => (
                            <div key={i.id} className="space-y-0.5 text-[11px]">
                              <div className="flex justify-between items-center">
                                <span className="text-gray-700 dark:text-gray-300 font-medium truncate max-w-[200px]">
                                  {i.material.name}
                                </span>
                                <span className="font-mono font-bold text-gray-900 dark:text-white">
                                  {i.quantity} {i.material.uom}
                                </span>
                              </div>
                              {(i.material.partNumber || i.material.compatibleModels) && (
                                <div className="text-[10px] font-mono text-gray-500">
                                  {i.material.partNumber && <span className="text-purple-600 dark:text-purple-400">Part: {i.material.partNumber} </span>}
                                  {i.material.compatibleModels && <span className="text-amber-700 dark:text-amber-400">({i.material.compatibleModels})</span>}
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="mt-4 pt-3 border-t border-gray-100 dark:border-slate-800 flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <ApproveRejectButtons
                            requestId={req.id}
                            requestNo={req.requestNo}
                            currentStatus={req.status}
                            compact={false}
                          />
                          {isApproved && (
                            <StoreIssueModal
                              requestId={req.id}
                              requestNo={req.requestNo}
                              projectName={req.project?.name}
                              items={req.items.map((i) => ({
                                materialName: i.material.name,
                                quantity: i.quantity,
                                uom: i.material.uom,
                              }))}
                              stores={stores}
                            />
                          )}
                        </div>
                        <div className="flex items-center gap-1.5">
                          <ViewMaterialRequestModal request={req} />
                          <EditMaterialRequestModal request={req} projects={projects} />
                          <Link
                            href={`/materials/requests/reports/requisition-slip?id=${req.id}`}
                            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-blue-600 bg-slate-100 dark:bg-slate-800 rounded-lg transition"
                            title="Print Official Requisition Voucher (OF-012)"
                          >
                            <Printer className="w-3 h-3" />
                            <span>OF-012</span>
                          </Link>
                          <DeleteMaterialRequestButton
                            requestId={req.id}
                            requestNo={req.requestNo}
                            status={req.status}
                          />
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}
        </>
      )}

      {/* TAB 2: STORE ISSUE VOUCHERS (SIV LEDGER) */}
      {activeTab === "siv" && (
        <div className="bg-white dark:bg-slate-900 shadow-sm rounded-2xl border border-gray-200 dark:border-slate-800 overflow-hidden">
          <div className="p-5 border-b border-gray-100 dark:border-slate-800 flex justify-between items-center">
            <div>
              <h3 className="text-base font-bold text-gray-900 dark:text-white flex items-center gap-2">
                <ArrowRight className="w-5 h-5 text-blue-600" />
                Store Issue Vouchers (SIV) Outward Dispatch Ledger
              </h3>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                Authorized material issues to active project jobsites, recorded with cryptographic stock depletion audit entries
              </p>
            </div>
            <span className="text-xs font-semibold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/40 px-3 py-1 rounded-full border border-blue-200 dark:border-blue-800">
              {sivTransactions.length} SIV Vouchers
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="min-w-full text-xs text-left">
              <thead className="bg-gray-50 dark:bg-slate-800/70 text-gray-600 dark:text-gray-300 font-semibold border-b border-gray-200 dark:border-slate-700 uppercase tracking-wider">
                <tr>
                  <th className="py-3 px-4">Voucher No &amp; Date</th>
                  <th className="py-3 px-4">Material Issued</th>
                  <th className="py-3 px-4">Destination Project</th>
                  <th className="py-3 px-4 text-right">Quantity Dispatched</th>
                  <th className="py-3 px-4">Issued By</th>
                  <th className="py-3 px-4">Remarks</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                {sivTransactions.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-gray-500 dark:text-gray-400 italic">
                      No Store Issue Vouchers found.
                    </td>
                  </tr>
                ) : (
                  sivTransactions.map((tx) => (
                    <tr
                      key={tx.id}
                      className="hover:bg-gray-50 dark:hover:bg-slate-800/50 transition"
                    >
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="font-mono font-bold text-blue-600 dark:text-blue-400 text-xs">
                          {tx.voucherNo}
                        </div>
                        <div className="text-[10px] text-gray-500 dark:text-gray-400 mt-0.5">
                          {formatDeterministicDate(tx.date)}
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="font-bold text-gray-900 dark:text-white">
                          {tx.material.name}
                        </div>
                        <div className="text-[10px] text-gray-500 dark:text-gray-400 font-mono">
                          {tx.material.code}
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="font-medium text-gray-900 dark:text-white">
                          {tx.project?.name || "Internal Yard"}
                        </div>
                        {tx.project && (
                          <div className="text-[10px] text-gray-500 dark:text-gray-400 font-mono">
                            {tx.project.code}
                          </div>
                        )}
                      </td>

                      <td className="py-3.5 px-4 text-right whitespace-nowrap font-mono font-bold text-emerald-600 dark:text-emerald-400 text-sm">
                        {tx.quantity} <span className="text-[10px] font-normal text-gray-500">{tx.material.uom}</span>
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap text-gray-700 dark:text-gray-300">
                        {tx.issuedBy ? `${tx.issuedBy.firstName} ${tx.issuedBy.lastName}` : "Store Keeper"}
                      </td>

                      <td className="py-3.5 px-4 text-gray-500 dark:text-gray-400 text-[11px] max-w-xs truncate">
                        {tx.remarks || "Standard dispatch"}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: GOODS RECEIVED NOTES (GRN INGESTION) */}
      {activeTab === "grn" && (
        <div className="bg-white dark:bg-slate-900 shadow-sm rounded-2xl border border-gray-200 dark:border-slate-800 overflow-hidden">
          <div className="p-5 border-b border-gray-100 dark:border-slate-800 flex justify-between items-center">
            <div>
              <h3 className="text-base font-bold text-gray-900 dark:text-white flex items-center gap-2">
                <ArrowDownToLine className="w-5 h-5 text-emerald-600" />
                Goods Received Notes (GRN / SRV) Inward Stock Ledger
              </h3>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                Bulk delivery intakes from prequalified suppliers with physical inspection and waybill verification
              </p>
            </div>
            <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 px-3 py-1 rounded-full border border-emerald-200 dark:border-emerald-800">
              {grnTransactions.length} GRN Receipts
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="min-w-full text-xs text-left">
              <thead className="bg-gray-50 dark:bg-slate-800/70 text-gray-600 dark:text-gray-300 font-semibold border-b border-gray-200 dark:border-slate-700 uppercase tracking-wider">
                <tr>
                  <th className="py-3 px-4">GRN Voucher No &amp; Date</th>
                  <th className="py-3 px-4">Material Consignment</th>
                  <th className="py-3 px-4 text-right">Quantity Ingested</th>
                  <th className="py-3 px-4">Delivery &amp; Supplier Remarks</th>
                  <th className="py-3 px-4">Receiver</th>
                  <th className="py-3 px-4 text-center">Quality Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                {grnTransactions.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-gray-500 dark:text-gray-400 italic">
                      No Goods Received Notes found. Click &ldquo;Receive Goods (GRN)&rdquo; to ingest new deliveries.
                    </td>
                  </tr>
                ) : (
                  grnTransactions.map((tx) => (
                    <tr
                      key={tx.id}
                      className="hover:bg-gray-50 dark:hover:bg-slate-800/50 transition"
                    >
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="font-mono font-bold text-emerald-600 dark:text-emerald-400 text-xs">
                          {tx.voucherNo}
                        </div>
                        <div className="text-[10px] text-gray-500 dark:text-gray-400 mt-0.5">
                          {formatDeterministicDate(tx.date)}
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="font-bold text-gray-900 dark:text-white">
                          {tx.material.name}
                        </div>
                        <div className="text-[10px] text-gray-500 dark:text-gray-400 font-mono">
                          {tx.material.code}
                        </div>
                      </td>

                      <td className="py-3.5 px-4 text-right whitespace-nowrap font-mono font-bold text-blue-600 dark:text-blue-400 text-sm">
                        +{tx.quantity} <span className="text-[10px] font-normal text-gray-500">{tx.material.uom}</span>
                      </td>

                      <td className="py-3.5 px-4 text-gray-700 dark:text-gray-300 text-xs max-w-sm truncate">
                        {tx.remarks || "Direct delivery receipt"}
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap text-gray-700 dark:text-gray-300">
                        {tx.issuedBy ? `${tx.issuedBy.firstName} ${tx.issuedBy.lastName}` : "Receiving Storekeeper"}
                      </td>

                      <td className="py-3.5 px-4 text-center">
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-400">
                          <Check className="w-3 h-3" /> QA Approved
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 4: STATUTORY WAREHOUSE STANDARDS & DUAL SIGN-OFF PROTOCOLS */}
      {activeTab === "standards" && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-gray-200 dark:border-slate-800 shadow-sm">
            <h3 className="text-base font-bold text-gray-900 dark:text-white mb-2 flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-blue-600" />
              Statutory Warehouse Governance, Consignment Invoicing &amp; SIV Dual Sign-Off Mandates
            </h3>
            <p className="text-xs text-gray-500 dark:text-gray-400 leading-relaxed mb-6">
              Standards governing material control, consignment delivery notes, Store Issue Vouchers, and loss prevention under the Ethiopian Commercial Code and Ministry of Revenues (MoREV) electronic invoicing regulations.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              <div className="p-5 rounded-2xl bg-gray-50 dark:bg-slate-800/60 border border-gray-200 dark:border-slate-700 space-y-2">
                <div className="font-bold text-sm text-gray-900 dark:text-white flex items-center gap-2">
                  <Warehouse className="w-4 h-4 text-blue-600" />
                  Dual-Signoff Issuance
                </div>
                <p className="text-xs text-gray-600 dark:text-gray-300 leading-relaxed">
                  Per Standard Quality SOP SOP-MM-SIV-004, no material may leave Central Depot or site stores without dual physical sign-offs: the Issuing Storekeeper and the Authorized Site Receiving Foreman.
                </p>
              </div>

              <div className="p-5 rounded-2xl bg-gray-50 dark:bg-slate-800/60 border border-gray-200 dark:border-slate-700 space-y-2">
                <div className="font-bold text-sm text-gray-900 dark:text-white flex items-center gap-2">
                  <Truck className="w-4 h-4 text-orange-600" />
                  Waybill &amp; GRN Verification
                </div>
                <p className="text-xs text-gray-600 dark:text-gray-300 leading-relaxed">
                  Bulk deliveries (cement, rebar, bitumen) must be accompanied by an authentic manufacturer waybill. Weighbridge tickets and mill test certificates must be cross-referenced prior to signing the GRN.
                </p>
              </div>

              <div className="p-5 rounded-2xl bg-gray-50 dark:bg-slate-800/60 border border-gray-200 dark:border-slate-700 space-y-2">
                <div className="font-bold text-sm text-gray-900 dark:text-white flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  Audit Trail Immutable Logging
                </div>
                <p className="text-xs text-gray-600 dark:text-gray-300 leading-relaxed">
                  Every inventory transaction creates an immutable record in `prisma.auditLog` recording user identity, timestamp, quantity delta, and voucher numbers to prevent inventory discrepancy.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

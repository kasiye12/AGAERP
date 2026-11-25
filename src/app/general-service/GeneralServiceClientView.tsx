"use client";

import { useState, useMemo } from "react";
import {
  Wrench,
  Zap,
  Droplet,
  Wifi,
  Phone,
  Calendar,
  CheckCircle,
  Clock,
  Building,
  Users,
  Shield,
  AlertTriangle,
  Flame,
  FileCheck,
  Activity,
  Layers,
  Search,
  Filter,
  CreditCard,
  Plus,
  ExternalLink,
  ChevronRight,
  Sparkles,
  FileSpreadsheet,
  Printer,
  Grid,
  List,
  Check,
  Truck,
  HeartPulse,
  Scale,
  MapPin,
  Laptop,
  Headphones,
} from "lucide-react";
import Link from "next/link";
import {
  LogUtilityBillModal,
  PayBillButton,
  RegisterStaffModal,
  AssignShiftModal,
  CompleteShiftButton,
  NewFacilityRequestModal,
  UpdateTicketStatusButton,
} from "./facilities/FacilitiesModals";
import { formatDeterministicDate, formatDeterministicTime } from "@/lib/dateUtils";

export interface FacilityRequest {
  id: string;
  title: string;
  description: string;
  category: string;
  status: string;
  createdAt: string;
  requestor: {
    id: string;
    firstName: string;
    lastName: string;
  };
}

export interface UtilityBill {
  id: string;
  utilityType: string;
  billingPeriod: string;
  amount: number;
  dueDate: string;
  isPaid: boolean;
  createdAt: string;
}

export interface ServiceStaff {
  id: string;
  staffCode: string;
  firstName: string;
  lastName: string;
  role: string;
  employmentType: string;
  agencyName: string | null;
  status: string;
}

export interface ShiftAssignment {
  id: string;
  location: string;
  shiftType: string;
  startTime: string;
  endTime: string;
  status: string;
  staff: ServiceStaff;
}

export interface GeneralServiceClientProps {
  requests: FacilityRequest[];
  bills: UtilityBill[];
  shifts: ShiftAssignment[];
  staff: ServiceStaff[];
  users: Array<{ id: string; firstName: string; lastName: string }>;
  medicalClaimsCount: number;
  totalApprovedMedical: number;
  healthFacilitiesCount: number;
}

export function GeneralServiceClientView({
  requests,
  bills,
  shifts,
  staff,
  users,
  medicalClaimsCount,
  totalApprovedMedical,
  healthFacilitiesCount,
}: GeneralServiceClientProps) {
  const [activeTab, setActiveTab] = useState<
    "requests" | "utilities" | "security" | "tariffs"
  >("requests");
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [categoryFilter, setCategoryFilter] = useState("ALL");
  const [viewMode, setViewMode] = useState<"table" | "cards">("table");

  // Executive KPI Calculations
  const openRequests = requests.filter((r) => r.status !== "RESOLVED").length;
  const unpaidBills = bills.filter((b) => !b.isPaid);
  const totalUnpaidAmount = unpaidBills.reduce(
    (sum, b) => sum + Number(b.amount || 0),
    0
  );
  const totalPaidAmount = bills
    .filter((b) => b.isPaid)
    .reduce((sum, b) => sum + Number(b.amount || 0), 0);
  const activeStaffCount = staff.filter((s) => s.status === "ACTIVE").length;
  const scheduledShiftsCount = shifts.filter(
    (s) => s.status === "SCHEDULED"
  ).length;

  const utilityIcon = (type: string) => {
    switch (type) {
      case "ELECTRICITY":
        return <Zap className="w-4 h-4 text-amber-500" />;
      case "WATER":
        return <Droplet className="w-4 h-4 text-blue-500" />;
      case "INTERNET":
        return <Wifi className="w-4 h-4 text-indigo-500" />;
      case "TELEPHONE":
        return <Phone className="w-4 h-4 text-emerald-500" />;
      default:
        return <Flame className="w-4 h-4 text-rose-500" />;
    }
  };

  // Categories extracted from requests
  const requestCategories = useMemo(() => {
    const set = new Set<string>();
    requests.forEach((r) => {
      if (r.category) set.add(r.category);
    });
    return ["ALL", ...Array.from(set)];
  }, [requests]);

  // Filtered requests
  const filteredRequests = useMemo(() => {
    return requests.filter((r) => {
      if (statusFilter !== "ALL" && r.status !== statusFilter) {
        return false;
      }
      if (categoryFilter !== "ALL" && r.category !== categoryFilter) {
        return false;
      }
      if (searchTerm.trim()) {
        const q = searchTerm.toLowerCase();
        const titleMatch = r.title.toLowerCase().includes(q);
        const descMatch = r.description.toLowerCase().includes(q);
        const catMatch = r.category.toLowerCase().includes(q);
        const reqMatch = `${r.requestor.firstName} ${r.requestor.lastName}`
          .toLowerCase()
          .includes(q);
        if (!titleMatch && !descMatch && !catMatch && !reqMatch) {
          return false;
        }
      }
      return true;
    });
  }, [requests, statusFilter, categoryFilter, searchTerm]);

  // Filtered bills
  const filteredBills = useMemo(() => {
    return bills.filter((b) => {
      if (searchTerm.trim()) {
        const q = searchTerm.toLowerCase();
        const typeMatch = b.utilityType.toLowerCase().includes(q);
        const periodMatch = b.billingPeriod.toLowerCase().includes(q);
        if (!typeMatch && !periodMatch) return false;
      }
      return true;
    });
  }, [bills, searchTerm]);

  // Filtered shifts
  const filteredShifts = useMemo(() => {
    return shifts.filter((s) => {
      if (searchTerm.trim()) {
        const q = searchTerm.toLowerCase();
        const nameMatch = `${s.staff.firstName} ${s.staff.lastName}`
          .toLowerCase()
          .includes(q);
        const locMatch = s.location.toLowerCase().includes(q);
        const roleMatch = s.staff.role.toLowerCase().includes(q);
        const agencyMatch = s.staff.agencyName?.toLowerCase().includes(q);
        if (!nameMatch && !locMatch && !roleMatch && !agencyMatch) {
          return false;
        }
      }
      return true;
    });
  }, [shifts, searchTerm]);

  // CSV Export
  const handleExportCSV = () => {
    const headers = [
      "Record Type",
      "Reference / Description",
      "Category / Role",
      "Amount / Hours",
      "Date / Period",
      "Status",
    ];

    const rows: string[][] = [];

    // Facility tickets
    requests.forEach((r) => {
      rows.push([
        `"FACILITY_TICKET"`,
        `"${r.title.replace(/"/g, '""')}"`,
        `"${r.category}"`,
        `"N/A"`,
        `"${formatDeterministicDate(r.createdAt)}"`,
        `"${r.status}"`,
      ]);
    });

    // Utility bills
    bills.forEach((b) => {
      rows.push([
        `"UTILITY_BILL"`,
        `"${b.utilityType} (${b.billingPeriod})"`,
        `"Municipal Utility"`,
        `"${b.amount.toFixed(2)} ETB"`,
        `"${formatDeterministicDate(b.dueDate)}"`,
        `"${b.isPaid ? "PAID" : "UNPAID"}"`,
      ]);
    });

    // Shifts
    shifts.forEach((s) => {
      rows.push([
        `"SECURITY_SHIFT"`,
        `"${s.staff.firstName} ${s.staff.lastName} @ ${s.location}"`,
        `"${s.staff.role}"`,
        `"${s.shiftType}"`,
        `"${formatDeterministicDate(s.startTime)}"`,
        `"${s.status}"`,
      ]);
    });

    const csvContent =
      "data:text/csv;charset=utf-8," +
      [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, "");
    link.setAttribute("download", `AGA_GENERAL_SERVICES_${dateStr}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-6 text-left">
      {/* Sub-navigation Quick Links Bar */}
      <div className="bg-slate-50 dark:bg-slate-850 p-3 rounded-xl border border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-bold text-slate-500 uppercase tracking-wider text-[10px]">
            Operations Quick Links:
          </span>
          <Link
            href="/general-service/facilities"
            className="px-2.5 py-1 rounded-md bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-semibold text-slate-700 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400 transition"
          >
            Facilities Management &rarr;
          </Link>
          <Link
            href="/general-service/health"
            className="px-2.5 py-1 rounded-md bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-semibold text-emerald-700 dark:text-emerald-400 hover:text-emerald-800 dark:hover:text-emerald-300 transition flex items-center gap-1"
          >
            <HeartPulse className="w-3.5 h-3.5" /> Site Clinic & First Aid &rarr;
          </Link>
          <Link
            href="/fleet/dispatch"
            className="px-2.5 py-1 rounded-md bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-semibold text-slate-700 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400 transition flex items-center gap-1"
          >
            <Truck className="w-3.5 h-3.5" /> Fleet Dispatch &rarr;
          </Link>
          <Link
            href="/fixed-assets"
            className="px-2.5 py-1 rounded-md bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-semibold text-slate-700 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400 transition"
          >
            Fixed Asset Registers &rarr;
          </Link>
        </div>

        {/* Global Print & Export */}
        <div className="flex items-center gap-2">
          <button
            onClick={handleExportCSV}
            className="inline-flex items-center gap-1 px-3 py-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-750 font-semibold transition shadow-2xs cursor-pointer"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            <span>Export CSV</span>
          </button>
          <button
            onClick={handlePrint}
            className="inline-flex items-center gap-1 px-3 py-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-750 font-semibold transition shadow-2xs cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
            <span>Print Report</span>
          </button>
        </div>
      </div>

      {/* 4 Executive Quick Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* KPI 1: Facilities */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Facility Work Orders
            </span>
            <div className="w-8 h-8 rounded-lg bg-blue-50 dark:bg-blue-950/50 flex items-center justify-center text-blue-600 dark:text-blue-400">
              <Wrench className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-slate-900 dark:text-white">
              {openRequests}
            </span>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Active / {requests.length} Total
            </span>
          </div>
          <p className="mt-1 text-xs text-blue-600 dark:text-blue-400 font-medium">
            Building, Civil & Camp Facilities Work Orders
          </p>
        </div>

        {/* KPI 2: Utilities */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Unpaid Public Utilities
            </span>
            <div className="w-8 h-8 rounded-lg bg-amber-50 dark:bg-amber-950/50 flex items-center justify-center text-amber-600 dark:text-amber-400">
              <Zap className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-bold font-mono text-slate-900 dark:text-white">
              {totalUnpaidAmount.toLocaleString(undefined, {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}{" "}
              <span className="text-xs font-normal text-slate-500">ETB</span>
            </span>
          </div>
          <p className="mt-1 text-xs text-amber-600 dark:text-amber-400 font-medium">
            {unpaidBills.length} Invoices Pending Settlement
          </p>
        </div>

        {/* KPI 3: Security & Janitorial */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Security & Janitorial Staff
            </span>
            <div className="w-8 h-8 rounded-lg bg-indigo-50 dark:bg-indigo-950/50 flex items-center justify-center text-indigo-600 dark:text-indigo-400">
              <Shield className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-slate-900 dark:text-white">
              {activeStaffCount}
            </span>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Active Guards & Technicians
            </span>
          </div>
          <p className="mt-1 text-xs text-indigo-600 dark:text-indigo-400 font-medium">
            {scheduledShiftsCount} Shifts Scheduled This Week
          </p>
        </div>

        {/* KPI 4: First Aid & Medical */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Workplace Medical Subsidies
            </span>
            <div className="w-8 h-8 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
              <Activity className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-bold font-mono text-emerald-600 dark:text-emerald-400">
              {totalApprovedMedical.toLocaleString(undefined, {
                maximumFractionDigits: 0,
              })}{" "}
              <span className="text-xs font-normal text-slate-500">ETB</span>
            </span>
          </div>
          <p className="mt-1 text-xs text-emerald-600 dark:text-emerald-400 font-medium">
            {medicalClaimsCount} Claims • {healthFacilitiesCount} Active Clinics
          </p>
        </div>
      </div>

      {/* Smart Professional Routing Handoff to ICT Helpdesk */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 bg-gradient-to-r from-blue-50 to-indigo-50/50 dark:from-slate-900 dark:to-blue-950/20 border border-blue-200 dark:border-blue-900/60 rounded-xl text-xs shadow-xs">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-blue-600 text-white shadow-xs shrink-0">
            <Headphones className="w-4 h-4" />
          </div>
          <div>
            <div className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <span>Looking for Computer, Network, Printer, or Software Help?</span>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-300">
                ICT Module 34
              </span>
            </div>
            <p className="text-slate-600 dark:text-slate-400 mt-0.5">
              General Services manages physical buildings, utilities, janitorial, and camp security. For computer hardware, AutoCAD crashes, WiFi/LAN, and printer support, please log directly in the ICT Helpdesk.
            </p>
          </div>
        </div>
        <Link
          href="/ict"
          className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-bold text-xs transition-colors shrink-0 shadow-xs cursor-pointer"
        >
          <span>Open ICT Helpdesk</span>
          <ChevronRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      {/* Action Control Bar */}
      <div className="bg-white dark:bg-slate-900 p-4 rounded-xl shadow-xs border border-slate-200 dark:border-slate-800 flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 w-full md:w-auto flex-1">
          {/* Search Box */}
          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search tickets, utilities, staff..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {/* Status Filter for tickets */}
          {activeTab === "requests" && (
            <div className="flex items-center gap-1.5">
              <span className="text-xs text-slate-500 font-medium">Status:</span>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-2.5 py-1 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500"
              >
                <option value="ALL">All Status</option>
                <option value="OPEN">Open</option>
                <option value="IN_PROGRESS">In Progress</option>
                <option value="RESOLVED">Resolved</option>
              </select>
            </div>
          )}

          {/* View Mode Toggle */}
          <div className="flex items-center rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 p-0.5 ml-auto sm:ml-0">
            <button
              onClick={() => setViewMode("table")}
              className={`p-1 rounded-md transition-colors ${
                viewMode === "table"
                  ? "bg-white dark:bg-slate-700 text-blue-600 dark:text-blue-400 shadow-2xs"
                  : "text-slate-500 hover:text-slate-700 dark:text-slate-400"
              }`}
              title="Table View"
            >
              <List className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => setViewMode("cards")}
              className={`p-1 rounded-md transition-colors ${
                viewMode === "cards"
                  ? "bg-white dark:bg-slate-700 text-blue-600 dark:text-blue-400 shadow-2xs"
                  : "text-slate-500 hover:text-slate-700 dark:text-slate-400"
              }`}
              title="Cards View"
            >
              <Grid className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Modal Action Buttons */}
        <div className="flex flex-wrap items-center gap-2 w-full md:w-auto justify-end">
          <LogUtilityBillModal />
          <NewFacilityRequestModal users={users} />
          <RegisterStaffModal />
          <AssignShiftModal
            staffList={staff.map((s) => ({
              id: s.id,
              staffCode: s.staffCode,
              firstName: s.firstName,
              lastName: s.lastName,
              role: s.role,
            }))}
          />
        </div>
      </div>

      {/* Tab Switcher */}
      <div className="flex flex-wrap border-b border-slate-200 dark:border-slate-800 gap-6 text-sm">
        <button
          onClick={() => setActiveTab("requests")}
          className={`pb-3 font-semibold transition-colors flex items-center gap-2 cursor-pointer ${
            activeTab === "requests"
              ? "border-b-2 border-blue-600 text-blue-600 dark:text-blue-400"
              : "text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
          }`}
        >
          <Wrench className="w-4 h-4" />
          Facility Maintenance Tickets
          <span className="px-2 py-0.5 rounded-full text-xs bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
            {filteredRequests.length}
          </span>
        </button>

        <button
          onClick={() => setActiveTab("utilities")}
          className={`pb-3 font-semibold transition-colors flex items-center gap-2 cursor-pointer ${
            activeTab === "utilities"
              ? "border-b-2 border-blue-600 text-blue-600 dark:text-blue-400"
              : "text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
          }`}
        >
          <Zap className="w-4 h-4" />
          Public Utilities Billing (EEU, AAWSA)
          <span className="px-2 py-0.5 rounded-full text-xs bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
            {bills.length}
          </span>
        </button>

        <button
          onClick={() => setActiveTab("security")}
          className={`pb-3 font-semibold transition-colors flex items-center gap-2 cursor-pointer ${
            activeTab === "security"
              ? "border-b-2 border-blue-600 text-blue-600 dark:text-blue-400"
              : "text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
          }`}
        >
          <Shield className="w-4 h-4" />
          Compound Security & Janitorial Rosters
          <span className="px-2 py-0.5 rounded-full text-xs bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
            {shifts.length}
          </span>
        </button>

        <button
          onClick={() => setActiveTab("tariffs")}
          className={`pb-3 font-semibold transition-colors flex items-center gap-2 cursor-pointer ${
            activeTab === "tariffs"
              ? "border-b-2 border-blue-600 text-blue-600 dark:text-blue-400"
              : "text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
          }`}
        >
          <FileCheck className="w-4 h-4" />
          Statutory Utility & Safety Matrix
        </button>
      </div>

      {/* TAB 1: FACILITY WORK ORDERS */}
      {activeTab === "requests" && (
        <div>
          {viewMode === "table" ? (
            <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-xs">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 font-semibold uppercase tracking-wider">
                  <tr>
                    <th className="py-3 px-4">Ticket Description</th>
                    <th className="py-3 px-4">Category</th>
                    <th className="py-3 px-4">Requester</th>
                    <th className="py-3 px-4">Date Logged</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filteredRequests.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-slate-400">
                        No facility maintenance tickets found matching criteria.
                      </td>
                    </tr>
                  ) : (
                    filteredRequests.map((req) => (
                      <tr
                        key={req.id}
                        className="hover:bg-slate-50/50 dark:hover:bg-slate-800/40 transition-colors"
                      >
                        <td className="py-3 px-4">
                          <div className="font-bold text-slate-900 dark:text-white">
                            {req.title}
                          </div>
                          <div className="text-slate-500 dark:text-slate-400 text-[11px] line-clamp-1 mt-0.5">
                            {req.description}
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                            {req.category.replace("_", " ")}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-slate-700 dark:text-slate-300 font-medium">
                          {req.requestor.firstName} {req.requestor.lastName}
                        </td>
                        <td className="py-3 px-4 text-slate-500 dark:text-slate-400 font-mono">
                          {formatDeterministicDate(req.createdAt)}
                        </td>
                        <td className="py-3 px-4">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              req.status === "RESOLVED"
                                ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
                                : req.status === "IN_PROGRESS"
                                ? "bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300"
                                : "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300"
                            }`}
                          >
                            {req.status}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right">
                          <UpdateTicketStatusButton
                            requestId={req.id}
                            currentStatus={req.status}
                          />
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredRequests.map((req) => (
                <div
                  key={req.id}
                  className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 shadow-xs flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                        {req.category.replace("_", " ")}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          req.status === "RESOLVED"
                            ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
                            : req.status === "IN_PROGRESS"
                            ? "bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300"
                            : "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300"
                        }`}
                      >
                        {req.status}
                      </span>
                    </div>

                    <h4 className="font-bold text-slate-900 dark:text-white text-sm mt-2 leading-snug">
                      {req.title}
                    </h4>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 line-clamp-2">
                      {req.description}
                    </p>

                    <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-400">
                      <span>
                        Req: {req.requestor.firstName} {req.requestor.lastName}
                      </span>
                      <span>{formatDeterministicDate(req.createdAt)}</span>
                    </div>
                  </div>

                  <div className="mt-4 pt-2 flex justify-end">
                    <UpdateTicketStatusButton
                      requestId={req.id}
                      currentStatus={req.status}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: PUBLIC UTILITIES */}
      {activeTab === "utilities" && (
        <div className="space-y-4">
          {/* Summary Balance Alert */}
          {totalUnpaidAmount > 0 && (
            <div className="p-4 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 rounded-xl flex items-center justify-between gap-4 text-xs">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-amber-100 dark:bg-amber-900/60 text-amber-700 dark:text-amber-300">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="font-bold text-amber-900 dark:text-amber-200 text-sm">
                    Pending Public Utility Settlement Notice
                  </h4>
                  <p className="text-amber-700 dark:text-amber-300 mt-0.5">
                    Total unpaid municipal utility obligations:{" "}
                    <strong>
                      {totalUnpaidAmount.toLocaleString(undefined, {
                        minimumFractionDigits: 2,
                      })}{" "}
                      ETB
                    </strong>{" "}
                    across {unpaidBills.length} invoices. Settle before due date to avoid service disconnection penalties.
                  </p>
                </div>
              </div>
            </div>
          )}

          <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-xs">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 font-semibold uppercase tracking-wider">
                <tr>
                  <th className="py-3 px-4">Utility Type & Agency</th>
                  <th className="py-3 px-4">Billing Period</th>
                  <th className="py-3 px-4">Due Date</th>
                  <th className="py-3 px-4 text-right">Invoiced Amount</th>
                  <th className="py-3 px-4 text-center">Settlement Status</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredBills.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-slate-400">
                      No utility invoices logged.
                    </td>
                  </tr>
                ) : (
                  filteredBills.map((bill) => (
                    <tr
                      key={bill.id}
                      className="hover:bg-slate-50/50 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <td className="py-3 px-4 font-bold text-slate-900 dark:text-white flex items-center gap-2">
                        {utilityIcon(bill.utilityType)}
                        <div>
                          <span>{bill.utilityType}</span>
                          <span className="text-[10px] text-slate-400 font-normal block">
                            {bill.utilityType === "ELECTRICITY"
                              ? "Ethiopian Electric Utility (EEU)"
                              : bill.utilityType === "WATER"
                              ? "Addis Ababa Water & Sewerage (AAWSA)"
                              : bill.utilityType === "INTERNET" || bill.utilityType === "TELEPHONE"
                              ? "Ethio Telecom"
                              : "Corporate Service"}
                          </span>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-slate-700 dark:text-slate-300 font-medium">
                        {bill.billingPeriod}
                      </td>
                      <td className="py-3 px-4 text-slate-500 dark:text-slate-400 font-mono">
                        {formatDeterministicDate(bill.dueDate)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-bold text-slate-900 dark:text-white">
                        {bill.amount.toLocaleString(undefined, {
                          minimumFractionDigits: 2,
                        })}{" "}
                        ETB
                      </td>
                      <td className="py-3 px-4 text-center">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            bill.isPaid
                              ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
                              : "bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300"
                          }`}
                        >
                          {bill.isPaid ? "PAID" : "UNPAID"}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        {!bill.isPaid ? (
                          <PayBillButton
                            billId={bill.id}
                            amount={Number(bill.amount)}
                          />
                        ) : (
                          <span className="text-emerald-600 dark:text-emerald-400 font-medium flex items-center justify-end gap-1 text-[11px]">
                            <CheckCircle className="w-3.5 h-3.5" /> Settled
                          </span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: COMPOUND SECURITY & JANITORIAL */}
      {activeTab === "security" && (
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-xs">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 font-semibold uppercase tracking-wider">
              <tr>
                <th className="py-3 px-4">Staff Personnel</th>
                <th className="py-3 px-4">Role & Agency</th>
                <th className="py-3 px-4">Deployment Post</th>
                <th className="py-3 px-4">Shift Type</th>
                <th className="py-3 px-4">Duty Hours</th>
                <th className="py-3 px-4">Shift Status</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredShifts.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-400">
                    No staff shifts currently scheduled.
                  </td>
                </tr>
              ) : (
                filteredShifts.map((shift) => (
                  <tr
                    key={shift.id}
                    className="hover:bg-slate-50/50 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <td className="py-3 px-4">
                      <div className="font-bold text-slate-900 dark:text-white">
                        {shift.staff.firstName} {shift.staff.lastName}
                      </div>
                      <div className="text-[10px] font-mono text-slate-400">
                        {shift.staff.staffCode}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-slate-600 dark:text-slate-300">
                      <span className="font-semibold block">
                        {shift.staff.role.replace("_", " ")}
                      </span>
                      {shift.staff.agencyName && (
                        <span className="text-[10px] text-slate-400 block">
                          Agency: {shift.staff.agencyName}
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 font-medium text-blue-600 dark:text-blue-400">
                      <div className="flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-slate-400" />
                        <span>{shift.location}</span>
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                        {shift.shiftType}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-slate-500 dark:text-slate-400 font-mono">
                      {formatDeterministicTime(shift.startTime)} - {formatDeterministicTime(shift.endTime)}
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          shift.status === "COMPLETED"
                            ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
                            : "bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300"
                        }`}
                      >
                        {shift.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      {shift.status === "SCHEDULED" ? (
                        <CompleteShiftButton
                          shiftId={shift.id}
                          currentStatus={shift.status}
                        />
                      ) : (
                        <span className="text-slate-400 text-xs">Finished</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* TAB 4: STATUTORY UTILITY & SAFETY MATRIX */}
      {activeTab === "tariffs" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white dark:bg-slate-900 p-6 rounded-xl border border-slate-200 dark:border-slate-800 space-y-4 shadow-xs">
            <div className="flex items-center gap-3 text-amber-600 dark:text-amber-400">
              <Zap className="w-6 h-6" />
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Ethiopian Electric Utility (EEU) Commercial Tariffs
              </h3>
            </div>
            <div className="space-y-3 text-xs text-slate-600 dark:text-slate-300">
              <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-lg border border-slate-100 dark:border-slate-800">
                <h4 className="font-bold text-slate-900 dark:text-white mb-1">
                  General Commercial Low Voltage (LV)
                </h4>
                <p className="leading-relaxed">
                  Energy charge: <strong>2.89 ETB/kWh</strong> + Monthly Service Charge: <strong>112.50 ETB</strong>. Standard tariff applied to Corporate HQ and administrative site offices.
                </p>
              </div>
              <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-lg border border-slate-100 dark:border-slate-800">
                <h4 className="font-bold text-slate-900 dark:text-white mb-1">
                  Industrial High Voltage (15kV / 33kV)
                </h4>
                <p className="leading-relaxed">
                  Kality Central Workshop & Crushing Plant: <strong>2.15 ETB/kWh</strong> + Demand Charge of <strong>185 ETB/kVA/month</strong>. Backup diesel generation logged for load-shedding reconciliation.
                </p>
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 p-6 rounded-xl border border-slate-200 dark:border-slate-800 space-y-4 shadow-xs">
            <div className="flex items-center gap-3 text-blue-600 dark:text-blue-400">
              <Droplet className="w-6 h-6" />
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                AAWSA & Occupational Safety Standards
              </h3>
            </div>
            <div className="space-y-3 text-xs text-slate-600 dark:text-slate-300">
              <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-lg border border-slate-100 dark:border-slate-800">
                <h4 className="font-bold text-slate-900 dark:text-white mb-1">
                  Addis Ababa Water & Sewerage Commercial Rates
                </h4>
                <p className="leading-relaxed">
                  Tiered tariff from <strong>38.00 ETB to 68.00 ETB per m³</strong> with statutory 100% sewerage surcharge. Bulk construction site water sourced from permitted boreholes with quarterly water quality tests.
                </p>
              </div>
              <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-lg border border-slate-100 dark:border-slate-800">
                <h4 className="font-bold text-slate-900 dark:text-white mb-1">
                  Labour Proclamation No. 1156/2019 Part Seven (OHS)
                </h4>
                <p className="leading-relaxed">
                  Security sentry stations must feature weatherproof enclosures, potable drinking water, first-aid kits, and immediate radio communication to project emergency response teams.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

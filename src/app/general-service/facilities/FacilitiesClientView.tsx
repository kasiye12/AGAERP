"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import {
  Wrench,
  Shield,
  Zap,
  Droplet,
  Wifi,
  Phone,
  Calendar,
  CheckCircle,
  Clock,
  Building,
  Users,
  AlertTriangle,
  Flame,
  Trash2,
  FileCheck,
  Activity,
  Search,
  Filter,
  Download,
  Printer,
  ChevronDown,
  LayoutGrid,
  Table as TableIcon,
  Check,
  CheckCircle2,
  Layers,
  ArrowRight,
  ShieldCheck,
  Building2,
  DollarSign,
  UserCheck,
  XCircle,
  HelpCircle,
} from "lucide-react";
import {
  LogUtilityBillModal,
  PayBillButton,
  ViewUtilityBillModal,
  EditUtilityBillModal,
  DeleteUtilityBillButton,
  RegisterStaffModal,
  DeleteStaffButton,
  AssignShiftModal,
  CompleteShiftButton,
  DeleteShiftButton,
  NewFacilityRequestModal,
  UpdateTicketStatusButton,
  ViewFacilityRequestModal,
  EditFacilityRequestModal,
  DeleteFacilityRequestButton,
} from "./FacilitiesModals";
import { formatDeterministicDate, formatDeterministicTime } from "@/lib/dateUtils";

export interface SerializedFacilityRequest {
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
  } | null;
}

export interface SerializedUtilityBill {
  id: string;
  utilityType: string;
  billingPeriod: string;
  amount: number;
  dueDate: string;
  isPaid: boolean;
  createdAt: string;
}

export interface SerializedServiceStaff {
  id: string;
  staffCode: string;
  firstName: string;
  lastName: string;
  role: string;
  employmentType: string;
  agencyName: string | null;
  status: string;
  shiftsCount: number;
}

export interface SerializedShiftAssignment {
  id: string;
  staffId: string;
  staffName: string;
  staffCode: string;
  staffRole: string;
  location: string;
  shiftType: string;
  startTime: string;
  endTime: string;
  status: string;
}

export interface UserOption {
  id: string;
  firstName: string;
  lastName: string;
}

interface FacilitiesClientViewProps {
  facilityRequests: SerializedFacilityRequest[];
  utilityBills: SerializedUtilityBill[];
  shifts: SerializedShiftAssignment[];
  staffList: SerializedServiceStaff[];
  users: UserOption[];
}

export function FacilitiesClientView({
  facilityRequests,
  utilityBills,
  shifts,
  staffList,
  users,
}: FacilitiesClientViewProps) {
  // Navigation tabs
  const [activeTab, setActiveTab] = useState<
    "tickets" | "utilities" | "staff" | "shifts"
  >("tickets");

  // View mode
  const [viewMode, setViewMode] = useState<"table" | "cards">("table");

  // Search & Filter state
  const [searchTerm, setSearchTerm] = useState("");
  const [ticketCategoryFilter, setTicketCategoryFilter] = useState("ALL");
  const [ticketStatusFilter, setTicketStatusFilter] = useState("ALL");
  const [utilityTypeFilter, setUtilityTypeFilter] = useState("ALL");
  const [utilityPaidFilter, setUtilityPaidFilter] = useState("ALL");
  const [staffRoleFilter, setStaffRoleFilter] = useState("ALL");
  const [shiftStatusFilter, setShiftStatusFilter] = useState("ALL");

  // Staff options for modal
  const staffOptionsForAssign = useMemo(
    () =>
      staffList.map((s) => ({
        id: s.id,
        staffCode: s.staffCode,
        firstName: s.firstName,
        lastName: s.lastName,
        role: s.role,
      })),
    [staffList]
  );

  // Aggregate Metrics
  const metrics = useMemo(() => {
    const totalStaff = staffList.length;
    const inHouseStaff = staffList.filter(
      (s) => s.employmentType === "IN_HOUSE"
    ).length;
    const outsourcedStaff = staffList.filter(
      (s) => s.employmentType === "OUTSOURCED"
    ).length;

    const totalShifts = shifts.length;
    const scheduledShifts = shifts.filter(
      (s) => s.status === "SCHEDULED"
    ).length;
    const completedShifts = shifts.filter(
      (s) => s.status === "COMPLETED"
    ).length;

    const totalBillsAmount = utilityBills.reduce(
      (acc, b) => acc + b.amount,
      0
    );
    const paidBillsAmount = utilityBills
      .filter((b) => b.isPaid)
      .reduce((acc, b) => acc + b.amount, 0);
    const unpaidBillsAmount = totalBillsAmount - paidBillsAmount;
    const unpaidBillsCount = utilityBills.filter((b) => !b.isPaid).length;

    const totalRequests = facilityRequests.length;
    const openRequests = facilityRequests.filter(
      (r) => r.status === "OPEN"
    ).length;
    const inProgressRequests = facilityRequests.filter(
      (r) => r.status === "IN_PROGRESS"
    ).length;
    const resolvedRequests = facilityRequests.filter(
      (r) => r.status === "RESOLVED"
    ).length;

    return {
      totalStaff,
      inHouseStaff,
      outsourcedStaff,
      totalShifts,
      scheduledShifts,
      completedShifts,
      totalBillsAmount,
      paidBillsAmount,
      unpaidBillsAmount,
      unpaidBillsCount,
      totalRequests,
      openRequests,
      inProgressRequests,
      resolvedRequests,
    };
  }, [staffList, shifts, utilityBills, facilityRequests]);

  // Filtered Tickets
  const filteredTickets = useMemo(() => {
    return facilityRequests.filter((r) => {
      if (
        ticketCategoryFilter !== "ALL" &&
        r.category !== ticketCategoryFilter
      )
        return false;
      if (ticketStatusFilter !== "ALL" && r.status !== ticketStatusFilter)
        return false;
      if (searchTerm) {
        const q = searchTerm.toLowerCase();
        const inTitle = r.title.toLowerCase().includes(q);
        const inDesc = r.description.toLowerCase().includes(q);
        const inCat = r.category.toLowerCase().includes(q);
        const inReq = r.requestor
          ? `${r.requestor.firstName} ${r.requestor.lastName}`
              .toLowerCase()
              .includes(q)
          : false;
        return inTitle || inDesc || inCat || inReq;
      }
      return true;
    });
  }, [facilityRequests, ticketCategoryFilter, ticketStatusFilter, searchTerm]);

  // Filtered Utility Bills
  const filteredBills = useMemo(() => {
    return utilityBills.filter((b) => {
      if (utilityTypeFilter !== "ALL" && b.utilityType !== utilityTypeFilter)
        return false;
      if (utilityPaidFilter === "PAID" && !b.isPaid) return false;
      if (utilityPaidFilter === "UNPAID" && b.isPaid) return false;
      if (searchTerm) {
        const q = searchTerm.toLowerCase();
        const inType = b.utilityType.toLowerCase().includes(q);
        const inPeriod = b.billingPeriod.toLowerCase().includes(q);
        return inType || inPeriod;
      }
      return true;
    });
  }, [utilityBills, utilityTypeFilter, utilityPaidFilter, searchTerm]);

  // Filtered Staff
  const filteredStaff = useMemo(() => {
    return staffList.filter((s) => {
      if (staffRoleFilter !== "ALL" && s.role !== staffRoleFilter) return false;
      if (searchTerm) {
        const q = searchTerm.toLowerCase();
        const inCode = s.staffCode.toLowerCase().includes(q);
        const inName = `${s.firstName} ${s.lastName}`.toLowerCase().includes(q);
        const inAgency = s.agencyName ? s.agencyName.toLowerCase().includes(q) : false;
        return inCode || inName || inAgency;
      }
      return true;
    });
  }, [staffList, staffRoleFilter, searchTerm]);

  // Filtered Shifts
  const filteredShifts = useMemo(() => {
    return shifts.filter((s) => {
      if (shiftStatusFilter !== "ALL" && s.status !== shiftStatusFilter)
        return false;
      if (searchTerm) {
        const q = searchTerm.toLowerCase();
        const inName = s.staffName.toLowerCase().includes(q);
        const inLoc = s.location.toLowerCase().includes(q);
        const inType = s.shiftType.toLowerCase().includes(q);
        return inName || inLoc || inType;
      }
      return true;
    });
  }, [shifts, shiftStatusFilter, searchTerm]);

  // Helper icons for utility types
  const getUtilityIcon = (type: string) => {
    switch (type) {
      case "ELECTRICITY":
        return <Zap className="w-4 h-4 text-amber-500" />;
      case "WATER":
        return <Droplet className="w-4 h-4 text-blue-500" />;
      case "INTERNET":
        return <Wifi className="w-4 h-4 text-purple-500" />;
      default:
        return <Phone className="w-4 h-4 text-emerald-500" />;
    }
  };

  // CSV Export
  const handleExportCSV = () => {
    const headers = [
      "Record Type",
      "ID / Code",
      "Title / Name",
      "Category / Role",
      "Status",
      "Amount (ETB)",
      "Date / Period",
      "Details / Location",
    ];

    const rows: string[][] = [];

    // Tickets
    facilityRequests.forEach((r) => {
      rows.push([
        "FacilityTicket",
        r.id.slice(0, 8),
        `"${r.title.replace(/"/g, '""')}"`,
        r.category,
        r.status,
        "",
        r.createdAt.split("T")[0],
        `"${r.description.replace(/"/g, '""')}"`,
      ]);
    });

    // Utility Bills
    utilityBills.forEach((b) => {
      rows.push([
        "UtilityBill",
        b.id.slice(0, 8),
        b.utilityType,
        "UTILITY",
        b.isPaid ? "PAID" : "UNPAID",
        String(b.amount),
        b.billingPeriod,
        `Due: ${b.dueDate.split("T")[0]}`,
      ]);
    });

    // Staff
    staffList.forEach((s) => {
      rows.push([
        "ServiceStaff",
        s.staffCode,
        `"${s.firstName} ${s.lastName}"`,
        s.role,
        s.status,
        "",
        s.employmentType,
        s.agencyName || "In-House",
      ]);
    });

    const csvContent =
      "data:text/csv;charset=utf-8," +
      [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    const dateStr = new Date().toISOString().split("T")[0].replace(/-/g, "");
    link.setAttribute(
      "download",
      `AGA_FACILITY_MANAGEMENT_${dateStr}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-8 pb-12">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-gray-900 dark:text-white tracking-tight flex items-center gap-3">
            <span className="p-2 rounded-xl bg-indigo-600 text-white shadow-md shadow-indigo-500/20">
              <Building2 className="w-6 h-6" />
            </span>
            Facility Management, Utility Billing & Service Operations (GS-FM)
          </h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Enterprise Operations • Corporate Headquarters, Regional Plant Yards & Security Operations
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/general-service/facilities/reports/of-001"
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800 rounded-lg hover:bg-indigo-100 dark:hover:bg-indigo-900/60 shadow-xs transition-colors"
            title="Form OF/AGA/GS/001 • Facility Support, Utilities & Shift Operations Dossier"
          >
            <FileCheck className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
            Official Dossier (OF-001)
          </Link>
          <button
            onClick={handleExportCSV}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-gray-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-gray-300 dark:border-slate-700 rounded-lg hover:bg-gray-50 dark:hover:bg-slate-700/60 shadow-xs transition-colors"
          >
            <Download className="w-3.5 h-3.5 text-gray-500" />
            Export Facilities CSV
          </button>
          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-gray-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-gray-300 dark:border-slate-700 rounded-lg hover:bg-gray-50 dark:hover:bg-slate-700/60 shadow-xs transition-colors"
          >
            <Printer className="w-3.5 h-3.5 text-gray-500" />
            Print Roster
          </button>
          <LogUtilityBillModal />
          <RegisterStaffModal />
          <AssignShiftModal staffList={staffOptionsForAssign} />
          <NewFacilityRequestModal users={users} />
        </div>
      </div>

      {/* 4 Executive KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* KPI 1: Facility Maintenance Work Orders */}
        <div className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
              Facility Work Orders
            </p>
            <h3 className="text-2xl font-black text-gray-900 dark:text-white mt-1">
              {metrics.totalRequests} Tickets
            </h3>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
              {metrics.openRequests} Open • {metrics.inProgressRequests} In-Progress • {metrics.resolvedRequests} Resolved
            </p>
          </div>
          <div className="p-3 bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 rounded-xl">
            <Wrench className="w-6 h-6" />
          </div>
        </div>

        {/* KPI 2: Utility Expenses */}
        <div className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-amber-600 dark:text-amber-400 uppercase tracking-wider">
              Corporate Utilities
            </p>
            <h3 className="text-2xl font-black text-amber-600 dark:text-amber-400 mt-1">
              {(metrics.totalBillsAmount / 1000).toFixed(1)}{" "}
              <span className="text-xs font-normal text-gray-500">k ETB</span>
            </h3>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1 font-mono">
              {metrics.unpaidBillsCount} unpaid ({metrics.unpaidBillsAmount.toLocaleString()} ETB pending)
            </p>
          </div>
          <div className="p-3 bg-amber-50 dark:bg-amber-950/50 text-amber-600 rounded-xl">
            <Zap className="w-6 h-6" />
          </div>
        </div>

        {/* KPI 3: Security & Support Staff */}
        <div className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider">
              Service & Security Roster
            </p>
            <h3 className="text-2xl font-black text-emerald-600 dark:text-emerald-400 mt-1">
              {metrics.totalStaff} Personnel
            </h3>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
              {metrics.inHouseStaff} In-House • {metrics.outsourcedStaff} Outsourced Agency
            </p>
          </div>
          <div className="p-3 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 rounded-xl">
            <Shield className="w-6 h-6" />
          </div>
        </div>

        {/* KPI 4: Shift Operations */}
        <div className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-blue-600 dark:text-blue-400 uppercase tracking-wider">
              Duty Shifts Scheduled
            </p>
            <h3 className="text-2xl font-black text-blue-600 dark:text-blue-400 mt-1">
              {metrics.totalShifts} Shifts
            </h3>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
              {metrics.scheduledShifts} Active • {metrics.completedShifts} Completed
            </p>
          </div>
          <div className="p-3 bg-blue-50 dark:bg-blue-950/50 text-blue-600 rounded-xl">
            <Calendar className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Tabs Navigation */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between border-b border-gray-200 dark:border-slate-800 gap-4 pb-2">
          <div className="flex items-center space-x-2 overflow-x-auto pb-1 sm:pb-0">
            <button
              onClick={() => setActiveTab("tickets")}
              className={`px-4 py-2.5 text-xs font-semibold rounded-xl transition-colors whitespace-nowrap flex items-center gap-2 ${
                activeTab === "tickets"
                  ? "bg-indigo-600 text-white shadow-sm"
                  : "text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-slate-800"
              }`}
            >
              <Wrench className="w-3.5 h-3.5" />
              Facility Maintenance ({facilityRequests.length})
            </button>
            <button
              onClick={() => setActiveTab("utilities")}
              className={`px-4 py-2.5 text-xs font-semibold rounded-xl transition-colors whitespace-nowrap flex items-center gap-2 ${
                activeTab === "utilities"
                  ? "bg-indigo-600 text-white shadow-sm"
                  : "text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-slate-800"
              }`}
            >
              <Zap className="w-3.5 h-3.5" />
              Utility Bills Ledger ({utilityBills.length})
            </button>
            <button
              onClick={() => setActiveTab("staff")}
              className={`px-4 py-2.5 text-xs font-semibold rounded-xl transition-colors whitespace-nowrap flex items-center gap-2 ${
                activeTab === "staff"
                  ? "bg-indigo-600 text-white shadow-sm"
                  : "text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-slate-800"
              }`}
            >
              <Shield className="w-3.5 h-3.5" />
              Security & Janitorial Staff ({staffList.length})
            </button>
            <button
              onClick={() => setActiveTab("shifts")}
              className={`px-4 py-2.5 text-xs font-semibold rounded-xl transition-colors whitespace-nowrap flex items-center gap-2 ${
                activeTab === "shifts"
                  ? "bg-indigo-600 text-white shadow-sm"
                  : "text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-slate-800"
              }`}
            >
              <Calendar className="w-3.5 h-3.5" />
              Shift Operations ({shifts.length})
            </button>
          </div>
        </div>

        {/* Search & Filter Bar */}
        <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder={
                activeTab === "tickets"
                  ? "Search tickets by title, category, description, or requestor..."
                  : activeTab === "utilities"
                  ? "Search utility bills by type, billing period, or amount..."
                  : activeTab === "staff"
                  ? "Search service staff by code, name, or agency..."
                  : "Search shift roster by staff name, location, or shift type..."
              }
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-4 py-2 text-xs rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {activeTab === "tickets" && (
              <>
                <select
                  value={ticketCategoryFilter}
                  onChange={(e) => setTicketCategoryFilter(e.target.value)}
                  className="text-xs px-2.5 py-2 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="ALL">All Categories</option>
                  <option value="OFFICE_MAINTENANCE">Office Maintenance</option>
                  <option value="HVAC">HVAC & Climate Control</option>
                  <option value="ELECTRICAL">Electrical & Lighting</option>
                  <option value="PLUMBING">Plumbing & Water Fixtures</option>
                  <option value="SUPPLIES">Supplies & Consumables</option>
                </select>

                <select
                  value={ticketStatusFilter}
                  onChange={(e) => setTicketStatusFilter(e.target.value)}
                  className="text-xs px-2.5 py-2 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="ALL">All Statuses</option>
                  <option value="OPEN">Open</option>
                  <option value="IN_PROGRESS">In Progress</option>
                  <option value="RESOLVED">Resolved</option>
                </select>
              </>
            )}

            {activeTab === "utilities" && (
              <>
                <select
                  value={utilityTypeFilter}
                  onChange={(e) => setUtilityTypeFilter(e.target.value)}
                  className="text-xs px-2.5 py-2 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="ALL">All Utilities</option>
                  <option value="ELECTRICITY">Electricity (EEU)</option>
                  <option value="WATER">Water (AAWSA)</option>
                  <option value="INTERNET">Internet (Ethio Telecom)</option>
                  <option value="TELEPHONE">Telephone</option>
                </select>

                <select
                  value={utilityPaidFilter}
                  onChange={(e) => setUtilityPaidFilter(e.target.value)}
                  className="text-xs px-2.5 py-2 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="ALL">All Payment Statuses</option>
                  <option value="PAID">Settled / Paid</option>
                  <option value="UNPAID">Pending Settlement</option>
                </select>
              </>
            )}

            {activeTab === "staff" && (
              <select
                value={staffRoleFilter}
                onChange={(e) => setStaffRoleFilter(e.target.value)}
                className="text-xs px-2.5 py-2 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="ALL">All Roles</option>
                <option value="SECURITY_GUARD">Security Guards</option>
                <option value="CLEANER">Janitorial / Cleaners</option>
              </select>
            )}

            {activeTab === "shifts" && (
              <select
                value={shiftStatusFilter}
                onChange={(e) => setShiftStatusFilter(e.target.value)}
                className="text-xs px-2.5 py-2 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="ALL">All Shift Statuses</option>
                <option value="SCHEDULED">Scheduled</option>
                <option value="COMPLETED">Completed</option>
                <option value="MISSED">Missed</option>
              </select>
            )}

            {/* View Mode Toggle */}
            <div className="flex items-center bg-gray-100 dark:bg-slate-800 p-0.5 rounded-lg border border-gray-200 dark:border-slate-700">
              <button
                onClick={() => setViewMode("table")}
                className={`p-1.5 rounded-md ${
                  viewMode === "table"
                    ? "bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-400 shadow-xs"
                    : "text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"
                }`}
                title="Table View"
              >
                <TableIcon className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => setViewMode("cards")}
                className={`p-1.5 rounded-md ${
                  viewMode === "cards"
                    ? "bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-400 shadow-xs"
                    : "text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"
                }`}
                title="Cards View"
              >
                <LayoutGrid className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* ========================================================= */}
      {/* TAB 1: FACILITY TICKETS */}
      {/* ========================================================= */}
      {activeTab === "tickets" && (
        <div className="space-y-6">
          {filteredTickets.length === 0 ? (
            <div className="p-12 text-center bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800">
              <Wrench className="w-12 h-12 text-gray-300 dark:text-slate-700 mx-auto mb-3" />
              <h3 className="text-base font-bold text-gray-800 dark:text-gray-200">
                No Maintenance Tickets Found
              </h3>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1 max-w-md mx-auto">
                No tickets matched your filter criteria. Log a new service request using the button above.
              </p>
            </div>
          ) : viewMode === "table" ? (
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 overflow-hidden shadow-xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-gray-50 dark:bg-slate-800/60 text-gray-600 dark:text-gray-300 font-semibold border-b border-gray-200 dark:border-slate-800 uppercase tracking-wider text-[11px]">
                    <tr>
                      <th className="py-3 px-4">Ticket Details</th>
                      <th className="py-3 px-4">Classification</th>
                      <th className="py-3 px-4">Requestor</th>
                      <th className="py-3 px-4">Date Logged</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-slate-800 text-gray-700 dark:text-gray-300">
                    {filteredTickets.map((ticket) => (
                      <tr
                        key={ticket.id}
                        className="hover:bg-gray-50/80 dark:hover:bg-slate-800/40 transition-colors"
                      >
                        <td className="py-3 px-4">
                          <span className="font-semibold text-gray-900 dark:text-white block">
                            {ticket.title}
                          </span>
                          <span className="text-[11px] text-gray-500 dark:text-gray-400 line-clamp-1 mt-0.5">
                            {ticket.description}
                          </span>
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                              ticket.category === "IT_SUPPORT"
                                ? "bg-purple-100 text-purple-800 dark:bg-purple-950/80 dark:text-purple-300"
                                : ticket.category === "OFFICE_MAINTENANCE"
                                ? "bg-blue-100 text-blue-800 dark:bg-blue-950/80 dark:text-blue-300"
                                : "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300"
                            }`}
                          >
                            {ticket.category.replace(/_/g, " ")}
                          </span>
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap text-gray-800 dark:text-gray-200">
                          {ticket.requestor
                            ? `${ticket.requestor.firstName} ${ticket.requestor.lastName}`
                            : "Staff Member"}
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap font-mono text-[11px]">
                          {formatDeterministicDate(ticket.createdAt)}
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                              ticket.status === "RESOLVED"
                                ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300"
                                : ticket.status === "IN_PROGRESS"
                                ? "bg-blue-100 text-blue-800 dark:bg-blue-950/80 dark:text-blue-300"
                                : "bg-amber-100 text-amber-800 dark:bg-amber-950/80 dark:text-amber-300"
                            }`}
                          >
                            {ticket.status.replace(/_/g, " ")}
                          </span>
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <ViewFacilityRequestModal request={ticket} />
                            <EditFacilityRequestModal request={ticket} />
                            <UpdateTicketStatusButton
                              requestId={ticket.id}
                              currentStatus={ticket.status}
                            />
                            <DeleteFacilityRequestButton
                              requestId={ticket.id}
                              title={ticket.title}
                            />
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            /* Cards View */
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {filteredTickets.map((ticket) => (
                <div
                  key={ticket.id}
                  className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs flex flex-col justify-between hover:border-gray-300 dark:hover:border-slate-700 transition-all space-y-4"
                >
                  <div className="space-y-3">
                    <div className="flex justify-between items-start">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          ticket.category === "IT_SUPPORT"
                            ? "bg-purple-100 text-purple-800 dark:bg-purple-950/80 dark:text-purple-300"
                            : ticket.category === "OFFICE_MAINTENANCE"
                            ? "bg-blue-100 text-blue-800 dark:bg-blue-950/80 dark:text-blue-300"
                            : "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300"
                        }`}
                      >
                        {ticket.category.replace(/_/g, " ")}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                          ticket.status === "RESOLVED"
                            ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300"
                            : ticket.status === "IN_PROGRESS"
                            ? "bg-blue-100 text-blue-800 dark:bg-blue-950/80 dark:text-blue-300"
                            : "bg-amber-100 text-amber-800 dark:bg-amber-950/80 dark:text-amber-300"
                        }`}
                      >
                        {ticket.status.replace(/_/g, " ")}
                      </span>
                    </div>

                    <h4 className="text-sm font-bold text-gray-900 dark:text-white leading-snug">
                      {ticket.title}
                    </h4>

                    <p className="text-xs text-gray-600 dark:text-gray-400 line-clamp-2">
                      {ticket.description}
                    </p>

                    <div className="text-xs text-gray-500 dark:text-gray-400 pt-2 border-t border-gray-100 dark:border-slate-800 flex justify-between items-center">
                      <span>
                        By:{" "}
                        <strong>
                          {ticket.requestor
                            ? `${ticket.requestor.firstName} ${ticket.requestor.lastName}`
                            : "Staff"}
                        </strong>
                      </span>
                      <span className="font-mono text-[11px]">
                        {formatDeterministicDate(ticket.createdAt)}
                      </span>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-gray-100 dark:border-slate-800 flex items-center justify-between">
                    <div className="flex items-center gap-1.5">
                      <ViewFacilityRequestModal request={ticket} />
                      <EditFacilityRequestModal request={ticket} />
                      <DeleteFacilityRequestButton
                        requestId={ticket.id}
                        title={ticket.title}
                      />
                    </div>
                    <UpdateTicketStatusButton
                      requestId={ticket.id}
                      currentStatus={ticket.status}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ========================================================= */}
      {/* TAB 2: UTILITY BILLING LEDGER */}
      {/* ========================================================= */}
      {activeTab === "utilities" && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-gray-50 dark:bg-slate-800/60 text-gray-600 dark:text-gray-300 font-semibold border-b border-gray-200 dark:border-slate-800 uppercase tracking-wider text-[11px]">
                  <tr>
                    <th className="py-3 px-4">Utility Service</th>
                    <th className="py-3 px-4">Billing Period</th>
                    <th className="py-3 px-4">Due Date</th>
                    <th className="py-3 px-4 text-right">Invoiced Amount (ETB)</th>
                    <th className="py-3 px-4">Payment Status</th>
                    <th className="py-3 px-4 text-right">Disbursement</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-slate-800 text-gray-700 dark:text-gray-300">
                  {filteredBills.map((bill) => (
                    <tr
                      key={bill.id}
                      className="hover:bg-gray-50/80 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <td className="py-3 px-4 whitespace-nowrap font-medium text-gray-900 dark:text-white">
                        <span className="flex items-center gap-2">
                          {getUtilityIcon(bill.utilityType)}
                          {bill.utilityType}
                        </span>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap font-mono">
                        {bill.billingPeriod}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap font-mono text-[11px]">
                        {formatDeterministicDate(bill.dueDate)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-bold text-gray-900 dark:text-white whitespace-nowrap">
                        {bill.amount.toLocaleString()} ETB
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                            bill.isPaid
                              ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300"
                              : "bg-rose-100 text-rose-800 dark:bg-rose-950/80 dark:text-rose-300"
                          }`}
                        >
                          {bill.isPaid ? "Settled" : "Pending Payment"}
                        </span>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <ViewUtilityBillModal bill={bill} />
                          <EditUtilityBillModal bill={bill} />
                          {!bill.isPaid ? (
                            <PayBillButton billId={bill.id} amount={bill.amount} />
                          ) : (
                            <span className="text-emerald-600 dark:text-emerald-400 font-bold inline-flex items-center gap-1 text-[11px]">
                              <CheckCircle2 className="w-3.5 h-3.5" /> Settled
                            </span>
                          )}
                          <DeleteUtilityBillButton
                            billId={bill.id}
                            utilityType={bill.utilityType}
                          />
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* TAB 3: SERVICE STAFF ROSTER */}
      {/* ========================================================= */}
      {activeTab === "staff" && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredStaff.map((staff) => (
              <div
                key={staff.id}
                className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs flex flex-col justify-between hover:border-gray-300 dark:hover:border-slate-700 transition-all space-y-4"
              >
                <div className="space-y-3">
                  <div className="flex justify-between items-start">
                    <div>
                      <span className="font-mono text-xs font-bold text-indigo-600 dark:text-indigo-400">
                        {staff.staffCode}
                      </span>
                      <h4 className="text-base font-bold text-gray-900 dark:text-white mt-0.5">
                        {staff.firstName} {staff.lastName}
                      </h4>
                    </div>
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-indigo-50 text-indigo-800 dark:bg-indigo-950/80 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-900">
                      {staff.role.replace(/_/g, " ")}
                    </span>
                  </div>

                  <div className="p-3 bg-gray-50 dark:bg-slate-800/40 rounded-xl border border-gray-100 dark:border-slate-800 text-xs space-y-1.5">
                    <div className="flex justify-between">
                      <span className="text-gray-500">Employment:</span>
                      <span className="font-semibold text-gray-800 dark:text-gray-200">
                        {staff.employmentType.replace(/_/g, " ")}
                      </span>
                    </div>
                    {staff.agencyName && (
                      <div className="flex justify-between">
                        <span className="text-gray-500">Agency:</span>
                        <span className="font-semibold text-gray-800 dark:text-gray-200">
                          {staff.agencyName}
                        </span>
                      </div>
                    )}
                    <div className="flex justify-between">
                      <span className="text-gray-500">Shifts Logged:</span>
                      <span className="font-mono font-bold text-indigo-600 dark:text-indigo-400">
                        {staff.shiftsCount} shifts
                      </span>
                    </div>
                  </div>
                </div>

                <div className="pt-3 border-t border-gray-100 dark:border-slate-800 flex items-center justify-between text-xs">
                  <span className="text-emerald-600 dark:text-emerald-400 font-bold inline-flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Active Staff
                  </span>
                  <DeleteStaffButton
                    staffId={staff.id}
                    staffCode={staff.staffCode}
                    name={`${staff.firstName} ${staff.lastName}`}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* TAB 4: SHIFT OPERATIONS */}
      {/* ========================================================= */}
      {activeTab === "shifts" && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-gray-50 dark:bg-slate-800/60 text-gray-600 dark:text-gray-300 font-semibold border-b border-gray-200 dark:border-slate-800 uppercase tracking-wider text-[11px]">
                  <tr>
                    <th className="py-3 px-4">Staff Member</th>
                    <th className="py-3 px-4">Role</th>
                    <th className="py-3 px-4">Duty Post / Location</th>
                    <th className="py-3 px-4">Shift Type</th>
                    <th className="py-3 px-4">Duty Schedule</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-slate-800 text-gray-700 dark:text-gray-300">
                  {filteredShifts.map((shift) => (
                    <tr
                      key={shift.id}
                      className="hover:bg-gray-50/80 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span className="font-semibold text-gray-900 dark:text-white block">
                          {shift.staffName}
                        </span>
                        <span className="font-mono text-[10px] text-gray-500">
                          {shift.staffCode}
                        </span>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-indigo-50 text-indigo-800 dark:bg-indigo-950/80 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-900">
                          {shift.staffRole.replace(/_/g, " ")}
                        </span>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap font-medium text-gray-800 dark:text-gray-200">
                        {shift.location}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            shift.shiftType === "DAY"
                              ? "bg-amber-100 text-amber-800 dark:bg-amber-950/80 dark:text-amber-300"
                              : "bg-purple-100 text-purple-800 dark:bg-purple-950/80 dark:text-purple-300"
                          }`}
                        >
                          {shift.shiftType}
                        </span>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap font-mono text-[11px]">
                        {formatDeterministicTime(shift.startTime)} - {formatDeterministicTime(shift.endTime)}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                            shift.status === "COMPLETED"
                              ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300"
                              : shift.status === "SCHEDULED"
                              ? "bg-blue-100 text-blue-800 dark:bg-blue-950/80 dark:text-blue-300"
                              : "bg-rose-100 text-rose-800 dark:bg-rose-950/80 dark:text-rose-300"
                          }`}
                        >
                          {shift.status}
                        </span>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <CompleteShiftButton
                            shiftId={shift.id}
                            currentStatus={shift.status}
                          />
                          <DeleteShiftButton
                            shiftId={shift.id}
                            staffName={shift.staffName}
                          />
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

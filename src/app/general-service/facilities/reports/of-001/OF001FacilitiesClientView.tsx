"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import {
  Building2,
  Wrench,
  Zap,
  Droplet,
  Wifi,
  Phone,
  ShieldCheck,
  Users,
  Calendar,
  Search,
  CheckCircle2,
  Clock,
  FileSpreadsheet,
  ArrowLeft,
  Eye,
  Printer,
  X,
  Scale,
  AlertTriangle,
} from "lucide-react";
import { PrintButton } from "@/components/common/PrintButton";
import { CompanyLogo } from "@/components/common/CompanyLogo";
import { useCompanySettings } from "@/components/common/useCompanySettings";
import { formatDeterministicDate, formatDeterministicTime } from "@/lib/dateUtils";
import {
  buildOF001FacilitiesExcelXml,
  downloadStyledExcelFile,
} from "@/lib/styledExcelExport";

export interface SerializedFacilityWorkOrderDossier {
  id: string;
  refCode: string;
  title: string;
  description: string;
  category: string;
  status: string;
  createdAt: string;
  requestorName: string;
}

export interface SerializedFacilityBillDossier {
  id: string;
  refCode: string;
  utilityType: string;
  billingPeriod: string;
  amount: number;
  dueDate: string;
  isPaid: boolean;
  createdAt: string;
}

export interface SerializedFacilityShiftDossier {
  id: string;
  staffCode: string;
  staffName: string;
  staffRole: string;
  employmentType: string;
  location: string;
  shiftType: string;
  startTime: string;
  endTime: string;
  status: string;
}

export interface SerializedFacilityStaffDossier {
  id: string;
  staffCode: string;
  fullName: string;
  role: string;
  employmentType: string;
  agencyName: string;
  status: string;
  shiftsCount: number;
}

interface OF001FacilitiesClientViewProps {
  workOrders: SerializedFacilityWorkOrderDossier[];
  bills: SerializedFacilityBillDossier[];
  shifts: SerializedFacilityShiftDossier[];
  staffRoster: SerializedFacilityStaffDossier[];
}

export function OF001FacilitiesClientView({
  workOrders,
  bills,
  shifts,
  staffRoster,
}: OF001FacilitiesClientViewProps) {
  const settings = useCompanySettings();

  const [activeTab, setActiveTab] = useState<
    "utilities" | "workorders" | "roster" | "governance"
  >("utilities");
  const [searchTerm, setSearchTerm] = useState("");
  const [utilityFilter, setUtilityFilter] = useState<string>("ALL");
  const [settlementFilter, setSettlementFilter] = useState<"ALL" | "PAID" | "UNPAID">("ALL");
  const [ticketStatusFilter, setTicketStatusFilter] = useState<string>("ALL");

  const [inspectBill, setInspectBill] = useState<SerializedFacilityBillDossier | null>(null);
  const [inspectWorkOrder, setInspectWorkOrder] =
    useState<SerializedFacilityWorkOrderDossier | null>(null);

  const filteredBills = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return bills.filter((b) => {
      if (utilityFilter !== "ALL" && b.utilityType !== utilityFilter) return false;
      if (settlementFilter === "PAID" && !b.isPaid) return false;
      if (settlementFilter === "UNPAID" && b.isPaid) return false;
      if (
        q &&
        !b.refCode.toLowerCase().includes(q) &&
        !b.utilityType.toLowerCase().includes(q) &&
        !b.billingPeriod.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [bills, utilityFilter, settlementFilter, searchTerm]);

  const filteredWorkOrders = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return workOrders.filter((w) => {
      if (ticketStatusFilter !== "ALL" && w.status !== ticketStatusFilter) return false;
      if (
        q &&
        !w.refCode.toLowerCase().includes(q) &&
        !w.title.toLowerCase().includes(q) &&
        !w.category.toLowerCase().includes(q) &&
        !w.description.toLowerCase().includes(q) &&
        !w.requestorName.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [workOrders, ticketStatusFilter, searchTerm]);

  const filteredShifts = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return shifts.filter((s) => {
      if (
        q &&
        !s.staffName.toLowerCase().includes(q) &&
        !s.staffCode.toLowerCase().includes(q) &&
        !s.location.toLowerCase().includes(q) &&
        !s.shiftType.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [shifts, searchTerm]);

  const kpis = useMemo(() => {
    const totalUtilityAmount = filteredBills.reduce((sum, b) => sum + b.amount, 0);
    const paidUtilityAmount = filteredBills
      .filter((b) => b.isPaid)
      .reduce((sum, b) => sum + b.amount, 0);
    const unpaidUtilityAmount = totalUtilityAmount - paidUtilityAmount;
    const paidPct =
      totalUtilityAmount > 0 ? (paidUtilityAmount / totalUtilityAmount) * 100 : 100;

    const openWorkOrders = filteredWorkOrders.filter(
      (w) => w.status === "OPEN" || w.status === "IN_PROGRESS"
    ).length;
    const resolvedWorkOrders = filteredWorkOrders.filter(
      (w) => w.status === "RESOLVED"
    ).length;

    const activeStaff = staffRoster.filter((s) => s.status === "ACTIVE").length;
    const outsourcedStaff = staffRoster.filter(
      (s) => s.employmentType === "OUTSOURCED"
    ).length;

    const completedShifts = shifts.filter((s) => s.status === "COMPLETED").length;

    return {
      totalWorkOrders: filteredWorkOrders.length,
      openWorkOrders,
      resolvedWorkOrders,
      totalUtilityAmount,
      paidUtilityAmount,
      unpaidUtilityAmount,
      paidPct,
      totalStaff: staffRoster.length,
      activeStaff,
      outsourcedStaff,
      totalShifts: shifts.length,
      completedShifts,
    };
  }, [filteredBills, filteredWorkOrders, staffRoster, shifts]);

  const handleExportExcel = () => {
    const xml = buildOF001FacilitiesExcelXml(
      {
        generatedAt: new Date().toISOString(),
        generatedBy: "General Service & Facilities Division",
        totalWorkOrders: kpis.totalWorkOrders,
        openWorkOrders: kpis.openWorkOrders,
        totalUtilityAmount: kpis.totalUtilityAmount,
        paidUtilityAmount: kpis.paidUtilityAmount,
        unpaidUtilityAmount: kpis.unpaidUtilityAmount,
        activeStaffCount: kpis.activeStaff,
        totalShiftsCount: kpis.totalShifts,
        bills: filteredBills.map((b) => ({
          id: b.refCode,
          utilityType: b.utilityType,
          billingPeriod: b.billingPeriod,
          dueDate: formatDeterministicDate(b.dueDate),
          amount: b.amount,
          isPaid: b.isPaid,
        })),
        workOrders: filteredWorkOrders.map((w) => ({
          refCode: w.refCode,
          title: w.title,
          category: w.category,
          description: w.description,
          requestorName: w.requestorName,
          status: w.status,
          createdAt: formatDeterministicDate(w.createdAt),
        })),
      },
      {
        companyNameAm: settings.companyNameAm,
        companyNameEn: settings.companyNameEn,
      }
    );

    const dateTag = new Date().toISOString().split("T")[0].replace(/-/g, "");
    downloadStyledExcelFile(xml, `OF_AGA_GS_001_Facilities_Dossier_${dateTag}.xls`);
  };

  const getUtilityIcon = (utilityType: string) => {
    switch (utilityType) {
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

  return (
    <div className="max-w-7xl mx-auto p-4 sm:p-6 space-y-6 pb-16">
      {/* Top Executive Command Banner */}
      <div className="bg-gradient-to-br from-slate-950 via-indigo-950 to-slate-900 text-white rounded-2xl border border-slate-800 p-6 shadow-lg print:hidden">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start gap-4">
            <CompanyLogo size={52} showRing className="shrink-0 bg-white/10" />
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <Link
                  href="/general-service/facilities"
                  className="inline-flex items-center gap-1 text-xs font-bold text-slate-300 hover:text-white bg-slate-800/80 px-2.5 py-1 rounded-lg border border-slate-700 transition"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  Facilities Hub
                </Link>
                <span className="px-2.5 py-1 rounded-full text-[11px] font-black uppercase tracking-wider bg-indigo-500/20 text-indigo-300 border border-indigo-400/30 font-mono">
                  FORM OF/AGA/GS/001 &bull; MODEL GS-01
                </span>
              </div>
              <h1 className="text-xl sm:text-2xl font-black tracking-tight mt-2">
                Facility Support, Utilities &amp; Shift Operations Dossier
              </h1>
              <p className="text-xs sm:text-sm text-slate-300 mt-1">
                የተቋማት ጥገና፣ የፍጆታ ክፍያ እና የፈረቃ መቆጣጠሪያ መዝገብ &bull; {settings.companyNameEn}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              onClick={handleExportExcel}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-sm transition cursor-pointer"
            >
              <FileSpreadsheet className="w-4 h-4" />
              Export Styled Excel (OF-001)
            </button>
            <PrintButton label="Print Official Dossier" />
          </div>
        </div>
      </div>

      {/* 4 Executive KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 border-t-4 border-t-indigo-600 p-5 shadow-xs">
          <div className="flex items-center justify-between text-xs font-bold uppercase text-slate-500">
            <span>Facility Work Orders</span>
            <Wrench className="w-4 h-4 text-indigo-600" />
          </div>
          <div className="mt-2 text-2xl font-black text-slate-900 dark:text-white">
            {kpis.totalWorkOrders}{" "}
            <span className="text-xs font-medium text-slate-500">Tickets</span>
          </div>
          <div className="mt-1 text-xs text-slate-500 flex items-center justify-between">
            <span>Open/Active: <strong>{kpis.openWorkOrders}</strong></span>
            <span className="text-emerald-600 font-bold">Resolved: {kpis.resolvedWorkOrders}</span>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 border-t-4 border-t-amber-500 p-5 shadow-xs">
          <div className="flex items-center justify-between text-xs font-bold uppercase text-slate-500">
            <span>Utility Disbursements</span>
            <Zap className="w-4 h-4 text-amber-500" />
          </div>
          <div className="mt-2 text-2xl font-black text-amber-600 dark:text-amber-400">
            {kpis.totalUtilityAmount.toLocaleString("en-US", {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            })}{" "}
            <span className="text-xs font-medium text-slate-500">ETB</span>
          </div>
          <div className="mt-1 text-xs text-slate-500 flex items-center justify-between">
            <span>Settled: <strong>{kpis.paidPct.toFixed(0)}%</strong></span>
            <span className="text-rose-600 font-semibold">
              Due: {kpis.unpaidUtilityAmount.toLocaleString()} ETB
            </span>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 border-t-4 border-t-emerald-600 p-5 shadow-xs">
          <div className="flex items-center justify-between text-xs font-bold uppercase text-slate-500">
            <span>Service &amp; Security Roster</span>
            <Users className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="mt-2 text-2xl font-black text-emerald-600 dark:text-emerald-400">
            {kpis.activeStaff}{" "}
            <span className="text-xs font-medium text-slate-500">
              / {kpis.totalStaff} Active
            </span>
          </div>
          <div className="mt-1 text-xs text-slate-500 flex items-center justify-between">
            <span>In-House: <strong>{kpis.totalStaff - kpis.outsourcedStaff}</strong></span>
            <span>Outsourced: <strong>{kpis.outsourcedStaff}</strong></span>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 border-t-4 border-t-blue-600 p-5 shadow-xs">
          <div className="flex items-center justify-between text-xs font-bold uppercase text-slate-500">
            <span>Shift Roster Coverage</span>
            <Calendar className="w-4 h-4 text-blue-600" />
          </div>
          <div className="mt-2 text-2xl font-black text-blue-600 dark:text-blue-400">
            {kpis.totalShifts}{" "}
            <span className="text-xs font-medium text-slate-500">Assignments</span>
          </div>
          <div className="mt-1 text-xs text-slate-500 flex items-center justify-between">
            <span>Completed: <strong>{kpis.completedShifts}</strong></span>
            <span className="font-mono">24/7 Watch</span>
          </div>
        </div>
      </div>

      {/* Filter & Desk Bar */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
        <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-3 print:hidden">
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: "utilities", label: `Utility Bills (${filteredBills.length})` },
                { id: "workorders", label: `Work Orders (${filteredWorkOrders.length})` },
                { id: "roster", label: `Shifts & Roster (${filteredShifts.length})` },
                { id: "governance", label: "5-Tier Governance" },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                onClick={() => setActiveTab(t.id)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                  activeTab === t.id
                    ? "bg-indigo-600 text-white shadow-xs"
                    : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search bill, ticket, staff..."
                className="pl-8 pr-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs w-52"
              />
            </div>

            {activeTab === "utilities" && (
              <>
                <select
                  value={utilityFilter}
                  onChange={(e) => setUtilityFilter(e.target.value)}
                  className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs font-semibold"
                >
                  <option value="ALL">All Utilities</option>
                  <option value="ELECTRICITY">Electricity (EEU)</option>
                  <option value="WATER">Water (AAWSA)</option>
                  <option value="INTERNET">Internet &amp; Fiber</option>
                  <option value="TELECOM">Telecom</option>
                </select>
                <select
                  value={settlementFilter}
                  onChange={(e) => setSettlementFilter(e.target.value as any)}
                  className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs font-semibold"
                >
                  <option value="ALL">All Settlements</option>
                  <option value="PAID">Settled (Paid)</option>
                  <option value="UNPAID">Pending (Unpaid)</option>
                </select>
              </>
            )}

            {activeTab === "workorders" && (
              <select
                value={ticketStatusFilter}
                onChange={(e) => setTicketStatusFilter(e.target.value)}
                className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs font-semibold"
              >
                <option value="ALL">All Statuses</option>
                <option value="OPEN">OPEN</option>
                <option value="IN_PROGRESS">IN PROGRESS</option>
                <option value="RESOLVED">RESOLVED</option>
              </select>
            )}
          </div>
        </div>

        {/* Desk 1: Utility Bills Ledger */}
        {activeTab === "utilities" && (
          <div className="overflow-x-auto p-4">
            <table className="min-w-full text-xs text-left">
              <thead className="bg-slate-50 dark:bg-slate-800/70 text-slate-600 dark:text-slate-300 uppercase font-bold border-b border-slate-200 dark:border-slate-700">
                <tr>
                  <th className="py-3 px-4">Bill Ref</th>
                  <th className="py-3 px-4">Utility Service</th>
                  <th className="py-3 px-4">Billing Period</th>
                  <th className="py-3 px-4">Due Date</th>
                  <th className="py-3 px-4 text-right">Amount (ETB)</th>
                  <th className="py-3 px-4 text-center">Settlement</th>
                  <th className="py-3 px-4 text-right print:hidden">Voucher</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredBills.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-10 text-center text-slate-400 italic">
                      No matching utility bill records found.
                    </td>
                  </tr>
                ) : (
                  filteredBills.map((b) => (
                    <tr key={b.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                      <td className="py-3 px-4 font-mono font-bold text-slate-900 dark:text-white">
                        {b.refCode}
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2 font-semibold text-slate-800 dark:text-slate-200">
                          {getUtilityIcon(b.utilityType)}
                          <span>{b.utilityType}</span>
                        </div>
                      </td>
                      <td className="py-3 px-4 font-mono text-slate-600 dark:text-slate-300">
                        {b.billingPeriod}
                      </td>
                      <td className="py-3 px-4 font-mono text-slate-500">
                        {formatDeterministicDate(b.dueDate)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-bold text-slate-900 dark:text-white">
                        {b.amount.toLocaleString("en-US", {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        })}
                      </td>
                      <td className="py-3 px-4 text-center">
                        {b.isPaid ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                            <CheckCircle2 className="w-3 h-3" /> PAID
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300">
                            <AlertTriangle className="w-3 h-3" /> UNPAID
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right print:hidden">
                        <button
                          onClick={() => setInspectBill(b)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 text-[11px] font-bold hover:bg-indigo-100 cursor-pointer"
                        >
                          <Eye className="w-3 h-3" /> OF-001
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* Desk 2: Work Orders */}
        {activeTab === "workorders" && (
          <div className="overflow-x-auto p-4">
            <table className="min-w-full text-xs text-left">
              <thead className="bg-slate-50 dark:bg-slate-800/70 text-slate-600 dark:text-slate-300 uppercase font-bold border-b border-slate-200 dark:border-slate-700">
                <tr>
                  <th className="py-3 px-4">Ticket Ref</th>
                  <th className="py-3 px-4">Title &amp; Scope</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Requestor</th>
                  <th className="py-3 px-4">Filed Date</th>
                  <th className="py-3 px-4 text-center">Status</th>
                  <th className="py-3 px-4 text-right print:hidden">Voucher</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredWorkOrders.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-10 text-center text-slate-400 italic">
                      No matching facility work orders found.
                    </td>
                  </tr>
                ) : (
                  filteredWorkOrders.map((wo) => (
                    <tr key={wo.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                      <td className="py-3 px-4 font-mono font-bold text-slate-900 dark:text-white">
                        {wo.refCode}
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-bold text-slate-900 dark:text-white">{wo.title}</div>
                        <div className="text-[11px] text-slate-500 line-clamp-1">
                          {wo.description}
                        </div>
                      </td>
                      <td className="py-3 px-4 font-semibold text-slate-700 dark:text-slate-300">
                        {wo.category}
                      </td>
                      <td className="py-3 px-4 text-slate-600 dark:text-slate-300">
                        {wo.requestorName}
                      </td>
                      <td className="py-3 px-4 font-mono text-slate-500">
                        {formatDeterministicDate(wo.createdAt)}
                      </td>
                      <td className="py-3 px-4 text-center">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            wo.status === "RESOLVED"
                              ? "bg-emerald-100 text-emerald-800"
                              : wo.status === "IN_PROGRESS"
                              ? "bg-amber-100 text-amber-800"
                              : "bg-blue-100 text-blue-800"
                          }`}
                        >
                          {wo.status}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right print:hidden">
                        <button
                          onClick={() => setInspectWorkOrder(wo)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 text-[11px] font-bold hover:bg-indigo-100 cursor-pointer"
                        >
                          <Eye className="w-3 h-3" /> OF-001
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* Desk 3: Guarding & Support Shift Roster */}
        {activeTab === "roster" && (
          <div className="p-4 space-y-6">
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">
                Active Shift Assignments ({filteredShifts.length})
              </h3>
              <div className="overflow-x-auto">
                <table className="min-w-full text-xs text-left">
                  <thead className="bg-slate-50 dark:bg-slate-800/70 text-slate-600 dark:text-slate-300 uppercase font-bold border-b border-slate-200 dark:border-slate-700">
                    <tr>
                      <th className="py-2.5 px-3">Staff</th>
                      <th className="py-2.5 px-3">Role / Type</th>
                      <th className="py-2.5 px-3">Post / Location</th>
                      <th className="py-2.5 px-3">Shift Window</th>
                      <th className="py-2.5 px-3 text-center">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {filteredShifts.map((s) => (
                      <tr key={s.id}>
                        <td className="py-2.5 px-3 font-bold text-slate-900 dark:text-white">
                          {s.staffName}{" "}
                          <span className="font-mono text-[10px] text-slate-400">
                            ({s.staffCode})
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-slate-600 dark:text-slate-300">
                          {s.staffRole} &bull; {s.employmentType}
                        </td>
                        <td className="py-2.5 px-3 text-slate-700 dark:text-slate-200">
                          {s.location}
                        </td>
                        <td className="py-2.5 px-3 font-mono text-slate-500">
                          {formatDeterministicDate(s.startTime)} {formatDeterministicTime(s.startTime)} -{" "}
                          {formatDeterministicTime(s.endTime)} ({s.shiftType})
                        </td>
                        <td className="py-2.5 px-3 text-center">
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                            {s.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">
                Registered Service &amp; Security Personnel ({staffRoster.length})
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {staffRoster.map((st) => (
                  <div
                    key={st.id}
                    className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 flex items-center justify-between"
                  >
                    <div>
                      <div className="font-bold text-xs text-slate-900 dark:text-white">
                        {st.fullName}
                      </div>
                      <div className="text-[11px] text-slate-500 font-mono">
                        {st.staffCode} &bull; {st.role}
                      </div>
                      <div className="text-[10px] text-slate-400 mt-0.5">
                        {st.employmentType} &bull; {st.agencyName}
                      </div>
                    </div>
                    <div className="text-right">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-700">
                        {st.status}
                      </span>
                      <div className="text-[10px] text-slate-400 mt-1 font-mono">
                        {st.shiftsCount} shifts
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Desk 4: 5-Tier Governance */}
        {activeTab === "governance" && (
          <div className="p-6 space-y-5">
            <div className="flex items-center gap-2 text-sm font-black text-slate-900 dark:text-white">
              <Scale className="w-5 h-5 text-indigo-600" />
              <span>5-Tier General Service Facilities &amp; Utilities Governance Chain (OF/AGA/GS/001)</span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-5 gap-3 text-xs">
              {[
                {
                  tier: "L1 Preparation",
                  role: "General Service & Premises Officer",
                  am: "ያዘጋጀው የጠቅላላ አገልግሎት ባለሙያ",
                  scope: "Utility meter verification, work order intake & shift scheduling",
                },
                {
                  tier: "L2 Operational Review",
                  role: "General Service Division Head",
                  am: "ያረጋገጠው የአስተዳደር ኃላፊ",
                  scope: "Premises SLA verification & outsourced guarding compliance",
                },
                {
                  tier: "L3 Financial Control",
                  role: "Treasury & Payables Manager",
                  am: "የፋይናንስ ቁጥጥር ክፍል",
                  scope: "Utility invoice validation (EEU / AAWSA / Ethio Telecom)",
                },
                {
                  tier: "L4 Internal Audit",
                  role: "Internal Audit & Compliance",
                  am: "የውስጥ ኦዲት ቁጥጥር",
                  scope: "Pre-disbursement audit trail & cost center allocation review",
                },
                {
                  tier: "L5 Final Authorization",
                  role: "Managing Director / CEO",
                  am: "ያጸደቀው ዋና ሥራ አስኪያጅ",
                  scope: "Corporate utility & facility CAPEX sign-off ceiling",
                },
              ].map((g) => (
                <div
                  key={g.tier}
                  className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 space-y-1.5"
                >
                  <div className="text-[10px] font-black uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                    {g.tier}
                  </div>
                  <div className="font-bold text-slate-900 dark:text-white">{g.role}</div>
                  <div className="text-[11px] text-slate-500">{g.am}</div>
                  <p className="text-[11px] text-slate-600 dark:text-slate-300 pt-1">{g.scope}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Print / Inspection Voucher Modal */}
      {(inspectBill || inspectWorkOrder) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="bg-white text-slate-900 rounded-2xl max-w-3xl w-full p-6 sm:p-8 shadow-2xl space-y-5 my-8">
            <div className="flex items-start justify-between border-b-2 border-slate-900 pb-4">
              <div className="flex items-center gap-3">
                <CompanyLogo size={48} />
                <div>
                  <div className="text-sm font-black uppercase tracking-wide">
                    {settings.companyNameEn}
                  </div>
                  <div className="text-xs font-bold text-slate-600">
                    {settings.companyNameAm}
                  </div>
                </div>
              </div>
              <div className="text-right text-xs">
                <div className="font-black text-indigo-900">FORM: OF/AGA/GS/001</div>
                <div className="font-mono text-slate-500">MODEL GS-01</div>
              </div>
            </div>

            <div className="text-center">
              <h2 className="text-base font-black uppercase tracking-wider text-slate-900">
                {inspectBill
                  ? "Official Corporate Utility Payment & Audit Voucher"
                  : "Official Facility Maintenance & Service Work Order Dossier"}
              </h2>
              <p className="text-xs text-slate-600">
                {inspectBill
                  ? `Reference: ${inspectBill.refCode} • ${inspectBill.utilityType}`
                  : `Reference: ${inspectWorkOrder?.refCode} • ${inspectWorkOrder?.category}`}
              </p>
            </div>

            {inspectBill ? (
              <div className="grid grid-cols-2 gap-3 text-xs border border-slate-300 rounded-xl p-4 bg-slate-50">
                <div>
                  <span className="text-slate-500 block">Utility Service Provider:</span>
                  <strong>{inspectBill.utilityType}</strong>
                </div>
                <div>
                  <span className="text-slate-500 block">Billing Period:</span>
                  <strong className="font-mono">{inspectBill.billingPeriod}</strong>
                </div>
                <div>
                  <span className="text-slate-500 block">Statutory Due Date:</span>
                  <strong className="font-mono">
                    {formatDeterministicDate(inspectBill.dueDate)}
                  </strong>
                </div>
                <div>
                  <span className="text-slate-500 block">Amount Payable / Disbursed:</span>
                  <strong className="font-mono text-base">
                    {inspectBill.amount.toLocaleString("en-US", {
                      minimumFractionDigits: 2,
                    })}{" "}
                    ETB
                  </strong>
                </div>
                <div className="col-span-2 pt-2 border-t border-slate-200 flex items-center justify-between">
                  <span>Settlement Status:</span>
                  <strong className={inspectBill.isPaid ? "text-emerald-700" : "text-rose-700"}>
                    {inspectBill.isPaid ? "SETTLED / PAID" : "PENDING PAYMENT"}
                  </strong>
                </div>
              </div>
            ) : inspectWorkOrder ? (
              <div className="grid grid-cols-2 gap-3 text-xs border border-slate-300 rounded-xl p-4 bg-slate-50">
                <div>
                  <span className="text-slate-500 block">Work Order Title:</span>
                  <strong>{inspectWorkOrder.title}</strong>
                </div>
                <div>
                  <span className="text-slate-500 block">Category &amp; Status:</span>
                  <strong>
                    {inspectWorkOrder.category} &bull; {inspectWorkOrder.status}
                  </strong>
                </div>
                <div>
                  <span className="text-slate-500 block">Originating Officer:</span>
                  <strong>{inspectWorkOrder.requestorName}</strong>
                </div>
                <div>
                  <span className="text-slate-500 block">Logged Date:</span>
                  <strong className="font-mono">
                    {formatDeterministicDate(inspectWorkOrder.createdAt)}
                  </strong>
                </div>
                <div className="col-span-2 pt-2 border-t border-slate-200">
                  <span className="text-slate-500 block mb-1">Technical Scope / Findings:</span>
                  <p className="text-slate-800">{inspectWorkOrder.description}</p>
                </div>
              </div>
            ) : null}

            {/* 5-Tier Signature Matrix */}
            <div className="grid grid-cols-5 gap-2 pt-4 text-[10px]">
              {[
                "1. Prepared By\n(Facilities Officer)",
                "2. Verified By\n(General Service Head)",
                "3. Reviewed By\n(Finance Manager)",
                "4. Audited By\n(Internal Audit)",
                "5. Authorized By\n(General Manager)",
              ].map((sig) => (
                <div key={sig} className="border border-slate-300 p-2 rounded-lg space-y-5">
                  <div className="font-bold whitespace-pre-line text-slate-800">{sig}</div>
                  <div className="border-t border-slate-400 pt-1 text-slate-500">
                    Sign / Date
                  </div>
                </div>
              ))}
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-200 print:hidden">
              <button
                onClick={() => window.print()}
                className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                Print Form OF-001
              </button>
              <button
                onClick={() => {
                  setInspectBill(null);
                  setInspectWorkOrder(null);
                }}
                className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 hover:bg-slate-100 flex items-center gap-1 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

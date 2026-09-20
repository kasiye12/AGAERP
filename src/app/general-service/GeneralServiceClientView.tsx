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

interface FacilityRequest {
  id: string;
  title: string;
  description: string;
  category: string;
  status: string;
  createdAt: Date | string;
  requestor: {
    id: string;
    firstName: string;
    lastName: string;
  };
}

interface UtilityBill {
  id: string;
  utilityType: string;
  billingPeriod: string;
  amount: any;
  dueDate: Date | string;
  isPaid: boolean;
  createdAt: Date | string;
}

interface ServiceStaff {
  id: string;
  staffCode: string;
  firstName: string;
  lastName: string;
  role: string;
  employmentType: string;
  agencyName: string | null;
  status: string;
}

interface ShiftAssignment {
  id: string;
  location: string;
  shiftType: string;
  startTime: Date | string;
  endTime: Date | string;
  status: string;
  staff: ServiceStaff;
}

interface Props {
  requests: FacilityRequest[];
  bills: UtilityBill[];
  shifts: ShiftAssignment[];
  staff: ServiceStaff[];
  users: Array<{ id: string; firstName: string; lastName: string }>;
  medicalClaimsCount: number;
}

export function GeneralServiceClientView({
  requests,
  bills,
  shifts,
  staff,
  users,
  medicalClaimsCount,
}: Props) {
  const [activeTab, setActiveTab] = useState<
    "requests" | "utilities" | "security" | "tariffs"
  >("requests");
  const [searchTerm, setSearchTerm] = useState("");

  // Executive KPI Calculations
  const openRequests = requests.filter((r) => r.status !== "RESOLVED").length;
  const unpaidBills = bills.filter((b) => !b.isPaid);
  const totalUnpaidAmount = unpaidBills.reduce(
    (sum, b) => sum + Number(b.amount || 0),
    0
  );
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

  const filteredRequests = useMemo(() => {
    return requests.filter((r) => {
      const q = searchTerm.toLowerCase();
      return (
        r.title.toLowerCase().includes(q) ||
        r.description.toLowerCase().includes(q) ||
        r.category.toLowerCase().includes(q) ||
        r.requestor.firstName.toLowerCase().includes(q) ||
        r.requestor.lastName.toLowerCase().includes(q)
      );
    });
  }, [requests, searchTerm]);

  return (
    <div className="space-y-6 text-left">
      {/* Executive Quick Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-sm">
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
            Building & IT support tickets
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Unpaid Public Utilities
            </span>
            <div className="w-8 h-8 rounded-lg bg-amber-50 dark:bg-amber-950/50 flex items-center justify-center text-amber-600 dark:text-amber-400">
              <Zap className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-slate-900 dark:text-white">
              {totalUnpaidAmount.toLocaleString()} ETB
            </span>
          </div>
          <p className="mt-1 text-xs text-amber-600 dark:text-amber-400 font-medium">
            {unpaidBills.length} invoices pending settlement
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-sm">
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
              Active Guards & Cleaners
            </span>
          </div>
          <p className="mt-1 text-xs text-indigo-600 dark:text-indigo-400 font-medium">
            {scheduledShiftsCount} shifts scheduled this week
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Site Clinic & First Aid
            </span>
            <div className="w-8 h-8 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
              <Activity className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-slate-900 dark:text-white">
              {medicalClaimsCount}
            </span>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Medical Log Entries
            </span>
          </div>
          <Link
            href="/general-service/health"
            className="mt-1 text-xs text-emerald-600 dark:text-emerald-400 font-medium inline-flex items-center hover:underline"
          >
            Open First Aid Station Hub <ChevronRight className="w-3 h-3 ml-0.5" />
          </Link>
        </div>
      </div>

      {/* Action Control Bar */}
      <div className="bg-white dark:bg-slate-900 p-4 rounded-xl shadow-sm border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-4">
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

        <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto justify-end">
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
      <div className="flex border-b border-slate-200 dark:border-slate-800 gap-6 text-sm">
        <button
          onClick={() => setActiveTab("requests")}
          className={`pb-3 font-semibold transition-colors flex items-center gap-2 ${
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
          className={`pb-3 font-semibold transition-colors flex items-center gap-2 ${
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
          className={`pb-3 font-semibold transition-colors flex items-center gap-2 ${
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
          className={`pb-3 font-semibold transition-colors flex items-center gap-2 ${
            activeTab === "tariffs"
              ? "border-b-2 border-blue-600 text-blue-600 dark:text-blue-400"
              : "text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
          }`}
        >
          <FileCheck className="w-4 h-4" />
          Statutory Utility & Safety Matrix
        </button>
      </div>

      {/* TAB 1: FACILITY REQUESTS */}
      {activeTab === "requests" && (
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm">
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
                    No facility tickets found.
                  </td>
                </tr>
              ) : (
                filteredRequests.map((req) => (
                  <tr key={req.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/40">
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
                        {req.category}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-slate-700 dark:text-slate-300 font-medium">
                      {req.requestor.firstName} {req.requestor.lastName}
                    </td>
                    <td className="py-3 px-4 text-slate-500 dark:text-slate-400">
                      {new Date(req.createdAt).toLocaleDateString()}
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
      )}

      {/* TAB 2: UTILITIES */}
      {activeTab === "utilities" && (
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 font-semibold uppercase tracking-wider">
              <tr>
                <th className="py-3 px-4">Utility Type</th>
                <th className="py-3 px-4">Billing Period</th>
                <th className="py-3 px-4">Due Date</th>
                <th className="py-3 px-4 text-right">Amount (ETB)</th>
                <th className="py-3 px-4 text-center">Status</th>
                <th className="py-3 px-4 text-right">Settlement</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {bills.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-400">
                    No utility bills logged.
                  </td>
                </tr>
              ) : (
                bills.map((bill) => (
                  <tr key={bill.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/40">
                    <td className="py-3 px-4 font-bold text-slate-900 dark:text-white flex items-center gap-2">
                      {utilityIcon(bill.utilityType)}
                      <span>{bill.utilityType}</span>
                    </td>
                    <td className="py-3 px-4 text-slate-700 dark:text-slate-300 font-medium">
                      {bill.billingPeriod}
                    </td>
                    <td className="py-3 px-4 text-slate-500 dark:text-slate-400">
                      {new Date(bill.dueDate).toLocaleDateString()}
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-bold text-slate-900 dark:text-white">
                      {Number(bill.amount).toLocaleString()} ETB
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
      )}

      {/* TAB 3: SECURITY & JANITORIAL SHIFTS */}
      {activeTab === "security" && (
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 font-semibold uppercase tracking-wider">
              <tr>
                <th className="py-3 px-4">Staff Member</th>
                <th className="py-3 px-4">Designation</th>
                <th className="py-3 px-4">Duty Location</th>
                <th className="py-3 px-4">Shift Type</th>
                <th className="py-3 px-4">Shift Timing</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {shifts.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-400">
                    No shifts currently scheduled.
                  </td>
                </tr>
              ) : (
                shifts.map((shift) => (
                  <tr key={shift.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/40">
                    <td className="py-3 px-4">
                      <div className="font-bold text-slate-900 dark:text-white">
                        {shift.staff.firstName} {shift.staff.lastName}
                      </div>
                      <div className="text-[10px] font-mono text-slate-400">
                        {shift.staff.staffCode}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-slate-600 dark:text-slate-300">
                      {shift.staff.role}
                      {shift.staff.agencyName && (
                        <span className="text-[10px] text-slate-400 block">
                          Agency: {shift.staff.agencyName}
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 font-medium text-blue-600 dark:text-blue-400">
                      {shift.location}
                    </td>
                    <td className="py-3 px-4">
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                        {shift.shiftType}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-slate-500 dark:text-slate-400">
                      {new Date(shift.startTime).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}{" "}
                      -{" "}
                      {new Date(shift.endTime).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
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
                        <span className="text-slate-400 text-xs">Completed</span>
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
          <div className="bg-white dark:bg-slate-900 p-6 rounded-xl border border-slate-200 dark:border-slate-800 space-y-4">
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
                <p>
                  Energy charge: <strong>2.89 ETB/kWh</strong> + Monthly Service Charge: <strong>112.50 ETB</strong>. Standard tariff applied to TNT HQ and administrative site offices.
                </p>
              </div>
              <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-lg border border-slate-100 dark:border-slate-800">
                <h4 className="font-bold text-slate-900 dark:text-white mb-1">
                  Industrial High Voltage (15kV / 33kV)
                </h4>
                <p>
                  Kality Central Workshop & Crushing Plant: <strong>2.15 ETB/kWh</strong> + Demand Charge of <strong>185 ETB/kVA/month</strong>. Backup diesel generation logged for load-shedding reconciliation.
                </p>
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 p-6 rounded-xl border border-slate-200 dark:border-slate-800 space-y-4">
            <div className="flex items-center gap-3 text-blue-600 dark:text-blue-400">
              <Droplet className="w-6 h-6" />
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                AAWSA & Workplace Health Standards
              </h3>
            </div>
            <div className="space-y-3 text-xs text-slate-600 dark:text-slate-300">
              <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-lg border border-slate-100 dark:border-slate-800">
                <h4 className="font-bold text-slate-900 dark:text-white mb-1">
                  Addis Ababa Water & Sewerage Commercial Rates
                </h4>
                <p>
                  Tiered tariff from <strong>38.00 ETB to 68.00 ETB per m³</strong> with statutory 100% sewerage surcharge. Bulk construction site water sourced from permitted boreholes with quarterly water quality tests.
                </p>
              </div>
              <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-lg border border-slate-100 dark:border-slate-800">
                <h4 className="font-bold text-slate-900 dark:text-white mb-1">
                  Ministry of Labour & Skills (MoLS) Guardhouse & Sanitation
                </h4>
                <p>
                  Security sentry stations must feature weatherproof enclosures, potable drinking water, and immediate radio communication to project emergency response teams.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

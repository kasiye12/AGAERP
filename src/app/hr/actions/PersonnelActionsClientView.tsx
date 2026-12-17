"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import {
  Users,
  Search,
  Filter,
  ArrowRightLeft,
  UserX,
  UserCheck,
  TrendingUp,
  RotateCcw,
  Plane,
  Receipt,
  FileCheck2,
  Edit3,
  CreditCard,
  Luggage,
  Calendar,
  Building2,
  MapPin,
  Clock,
  Sparkles,
  Plus,
  Printer,
  ShieldCheck,
  AlertTriangle,
  Eye,
  CheckCircle2,
  DollarSign,
  Download,
  Share2,
  Briefcase,
  Layers,
  ChevronRight,
  ShieldAlert,
  FileText,
  Scale,
  Ban,
} from "lucide-react";
import { formatDeterministicDate } from "@/lib/dateUtils";
import {
  TransferEmployeeModal,
  AbscondingModal,
  CancellationRequestModal,
  CancelEmployeeModal,
  PromoteEmployeeModal,
  RehireEmployeeModal,
  SalaryAdjustmentModal,
  ActingDelegationModal,
  SuspensionReinstatementModal,
  PassportControlModal,
  ReimbursementRequestModal,
  AirlineTicketRequestModal,
  AirlineTicketIssueModal,
  EmployeeBulkTransferModal,
  EmployeeChangeRequestModal,
  OfficialPersonnelSlipModal,
} from "./PersonnelActionModals";
import { approveReimbursementRequest } from "./actions";
import { SearchableSelect } from "@/components/common/SearchableSelect";

interface Employee {
  id: string;
  employeeCode: string;
  firstName: string;
  lastName: string;
  nameAmharic?: string | null;
  position: string;
  positionAmharic?: string | null;
  department: string;
  departmentAmharic?: string | null;
  basicSalary: number;
  hireDate?: string;
  location?: string | null;
  status: string;
  employmentType?: string | null;
  projectId?: string | null;
  projectName?: string | null;
  isPensionExempt?: boolean;
  pensionExemptReason?: string | null;
  hasOtherCompanyPension?: boolean;
  previousExitDate?: string | null;
  previousExitDateEth?: string | null;
  previousPosition?: string | null;
  previousServiceYears?: number | null;
}

interface Project {
  id: string;
  code: string;
  name: string;
  location?: string | null;
}

interface ActionRecord {
  id: string;
  actionNumber: string;
  actionType: string;
  title: string;
  status: string;
  effectiveDate: string | Date;
  employeeId: string;
  employee: {
    id: string;
    employeeCode: string;
    firstName: string;
    lastName: string;
    position: string;
    department: string;
    basicSalary: number;
  };
  fromProjectName?: string | null;
  toProjectName?: string | null;
  fromLocation?: string | null;
  toLocation?: string | null;
  transferAllowance?: number | null;
  housingType?: string | null;
  bulkBatchRef?: string | null;
  previousPosition?: string | null;
  newPosition?: string | null;
  previousGrade?: string | null;
  newGrade?: string | null;
  previousSalary?: number | null;
  newSalary?: number | null;
  salaryIncrement?: number | null;
  lastDutyDate?: string | Date | null;
  policeReportRef?: string | null;
  payrollFrozen?: boolean;
  unreturnedAssets?: string | null;
  cancellationType?: string | null;
  noticePeriodDays?: number | null;
  clearanceRef?: string | null;
  netSettlement?: number | null;
  rehireDesignation?: string | null;
  rehireSalary?: number | null;
  changeField?: string | null;
  oldValue?: string | null;
  newValue?: string | null;
  reason?: string | null;
  remarks?: string | null;
  requestedBy?: string | null;
  approvedBy?: string | null;
  approvedAt?: string | Date | null;
  officialLetterRef?: string | null;
  previousServiceYears?: number | null;
}

interface PassportRecord {
  id: string;
  recordNumber: string;
  employeeId: string;
  employee: {
    id: string;
    employeeCode: string;
    firstName: string;
    lastName: string;
    position: string;
  };
  passportNumber: string;
  nationality: string;
  expiryDate: string | Date;
  custodyStatus: string;
  safeBoxLocation?: string | null;
  releasedDate?: string | Date | null;
  releasedTo?: string | null;
  releaseReason?: string | null;
  expectedReturnDate?: string | Date | null;
  visaNumber?: string | null;
  visaExpiryDate?: string | Date | null;
  workPermitNumber?: string | null;
  workPermitExpiry?: string | Date | null;
  remarks?: string | null;
}

interface ReimbursementItem {
  id: string;
  claimNumber: string;
  employeeId: string;
  employee: {
    id: string;
    employeeCode: string;
    firstName: string;
    lastName: string;
    position: string;
  };
  category: string;
  title: string;
  description: string;
  expenseDate: string | Date;
  amount: number;
  currency: string;
  receiptInvoiceNo?: string | null;
  merchantName?: string | null;
  projectName?: string | null;
  status: string;
  approvedAmount?: number | null;
  paymentVoucherNo?: string | null;
  paymentDate?: string | Date | null;
  approvedBy?: string | null;
}

interface AirlineTicketItem {
  id: string;
  requestNumber: string;
  employeeId: string;
  employee: {
    id: string;
    employeeCode: string;
    firstName: string;
    lastName: string;
    position: string;
  };
  tripType: string;
  purpose: string;
  urgency: string;
  departureCity: string;
  destinationCity: string;
  departureDate: string | Date;
  returnDate?: string | Date | null;
  travelClass: string;
  passengerCount: number;
  status: string;
  airlineName?: string | null;
  flightNumber?: string | null;
  pnrNumber?: string | null;
  eTicketNumber?: string | null;
  ticketFare?: number | null;
  baggageAllowance?: string | null;
  issuedAt?: string | Date | null;
  issuedBy?: string | null;
  ticketNotes?: string | null;
}

export default function PersonnelActionsClientView({
  actions,
  passports,
  reimbursements,
  tickets,
  employees,
  projects,
  departments = [],
  positions = [],
  initialAction,
  initialEmployeeId,
}: {
  actions: ActionRecord[];
  passports: PassportRecord[];
  reimbursements: ReimbursementItem[];
  tickets: AirlineTicketItem[];
  employees: Employee[];
  projects: Project[];
  departments?: string[];
  positions?: string[];
  initialAction?: string;
  initialEmployeeId?: string;
}) {
  const [activeTab, setActiveTab] = useState<
    "activity" | "transfers" | "career" | "passports" | "reimbursements" | "ticketing"
  >("activity");

  const [searchQuery, setSearchQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState("ALL");

  // Modal visibility states
  const [showTransferModal, setShowTransferModal] = useState(false);
  const [showBulkTransferModal, setShowBulkTransferModal] = useState(false);
  const [showAbscondingModal, setShowAbscondingModal] = useState(false);
  const [showCancellationReqModal, setShowCancellationReqModal] = useState(false);
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [showPromoteModal, setShowPromoteModal] = useState(false);
  const [showRehireModal, setShowRehireModal] = useState(initialAction === "REHIRE");
  const [showSalaryAdjModal, setShowSalaryAdjModal] = useState(initialAction === "SALARY_ADJUSTMENT");
  const [showDelegationModal, setShowDelegationModal] = useState(initialAction === "ACTING_DELEGATION");
  const [showSuspensionModal, setShowSuspensionModal] = useState(initialAction === "SUSPENSION");
  const [showPassportModal, setShowPassportModal] = useState(false);
  const [showReimbursementModal, setShowReimbursementModal] = useState(false);
  const [showTicketReqModal, setShowTicketReqModal] = useState(false);
  const [selectedTicketToIssue, setSelectedTicketToIssue] = useState<AirlineTicketItem | null>(null);
  const [showChangeReqModal, setShowChangeReqModal] = useState(false);
  const [selectedActionToPrint, setSelectedActionToPrint] = useState<ActionRecord | null>(null);

  // Compute KPIs
  const totalActionsCount = actions.length;
  const pendingApprovalsCount = actions.filter((a) => a.status === "PENDING").length;
  const transferCount = actions.filter((a) => a.actionType.includes("TRANSFER")).length;
  
  // Passport expiry within 30 days radar
  const urgentPassportsCount = useMemo(() => {
    const now = new Date().getTime();
    const thirtyDaysMs = 30 * 24 * 60 * 60 * 1000;
    return passports.filter((p) => {
      const exp = new Date(p.expiryDate).getTime();
      return exp - now <= thirtyDaysMs && exp >= now;
    }).length;
  }, [passports]);

  const pendingReimbCount = reimbursements.filter((r) => r.status === "PENDING").length;
  const pendingTicketCount = tickets.filter((t) => t.status === "REQUESTED").length;

  // Filtered Actions
  const filteredActions = useMemo(() => {
    return actions.filter((a) => {
      const matchesSearch =
        a.actionNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
        a.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        `${a.employee.firstName} ${a.employee.lastName}`.toLowerCase().includes(searchQuery.toLowerCase()) ||
        a.employee.employeeCode.toLowerCase().includes(searchQuery.toLowerCase());

      const matchesType = typeFilter === "ALL" || a.actionType === typeFilter;
      return matchesSearch && matchesType;
    });
  }, [actions, searchQuery, typeFilter]);

  async function handleApproveReimbursement(claimId: string) {
    if (!confirm("Approve this reimbursement claim and generate Payment Voucher PV-01 for disbursement?")) return;
    const res = await approveReimbursementRequest(claimId);
    if (res.success) {
      alert(`Claim approved! Payment Voucher reference: ${res.paymentVoucherNo}`);
    } else {
      alert(res.error);
    }
  }

  return (
    <div className="p-4 sm:p-8 max-w-[1600px] mx-auto space-y-6">
      {/* 1. Header Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white rounded-3xl p-6 sm:p-8 shadow-xl border border-indigo-900/40 relative overflow-hidden">
        <div className="absolute right-0 top-0 bottom-0 w-96 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-indigo-500/10 via-blue-500/5 to-transparent pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <span className="px-3 py-1 rounded-full text-xs font-bold tracking-wider uppercase bg-indigo-500/20 text-indigo-300 border border-indigo-400/30 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" />
                Phase 161 Enterprise HR
              </span>
              <span className="px-3 py-1 rounded-full text-xs font-semibold bg-emerald-500/20 text-emerald-300 border border-emerald-400/30">
                16 Lifecycle Operations
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white flex items-center gap-3">
              Personnel Lifecycle & Mobility Operations
              <span className="text-sm font-normal text-slate-300">| የሰራተኞች አስተዳደር እና ዝውውር</span>
            </h1>
            <p className="text-sm text-slate-300 mt-1 max-w-3xl">
              Centralized operational console for construction personnel mobility: Project Transfers, AWOL/Absconding notices, Resignations & Exit Settlements, Promotions, Passport custody, Expense Reimbursements, and Airline travel ticketing.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => setShowTransferModal(true)}
              className="px-3.5 py-2 text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white rounded-xl shadow-lg flex items-center gap-1.5 transition"
            >
              <ArrowRightLeft className="w-4 h-4" />
              Transfer
            </button>
            <button
              onClick={() => setShowBulkTransferModal(true)}
              className="px-3.5 py-2 text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl shadow-lg flex items-center gap-1.5 transition"
            >
              <Users className="w-4 h-4" />
              Bulk Transfer
            </button>
            <button
              onClick={() => setShowPromoteModal(true)}
              className="px-3.5 py-2 text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl shadow-lg flex items-center gap-1.5 transition"
            >
              <TrendingUp className="w-4 h-4" />
              Promote
            </button>
            <button
              onClick={() => setShowReimbursementModal(true)}
              className="px-3.5 py-2 text-xs font-bold bg-amber-600 hover:bg-amber-700 text-white rounded-xl shadow-lg flex items-center gap-1.5 transition"
            >
              <Receipt className="w-4 h-4" />
              Reimburse
            </button>
            <button
              onClick={() => setShowTicketReqModal(true)}
              className="px-3.5 py-2 text-xs font-bold bg-sky-600 hover:bg-sky-700 text-white rounded-xl shadow-lg flex items-center gap-1.5 transition"
            >
              <Plane className="w-4 h-4" />
              Flight Ticket
            </button>
          </div>
        </div>
      </div>

      {/* 2. Executive KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 mb-1">
            <span className="text-xs font-bold uppercase tracking-wider">Total Actions</span>
            <Layers className="w-4 h-4 text-blue-600" />
          </div>
          <div className="text-2xl font-black text-slate-900">{totalActionsCount}</div>
          <div className="text-[11px] text-slate-500 mt-0.5">Logged across all projects</div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 mb-1">
            <span className="text-xs font-bold uppercase tracking-wider">Pending Action</span>
            <Clock className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-2xl font-black text-amber-600">{pendingApprovalsCount}</div>
          <div className="text-[11px] text-slate-500 mt-0.5">Awaiting HR / PM sign-off</div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 mb-1">
            <span className="text-xs font-bold uppercase tracking-wider">Site Transfers</span>
            <ArrowRightLeft className="w-4 h-4 text-indigo-600" />
          </div>
          <div className="text-2xl font-black text-indigo-700">{transferCount}</div>
          <div className="text-[11px] text-slate-500 mt-0.5">Depot & project relocations</div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 mb-1">
            <span className="text-xs font-bold uppercase tracking-wider">Passport Custody</span>
            <CreditCard className="w-4 h-4 text-purple-600" />
          </div>
          <div className="text-2xl font-black text-purple-700">{passports.length}</div>
          <div className="text-[11px] text-slate-500 mt-0.5">
            {urgentPassportsCount > 0 ? (
              <span className="text-red-600 font-bold flex items-center gap-1">
                <AlertTriangle className="w-3 h-3" /> {urgentPassportsCount} Expiring &lt;30d
              </span>
            ) : (
              "Safe box verified"
            )}
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 mb-1">
            <span className="text-xs font-bold uppercase tracking-wider">Reimbursements</span>
            <Receipt className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-black text-emerald-700">{reimbursements.length}</div>
          <div className="text-[11px] text-slate-500 mt-0.5">
            {pendingReimbCount > 0 ? `${pendingReimbCount} pending payment` : "All paid via PV-01"}
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 mb-1">
            <span className="text-xs font-bold uppercase tracking-wider">Flight Tickets</span>
            <Plane className="w-4 h-4 text-sky-600" />
          </div>
          <div className="text-2xl font-black text-sky-700">{tickets.length}</div>
          <div className="text-[11px] text-slate-500 mt-0.5">
            {pendingTicketCount > 0 ? `${pendingTicketCount} awaiting issue` : "Tickets issued"}
          </div>
        </div>
      </div>

      {/* 3. Comprehensive Quick Actions Palette (All 13 Operations) */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
        <div className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3 flex items-center justify-between">
          <span>Action Dispatcher (የአሰራር ማዕከል - 16 ኦፕሬሽኖች)</span>
          <span className="text-[11px] text-slate-400 font-normal">Click any tile to launch specialized intake workflow</span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
          <button
            onClick={() => setActiveTab("activity")}
            className="p-2.5 rounded-xl border border-slate-200 hover:border-blue-400 hover:bg-blue-50/50 text-left transition flex flex-col justify-between group"
          >
            <div className="flex items-center justify-between mb-1.5">
              <Layers className="w-4 h-4 text-slate-600 group-hover:text-blue-600" />
              <span className="text-[10px] font-bold text-slate-400">#1</span>
            </div>
            <div>
              <div className="text-xs font-bold text-slate-900 group-hover:text-blue-700">General Activity</div>
              <div className="text-[10px] text-slate-500 truncate">Audit timeline feed</div>
            </div>
          </button>

          <button
            onClick={() => setShowTransferModal(true)}
            className="p-2.5 rounded-xl border border-slate-200 hover:border-blue-400 hover:bg-blue-50/50 text-left transition flex flex-col justify-between group"
          >
            <div className="flex items-center justify-between mb-1.5">
              <ArrowRightLeft className="w-4 h-4 text-blue-600 group-hover:scale-110" />
              <span className="text-[10px] font-bold text-slate-400">#2</span>
            </div>
            <div>
              <div className="text-xs font-bold text-slate-900 group-hover:text-blue-700">Transfer Employee</div>
              <div className="text-[10px] text-slate-500 truncate">Project to project</div>
            </div>
          </button>

          <button
            onClick={() => setShowBulkTransferModal(true)}
            className="p-2.5 rounded-xl border border-slate-200 hover:border-indigo-400 hover:bg-indigo-50/50 text-left transition flex flex-col justify-between group"
          >
            <div className="flex items-center justify-between mb-1.5">
              <Users className="w-4 h-4 text-indigo-600 group-hover:scale-110" />
              <span className="text-[10px] font-bold text-slate-400">#12</span>
            </div>
            <div>
              <div className="text-xs font-bold text-slate-900 group-hover:text-indigo-700">Bulk Transfer</div>
              <div className="text-[10px] text-slate-500 truncate">Crew mass mobilization</div>
            </div>
          </button>

          <button
            onClick={() => setShowAbscondingModal(true)}
            className="p-2.5 rounded-xl border border-slate-200 hover:border-red-400 hover:bg-red-50/50 text-left transition flex flex-col justify-between group"
          >
            <div className="flex items-center justify-between mb-1.5">
              <UserX className="w-4 h-4 text-red-600 group-hover:scale-110" />
              <span className="text-[10px] font-bold text-slate-400">#3</span>
            </div>
            <div>
              <div className="text-xs font-bold text-slate-900 group-hover:text-red-700">Absconding (AWOL)</div>
              <div className="text-[10px] text-slate-500 truncate">Freeze salary & notify</div>
            </div>
          </button>

          <button
            onClick={() => setShowCancellationReqModal(true)}
            className="p-2.5 rounded-xl border border-slate-200 hover:border-amber-400 hover:bg-amber-50/50 text-left transition flex flex-col justify-between group"
          >
            <div className="flex items-center justify-between mb-1.5">
              <FileCheck2 className="w-4 h-4 text-amber-600 group-hover:scale-110" />
              <span className="text-[10px] font-bold text-slate-400">#4</span>
            </div>
            <div>
              <div className="text-xs font-bold text-slate-900 group-hover:text-amber-700">Cancellation Req</div>
              <div className="text-[10px] text-slate-500 truncate">Exit clearance start</div>
            </div>
          </button>

          <button
            onClick={() => setShowCancelModal(true)}
            className="p-2.5 rounded-xl border border-slate-200 hover:border-red-400 hover:bg-red-50/50 text-left transition flex flex-col justify-between group"
          >
            <div className="flex items-center justify-between mb-1.5">
              <UserX className="w-4 h-4 text-red-700 group-hover:scale-110" />
              <span className="text-[10px] font-bold text-slate-400">
                #5 ({actions.filter((a) => a.actionType === "CANCELLATION_REQUEST" && a.status !== "COMPLETED" && a.status !== "REJECTED").length})
              </span>
            </div>
            <div>
              <div className="text-xs font-bold text-slate-900 group-hover:text-red-700">Cancel Employee</div>
              <div className="text-[10px] text-slate-500 truncate">Finalize requested exit</div>
            </div>
          </button>

          <button
            onClick={() => setShowPromoteModal(true)}
            className="p-2.5 rounded-xl border border-slate-200 hover:border-emerald-400 hover:bg-emerald-50/50 text-left transition flex flex-col justify-between group"
          >
            <div className="flex items-center justify-between mb-1.5">
              <TrendingUp className="w-4 h-4 text-emerald-600 group-hover:scale-110" />
              <span className="text-[10px] font-bold text-slate-400">#6</span>
            </div>
            <div>
              <div className="text-xs font-bold text-slate-900 group-hover:text-emerald-700">Promote Employee</div>
              <div className="text-[10px] text-slate-500 truncate">Grade & salary bump</div>
            </div>
          </button>

          <button
            onClick={() => setShowRehireModal(true)}
            className="p-2.5 rounded-xl border border-slate-200 hover:border-indigo-400 hover:bg-indigo-50/50 text-left transition flex flex-col justify-between group"
          >
            <div className="flex items-center justify-between mb-1.5">
              <RotateCcw className="w-4 h-4 text-indigo-600 group-hover:scale-110" />
              <span className="text-[10px] font-bold text-slate-400">#7</span>
            </div>
            <div>
              <div className="text-xs font-bold text-slate-900 group-hover:text-indigo-700">Rehire Employee</div>
              <div className="text-[10px] text-slate-500 truncate">Reactivate past staff</div>
            </div>
          </button>

          <button
            onClick={() => setShowPassportModal(true)}
            className="p-2.5 rounded-xl border border-slate-200 hover:border-purple-400 hover:bg-purple-50/50 text-left transition flex flex-col justify-between group"
          >
            <div className="flex items-center justify-between mb-1.5">
              <CreditCard className="w-4 h-4 text-purple-600 group-hover:scale-110" />
              <span className="text-[10px] font-bold text-slate-400">#8</span>
            </div>
            <div>
              <div className="text-xs font-bold text-slate-900 group-hover:text-purple-700">Passport Control</div>
              <div className="text-[10px] text-slate-500 truncate">Safe box & visa radar</div>
            </div>
          </button>

          <button
            onClick={() => setShowReimbursementModal(true)}
            className="p-2.5 rounded-xl border border-slate-200 hover:border-emerald-400 hover:bg-emerald-50/50 text-left transition flex flex-col justify-between group"
          >
            <div className="flex items-center justify-between mb-1.5">
              <Receipt className="w-4 h-4 text-emerald-600 group-hover:scale-110" />
              <span className="text-[10px] font-bold text-slate-400">#9</span>
            </div>
            <div>
              <div className="text-xs font-bold text-slate-900 group-hover:text-emerald-700">Reimbursement</div>
              <div className="text-[10px] text-slate-500 truncate">Site emergency claim</div>
            </div>
          </button>

          <button
            onClick={() => setShowTicketReqModal(true)}
            className="p-2.5 rounded-xl border border-slate-200 hover:border-sky-400 hover:bg-sky-50/50 text-left transition flex flex-col justify-between group"
          >
            <div className="flex items-center justify-between mb-1.5">
              <Plane className="w-4 h-4 text-sky-600 group-hover:scale-110" />
              <span className="text-[10px] font-bold text-slate-400">#10</span>
            </div>
            <div>
              <div className="text-xs font-bold text-slate-900 group-hover:text-sky-700">Ticket Request</div>
              <div className="text-[10px] text-slate-500 truncate">Flight requisition</div>
            </div>
          </button>

          <button
            onClick={() => setActiveTab("ticketing")}
            className="p-2.5 rounded-xl border border-slate-200 hover:border-sky-400 hover:bg-sky-50/50 text-left transition flex flex-col justify-between group"
          >
            <div className="flex items-center justify-between mb-1.5">
              <Luggage className="w-4 h-4 text-sky-700 group-hover:scale-110" />
              <span className="text-[10px] font-bold text-slate-400">#11</span>
            </div>
            <div>
              <div className="text-xs font-bold text-slate-900 group-hover:text-sky-700">Ticket Issue</div>
              <div className="text-[10px] text-slate-500 truncate">PNR & e-ticket book</div>
            </div>
          </button>

          <button
            onClick={() => setShowChangeReqModal(true)}
            className="p-2.5 rounded-xl border border-slate-200 hover:border-teal-400 hover:bg-teal-50/50 text-left transition flex flex-col justify-between group"
          >
            <div className="flex items-center justify-between mb-1.5">
              <Edit3 className="w-4 h-4 text-teal-600 group-hover:scale-110" />
              <span className="text-[10px] font-bold text-slate-400">#13</span>
            </div>
            <div>
              <div className="text-xs font-bold text-slate-900 group-hover:text-teal-700">Change Request</div>
              <div className="text-[10px] text-slate-500 truncate">Bank CBE, Contacts</div>
            </div>
          </button>

          <button
            onClick={() => setShowSalaryAdjModal(true)}
            className="p-2.5 rounded-xl border border-slate-200 hover:border-emerald-400 hover:bg-emerald-50/50 text-left transition flex flex-col justify-between group"
          >
            <div className="flex items-center justify-between mb-1.5">
              <DollarSign className="w-4 h-4 text-emerald-600 group-hover:scale-110" />
              <span className="text-[10px] font-bold text-slate-400">#14</span>
            </div>
            <div>
              <div className="text-xs font-bold text-slate-900 group-hover:text-emerald-700">Salary / Per-Diem Adj</div>
              <div className="text-[10px] text-slate-500 truncate">Gross, Tax &amp; 7% Pension</div>
            </div>
          </button>

          <button
            onClick={() => setShowDelegationModal(true)}
            className="p-2.5 rounded-xl border border-slate-200 hover:border-violet-400 hover:bg-violet-50/50 text-left transition flex flex-col justify-between group"
          >
            <div className="flex items-center justify-between mb-1.5">
              <Scale className="w-4 h-4 text-violet-600 group-hover:scale-110" />
              <span className="text-[10px] font-bold text-slate-400">#15</span>
            </div>
            <div>
              <div className="text-xs font-bold text-slate-900 group-hover:text-violet-700">Acting Delegation</div>
              <div className="text-[10px] text-slate-500 truncate">Temporary authority (ውክልና)</div>
            </div>
          </button>

          <button
            onClick={() => setShowSuspensionModal(true)}
            className="p-2.5 rounded-xl border border-slate-200 hover:border-rose-400 hover:bg-rose-50/50 text-left transition flex flex-col justify-between group"
          >
            <div className="flex items-center justify-between mb-1.5">
              <Ban className="w-4 h-4 text-rose-600 group-hover:scale-110" />
              <span className="text-[10px] font-bold text-slate-400">#16</span>
            </div>
            <div>
              <div className="text-xs font-bold text-slate-900 group-hover:text-rose-700">Suspend / Reinstate</div>
              <div className="text-[10px] text-slate-500 truncate">Art. 27.4 &amp; Return to Work</div>
            </div>
          </button>

          <button
            onClick={() => {
              if (actions.length > 0) setSelectedActionToPrint(actions[0]);
            }}
            className="p-2.5 rounded-xl border border-slate-200 hover:border-slate-400 hover:bg-slate-50 text-left transition flex flex-col justify-between group"
          >
            <div className="flex items-center justify-between mb-1.5">
              <Printer className="w-4 h-4 text-slate-700 group-hover:scale-110" />
              <span className="text-[10px] font-bold text-slate-400">PDF</span>
            </div>
            <div>
              <div className="text-xs font-bold text-slate-900 group-hover:text-slate-700">Print Form</div>
              <div className="text-[10px] text-slate-500 truncate">Official Action Form</div>
            </div>
          </button>

          <Link
            href="/hr/letters"
            className="p-2.5 rounded-xl border border-blue-200 bg-blue-50/40 hover:border-blue-400 hover:bg-blue-50 text-left transition flex flex-col justify-between group"
          >
            <div className="flex items-center justify-between mb-1.5">
              <FileText className="w-4 h-4 text-blue-600 group-hover:scale-110" />
              <span className="text-[10px] font-bold text-blue-600">LETTERS</span>
            </div>
            <div>
              <div className="text-xs font-bold text-blue-900">HR Official Letters</div>
              <div className="text-[10px] text-blue-700 truncate">18 TNT Bilingual Templates</div>
            </div>
          </Link>
        </div>
      </div>

      {/* 4. Tab Navigation */}
      <div className="flex border-b border-slate-200 gap-2 overflow-x-auto text-sm">
        <button
          onClick={() => setActiveTab("activity")}
          className={`pb-3 px-4 font-bold border-b-2 flex items-center gap-2 whitespace-nowrap transition ${
            activeTab === "activity"
              ? "border-blue-600 text-blue-600"
              : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          <Layers className="w-4 h-4" />
          General Activity ({actions.length})
        </button>
        <button
          onClick={() => setActiveTab("transfers")}
          className={`pb-3 px-4 font-bold border-b-2 flex items-center gap-2 whitespace-nowrap transition ${
            activeTab === "transfers"
              ? "border-blue-600 text-blue-600"
              : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          <ArrowRightLeft className="w-4 h-4" />
          Transfers & Mobilization Desk
        </button>
        <button
          onClick={() => setActiveTab("career")}
          className={`pb-3 px-4 font-bold border-b-2 flex items-center gap-2 whitespace-nowrap transition ${
            activeTab === "career"
              ? "border-blue-600 text-blue-600"
              : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          <TrendingUp className="w-4 h-4" />
          Career & Exit Desk (Promote/Exit/AWOL)
        </button>
        <button
          onClick={() => setActiveTab("passports")}
          className={`pb-3 px-4 font-bold border-b-2 flex items-center gap-2 whitespace-nowrap transition ${
            activeTab === "passports"
              ? "border-blue-600 text-blue-600"
              : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          <CreditCard className="w-4 h-4" />
          Passport Control ({passports.length})
        </button>
        <button
          onClick={() => setActiveTab("reimbursements")}
          className={`pb-3 px-4 font-bold border-b-2 flex items-center gap-2 whitespace-nowrap transition ${
            activeTab === "reimbursements"
              ? "border-blue-600 text-blue-600"
              : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          <Receipt className="w-4 h-4" />
          Expense Reimbursements ({reimbursements.length})
        </button>
        <button
          onClick={() => setActiveTab("ticketing")}
          className={`pb-3 px-4 font-bold border-b-2 flex items-center gap-2 whitespace-nowrap transition ${
            activeTab === "ticketing"
              ? "border-blue-600 text-blue-600"
              : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          <Plane className="w-4 h-4" />
          Airline Ticketing ({tickets.length})
        </button>
      </div>

      {/* 5. Tab Content Panes */}

      {/* TAB 1: GENERAL ACTIVITY FEED */}
      {activeTab === "activity" && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-white p-3 rounded-2xl border border-slate-200">
            <div className="relative w-full sm:w-80">
              <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
              <input
                type="text"
                placeholder="Search action number, employee, project..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full text-xs pl-9 pr-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div className="flex items-center gap-2 w-full sm:w-64">
              <Filter className="w-4 h-4 text-slate-400 shrink-0" />
              <SearchableSelect
                size="sm"
                allowCustom={false}
                clearable={false}
                value={typeFilter}
                onChange={(val) => setTypeFilter(val || "ALL")}
                placeholder="All 16 Action Types"
                searchPlaceholder="Filter action type..."
                options={[
                  { value: "ALL", label: "All 16 Action Types" },
                  { value: "TRANSFER_EMPLOYEE", label: "Transfer Employee" },
                  { value: "BULK_TRANSFER", label: "Bulk Transfer" },
                  { value: "ABSCONDING_EMPLOYEE", label: "Absconding (AWOL)" },
                  { value: "CANCELLATION_REQUEST", label: "Cancellation Request" },
                  { value: "CANCEL_EMPLOYEE", label: "Cancel Employee / Exit" },
                  { value: "PROMOTE_EMPLOYEE", label: "Promote Employee" },
                  { value: "REHIRE_EMPLOYEE", label: "Rehire Employee" },
                  { value: "SALARY_ADJUSTMENT", label: "Salary & Per-Diem Adjustment" },
                  { value: "ACTING_DELEGATION", label: "Acting Delegation (ውክልና)" },
                  { value: "SUSPENSION", label: "Disciplinary Suspension (Art. 27.4)" },
                  { value: "REINSTATEMENT", label: "Return to Work / Reinstatement" },
                  { value: "CHANGE_REQUEST", label: "Employee Change Request" },
                ]}
              />
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase tracking-wider">
                  <tr>
                    <th className="py-3 px-4">Action Ref</th>
                    <th className="py-3 px-4">Operation Type</th>
                    <th className="py-3 px-4">Employee</th>
                    <th className="py-3 px-4">Action Summary</th>
                    <th className="py-3 px-4">Effective Date</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium">
                  {filteredActions.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="text-center py-12 text-slate-400">
                        No personnel actions found matching your criteria.
                      </td>
                    </tr>
                  ) : (
                    filteredActions.map((act) => (
                      <tr key={act.id} className="hover:bg-slate-50/80 transition">
                        <td className="py-3 px-4 font-mono font-bold text-blue-900">
                          {act.actionNumber}
                        </td>
                        <td className="py-3 px-4">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                              act.actionType === "TRANSFER_EMPLOYEE" || act.actionType === "BULK_TRANSFER"
                                ? "bg-blue-50 text-blue-700 border border-blue-200"
                                : act.actionType === "ABSCONDING_EMPLOYEE"
                                ? "bg-red-50 text-red-700 border border-red-200"
                                : act.actionType === "PROMOTE_EMPLOYEE"
                                ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                : act.actionType === "CANCEL_EMPLOYEE" || act.actionType === "CANCELLATION_REQUEST"
                                ? "bg-amber-50 text-amber-700 border border-amber-200"
                                : act.actionType === "REHIRE_EMPLOYEE"
                                ? "bg-indigo-50 text-indigo-700 border border-indigo-200"
                                : "bg-slate-100 text-slate-700"
                            }`}
                          >
                            {act.actionType.replace(/_/g, " ")}
                          </span>
                        </td>
                        <td className="py-3 px-4">
                          <div className="font-bold text-slate-900">
                            {act.employee.firstName} {act.employee.lastName}
                          </div>
                          <div className="text-[11px] text-slate-500 font-mono">
                            {act.employee.employeeCode} | {act.employee.position}
                          </div>
                        </td>
                        <td className="py-3 px-4 text-slate-800 max-w-xs truncate">
                          {act.title}
                        </td>
                        <td className="py-3 px-4 text-slate-600">
                          {formatDeterministicDate(act.effectiveDate)}
                        </td>
                        <td className="py-3 px-4">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              act.status === "APPROVED" || act.status === "COMPLETED"
                                ? "bg-emerald-100 text-emerald-800"
                                : act.status === "PENDING"
                                ? "bg-amber-100 text-amber-800"
                                : "bg-slate-100 text-slate-800"
                            }`}
                          >
                            {act.status}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <Link
                              href={
                                act.officialLetterRef
                                  ? `/hr/letters/${act.officialLetterRef}`
                                  : `/hr/letters?employeeId=${act.employeeId}&template=${
                                      act.actionType === "REHIRE_EMPLOYEE"
                                        ? "REHIRE"
                                        : act.actionType === "PROMOTE_EMPLOYEE"
                                        ? "PROMOTION"
                                        : act.actionType === "SALARY_ADJUSTMENT"
                                        ? "SALARY_ADJUSTMENT"
                                        : act.actionType === "ACTING_DELEGATION"
                                        ? "DELEGATION"
                                        : act.actionType === "SUSPENSION"
                                        ? "SUSPENSION"
                                        : act.actionType === "REINSTATEMENT"
                                        ? "REINSTATEMENT"
                                        : act.actionType === "CANCEL_EMPLOYEE"
                                        ? "TERMINATION"
                                        : act.actionType === "TRANSFER_EMPLOYEE" || act.actionType === "BULK_TRANSFER"
                                        ? "TRANSFER"
                                        : "EXPERIENCE"
                                    }`
                              }
                              className="px-2 py-1 text-xs font-bold text-indigo-700 hover:bg-indigo-50 rounded-lg transition inline-flex items-center gap-1"
                            >
                              <FileText className="w-3.5 h-3.5" />
                              {act.officialLetterRef ? "Open Letter" : "Draft Letter"}
                            </Link>
                            <button
                              onClick={() => setSelectedActionToPrint(act)}
                              className="px-2.5 py-1 text-xs font-bold text-blue-600 hover:text-blue-800 hover:bg-blue-50 rounded-lg transition inline-flex items-center gap-1"
                            >
                              <Printer className="w-3.5 h-3.5" />
                              Print Form
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* TNT Re-hiring & Status Reactivations + Salary/Delegation Summary */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                <h4 className="font-bold text-sm text-indigo-900 flex items-center gap-2">
                  <RotateCcw className="w-4 h-4 text-indigo-600" />
                  Re-hirings &amp; Duty Reinstatements (በድጋሜ ቅጥር)
                </h4>
                <button
                  onClick={() => setShowRehireModal(true)}
                  className="text-xs text-indigo-600 hover:underline font-bold"
                >
                  + Rehire Former Staff
                </button>
              </div>
              <div className="space-y-2.5">
                {actions.filter((a) => a.actionType === "REHIRE_EMPLOYEE" || a.actionType === "REINSTATEMENT").length === 0 ? (
                  <p className="text-xs text-slate-400 py-4 text-center">No re-hiring or reinstatement actions logged yet.</p>
                ) : (
                  actions
                    .filter((a) => a.actionType === "REHIRE_EMPLOYEE" || a.actionType === "REINSTATEMENT")
                    .slice(0, 8)
                    .map((r) => (
                      <div key={r.id} className="p-3 bg-indigo-50/50 border border-indigo-100 rounded-xl text-xs space-y-1">
                        <div className="flex justify-between font-bold text-slate-900">
                          <span>{r.employee.firstName} {r.employee.lastName} ({r.employee.employeeCode})</span>
                          <span className="font-mono text-indigo-700">{r.actionNumber}</span>
                        </div>
                        <div className="text-slate-600">
                          Role: <strong>{r.rehireDesignation || r.employee.position}</strong>
                          {r.toProjectName ? ` • Site: ${r.toProjectName}` : ""}
                        </div>
                        <div className="flex items-center justify-between text-[11px] text-slate-500">
                          <span>{r.rehireSalary ? `ETB ${Number(r.rehireSalary).toLocaleString()}` : r.actionType}</span>
                          {r.officialLetterRef && (
                            <Link href={`/hr/letters/${r.officialLetterRef}`} className="text-indigo-700 font-bold hover:underline">
                              View Rehire Letter &rarr;
                            </Link>
                          )}
                        </div>
                      </div>
                    ))
                )}
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                <h4 className="font-bold text-sm text-violet-900 flex items-center gap-2">
                  <Scale className="w-4 h-4 text-violet-600" />
                  Salary Adjustments, Delegations &amp; Suspensions
                </h4>
                <div className="flex gap-3 text-xs font-bold">
                  <button onClick={() => setShowSalaryAdjModal(true)} className="text-emerald-600 hover:underline">+ Salary Adj</button>
                  <button onClick={() => setShowDelegationModal(true)} className="text-violet-600 hover:underline">+ Delegate</button>
                  <button onClick={() => setShowSuspensionModal(true)} className="text-rose-600 hover:underline">+ Suspend</button>
                </div>
              </div>
              <div className="space-y-2.5">
                {actions.filter((a) => ["SALARY_ADJUSTMENT", "ACTING_DELEGATION", "SUSPENSION"].includes(a.actionType)).length === 0 ? (
                  <p className="text-xs text-slate-400 py-4 text-center">No salary adjustments, acting delegations, or suspensions logged yet.</p>
                ) : (
                  actions
                    .filter((a) => ["SALARY_ADJUSTMENT", "ACTING_DELEGATION", "SUSPENSION"].includes(a.actionType))
                    .slice(0, 8)
                    .map((x) => (
                      <div key={x.id} className="p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs space-y-1">
                        <div className="flex justify-between font-bold text-slate-900">
                          <span>{x.employee.firstName} {x.employee.lastName}</span>
                          <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-200 text-slate-800">{x.actionType.replace(/_/g, " ")}</span>
                        </div>
                        <div className="text-slate-600">{x.title}</div>
                        {x.officialLetterRef && (
                          <Link href={`/hr/letters/${x.officialLetterRef}`} className="text-indigo-700 font-bold hover:underline inline-block">
                            View Notice Letter &rarr;
                          </Link>
                        )}
                      </div>
                    ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: TRANSFERS & MOBILIZATION DESK */}
      {activeTab === "transfers" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between bg-white p-4 rounded-2xl border border-slate-200">
            <div>
              <h3 className="font-bold text-base text-slate-900">Inter-Project Site Relocation Desk</h3>
              <p className="text-xs text-slate-500">Track heavy machinery operators, engineers, and construction crews mobilized across project packages.</p>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setShowTransferModal(true)}
                className="px-4 py-2 text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white rounded-xl shadow-sm flex items-center gap-1.5"
              >
                <ArrowRightLeft className="w-4 h-4" />
                Single Transfer
              </button>
              <button
                onClick={() => setShowBulkTransferModal(true)}
                className="px-4 py-2 text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl shadow-sm flex items-center gap-1.5"
              >
                <Users className="w-4 h-4" />
                Bulk Crew Transfer
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {actions
              .filter((a) => a.actionType === "TRANSFER_EMPLOYEE" || a.actionType === "BULK_TRANSFER")
              .map((trf) => (
                <div key={trf.id} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3">
                  <div className="flex items-start justify-between">
                    <div>
                      <span className="font-mono text-xs font-bold text-blue-900 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                        {trf.actionNumber}
                      </span>
                      <h4 className="font-bold text-sm text-slate-900 mt-1.5">{trf.title}</h4>
                    </div>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                      {trf.status}
                    </span>
                  </div>

                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs flex items-center justify-between">
                    <div>
                      <span className="text-slate-400 block text-[10px] uppercase font-bold">From Origin</span>
                      <span className="font-bold text-slate-800">{trf.fromProjectName || "Central Depot"}</span>
                      <span className="text-slate-500 text-[11px] block">{trf.fromLocation || "Head Office"}</span>
                    </div>
                    <div className="p-2 bg-white rounded-full border border-slate-300 text-blue-600">
                      <ArrowRightLeft className="w-4 h-4" />
                    </div>
                    <div className="text-right">
                      <span className="text-slate-400 block text-[10px] uppercase font-bold">Destination Site</span>
                      <span className="font-bold text-blue-900">{trf.toProjectName}</span>
                      <span className="text-slate-500 text-[11px] block">{trf.toLocation}</span>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2 text-xs text-slate-600 pt-1">
                    <div>
                      <span className="text-[10px] text-slate-400 block uppercase">Allowance</span>
                      <span className="font-bold text-emerald-700 font-mono">
                        ETB {Number(trf.transferAllowance || 0).toLocaleString()}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 block uppercase">Housing</span>
                      <span className="font-bold text-slate-800">{trf.housingType || "CAMP"}</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 block uppercase">Effective</span>
                      <span className="font-bold text-slate-800">{formatDeterministicDate(trf.effectiveDate)}</span>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs">
                    <span className="text-slate-500">Authorized by: <strong>{trf.approvedBy || "HR"}</strong></span>
                    <button
                      onClick={() => setSelectedActionToPrint(trf)}
                      className="text-blue-600 hover:underline font-bold flex items-center gap-1"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      View Certificate
                    </button>
                  </div>
                </div>
              ))}
          </div>
        </div>
      )}

      {/* TAB 3: CAREER & STATUS DESK */}
      {activeTab === "career" && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Promotions */}
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                <h4 className="font-bold text-sm text-emerald-900 flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-emerald-600" />
                  Promotions & Grade Upgrades
                </h4>
                <button
                  onClick={() => setShowPromoteModal(true)}
                  className="text-xs text-emerald-600 hover:underline font-bold"
                >
                  + New
                </button>
              </div>
              <div className="space-y-3">
                {actions
                  .filter((a) => a.actionType === "PROMOTE_EMPLOYEE")
                  .map((p) => (
                    <div key={p.id} className="p-3 bg-emerald-50/50 border border-emerald-100 rounded-xl text-xs space-y-1">
                      <div className="flex justify-between font-bold text-slate-900">
                        <span>{p.employee.firstName} {p.employee.lastName}</span>
                        <span className="font-mono text-emerald-700">+{Number(p.salaryIncrement || 0).toLocaleString()} ETB</span>
                      </div>
                      <div className="text-slate-600">
                        {p.previousPosition} &rarr; <strong className="text-emerald-900">{p.newPosition}</strong>
                      </div>
                      <div className="text-[11px] text-slate-500 font-mono">
                        New Salary: ETB {Number(p.newSalary || 0).toLocaleString()} (Grade {p.newGrade})
                      </div>
                    </div>
                  ))}
              </div>
            </div>

            {/* Absconding & AWOL */}
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                <h4 className="font-bold text-sm text-red-900 flex items-center gap-2">
                  <UserX className="w-4 h-4 text-red-600" />
                  Absconding (AWOL Notices)
                </h4>
                <button
                  onClick={() => setShowAbscondingModal(true)}
                  className="text-xs text-red-600 hover:underline font-bold"
                >
                  + Report
                </button>
              </div>
              <div className="space-y-3">
                {actions
                  .filter((a) => a.actionType === "ABSCONDING_EMPLOYEE")
                  .map((ab) => (
                    <div key={ab.id} className="p-3 bg-red-50/50 border border-red-100 rounded-xl text-xs space-y-1">
                      <div className="flex justify-between font-bold text-slate-900">
                        <span>{ab.employee.firstName} {ab.employee.lastName}</span>
                        <span className="text-[10px] bg-red-600 text-white px-1.5 py-0.5 rounded">PAYROLL FROZEN</span>
                      </div>
                      <div className="text-red-800 text-[11px]">
                        Police Ref: <strong>{ab.policeReportRef || "Filed with Station"}</strong>
                      </div>
                      <div className="text-slate-500 text-[11px]">
                        Unreturned Assets: {ab.unreturnedAssets}
                      </div>
                    </div>
                  ))}
              </div>
            </div>

            {/* Cancellations & Exits */}
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                <h4 className="font-bold text-sm text-amber-900 flex items-center gap-2">
                  <FileCheck2 className="w-4 h-4 text-amber-600" />
                  Cancellations & Exit Settlement
                </h4>
                <div className="flex gap-2">
                  <button
                    onClick={() => setShowCancellationReqModal(true)}
                    className="text-xs text-amber-600 hover:underline font-bold"
                  >
                    + Request
                  </button>
                  <button
                    onClick={() => setShowCancelModal(true)}
                    className="text-xs text-red-600 hover:underline font-bold"
                  >
                    + Finalize
                  </button>
                </div>
              </div>
              <div className="space-y-3">
                {actions
                  .filter((a) => a.actionType === "CANCEL_EMPLOYEE" || a.actionType === "CANCELLATION_REQUEST")
                  .map((c) => (
                    <div key={c.id} className="p-3 bg-amber-50/50 border border-amber-100 rounded-xl text-xs space-y-1">
                      <div className="flex justify-between font-bold text-slate-900">
                        <span>{c.employee.firstName} {c.employee.lastName}</span>
                        <span className="text-amber-800">{c.cancellationType}</span>
                      </div>
                      <div className="text-slate-600">
                        {c.reason}
                      </div>
                      {c.netSettlement && (
                        <div className="text-emerald-700 font-bold font-mono">
                          Settlement Paid: ETB {Number(c.netSettlement).toLocaleString()}
                        </div>
                      )}
                    </div>
                  ))}
              </div>
            </div>
          </div>

          {/* TNT Re-hiring & Status Reactivations + Salary/Delegation Summary */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                <h4 className="font-bold text-sm text-indigo-900 flex items-center gap-2">
                  <RotateCcw className="w-4 h-4 text-indigo-600" />
                  Re-hirings &amp; Duty Reinstatements (በድጋሜ ቅጥር)
                </h4>
                <button
                  onClick={() => setShowRehireModal(true)}
                  className="text-xs text-indigo-600 hover:underline font-bold"
                >
                  + Rehire Former Staff
                </button>
              </div>
              <div className="space-y-2.5">
                {actions.filter((a) => a.actionType === "REHIRE_EMPLOYEE" || a.actionType === "REINSTATEMENT").length === 0 ? (
                  <p className="text-xs text-slate-400 py-4 text-center">No re-hiring or reinstatement actions logged yet.</p>
                ) : (
                  actions
                    .filter((a) => a.actionType === "REHIRE_EMPLOYEE" || a.actionType === "REINSTATEMENT")
                    .slice(0, 8)
                    .map((r) => (
                      <div key={r.id} className="p-3 bg-indigo-50/50 border border-indigo-100 rounded-xl text-xs space-y-1">
                        <div className="flex justify-between font-bold text-slate-900">
                          <span>{r.employee.firstName} {r.employee.lastName} ({r.employee.employeeCode})</span>
                          <span className="font-mono text-indigo-700">{r.actionNumber}</span>
                        </div>
                        <div className="text-slate-600">
                          Role: <strong>{r.rehireDesignation || r.employee.position}</strong>
                          {r.toProjectName ? ` • Site: ${r.toProjectName}` : ""}
                        </div>
                        <div className="flex items-center justify-between text-[11px] text-slate-500">
                          <span>{r.rehireSalary ? `ETB ${Number(r.rehireSalary).toLocaleString()}` : r.actionType}</span>
                          {r.officialLetterRef && (
                            <Link href={`/hr/letters/${r.officialLetterRef}`} className="text-indigo-700 font-bold hover:underline">
                              View Rehire Letter &rarr;
                            </Link>
                          )}
                        </div>
                      </div>
                    ))
                )}
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                <h4 className="font-bold text-sm text-violet-900 flex items-center gap-2">
                  <Scale className="w-4 h-4 text-violet-600" />
                  Salary Adjustments, Delegations &amp; Suspensions
                </h4>
                <div className="flex gap-3 text-xs font-bold">
                  <button onClick={() => setShowSalaryAdjModal(true)} className="text-emerald-600 hover:underline">+ Salary Adj</button>
                  <button onClick={() => setShowDelegationModal(true)} className="text-violet-600 hover:underline">+ Delegate</button>
                  <button onClick={() => setShowSuspensionModal(true)} className="text-rose-600 hover:underline">+ Suspend</button>
                </div>
              </div>
              <div className="space-y-2.5">
                {actions.filter((a) => ["SALARY_ADJUSTMENT", "ACTING_DELEGATION", "SUSPENSION"].includes(a.actionType)).length === 0 ? (
                  <p className="text-xs text-slate-400 py-4 text-center">No salary adjustments, acting delegations, or suspensions logged yet.</p>
                ) : (
                  actions
                    .filter((a) => ["SALARY_ADJUSTMENT", "ACTING_DELEGATION", "SUSPENSION"].includes(a.actionType))
                    .slice(0, 8)
                    .map((x) => (
                      <div key={x.id} className="p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs space-y-1">
                        <div className="flex justify-between font-bold text-slate-900">
                          <span>{x.employee.firstName} {x.employee.lastName}</span>
                          <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-200 text-slate-800">{x.actionType.replace(/_/g, " ")}</span>
                        </div>
                        <div className="text-slate-600">{x.title}</div>
                        {x.officialLetterRef && (
                          <Link href={`/hr/letters/${x.officialLetterRef}`} className="text-indigo-700 font-bold hover:underline inline-block">
                            View Notice Letter &rarr;
                          </Link>
                        )}
                      </div>
                    ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: PASSPORT CONTROL */}
      {activeTab === "passports" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between bg-white p-4 rounded-2xl border border-slate-200">
            <div>
              <h3 className="font-bold text-base text-slate-900">Passport Control & Safe Deposit Vault</h3>
              <p className="text-xs text-slate-500">Expatriate staff and key personnel passport custody, safety deposit box location, and statutory 30-day expiry alarms.</p>
            </div>
            <button
              onClick={() => setShowPassportModal(true)}
              className="px-4 py-2 text-xs font-bold bg-purple-600 hover:bg-purple-700 text-white rounded-xl shadow-sm flex items-center gap-1.5"
            >
              <CreditCard className="w-4 h-4" />
              Register Passport
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {passports.map((p) => {
              const isUrgent =
                new Date(p.expiryDate).getTime() - new Date().getTime() <= 30 * 24 * 60 * 60 * 1000;

              return (
                <div
                  key={p.id}
                  className={`bg-white rounded-2xl border p-5 shadow-sm space-y-3 ${
                    isUrgent ? "border-red-300 ring-1 ring-red-300" : "border-slate-200"
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <span className="font-mono text-xs font-bold text-purple-900 bg-purple-50 px-2 py-0.5 rounded border border-purple-200">
                        {p.recordNumber}
                      </span>
                      <h4 className="font-bold text-sm text-slate-900 mt-1">
                        {p.employee.firstName} {p.employee.lastName}
                      </h4>
                      <p className="text-xs text-slate-500">{p.employee.position} ({p.nationality})</p>
                    </div>
                    {isUrgent && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-red-100 text-red-700 flex items-center gap-1">
                        <AlertTriangle className="w-3 h-3" /> Expiring Soon
                      </span>
                    )}
                  </div>

                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs space-y-1.5">
                    <div className="flex justify-between">
                      <span className="text-slate-500">Passport No:</span>
                      <span className="font-mono font-bold text-slate-900">{p.passportNumber}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Expiry Date:</span>
                      <span className={`font-bold ${isUrgent ? "text-red-600" : "text-slate-900"}`}>
                        {formatDeterministicDate(p.expiryDate)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Custody Status:</span>
                      <span className="font-semibold text-purple-700">{p.custodyStatus}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Safe Deposit Box:</span>
                      <span className="font-mono font-bold text-slate-800">{p.safeBoxLocation || "HQ-SAFE-A1"}</span>
                    </div>
                    {p.visaNumber && (
                      <div className="flex justify-between border-t border-slate-200 pt-1 text-[11px]">
                        <span className="text-slate-500">Work Permit / Visa:</span>
                        <span className="font-mono text-slate-700">{p.visaNumber}</span>
                      </div>
                    )}
                  </div>

                  {p.remarks && (
                    <p className="text-xs text-slate-600 italic bg-amber-50 p-2 rounded border border-amber-200">
                      {p.remarks}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 5: EXPENSE REIMBURSEMENTS */}
      {activeTab === "reimbursements" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between bg-white p-4 rounded-2xl border border-slate-200">
            <div>
              <h3 className="font-bold text-base text-slate-900">Site Out-of-Pocket Reimbursements</h3>
              <p className="text-xs text-slate-500">Emergency spare parts purchases, transit per diems, and fuel expenses with automatic Payment Voucher PV-01 generation.</p>
            </div>
            <button
              onClick={() => setShowReimbursementModal(true)}
              className="px-4 py-2 text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl shadow-sm flex items-center gap-1.5"
            >
              <Receipt className="w-4 h-4" />
              Submit Claim
            </button>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase tracking-wider">
                <tr>
                  <th className="py-3 px-4">Claim Ref</th>
                  <th className="py-3 px-4">Claimant</th>
                  <th className="py-3 px-4">Category & Purpose</th>
                  <th className="py-3 px-4">Receipt Ref</th>
                  <th className="py-3 px-4">Amount (ETB)</th>
                  <th className="py-3 px-4">Status & PV-01</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium">
                {reimbursements.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50/80 transition">
                    <td className="py-3 px-4 font-mono font-bold text-emerald-900">{r.claimNumber}</td>
                    <td className="py-3 px-4">
                      <div className="font-bold text-slate-900">{r.employee.firstName} {r.employee.lastName}</div>
                      <div className="text-[11px] text-slate-500">{r.projectName || "General Site"}</div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-800">{r.title}</div>
                      <div className="text-[11px] text-slate-500 truncate max-w-xs">{r.description}</div>
                    </td>
                    <td className="py-3 px-4 font-mono text-slate-600">{r.receiptInvoiceNo || "-"}</td>
                    <td className="py-3 px-4 font-mono font-bold text-emerald-700 text-sm">
                      ETB {Number(r.amount).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </td>
                    <td className="py-3 px-4">
                      {r.status === "FINANCE_PAID" ? (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 font-mono">
                          PAID: {r.paymentVoucherNo}
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800">
                          PENDING APPROVAL
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right">
                      {r.status === "PENDING" && (
                        <button
                          onClick={() => handleApproveReimbursement(r.id)}
                          className="px-3 py-1 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg shadow-sm"
                        >
                          Approve & Pay (PV-01)
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 6: AIRLINE TICKETING */}
      {activeTab === "ticketing" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between bg-white p-4 rounded-2xl border border-slate-200">
            <div>
              <h3 className="font-bold text-base text-slate-900">Airline Ticketing & Travel Desk</h3>
              <p className="text-xs text-slate-500">Site mobilization flights, annual home leave tickets, Ethiopian Airlines PNR bookings, and e-ticket issuance.</p>
            </div>
            <button
              onClick={() => setShowTicketReqModal(true)}
              className="px-4 py-2 text-xs font-bold bg-sky-600 hover:bg-sky-700 text-white rounded-xl shadow-sm flex items-center gap-1.5"
            >
              <Plane className="w-4 h-4" />
              Request Flight Ticket
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {tickets.map((t) => (
              <div key={t.id} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3">
                <div className="flex items-start justify-between">
                  <div>
                    <span className="font-mono text-xs font-bold text-sky-900 bg-sky-50 px-2 py-0.5 rounded border border-sky-200">
                      {t.requestNumber}
                    </span>
                    <h4 className="font-bold text-sm text-slate-900 mt-1">
                      {t.employee.firstName} {t.employee.lastName} ({t.purpose})
                    </h4>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      t.status === "ISSUED" ? "bg-emerald-100 text-emerald-800" : "bg-sky-100 text-sky-800"
                    }`}
                  >
                    {t.status}
                  </span>
                </div>

                <div className="p-3 bg-sky-50/50 rounded-xl border border-sky-100 text-xs flex items-center justify-between">
                  <div>
                    <span className="text-slate-400 block text-[10px] uppercase font-bold">Departure</span>
                    <span className="font-bold text-slate-800">{t.departureCity}</span>
                    <span className="text-slate-500 text-[11px] block">{formatDeterministicDate(t.departureDate)}</span>
                  </div>
                  <Plane className="w-5 h-5 text-sky-600 transform rotate-90" />
                  <div className="text-right">
                    <span className="text-slate-400 block text-[10px] uppercase font-bold">Destination</span>
                    <span className="font-bold text-sky-900">{t.destinationCity}</span>
                    <span className="text-slate-500 text-[11px] block">
                      {t.returnDate ? `Return: ${formatDeterministicDate(t.returnDate)}` : "One Way"}
                    </span>
                  </div>
                </div>

                {t.status === "ISSUED" ? (
                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs space-y-1">
                    <div className="flex justify-between">
                      <span className="text-slate-500">Airline / Flight:</span>
                      <span className="font-bold text-slate-900">{t.airlineName} ({t.flightNumber})</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">PNR / E-Ticket:</span>
                      <span className="font-mono font-bold text-blue-900">{t.pnrNumber} | {t.eTicketNumber}</span>
                    </div>
                    <div className="flex justify-between border-t border-slate-200 pt-1">
                      <span className="text-slate-500">Ticket Fare:</span>
                      <span className="font-mono font-bold text-emerald-700">ETB {Number(t.ticketFare || 0).toLocaleString()}</span>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center justify-between pt-1">
                    <span className="text-xs text-slate-500">Status: Requisition Approved</span>
                    <button
                      onClick={() => setSelectedTicketToIssue(t)}
                      className="px-3 py-1.5 text-xs font-bold bg-sky-600 hover:bg-sky-700 text-white rounded-lg shadow-sm flex items-center gap-1"
                    >
                      <Luggage className="w-3.5 h-3.5" />
                      Issue E-Ticket & PNR
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* MODAL DIALOGS */}
      <TransferEmployeeModal
        isOpen={showTransferModal}
        onClose={() => setShowTransferModal(false)}
        employees={employees}
        projects={projects}
      />
      <EmployeeBulkTransferModal
        isOpen={showBulkTransferModal}
        onClose={() => setShowBulkTransferModal(false)}
        employees={employees}
        projects={projects}
      />
      <AbscondingModal
        isOpen={showAbscondingModal}
        onClose={() => setShowAbscondingModal(false)}
        employees={employees}
      />
      <CancellationRequestModal
        isOpen={showCancellationReqModal}
        onClose={() => setShowCancellationReqModal(false)}
        employees={employees}
        openRequestEmployeeIds={actions
          .filter(
            (a) =>
              a.actionType === "CANCELLATION_REQUEST" &&
              a.status !== "COMPLETED" &&
              a.status !== "REJECTED"
          )
          .map((a) => a.employeeId)}
      />
      <CancelEmployeeModal
        isOpen={showCancelModal}
        onClose={() => setShowCancelModal(false)}
        employees={employees}
        cancellationRequests={actions.filter(
          (a) => a.actionType === "CANCELLATION_REQUEST"
        )}
        onOpenCancellationRequest={() => setShowCancellationReqModal(true)}
      />
      <PromoteEmployeeModal
        isOpen={showPromoteModal}
        onClose={() => setShowPromoteModal(false)}
        employees={employees}
      />
      <RehireEmployeeModal
        isOpen={showRehireModal}
        onClose={() => setShowRehireModal(false)}
        employees={employees}
        projects={projects}
        departments={departments}
        positions={positions}
        preselectedEmployeeId={initialAction === "REHIRE" ? initialEmployeeId : undefined}
      />
      <SalaryAdjustmentModal
        isOpen={showSalaryAdjModal}
        onClose={() => setShowSalaryAdjModal(false)}
        employees={employees}
      />
      <ActingDelegationModal
        isOpen={showDelegationModal}
        onClose={() => setShowDelegationModal(false)}
        employees={employees}
        projects={projects}
      />
      <SuspensionReinstatementModal
        isOpen={showSuspensionModal}
        onClose={() => setShowSuspensionModal(false)}
        employees={employees}
      />
      <PassportControlModal
        isOpen={showPassportModal}
        onClose={() => setShowPassportModal(false)}
        employees={employees}
      />
      <ReimbursementRequestModal
        isOpen={showReimbursementModal}
        onClose={() => setShowReimbursementModal(false)}
        employees={employees}
        projects={projects}
      />
      <AirlineTicketRequestModal
        isOpen={showTicketReqModal}
        onClose={() => setShowTicketReqModal(false)}
        employees={employees}
      />
      {selectedTicketToIssue && (
        <AirlineTicketIssueModal
          isOpen={true}
          onClose={() => setSelectedTicketToIssue(null)}
          ticket={selectedTicketToIssue}
        />
      )}
      <EmployeeChangeRequestModal
        isOpen={showChangeReqModal}
        onClose={() => setShowChangeReqModal(false)}
        employees={employees}
      />
      {selectedActionToPrint && (
        <OfficialPersonnelSlipModal
          isOpen={true}
          onClose={() => setSelectedActionToPrint(null)}
          action={selectedActionToPrint}
        />
      )}
    </div>
  );
}

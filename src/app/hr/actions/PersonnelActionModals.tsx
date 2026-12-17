"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  X,
  CheckCircle2,
  AlertTriangle,
  ArrowRightLeft,
  UserX,
  UserCheck,
  TrendingUp,
  RotateCcw,
  Plane,
  Receipt,
  FileCheck2,
  Users,
  Edit3,
  Building2,
  MapPin,
  Calendar,
  DollarSign,
  Briefcase,
  Printer,
  ShieldCheck,
  CreditCard,
  Luggage,
  Clock,
  Sparkles,
  FileText,
  Scale,
  Ban,
} from "lucide-react";
import { CompanyLogo } from "@/components/common/CompanyLogo";
import { useCompanySettings } from "@/components/common/useCompanySettings";
import { formatDeterministicDate } from "@/lib/dateUtils";
import { calculateUnifiedEthiopianPayroll } from "@/lib/ethiopianPayrollTax";
import { formatEthiopianDate } from "@/lib/ethiopianCalendar";
import { TNT_LETTER_TEMPLATES } from "@/lib/hrLetterTemplates";
import {
  createEmployeeTransfer,
  createBulkTransfer,
  reportAbscondingEmployee,
  requestEmployeeCancellation,
  finalizeCancelEmployee,
  promoteEmployee,
  rehireEmployee,
  adjustEmployeeSalary,
  createActingDelegation,
  suspendOrReinstateEmployee,
  registerPassportRecord,
  updatePassportCustody,
  createReimbursementRequest,
  approveReimbursementRequest,
  requestAirlineTicket,
  issueAirlineTicket,
  createEmployeeChangeRequest,
} from "./actions";

interface EmployeeOption {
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

interface ProjectOption {
  id: string;
  code: string;
  name: string;
  location?: string | null;
}

export interface CancellationRequestOption {
  id: string;
  actionNumber: string;
  employeeId: string;
  cancellationType?: string | null;
  effectiveDate: string | Date;
  noticePeriodDays?: number | null;
  reason?: string | null;
  status: string;
  employee: {
    id: string;
    employeeCode: string;
    firstName: string;
    lastName: string;
    position: string;
    department: string;
    basicSalary: number;
  };
}

// ==========================================
// 1. TRANSFER EMPLOYEE MODAL
// ==========================================
export function TransferEmployeeModal({
  isOpen,
  onClose,
  employees,
  projects,
}: {
  isOpen: boolean;
  onClose: () => void;
  employees: EmployeeOption[];
  projects: ProjectOption[];
}) {
  const [employeeId, setEmployeeId] = useState("");
  const [toProjectName, setToProjectName] = useState("");
  const [toLocation, setToLocation] = useState("");
  const [effectiveDate, setEffectiveDate] = useState(new Date().toISOString().split("T")[0]);
  const [transferAllowance, setTransferAllowance] = useState("5000");
  const [housingType, setHousingType] = useState("PER_DIEM");
  const [reason, setReason] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen) return null;

  const selectedEmp = employees.find((e) => e.id === employeeId);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!employeeId || !toProjectName) return;
    setIsSubmitting(true);
    try {
      const res = await createEmployeeTransfer({
        employeeId,
        fromProjectName: selectedEmp?.location || "Head Office",
        toProjectName,
        toLocation: toLocation || toProjectName,
        effectiveDate,
        transferAllowance: Number(transferAllowance) || 0,
        housingType,
        reason,
      });
      if (res.success) onClose();
      else alert(res.error);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl max-w-xl w-full shadow-2xl border border-slate-200 overflow-hidden">
        <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-600/30 text-blue-400 rounded-lg">
              <ArrowRightLeft className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-lg">Transfer Employee (የሰራተኛ ዝውውር)</h3>
              <p className="text-xs text-slate-400">Inter-Project Site or Department Relocation</p>
            </div>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white transition">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
              Select Active Employee * ({employees.filter((e) => e.status === "ACTIVE").length} Active)
            </label>
            <select
              required
              value={employeeId}
              onChange={(e) => setEmployeeId(e.target.value)}
              className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2 bg-white focus:ring-2 focus:ring-blue-500"
            >
              <option value="">-- Choose Active Employee --</option>
              {employees.filter((e) => e.status === "ACTIVE").map((e) => (
                <option key={e.id} value={e.id}>
                  {e.employeeCode} - {e.firstName} {e.lastName} ({e.position} | Current: {e.location || "HQ"})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Destination Project *</label>
              <select
                required
                value={toProjectName}
                onChange={(e) => {
                  setToProjectName(e.target.value);
                  const p = projects.find((proj) => proj.name === e.target.value);
                  if (p?.location) setToLocation(p.location);
                }}
                className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2 bg-white focus:ring-2 focus:ring-blue-500"
              >
                <option value="">-- Select Destination Project --</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.name}>{p.name}</option>
                ))}
                <option value="Central Equipment Depot">Central Equipment Depot</option>
                <option value="Corporate Head Office">Corporate Head Office</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Site Location / Camp</label>
              <input
                type="text"
                placeholder="e.g. Afar Region, Bole Corridor"
                value={toLocation}
                onChange={(e) => setToLocation(e.target.value)}
                className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Effective Date *</label>
              <input
                type="date"
                required
                value={effectiveDate}
                onChange={(e) => setEffectiveDate(e.target.value)}
                className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Transfer Allowance (ETB)</label>
              <input
                type="number"
                min="0"
                value={transferAllowance}
                onChange={(e) => setTransferAllowance(e.target.value)}
                className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Accommodation</label>
              <select
                value={housingType}
                onChange={(e) => setHousingType(e.target.value)}
                className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2 bg-white focus:ring-2 focus:ring-blue-500"
              >
                <option value="PER_DIEM">Per Diem Allowance</option>
                <option value="CAMP">Project Site Camp</option>
                <option value="SELF_ACCOMMODATION">Self Accommodation</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Transfer Justification / Reason</label>
            <textarea
              rows={2}
              placeholder="e.g. Urgent deployment for foundation excavation works as per project schedule"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2 text-sm font-bold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 rounded-lg shadow-sm flex items-center gap-2"
            >
              <CheckCircle2 className="w-4 h-4" />
              {isSubmitting ? "Processing..." : "Authorize Transfer"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ==========================================
// 2. ABSCONDING (AWOL) MODAL
// ==========================================
export function AbscondingModal({
  isOpen,
  onClose,
  employees,
}: {
  isOpen: boolean;
  onClose: () => void;
  employees: EmployeeOption[];
}) {
  const [employeeId, setEmployeeId] = useState("");
  const [lastDutyDate, setLastDutyDate] = useState(new Date().toISOString().split("T")[0]);
  const [policeReportRef, setPoliceReportRef] = useState("");
  const [unreturnedAssets, setUnreturnedAssets] = useState("Store Keys, Safety Boots, PPE, Radio Transceiver");
  const [reason, setReason] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!employeeId) return;
    setIsSubmitting(true);
    try {
      const res = await reportAbscondingEmployee({
        employeeId,
        lastDutyDate,
        policeReportRef,
        unreturnedAssets,
        reason,
      });
      if (res.success) onClose();
      else alert(res.error);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl max-w-xl w-full shadow-2xl border border-red-200 overflow-hidden">
        <div className="bg-red-900 text-white px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-red-600/30 text-red-300 rounded-lg">
              <UserX className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-lg">Absconding Employee (ያለፈቃድ የቀረ / የጠፋ ሰራተኛ)</h3>
              <p className="text-xs text-red-200">AWOL Notification & Immediate Payroll Freeze</p>
            </div>
          </div>
          <button onClick={onClose} className="text-red-200 hover:text-white transition">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-800 flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 text-red-600 flex-shrink-0 mt-0.5" />
            <p>
              Submitting an absconding notice will <strong>immediately freeze salary disbursements</strong>, flag unreturned site assets, and trigger statutory reporting to the Ministry of Labor.
            </p>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
              Select Active / On-Leave Employee *
            </label>
            <select
              required
              value={employeeId}
              onChange={(e) => setEmployeeId(e.target.value)}
              className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2 bg-white focus:ring-2 focus:ring-red-500"
            >
              <option value="">-- Choose Active Employee --</option>
              {employees
                .filter((e) => e.status === "ACTIVE" || e.status === "ON_LEAVE")
                .map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.employeeCode} - {e.firstName} {e.lastName} ({e.position} | {e.location || "HQ"})
                  </option>
                ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Last Date on Duty *</label>
              <input
                type="date"
                required
                value={lastDutyDate}
                onChange={(e) => setLastDutyDate(e.target.value)}
                className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-red-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Police / Labor Report Ref</label>
              <input
                type="text"
                placeholder="e.g. POL-AWA-4491/2026"
                value={policeReportRef}
                onChange={(e) => setPoliceReportRef(e.target.value)}
                className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-red-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Unreturned Company Assets / PPE</label>
            <input
              type="text"
              value={unreturnedAssets}
              onChange={(e) => setUnreturnedAssets(e.target.value)}
              className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-red-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Incident Report / Remarks</label>
            <textarea
              rows={2}
              placeholder="e.g. Absent from site without notice or communication for over 5 consecutive working days..."
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-red-500"
            />
          </div>

          <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2 text-sm font-bold text-white bg-red-600 hover:bg-red-700 disabled:opacity-50 rounded-lg shadow-sm flex items-center gap-2"
            >
              <UserX className="w-4 h-4" />
              {isSubmitting ? "Freezing..." : "Confirm & Freeze Payroll"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ==========================================
// 3. EMPLOYEE CANCELLATION REQUEST MODAL
// ==========================================
export function CancellationRequestModal({
  isOpen,
  onClose,
  employees,
  openRequestEmployeeIds = [],
}: {
  isOpen: boolean;
  onClose: () => void;
  employees: EmployeeOption[];
  openRequestEmployeeIds?: string[];
}) {
  const router = useRouter();
  const [employeeId, setEmployeeId] = useState("");
  const [cancellationType, setCancellationType] = useState("RESIGNATION");
  const [effectiveDate, setEffectiveDate] = useState(new Date().toISOString().split("T")[0]);
  const [noticePeriodDays, setNoticePeriodDays] = useState("30");
  const [reason, setReason] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen) return null;

  const eligibleEmployees = employees.filter(
    (e) =>
      (e.status === "ACTIVE" || e.status === "ON_LEAVE") &&
      !openRequestEmployeeIds.includes(e.id)
  );

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!employeeId) return;
    setIsSubmitting(true);
    try {
      const res = await requestEmployeeCancellation({
        employeeId,
        cancellationType,
        effectiveDate,
        noticePeriodDays: Number(noticePeriodDays) || 30,
        reason,
      });
      if (res.success) {
        router.refresh();
        onClose();
      } else {
        alert(res.error);
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl max-w-xl w-full shadow-2xl border border-slate-200 overflow-hidden">
        <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-amber-600/30 text-amber-400 rounded-lg">
              <FileCheck2 className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-lg">Employee Cancellation Request (የስራ መልቀቂያ ጥያቄ)</h3>
              <p className="text-xs text-slate-400">Initiate Resignation, End of Contract, or Clearance</p>
            </div>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white transition">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
              Select Active Employee * ({eligibleEmployees.length} eligible)
            </label>
            <select
              required
              value={employeeId}
              onChange={(e) => setEmployeeId(e.target.value)}
              className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2 bg-white focus:ring-2 focus:ring-amber-500"
            >
              <option value="">-- Choose Employee --</option>
              {eligibleEmployees.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.employeeCode} - {e.firstName} {e.lastName} ({e.position} | {e.department})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Exit Category *</label>
              <select
                value={cancellationType}
                onChange={(e) => setCancellationType(e.target.value)}
                className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2 bg-white focus:ring-2 focus:ring-amber-500"
              >
                <option value="RESIGNATION">Voluntary Resignation</option>
                <option value="END_OF_CONTRACT">End of Contract (Project Completion)</option>
                <option value="MUTUAL_AGREEMENT">Mutual Separation</option>
                <option value="RETIREMENT">Statutory Retirement</option>
                <option value="TERMINATION">Termination Notice (Art. 27/28)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Proposed Last Working Day</label>
              <input
                type="date"
                required
                value={effectiveDate}
                onChange={(e) => setEffectiveDate(e.target.value)}
                className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-amber-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Notice Period (Days)</label>
            <input
              type="number"
              min="0"
              value={noticePeriodDays}
              onChange={(e) => setNoticePeriodDays(e.target.value)}
              className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-amber-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Reason for Departure</label>
            <textarea
              rows={2}
              placeholder="e.g. Employee relocating for graduate studies; requested 30-day clearance handover..."
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-amber-500"
            />
          </div>

          <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2 text-sm font-bold text-white bg-amber-600 hover:bg-amber-700 disabled:opacity-50 rounded-lg shadow-sm flex items-center gap-2"
            >
              <CheckCircle2 className="w-4 h-4" />
              {isSubmitting ? "Submitting..." : "Initiate Exit Clearance"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ==========================================
// 4. CANCEL EMPLOYEE / EXIT SETTLEMENT MODAL
// ==========================================
export function CancelEmployeeModal({
  isOpen,
  onClose,
  employees,
  cancellationRequests = [],
  onOpenCancellationRequest,
}: {
  isOpen: boolean;
  onClose: () => void;
  employees: EmployeeOption[];
  cancellationRequests?: CancellationRequestOption[];
  onOpenCancellationRequest?: () => void;
}) {
  const router = useRouter();
  const [employeeId, setEmployeeId] = useState("");
  const [cancellationType, setCancellationType] = useState("RESIGNATION");
  const [effectiveDate, setEffectiveDate] = useState(new Date().toISOString().split("T")[0]);
  const [gratuityAmount, setGratuityAmount] = useState("0");
  const [leaveEncashment, setLeaveEncashment] = useState("0");
  const [deductionsAmount, setDeductionsAmount] = useState("0");
  const [clearanceRef, setClearanceRef] = useState("CLR-2026-092");
  const [reason, setReason] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen) return null;

  const activeRequests = cancellationRequests.filter((req) => {
    const emp = employees.find((e) => e.id === req.employeeId);
    return (
      req.status !== "COMPLETED" &&
      req.status !== "REJECTED" &&
      (!emp || emp.status !== "TERMINATED")
    );
  });

  const selectedRequest = activeRequests.find((r) => r.employeeId === employeeId);
  const selectedEmployee = employees.find((e) => e.id === employeeId);

  const handleSelectRequestedEmployee = (empId: string) => {
    setEmployeeId(empId);
    const req = activeRequests.find((r) => r.employeeId === empId);
    const emp = employees.find((e) => e.id === empId);
    if (req) {
      const cat = req.cancellationType || "RESIGNATION";
      setCancellationType(cat);
      const effIso =
        typeof req.effectiveDate === "string"
          ? req.effectiveDate.split("T")[0]
          : new Date(req.effectiveDate).toISOString().split("T")[0];
      setEffectiveDate(effIso);
      setReason(req.reason || "");
      setClearanceRef(`CLR-${req.actionNumber}`);

      // Compute baseline Art. 39/40 Ethiopian severance when involuntary, 0 on voluntary resignation
      if (emp) {
        const dailyWage = (emp.basicSalary || 0) / 30;
        const years = emp.hireDate
          ? Math.max(0, (new Date(effIso).getTime() - new Date(emp.hireDate).getTime()) / (365.25 * 86400000))
          : 1;
        const isSeveranceEligible = cat === "TERMINATION" || cat === "END_OF_CONTRACT" || cat === "RETIREMENT";
        const severance = isSeveranceEligible && years >= 1
          ? Math.round((30 * dailyWage + Math.max(0, years - 1) * 10 * dailyWage) * 100) / 100
          : 0;
        setGratuityAmount(severance.toFixed(2));
        setLeaveEncashment("0");
        setDeductionsAmount("0");
      }
    }
  };

  const gratuity = Number(gratuityAmount) || 0;
  const leave = Number(leaveEncashment) || 0;
  const ded = Number(deductionsAmount) || 0;
  const netSettlement = gratuity + leave - ded;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!employeeId) return;
    setIsSubmitting(true);
    try {
      const res = await finalizeCancelEmployee({
        employeeId,
        cancellationType,
        effectiveDate,
        clearanceRef,
        gratuityAmount: gratuity,
        leaveEncashment: leave,
        deductionsAmount: ded,
        netSettlement,
        reason,
      });
      if (res.success) {
        router.refresh();
        onClose();
      } else {
        alert(res.error);
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl max-w-xl w-full shadow-2xl border border-slate-200 overflow-hidden">
        <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-red-600/30 text-red-400 rounded-lg">
              <UserX className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-lg">Cancel Employee &amp; Final Settlement (የስራ ማጠቃለያ ስምምነት)</h3>
              <p className="text-xs text-slate-400">Finalize Pending Cancellation Requests &amp; Art. 39/40 Settlement</p>
            </div>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white transition">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {activeRequests.length === 0 ? (
            <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 space-y-2">
              <div className="font-bold flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 text-amber-600" />
                No Requested Employees Awaiting Exit Cancellation
              </div>
              <p className="text-amber-800">
                Only employees with a submitted Cancellation Request (#4) can be finalized here. Submit a Cancellation Request first.
              </p>
              {onOpenCancellationRequest && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenCancellationRequest();
                  }}
                  className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs"
                >
                  Open Cancellation Request (#4)
                </button>
              )}
            </div>
          ) : (
            <>
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                  Select Requested Employee * ({activeRequests.length} Pending Exit Requests)
                </label>
                <select
                  required
                  value={employeeId}
                  onChange={(e) => handleSelectRequestedEmployee(e.target.value)}
                  className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2 bg-white focus:ring-2 focus:ring-red-500"
                >
                  <option value="">-- Choose Requested Employee --</option>
                  {activeRequests.map((req) => (
                    <option key={req.id} value={req.employeeId}>
                      {req.actionNumber} — {req.employee.employeeCode} {req.employee.firstName} {req.employee.lastName} ({req.cancellationType || "RESIGNATION"} | Status: {req.status})
                    </option>
                  ))}
                </select>
              </div>

              {selectedRequest && (
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs grid grid-cols-2 sm:grid-cols-3 gap-2">
                  <div>
                    <span className="text-slate-500 block">Request Ref</span>
                    <strong className="font-mono text-slate-900">{selectedRequest.actionNumber}</strong>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Position &amp; Salary</span>
                    <strong className="text-slate-900">
                      {selectedRequest.employee.position} • ETB{" "}
                      {(selectedEmployee?.basicSalary ?? selectedRequest.employee.basicSalary).toLocaleString()}
                    </strong>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Notice Period</span>
                    <strong className="text-slate-900">{selectedRequest.noticePeriodDays ?? 30} days</strong>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Cancellation Category *</label>
                  <select
                    value={cancellationType}
                    onChange={(e) => setCancellationType(e.target.value)}
                    className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2 bg-white focus:ring-2 focus:ring-red-500"
                  >
                    <option value="RESIGNATION">Resignation Clearance</option>
                    <option value="TERMINATION">Termination by Employer</option>
                    <option value="END_OF_CONTRACT">End of Contract (Project Closure)</option>
                    <option value="MUTUAL_AGREEMENT">Mutual Agreement</option>
                    <option value="RETIREMENT">Statutory Retirement</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Clearance Certificate Ref</label>
                  <input
                    type="text"
                    value={clearanceRef}
                    onChange={(e) => setClearanceRef(e.target.value)}
                    className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-red-500"
                  />
                </div>
              </div>

              {/* Settlement Computation Box */}
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
                <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                  <DollarSign className="w-4 h-4 text-emerald-600" />
                  Final Settlement Computation (ETB • Proc. 1156/2019)
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-0.5">Severance (Art. 39)</label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={gratuityAmount}
                      onChange={(e) => setGratuityAmount(e.target.value)}
                      className="w-full text-xs border border-slate-300 rounded px-2.5 py-1.5 focus:ring-1 focus:ring-emerald-500 font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-0.5">Unused Leave Pay</label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={leaveEncashment}
                      onChange={(e) => setLeaveEncashment(e.target.value)}
                      className="w-full text-xs border border-slate-300 rounded px-2.5 py-1.5 focus:ring-1 focus:ring-emerald-500 font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-0.5">Deductions (Advances)</label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={deductionsAmount}
                      onChange={(e) => setDeductionsAmount(e.target.value)}
                      className="w-full text-xs border border-slate-300 rounded px-2.5 py-1.5 focus:ring-1 focus:ring-red-500 font-mono"
                    />
                  </div>
                </div>
                <div className="pt-2 border-t border-slate-200 flex items-center justify-between text-sm font-bold text-slate-900">
                  <span>Net Settlement Payable:</span>
                  <span className="text-emerald-700 font-mono text-base">
                    ETB {netSettlement.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Remarks &amp; Sign-off Notes</label>
                <textarea
                  rows={2}
                  placeholder="e.g. Model 19 store tools surrendered; ID card returned; Final pay voucher authorized."
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-red-500"
                />
              </div>
            </>
          )}

          <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 rounded-lg"
            >
              Cancel
            </button>
            {activeRequests.length > 0 && (
              <button
                type="submit"
                disabled={isSubmitting || !employeeId}
                className="px-5 py-2 text-sm font-bold text-white bg-red-600 hover:bg-red-700 disabled:opacity-50 rounded-lg shadow-sm flex items-center gap-2"
              >
                <UserX className="w-4 h-4" />
                {isSubmitting ? "Finalizing..." : "Execute Exit Cancellation"}
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}

// ==========================================
// 5. PROMOTE EMPLOYEE MODAL
// ==========================================
export function PromoteEmployeeModal({
  isOpen,
  onClose,
  employees,
}: {
  isOpen: boolean;
  onClose: () => void;
  employees: EmployeeOption[];
}) {
  const [employeeId, setEmployeeId] = useState("");
  const [newPosition, setNewPosition] = useState("");
  const [newGrade, setNewGrade] = useState("");
  const [newSalary, setNewSalary] = useState("");
  const [effectiveDate, setEffectiveDate] = useState(new Date().toISOString().split("T")[0]);
  const [reason, setReason] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen) return null;

  const selectedEmp = employees.find((e) => e.id === employeeId);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!employeeId || !newPosition || !newSalary) return;
    setIsSubmitting(true);
    try {
      const res = await promoteEmployee({
        employeeId,
        newPosition,
        newGrade,
        newSalary: Number(newSalary),
        effectiveDate,
        reason,
      });
      if (res.success) onClose();
      else alert(res.error);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl max-w-xl w-full shadow-2xl border border-slate-200 overflow-hidden">
        <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-emerald-600/30 text-emerald-400 rounded-lg">
              <TrendingUp className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-lg">Promote Employee (የደረጃ እና ደመወዝ እድገት)</h3>
              <p className="text-xs text-slate-400">Position Elevation, Grade Upgrade & Salary Increment</p>
            </div>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white transition">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Select Employee *</label>
            <select
              required
              value={employeeId}
              onChange={(e) => {
                setEmployeeId(e.target.value);
                const emp = employees.find((x) => x.id === e.target.value);
                if (emp) {
                  setNewSalary((emp.basicSalary * 1.2).toFixed(0));
                }
              }}
              className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2 bg-white focus:ring-2 focus:ring-emerald-500"
            >
              <option value="">-- Choose Employee --</option>
              {employees.filter((e) => e.status === "ACTIVE").map((e) => (
                <option key={e.id} value={e.id}>
                  {e.employeeCode} - {e.firstName} {e.lastName} (Current: {e.position} | ETB {e.basicSalary.toLocaleString()})
                </option>
              ))}
            </select>
          </div>

          {selectedEmp && (
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg text-xs space-y-1">
              <div className="flex justify-between text-slate-600">
                <span>Current Designation:</span>
                <span className="font-semibold text-slate-900">{selectedEmp.position}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Current Basic Salary:</span>
                <span className="font-semibold text-emerald-700 font-mono">
                  ETB {selectedEmp.basicSalary.toLocaleString()}
                </span>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">New Position / Designation *</label>
              <input
                type="text"
                required
                placeholder="e.g. Senior Project Engineer, Lead Foreman"
                value={newPosition}
                onChange={(e) => setNewPosition(e.target.value)}
                className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-emerald-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">New Grade / Scale</label>
              <input
                type="text"
                placeholder="e.g. E-V, T-IV, M-II"
                value={newGrade}
                onChange={(e) => setNewGrade(e.target.value)}
                className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-emerald-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">New Basic Salary (ETB) *</label>
              <input
                type="number"
                required
                min="1"
                placeholder="e.g. 48000"
                value={newSalary}
                onChange={(e) => setNewSalary(e.target.value)}
                className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-emerald-500 font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Effective Date *</label>
              <input
                type="date"
                required
                value={effectiveDate}
                onChange={(e) => setEffectiveDate(e.target.value)}
                className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-emerald-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Promotion Justification</label>
            <textarea
              rows={2}
              placeholder="e.g. Exceeded annual performance targets; successfully led foundation works on Awash Bridge..."
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2 text-sm font-bold text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 rounded-lg shadow-sm flex items-center gap-2"
            >
              <TrendingUp className="w-4 h-4" />
              {isSubmitting ? "Promoting..." : "Authorize Promotion"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ==========================================
// 6. REHIRE EMPLOYEE MODAL
// ==========================================
export function RehireEmployeeModal({
  isOpen,
  onClose,
  employees,
  projects = [],
  departments = [],
  positions = [],
  preselectedEmployeeId,
}: {
  isOpen: boolean;
  onClose: () => void;
  employees: EmployeeOption[];
  projects?: ProjectOption[];
  departments?: string[];
  positions?: string[];
  preselectedEmployeeId?: string;
}) {
  const router = useRouter();
  const [employeeId, setEmployeeId] = useState(preselectedEmployeeId || "");
  const [rehireDesignation, setRehireDesignation] = useState("");
  const [customPositionMode, setCustomPositionMode] = useState(false);
  const [department, setDepartment] = useState("");
  const [customDeptMode, setCustomDeptMode] = useState(false);
  const [projectId, setProjectId] = useState("");
  const [rehireSalary, setRehireSalary] = useState("19000");
  const [transportAllowance, setTransportAllowance] = useState("1376");
  const [perDiemDailyRate, setPerDiemDailyRate] = useState("0");
  const [perDiemDays, setPerDiemDays] = useState("0");
  const [contractType, setContractType] = useState("PERMANENT");
  const [effectiveDate, setEffectiveDate] = useState(new Date().toISOString().split("T")[0]);
  const [previousTerminationDate, setPreviousTerminationDate] = useState("");
  const [previousServiceYears, setPreviousServiceYears] = useState("");
  const [reason, setReason] = useState("");
  const [issueOfficialLetter, setIssueOfficialLetter] = useState(true);
  const [createdResult, setCreatedResult] = useState<{ actionNumber: string; letterId?: string | null } | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const applyEmployeeDefaults = (emp: EmployeeOption) => {
    setEmployeeId(emp.id);
    setRehireDesignation(emp.position);
    setCustomPositionMode(Boolean(positions.length && !positions.includes(emp.position)));
    setDepartment(emp.department);
    setCustomDeptMode(Boolean(departments.length && !departments.includes(emp.department)));
    setRehireSalary(emp.basicSalary.toString());
    setProjectId(emp.projectId || "");
    const autoExitDate = emp.previousExitDate || "";
    setPreviousTerminationDate(autoExitDate);
    if (emp.previousServiceYears !== null && emp.previousServiceYears !== undefined) {
      setPreviousServiceYears(emp.previousServiceYears.toString());
    } else if (emp.hireDate && autoExitDate) {
      const yrs = Math.max(
        0,
        Math.round(
          ((new Date(autoExitDate).getTime() - new Date(emp.hireDate).getTime()) / (365.25 * 86400000)) *
            10
        ) / 10
      );
      setPreviousServiceYears(yrs.toString());
    } else {
      setPreviousServiceYears("");
    }
  };

  useEffect(() => {
    if (isOpen && preselectedEmployeeId) {
      const emp = employees.find((x) => x.id === preselectedEmployeeId);
      if (emp) {
        applyEmployeeDefaults(emp);
      }
    }
    if (!isOpen) {
      setCreatedResult(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, preselectedEmployeeId, employees]);

  if (!isOpen) return null;

  const selectedEmp = employees.find((x) => x.id === employeeId);
  const formerEmployees = employees.filter((e) => e.status !== "ACTIVE");
  const activeEmployees = employees.filter((e) => e.status === "ACTIVE");

  const departmentOptions = Array.from(
    new Set([...departments, ...employees.map((e) => e.department).filter(Boolean)])
  ).sort((a, b) => a.localeCompare(b));

  const positionOptions = Array.from(
    new Set([...positions, ...employees.map((e) => e.position).filter(Boolean)])
  ).sort((a, b) => a.localeCompare(b));

  const payrollPreview = calculateUnifiedEthiopianPayroll({
    basicSalary: Number(rehireSalary) || 0,
    allowances: Number(transportAllowance) || 0,
    perDiemAllowance: (Number(perDiemDailyRate) || 0) * (Number(perDiemDays) || 0),
    perDiemDays: Number(perDiemDays) || 1,
    perDiemControlMode: "ETHIOPIAN_FULL_EXEMPT",
    isPensionExempt: selectedEmp?.isPensionExempt,
    pensionExemptReason: selectedEmp?.pensionExemptReason,
    hasOtherCompanyPension: selectedEmp?.hasOtherCompanyPension,
  });

  const effectiveDateEt = (() => {
    try {
      return formatEthiopianDate(new Date(effectiveDate || new Date()));
    } catch {
      return formatEthiopianDate(new Date());
    }
  })();

  const prevExitDateEt = (() => {
    if (previousTerminationDate) {
      try {
        return `ከ${formatEthiopianDate(new Date(previousTerminationDate))}`;
      } catch {
        return previousTerminationDate;
      }
    }
    return selectedEmp?.previousExitDateEth ? `ከ${selectedEmp.previousExitDateEth}` : "ቀደም ሲል";
  })();

  const selectedProjectObj = projects.find((p) => p.id === projectId);
  const rehireTemplate = TNT_LETTER_TEMPLATES.find((t) => t.id === "REHIRE");
  const liveLetterBody =
    selectedEmp && rehireTemplate
      ? rehireTemplate.generateBody(
          {
            id: selectedEmp.id,
            employeeCode: selectedEmp.employeeCode,
            firstName: selectedEmp.firstName,
            lastName: selectedEmp.lastName,
            nameAmharic: selectedEmp.nameAmharic,
            department: department || selectedEmp.department,
            departmentAmharic:
              department && department !== selectedEmp.department ? null : selectedEmp.departmentAmharic,
            position: rehireDesignation || selectedEmp.position,
            positionAmharic:
              rehireDesignation && rehireDesignation !== selectedEmp.position
                ? null
                : selectedEmp.positionAmharic,
            basicSalary: Number(rehireSalary) || 0,
            hireDate: selectedEmp.hireDate || new Date().toISOString(),
            status: selectedEmp.status,
            projectName: selectedProjectObj?.name || selectedEmp.projectName || selectedEmp.location,
            location: selectedEmp.location,
            isPensionExempt: selectedEmp.isPensionExempt,
            pensionExemptReason: selectedEmp.pensionExemptReason,
            hasOtherCompanyPension: selectedEmp.hasOtherCompanyPension,
            previousExitDate: previousTerminationDate || selectedEmp.previousExitDate,
            previousExitDateEth: prevExitDateEt,
            previousPosition: selectedEmp.previousPosition || selectedEmp.position,
          },
          {
            dateEt: effectiveDateEt,
            projectName:
              selectedProjectObj?.name || selectedEmp.projectName || selectedEmp.location || undefined,
            departmentName: department || selectedEmp.department,
            previousPosition: selectedEmp.previousPosition || selectedEmp.positionAmharic || selectedEmp.position,
            previousTerminationDateEt: prevExitDateEt,
            transportAllowance: Number(transportAllowance) || 0,
            perDiemDailyRate: Number(perDiemDailyRate) || 0,
            perDiemDays: Number(perDiemDays) || 0,
          }
        )
      : "";

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!employeeId || !rehireDesignation) return;
    setIsSubmitting(true);
    try {
      const res = await rehireEmployee({
        employeeId,
        rehireDesignation,
        department: department || undefined,
        projectId: projectId || undefined,
        rehireSalary: Number(rehireSalary) || 0,
        transportAllowance: Number(transportAllowance) || 0,
        perDiemDailyRate: Number(perDiemDailyRate) || 0,
        perDiemDays: Number(perDiemDays) || 0,
        contractType,
        effectiveDate,
        previousTerminationDate: previousTerminationDate || undefined,
        previousServiceYears: previousServiceYears ? Number(previousServiceYears) : undefined,
        reason,
        issueOfficialLetter,
      });
      if (res.success) {
        router.refresh();
        if (res.letterId) {
          setCreatedResult({ actionNumber: res.actionNumber!, letterId: res.letterId });
        } else {
          onClose();
        }
      } else {
        alert(res.error);
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl max-w-6xl w-full shadow-2xl border border-slate-200 overflow-hidden my-4">
        <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-indigo-600/30 text-indigo-400 rounded-lg">
              <RotateCcw className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-lg">Rehire Employee (በድጋሜ የሥራ ቅጥር / መልሶ መቅጠር)</h3>
              <p className="text-xs text-slate-400">
                Auto-Detected Exit Date, Selectable Position &amp; Department + Live Official TNT Letter Preview
              </p>
            </div>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white transition">
            <X className="w-5 h-5" />
          </button>
        </div>

        {createdResult ? (
          <div className="p-6 space-y-4">
            <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 space-y-1">
              <div className="flex items-center gap-2 font-bold text-sm">
                <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                Employee Reactivated &amp; Rehire Action Recorded ({createdResult.actionNumber})
              </div>
              <p className="text-xs text-emerald-800">
                Employee status has been restored to ACTIVE and the official Amharic Re-hiring Letter (በድጋሜ የሥራ ቅጥር ደብዳቤ) has been issued.
              </p>
            </div>
            <div className="flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg"
              >
                Close
              </button>
              {createdResult.letterId && (
                <Link
                  href={`/hr/letters/${createdResult.letterId}`}
                  className="px-4 py-2 text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg flex items-center gap-1.5"
                >
                  <FileText className="w-4 h-4" />
                  View / Print Re-hiring Letter
                </Link>
              )}
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 max-h-[84vh] overflow-y-auto">
            {/* Left Form Column */}
            <div className="lg:col-span-7 p-6 space-y-4 border-b lg:border-b-0 lg:border-r border-slate-200">
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                  Select Former / Inactive Employee * ({formerEmployees.length} former staff available)
                </label>
                <select
                  required
                  value={employeeId}
                  onChange={(e) => {
                    const emp = employees.find((x) => x.id === e.target.value);
                    if (emp) applyEmployeeDefaults(emp);
                    else setEmployeeId("");
                  }}
                  className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2 bg-white focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="">-- Choose Employee to Rehire --</option>
                  {formerEmployees.length > 0 && (
                    <optgroup label="Former / Terminated / Suspended Staff (Recommended)">
                      {formerEmployees.map((e) => (
                        <option key={e.id} value={e.id}>
                          {e.employeeCode} - {e.firstName} {e.lastName} ({e.status} | Former: {e.position}
                          {e.previousExitDate ? ` | Exited: ${e.previousExitDate}` : ""})
                        </option>
                      ))}
                    </optgroup>
                  )}
                  <optgroup label="Active Staff (Contract Re-engagement)">
                    {activeEmployees.map((e) => (
                      <option key={e.id} value={e.id}>
                        {e.employeeCode} - {e.firstName} {e.lastName} (ACTIVE | {e.position})
                      </option>
                    ))}
                  </optgroup>
                </select>
              </div>

              {selectedEmp && (
                <div className="p-3 rounded-xl bg-indigo-50/70 border border-indigo-200 grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
                  <div>
                    <span className="text-slate-500 block">Previous Position</span>
                    <span className="font-bold text-slate-900">{selectedEmp.previousPosition || selectedEmp.position}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Auto Prev. Exit Date</span>
                    <span className="font-mono font-bold text-indigo-800">
                      {previousTerminationDate || "Not recorded"}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Exit Date (E.C.)</span>
                    <span className="font-semibold text-slate-800">
                      {selectedEmp.previousExitDateEth || prevExitDateEt}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Prior Dept</span>
                    <span className="font-semibold text-slate-800 truncate block">{selectedEmp.department}</span>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-semibold text-slate-700 uppercase">Rehire Position *</label>
                    <button
                      type="button"
                      onClick={() => setCustomPositionMode(!customPositionMode)}
                      className="text-[10px] font-bold text-indigo-600 hover:underline"
                    >
                      {customPositionMode ? "Select List" : "+ Custom"}
                    </button>
                  </div>
                  {customPositionMode ? (
                    <input
                      type="text"
                      required
                      value={rehireDesignation}
                      onChange={(e) => setRehireDesignation(e.target.value)}
                      placeholder="Type custom position"
                      className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-indigo-500"
                    />
                  ) : (
                    <select
                      required
                      value={rehireDesignation}
                      onChange={(e) => {
                        if (e.target.value === "__CUSTOM__") {
                          setCustomPositionMode(true);
                        } else {
                          setRehireDesignation(e.target.value);
                        }
                      }}
                      className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2 bg-white focus:ring-2 focus:ring-indigo-500"
                    >
                      <option value="">-- Select Position --</option>
                      {positionOptions.map((pos) => (
                        <option key={pos} value={pos}>
                          {pos}
                        </option>
                      ))}
                      <option value="__CUSTOM__">+ Type Custom Position...</option>
                    </select>
                  )}
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-semibold text-slate-700 uppercase">Department *</label>
                    <button
                      type="button"
                      onClick={() => setCustomDeptMode(!customDeptMode)}
                      className="text-[10px] font-bold text-indigo-600 hover:underline"
                    >
                      {customDeptMode ? "Select List" : "+ Custom"}
                    </button>
                  </div>
                  {customDeptMode ? (
                    <input
                      type="text"
                      value={department}
                      onChange={(e) => setDepartment(e.target.value)}
                      placeholder="Type custom department"
                      className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-indigo-500"
                    />
                  ) : (
                    <select
                      value={department}
                      onChange={(e) => {
                        if (e.target.value === "__CUSTOM__") {
                          setCustomDeptMode(true);
                        } else {
                          setDepartment(e.target.value);
                        }
                      }}
                      className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2 bg-white focus:ring-2 focus:ring-indigo-500"
                    >
                      <option value="">-- Select Department --</option>
                      {departmentOptions.map((dept) => (
                        <option key={dept} value={dept}>
                          {dept}
                        </option>
                      ))}
                      <option value="__CUSTOM__">+ Type Custom Department...</option>
                    </select>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Assigned Project</label>
                  <select
                    value={projectId}
                    onChange={(e) => setProjectId(e.target.value)}
                    className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2 bg-white focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="">Head Office / Keep Existing</option>
                    {projects.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.code} - {p.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Gross Salary (ETB) *</label>
                  <input
                    type="number"
                    required
                    min="0"
                    step="0.01"
                    value={rehireSalary}
                    onChange={(e) => setRehireSalary(e.target.value)}
                    className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-indigo-500 font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Transport (ETB)</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={transportAllowance}
                    onChange={(e) => setTransportAllowance(e.target.value)}
                    className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-indigo-500 font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Per Diem / Day</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={perDiemDailyRate}
                    onChange={(e) => setPerDiemDailyRate(e.target.value)}
                    className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-indigo-500 font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Per Diem Days</label>
                  <input
                    type="number"
                    min="0"
                    max="31"
                    value={perDiemDays}
                    onChange={(e) => setPerDiemDays(e.target.value)}
                    className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-indigo-500 font-mono"
                  />
                </div>
              </div>

              {/* Live Ethiopian Statutory Tax & Net Pay Summary */}
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                <div>
                  <span className="text-slate-500 block">Total Gross (ድምር)</span>
                  <span className="font-mono font-bold text-slate-900">ETB {payrollPreview.grossEarnings.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                </div>
                <div>
                  <span className="text-slate-500 block">Income Tax (ግብር)</span>
                  <span className="font-mono font-bold text-rose-700">-{payrollPreview.incomeTax.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                </div>
                <div>
                  <span className="text-slate-500 block">7% Pension (ጡረታ)</span>
                  <span className="font-mono font-bold text-rose-700">-{payrollPreview.employeePension7.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                </div>
                <div>
                  <span className="text-slate-500 block">Net Pay (የተጣራ)</span>
                  <span className="font-mono font-black text-emerald-700">ETB {payrollPreview.netPay.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Contract Type</label>
                  <select
                    value={contractType}
                    onChange={(e) => setContractType(e.target.value)}
                    className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2 bg-white focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="PERMANENT">Permanent (ቋሚ)</option>
                    <option value="CONTRACTUAL">Project Contractual (ኮንትራት)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Re-start Date *</label>
                  <input
                    type="date"
                    required
                    value={effectiveDate}
                    onChange={(e) => setEffectiveDate(e.target.value)}
                    className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Prev. Exit Date (Auto)</label>
                  <input
                    type="date"
                    value={previousTerminationDate}
                    onChange={(e) => setPreviousTerminationDate(e.target.value)}
                    className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2 bg-indigo-50/40 focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Prior Yrs (Auto)</label>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    placeholder="Auto"
                    value={previousServiceYears}
                    onChange={(e) => setPreviousServiceYears(e.target.value)}
                    className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2 bg-indigo-50/40 focus:ring-2 focus:ring-indigo-500 font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Rehire Justification / Remarks</label>
                <textarea
                  rows={2}
                  placeholder="e.g. Proven track record on Modjo-Hawassa / Project; re-engaged for vacant Senior Mechanic III role..."
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <label className="flex items-center gap-2 text-xs font-semibold text-indigo-900 bg-indigo-50 border border-indigo-200 rounded-lg px-3 py-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={issueOfficialLetter}
                  onChange={(e) => setIssueOfficialLetter(e.target.checked)}
                  className="rounded text-indigo-600"
                />
                Auto-generate Official TNT Re-hiring Letter (በድጋሜ የሥራ ቅጥር ደብዳቤ) in /hr/letters
              </label>

              <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2 text-sm font-bold text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 rounded-lg shadow-sm flex items-center gap-2"
                >
                  <UserCheck className="w-4 h-4" />
                  {isSubmitting ? "Reactivating..." : "Reactivate & Rehire Employee"}
                </button>
              </div>
            </div>

            {/* Right Live Official Letter Preview Column */}
            <div className="lg:col-span-5 bg-slate-50 p-5 flex flex-col">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                  <FileText className="w-4 h-4 text-indigo-600" />
                  Live Re-hire Letter Preview (የደብዳቤው ቅድመ እይታ)
                </span>
                <span className="text-[10px] font-mono bg-indigo-100 text-indigo-800 px-2 py-0.5 rounded font-bold">
                  {effectiveDateEt}
                </span>
              </div>

              {selectedEmp ? (
                <div className="bg-white border border-slate-300 rounded-xl shadow-sm p-5 text-xs text-slate-900 font-serif space-y-3 flex-1 overflow-y-auto">
                  <div className="border-b-2 border-blue-900 pb-2 flex items-start justify-between gap-2">
                    <div>
                      <div className="font-bold text-sm text-blue-950">ቲኤንቲ ኮንስትራክሽንና ንግድ ሥራዎች</div>
                      <div className="text-[10px] font-sans text-slate-500">TNT Construction &amp; Trading (Grade I-GC)</div>
                    </div>
                    <div className="text-right text-[10px] font-sans text-slate-600">
                      <div>ቀን: <strong>{effectiveDateEt}</strong></div>
                      <div>Ref: OF/TNT/HR/REH-...</div>
                    </div>
                  </div>

                  {/* Key Rehire Metadata Badges inside Letter Preview */}
                  <div className="p-2.5 rounded-lg bg-amber-50/70 border border-amber-200 font-sans text-[11px] space-y-1">
                    <div className="flex justify-between">
                      <span className="text-slate-600">Previous Position:</span>
                      <strong className="text-slate-900">{selectedEmp.previousPosition || selectedEmp.position}</strong>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-600">Rehire Position:</span>
                      <strong className="text-indigo-800">{rehireDesignation || selectedEmp.position}</strong>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-600">Department:</span>
                      <strong className="text-slate-900">{department || selectedEmp.department}</strong>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-600">Prev. Exit Date:</span>
                      <strong className="text-rose-800">
                        {previousTerminationDate ? `${previousTerminationDate} (${prevExitDateEt})` : prevExitDateEt}
                      </strong>
                    </div>
                  </div>

                  <div>
                    <div className="font-bold border-b border-blue-900 inline-block pb-0.5">
                      ለ{selectedEmp.nameAmharic || `${selectedEmp.firstName} ${selectedEmp.lastName}`}
                    </div>
                    <div className="text-[11px] text-slate-700 underline">{selectedEmp.location || "አዲስ አበባ"}</div>
                  </div>

                  <div className="text-center font-bold underline text-[13px] py-1">
                    ጉዳዩ፡- በድጋሜ የሥራ ቅጥርን ይመለከታል፡፡
                  </div>

                  <div className="whitespace-pre-line leading-relaxed text-[12px] text-justify">
                    {liveLetterBody}
                  </div>

                  <div className="pt-3 border-t border-slate-200 text-[10px] text-slate-600">
                    <strong>ግልባጭ፡</strong> ለዋናው ሥራ አስኪያጅ፣ ለፋይናንስ መምሪያ፣ ለግል ማህደራቸው
                  </div>
                </div>
              ) : (
                <div className="flex-1 bg-white border border-dashed border-slate-300 rounded-xl flex flex-col items-center justify-center p-8 text-center text-slate-400 text-xs">
                  <FileText className="w-8 h-8 mb-2 opacity-40" />
                  Select an employee on the left to automatically detect their Previous Exit Date, Previous Position, and preview the live Official Re-hiring Letter.
                </div>
              )}
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

// ==========================================
// 7. PASSPORT CONTROL MODAL (DEPOSIT & RELEASE)
// ==========================================
export function PassportControlModal({
  isOpen,
  onClose,
  employees,
}: {
  isOpen: boolean;
  onClose: () => void;
  employees: EmployeeOption[];
}) {
  const [employeeId, setEmployeeId] = useState("");
  const [passportNumber, setPassportNumber] = useState("");
  const [nationality, setNationality] = useState("Ethiopian");
  const [expiryDate, setExpiryDate] = useState("");
  const [safeBoxLocation, setSafeBoxLocation] = useState("HQ-SAFE-A1");
  const [custodyStatus, setCustodyStatus] = useState("IN_COMPANY_CUSTODY");
  const [visaNumber, setVisaNumber] = useState("");
  const [remarks, setRemarks] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!employeeId || !passportNumber || !expiryDate) return;
    setIsSubmitting(true);
    try {
      const res = await registerPassportRecord({
        employeeId,
        passportNumber,
        nationality,
        expiryDate,
        safeBoxLocation,
        custodyStatus,
        visaNumber,
        remarks,
      });
      if (res.success) onClose();
      else alert(res.error);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl max-w-xl w-full shadow-2xl border border-slate-200 overflow-hidden">
        <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-purple-600/30 text-purple-400 rounded-lg">
              <CreditCard className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-lg">Passport Control (የፓስፖርት አስተዳደር እና ደህንነት)</h3>
              <p className="text-xs text-slate-400">Safe Deposit Custody, Visa Renewals & Expiry Radar</p>
            </div>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white transition">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Select Employee *</label>
            <select
              required
              value={employeeId}
              onChange={(e) => setEmployeeId(e.target.value)}
              className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2 bg-white focus:ring-2 focus:ring-purple-500"
            >
              <option value="">-- Choose Employee --</option>
              {employees
                .filter((e) => e.status === "ACTIVE" || e.status === "ON_LEAVE")
                .map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.employeeCode} - {e.firstName} {e.lastName} ({e.position})
                  </option>
                ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Passport Number *</label>
              <input
                type="text"
                required
                placeholder="e.g. EP1029384, C8829104"
                value={passportNumber}
                onChange={(e) => setPassportNumber(e.target.value)}
                className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-purple-500 font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Nationality</label>
              <input
                type="text"
                value={nationality}
                onChange={(e) => setNationality(e.target.value)}
                className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-purple-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Expiry Date *</label>
              <input
                type="date"
                required
                value={expiryDate}
                onChange={(e) => setExpiryDate(e.target.value)}
                className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-purple-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Safe Box Location</label>
              <input
                type="text"
                value={safeBoxLocation}
                onChange={(e) => setSafeBoxLocation(e.target.value)}
                placeholder="e.g. HQ-SAFE-A1, VAULT-B2"
                className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-purple-500 font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Custody Status</label>
              <select
                value={custodyStatus}
                onChange={(e) => setCustodyStatus(e.target.value)}
                className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2 bg-white focus:ring-2 focus:ring-purple-500"
              >
                <option value="IN_COMPANY_CUSTODY">In Company Safe Custody</option>
                <option value="RELEASED_TO_EMPLOYEE">Released to Employee (Travel/Leave)</option>
                <option value="RENEWAL_IN_PROGRESS">Renewal In Progress (ICS / Embassy)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Visa / Residence Permit No</label>
              <input
                type="text"
                placeholder="Optional for Expatriate staff"
                value={visaNumber}
                onChange={(e) => setVisaNumber(e.target.value)}
                className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-purple-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Custody Notes / Remarks</label>
            <textarea
              rows={2}
              placeholder="e.g. Passport deposited upon site mobilization; verified by HR officer."
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-purple-500"
            />
          </div>

          <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2 text-sm font-bold text-white bg-purple-600 hover:bg-purple-700 disabled:opacity-50 rounded-lg shadow-sm flex items-center gap-2"
            >
              <ShieldCheck className="w-4 h-4" />
              {isSubmitting ? "Saving..." : "Register Document"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ==========================================
// 8. EMPLOYEE REIMBURSEMENT REQUEST MODAL
// ==========================================
export function ReimbursementRequestModal({
  isOpen,
  onClose,
  employees,
  projects,
}: {
  isOpen: boolean;
  onClose: () => void;
  employees: EmployeeOption[];
  projects: ProjectOption[];
}) {
  const [employeeId, setEmployeeId] = useState("");
  const [category, setCategory] = useState("SITE_EMERGENCY_PURCHASE");
  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("");
  const [expenseDate, setExpenseDate] = useState(new Date().toISOString().split("T")[0]);
  const [receiptInvoiceNo, setReceiptInvoiceNo] = useState("");
  const [merchantName, setMerchantName] = useState("");
  const [projectName, setProjectName] = useState("");
  const [description, setDescription] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!employeeId || !title || !amount) return;
    setIsSubmitting(true);
    try {
      const res = await createReimbursementRequest({
        employeeId,
        category,
        title,
        description,
        amount: Number(amount),
        expenseDate,
        receiptInvoiceNo,
        merchantName,
        projectName,
      });
      if (res.success) onClose();
      else alert(res.error);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl max-w-xl w-full shadow-2xl border border-slate-200 overflow-hidden">
        <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-emerald-600/30 text-emerald-400 rounded-lg">
              <Receipt className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-lg">Employee Reimbursement Request (የወጪ ማካካሻ መጠየቂያ)</h3>
              <p className="text-xs text-slate-400">Site Emergency Cash Expenses & Per Diem Claims</p>
            </div>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white transition">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Claimant Employee *</label>
            <select
              required
              value={employeeId}
              onChange={(e) => setEmployeeId(e.target.value)}
              className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2 bg-white focus:ring-2 focus:ring-emerald-500"
            >
              <option value="">-- Choose Employee --</option>
              {employees
                .filter((e) => e.status === "ACTIVE" || e.status === "ON_LEAVE")
                .map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.employeeCode} - {e.firstName} {e.lastName} ({e.position})
                  </option>
                ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Expense Category *</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2 bg-white focus:ring-2 focus:ring-emerald-500"
              >
                <option value="SITE_EMERGENCY_PURCHASE">Site Emergency Purchase (Parts/Tools)</option>
                <option value="TRAVEL_PER_DIEM">Travel Per Diem & Allowance</option>
                <option value="TRANSPORT_FUEL">Emergency Fuel / Convoy Transit</option>
                <option value="MEDICAL_OUT_OF_POCKET">Medical Out-of-Pocket Claim</option>
                <option value="CELL_COMMUNICATION">Site Mobile / Internet Airtime</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Claim Title *</label>
              <input
                type="text"
                required
                placeholder="e.g. Adama Hydraulic Hose Replacement"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-emerald-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Amount (ETB) *</label>
              <input
                type="number"
                required
                min="1"
                placeholder="e.g. 14500"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-emerald-500 font-mono font-bold"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Expense Date *</label>
              <input
                type="date"
                required
                value={expenseDate}
                onChange={(e) => setExpenseDate(e.target.value)}
                className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-emerald-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Receipt / Invoice Ref</label>
              <input
                type="text"
                placeholder="e.g. INV-ADM-9920"
                value={receiptInvoiceNo}
                onChange={(e) => setReceiptInvoiceNo(e.target.value)}
                className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-emerald-500 font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Attributed Project</label>
              <select
                value={projectName}
                onChange={(e) => setProjectName(e.target.value)}
                className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2 bg-white focus:ring-2 focus:ring-emerald-500"
              >
                <option value="">-- Attributed Project --</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.name}>{p.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Vendor / Merchant Name</label>
              <input
                type="text"
                placeholder="e.g. Adama Hydraulics PLC"
                value={merchantName}
                onChange={(e) => setMerchantName(e.target.value)}
                className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-emerald-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Expense Details & Justification</label>
            <textarea
              rows={2}
              placeholder="e.g. Urgent cash purchase to prevent Caterpillar crane breakdown during bridge beam lifting..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2 text-sm font-bold text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 rounded-lg shadow-sm flex items-center gap-2"
            >
              <Receipt className="w-4 h-4" />
              {isSubmitting ? "Submitting..." : "Submit Claim for Approval"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ==========================================
// 9. AIR LINE TICKET REQUEST MODAL
// ==========================================
export function AirlineTicketRequestModal({
  isOpen,
  onClose,
  employees,
}: {
  isOpen: boolean;
  onClose: () => void;
  employees: EmployeeOption[];
}) {
  const [employeeId, setEmployeeId] = useState("");
  const [tripType, setTripType] = useState("ONE_WAY");
  const [purpose, setPurpose] = useState("SITE_MOBILIZATION");
  const [urgency, setUrgency] = useState("ROUTINE");
  const [departureCity, setDepartureCity] = useState("Addis Ababa (ADD)");
  const [destinationCity, setDestinationCity] = useState("Hawassa");
  const [departureDate, setDepartureDate] = useState(new Date().toISOString().split("T")[0]);
  const [returnDate, setReturnDate] = useState("");
  const [travelClass, setTravelClass] = useState("ECONOMY");
  const [passengerCount, setPassengerCount] = useState("1");
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!employeeId || !departureCity || !destinationCity || !departureDate) return;
    setIsSubmitting(true);
    try {
      const res = await requestAirlineTicket({
        employeeId,
        tripType,
        purpose,
        urgency,
        departureCity,
        destinationCity,
        departureDate,
        returnDate: tripType === "ROUND_TRIP" ? returnDate : undefined,
        travelClass,
        passengerCount: Number(passengerCount) || 1,
      });
      if (res.success) onClose();
      else alert(res.error);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl max-w-xl w-full shadow-2xl border border-slate-200 overflow-hidden">
        <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-sky-600/30 text-sky-400 rounded-lg">
              <Plane className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-lg">Air Line Ticket Request (የአየር መንገድ ትኬት መጠየቂያ)</h3>
              <p className="text-xs text-slate-400">Site Mobilization, Annual Leave & Official Missions</p>
            </div>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white transition">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Passenger Employee *</label>
            <select
              required
              value={employeeId}
              onChange={(e) => setEmployeeId(e.target.value)}
              className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2 bg-white focus:ring-2 focus:ring-sky-500"
            >
              <option value="">-- Choose Employee --</option>
              {employees
                .filter((e) => e.status === "ACTIVE" || e.status === "ON_LEAVE")
                .map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.employeeCode} - {e.firstName} {e.lastName} ({e.position})
                  </option>
                ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Trip Type</label>
              <select
                value={tripType}
                onChange={(e) => setTripType(e.target.value)}
                className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2 bg-white focus:ring-2 focus:ring-sky-500"
              >
                <option value="ONE_WAY">One Way</option>
                <option value="ROUND_TRIP">Round Trip</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Purpose *</label>
              <select
                value={purpose}
                onChange={(e) => setPurpose(e.target.value)}
                className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2 bg-white focus:ring-2 focus:ring-sky-500"
              >
                <option value="SITE_MOBILIZATION">Site Mobilization</option>
                <option value="ANNUAL_LEAVE">Contractual Annual Leave</option>
                <option value="OFFICIAL_MISSION">Official Technical Mission</option>
                <option value="EMERGENCY_EVACUATION">Emergency Evacuation</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Priority / Urgency</label>
              <select
                value={urgency}
                onChange={(e) => setUrgency(e.target.value)}
                className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2 bg-white focus:ring-2 focus:ring-sky-500"
              >
                <option value="ROUTINE">Routine</option>
                <option value="URGENT">Urgent (48 hrs)</option>
                <option value="EMERGENCY">Emergency (Immediate)</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Departure City *</label>
              <input
                type="text"
                required
                value={departureCity}
                onChange={(e) => setDepartureCity(e.target.value)}
                placeholder="e.g. Addis Ababa (ADD)"
                className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-sky-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Destination City *</label>
              <input
                type="text"
                required
                value={destinationCity}
                onChange={(e) => setDestinationCity(e.target.value)}
                placeholder="e.g. Hawassa, Dire Dawa, Bahir Dar"
                className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-sky-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Departure Date *</label>
              <input
                type="date"
                required
                value={departureDate}
                onChange={(e) => setDepartureDate(e.target.value)}
                className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-sky-500"
              />
            </div>
            {tripType === "ROUND_TRIP" && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Return Date</label>
                <input
                  type="date"
                  value={returnDate}
                  onChange={(e) => setReturnDate(e.target.value)}
                  className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-sky-500"
                />
              </div>
            )}
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Cabin Class</label>
              <select
                value={travelClass}
                onChange={(e) => setTravelClass(e.target.value)}
                className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2 bg-white focus:ring-2 focus:ring-sky-500"
              >
                <option value="ECONOMY">Economy Class</option>
                <option value="BUSINESS">Business Class (Cloud Nine)</option>
              </select>
            </div>
          </div>

          <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2 text-sm font-bold text-white bg-sky-600 hover:bg-sky-700 disabled:opacity-50 rounded-lg shadow-sm flex items-center gap-2"
            >
              <Plane className="w-4 h-4" />
              {isSubmitting ? "Submitting..." : "Submit Ticket Requisition"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ==========================================
// 10. AIR LINE TICKET ISSUE MODAL
// ==========================================
export function AirlineTicketIssueModal({
  isOpen,
  onClose,
  ticket,
}: {
  isOpen: boolean;
  onClose: () => void;
  ticket: any;
}) {
  const [airlineName, setAirlineName] = useState("Ethiopian Airlines");
  const [flightNumber, setFlightNumber] = useState("ET 102");
  const [pnrNumber, setPnrNumber] = useState("ET7K9P");
  const [eTicketNumber, setETicketNumber] = useState("071-");
  const [ticketFare, setTicketFare] = useState("6850");
  const [baggageAllowance, setBaggageAllowance] = useState("2 x 23kg");
  const [ticketNotes, setTicketNotes] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen || !ticket) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!airlineName || !pnrNumber || !ticketFare) return;
    setIsSubmitting(true);
    try {
      const res = await issueAirlineTicket({
        ticketId: ticket.id,
        airlineName,
        flightNumber,
        pnrNumber,
        eTicketNumber,
        ticketFare: Number(ticketFare),
        baggageAllowance,
        ticketNotes,
      });
      if (res.success) onClose();
      else alert(res.error);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl max-w-xl w-full shadow-2xl border border-slate-200 overflow-hidden">
        <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-emerald-600/30 text-emerald-400 rounded-lg">
              <Luggage className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-lg">Issue Air Line Ticket (ትኬት ማውጣት)</h3>
              <p className="text-xs text-slate-400">Attach PNR, E-Ticket Number, Route & Booking Confirmation</p>
            </div>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white transition">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="p-3 bg-sky-50 border border-sky-200 rounded-lg text-xs space-y-1">
            <div className="flex justify-between font-semibold text-sky-950">
              <span>Passenger: {ticket.employee?.firstName} {ticket.employee?.lastName}</span>
              <span>Req: {ticket.requestNumber}</span>
            </div>
            <div className="text-sky-800">
              Route: <strong>{ticket.departureCity} &rarr; {ticket.destinationCity}</strong> | Date: {formatDeterministicDate(ticket.departureDate)}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Airline *</label>
              <input
                type="text"
                required
                value={airlineName}
                onChange={(e) => setAirlineName(e.target.value)}
                placeholder="e.g. Ethiopian Airlines"
                className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-emerald-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Flight Number *</label>
              <input
                type="text"
                required
                value={flightNumber}
                onChange={(e) => setFlightNumber(e.target.value)}
                placeholder="e.g. ET 102"
                className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-emerald-500 font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">PNR / Booking Reference *</label>
              <input
                type="text"
                required
                value={pnrNumber}
                onChange={(e) => setPnrNumber(e.target.value.toUpperCase())}
                placeholder="e.g. ET7K9P"
                className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-emerald-500 font-mono font-bold"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">E-Ticket Number *</label>
              <input
                type="text"
                required
                value={eTicketNumber}
                onChange={(e) => setETicketNumber(e.target.value)}
                placeholder="e.g. 071-2489012345"
                className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-emerald-500 font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Ticket Cost / Fare (ETB) *</label>
              <input
                type="number"
                required
                min="0"
                value={ticketFare}
                onChange={(e) => setTicketFare(e.target.value)}
                className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-emerald-500 font-mono font-bold"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Baggage Allowance</label>
              <input
                type="text"
                value={baggageAllowance}
                onChange={(e) => setBaggageAllowance(e.target.value)}
                className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-emerald-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Travel Desk Notes</label>
            <textarea
              rows={2}
              placeholder="e.g. E-Ticket issued and dispatched to passenger WhatsApp / email..."
              value={ticketNotes}
              onChange={(e) => setTicketNotes(e.target.value)}
              className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2 text-sm font-bold text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 rounded-lg shadow-sm flex items-center gap-2"
            >
              <CheckCircle2 className="w-4 h-4" />
              {isSubmitting ? "Issuing..." : "Confirm & Issue E-Ticket"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ==========================================
// 11. EMPLOYEE BULK TRANSFER MODAL
// ==========================================
export function EmployeeBulkTransferModal({
  isOpen,
  onClose,
  employees,
  projects,
}: {
  isOpen: boolean;
  onClose: () => void;
  employees: EmployeeOption[];
  projects: ProjectOption[];
}) {
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [toProjectName, setToProjectName] = useState("");
  const [toLocation, setToLocation] = useState("");
  const [effectiveDate, setEffectiveDate] = useState(new Date().toISOString().split("T")[0]);
  const [transferAllowance, setTransferAllowance] = useState("4000");
  const [housingType, setHousingType] = useState("CAMP");
  const [reason, setReason] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen) return null;

  function toggleEmployee(id: string) {
    if (selectedIds.includes(id)) setSelectedIds(selectedIds.filter((x) => x !== id));
    else setSelectedIds([...selectedIds, id]);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (selectedIds.length === 0 || !toProjectName) return;
    setIsSubmitting(true);
    try {
      const res = await createBulkTransfer({
        employeeIds: selectedIds,
        toProjectName,
        toLocation: toLocation || toProjectName,
        effectiveDate,
        transferAllowance: Number(transferAllowance) || 0,
        housingType,
        reason,
      });
      if (res.success) onClose();
      else alert(res.error);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl max-w-2xl w-full shadow-2xl border border-slate-200 overflow-hidden">
        <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-600/30 text-blue-400 rounded-lg">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-lg">Employee Bulk Transfer (የቡድን ሰራተኞች ዝውውር)</h3>
              <p className="text-xs text-slate-400">Batch Crew Mobilization from Completed Sites to New Projects</p>
            </div>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white transition">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {(() => {
            const activeCrew = employees.filter((e) => e.status === "ACTIVE");
            return (
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-semibold text-slate-700 uppercase">
                    Select Active Crew Members ({selectedIds.length} / {activeCrew.length} Selected) *
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      if (selectedIds.length === activeCrew.length) setSelectedIds([]);
                      else setSelectedIds(activeCrew.map((e) => e.id));
                    }}
                    className="text-xs text-blue-600 hover:underline"
                  >
                    {selectedIds.length === activeCrew.length && activeCrew.length > 0
                      ? "Deselect All"
                      : "Select All Active"}
                  </button>
                </div>
                <div className="border border-slate-300 rounded-xl p-2 max-h-48 overflow-y-auto space-y-1.5 bg-slate-50">
                  {activeCrew.map((e) => {
                    const checked = selectedIds.includes(e.id);
                    return (
                      <div
                        key={e.id}
                        onClick={() => toggleEmployee(e.id)}
                        className={`flex items-center justify-between p-2 rounded-lg cursor-pointer transition text-xs ${
                          checked ? "bg-blue-50 border border-blue-300 text-blue-900" : "bg-white border border-slate-200 text-slate-700"
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => {}}
                            className="rounded text-blue-600 pointer-events-none"
                          />
                          <span className="font-semibold">{e.firstName} {e.lastName}</span>
                          <span className="text-slate-500">({e.employeeCode})</span>
                        </div>
                        <div className="text-slate-500 font-mono">
                          {e.position} | {e.location || "HQ"}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })()}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Destination Project *</label>
              <select
                required
                value={toProjectName}
                onChange={(e) => {
                  setToProjectName(e.target.value);
                  const p = projects.find((proj) => proj.name === e.target.value);
                  if (p?.location) setToLocation(p.location);
                }}
                className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2 bg-white focus:ring-2 focus:ring-blue-500"
              >
                <option value="">-- Choose Target Project --</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.name}>{p.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Target Site / Camp Location</label>
              <input
                type="text"
                placeholder="e.g. Bole Corridor Camp"
                value={toLocation}
                onChange={(e) => setToLocation(e.target.value)}
                className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Effective Date *</label>
              <input
                type="date"
                required
                value={effectiveDate}
                onChange={(e) => setEffectiveDate(e.target.value)}
                className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Transfer Allowance (ETB/head)</label>
              <input
                type="number"
                min="0"
                value={transferAllowance}
                onChange={(e) => setTransferAllowance(e.target.value)}
                className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Housing Type</label>
              <select
                value={housingType}
                onChange={(e) => setHousingType(e.target.value)}
                className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2 bg-white focus:ring-2 focus:ring-blue-500"
              >
                <option value="CAMP">Project Site Camp</option>
                <option value="PER_DIEM">Per Diem Allowance</option>
                <option value="SELF_ACCOMMODATION">Self Accommodation</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Mobilization Justification</label>
            <textarea
              rows={2}
              placeholder="e.g. Mass mobilization of Earthworks & Piling crew following Awash Bridge milestone sign-off..."
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting || selectedIds.length === 0}
              className="px-5 py-2 text-sm font-bold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 rounded-lg shadow-sm flex items-center gap-2"
            >
              <Users className="w-4 h-4" />
              {isSubmitting ? "Mobilizing..." : `Mobilize ${selectedIds.length} Staff`}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ==========================================
// 12. EMPLOYEE CHANGE REQUEST MODAL
// ==========================================
export function EmployeeChangeRequestModal({
  isOpen,
  onClose,
  employees,
}: {
  isOpen: boolean;
  onClose: () => void;
  employees: EmployeeOption[];
}) {
  const [employeeId, setEmployeeId] = useState("");
  const [changeField, setChangeField] = useState("BANK_ACCOUNT");
  const [newValue, setNewValue] = useState("");
  const [reason, setReason] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!employeeId || !newValue) return;
    setIsSubmitting(true);
    try {
      const res = await createEmployeeChangeRequest({
        employeeId,
        changeField,
        newValue,
        reason,
      });
      if (res.success) onClose();
      else alert(res.error);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl max-w-xl w-full shadow-2xl border border-slate-200 overflow-hidden">
        <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-emerald-600/30 text-emerald-400 rounded-lg">
              <Edit3 className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-lg">Employee Change Request (የሰራተኛ መረጃ ለውጥ)</h3>
              <p className="text-xs text-slate-400">Payroll Bank Account, Emergency Contacts, Marital Status</p>
            </div>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white transition">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Select Employee *</label>
            <select
              required
              value={employeeId}
              onChange={(e) => setEmployeeId(e.target.value)}
              className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2 bg-white focus:ring-2 focus:ring-emerald-500"
            >
              <option value="">-- Choose Employee --</option>
              {employees
                .filter((e) => e.status === "ACTIVE" || e.status === "ON_LEAVE")
                .map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.employeeCode} - {e.firstName} {e.lastName} ({e.position})
                  </option>
                ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Field to Update *</label>
              <select
                value={changeField}
                onChange={(e) => setChangeField(e.target.value)}
                className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2 bg-white focus:ring-2 focus:ring-emerald-500"
              >
                <option value="BANK_ACCOUNT">Bank Account (CBE, Awash, etc.)</option>
                <option value="EMERGENCY_CONTACT">Emergency Contact & Phone</option>
                <option value="MARITAL_STATUS">Marital Status & Dependents</option>
                <option value="EDUCATION">Educational Qualification Upgrade</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">New Value *</label>
              <input
                type="text"
                required
                placeholder="e.g. 1000998822114 (CBE Bole Branch)"
                value={newValue}
                onChange={(e) => setNewValue(e.target.value)}
                className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-emerald-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Reason / Supporting Documentation</label>
            <textarea
              rows={2}
              placeholder="e.g. Provided bank confirmation letter; verified by HR payroll officer."
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2 text-sm font-bold text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 rounded-lg shadow-sm flex items-center gap-2"
            >
              <Edit3 className="w-4 h-4" />
              {isSubmitting ? "Updating..." : "Authorize Change"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ==========================================
// 13. PRINTABLE OFFICIAL PERSONNEL ACTION CERTIFICATE
// ==========================================
export function OfficialPersonnelSlipModal({
  isOpen,
  onClose,
  action,
}: {
  isOpen: boolean;
  onClose: () => void;
  action: any;
}) {
  const settings = useCompanySettings();
  if (!isOpen || !action) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl max-w-3xl w-full shadow-2xl border border-slate-200 overflow-hidden my-8">
        {/* Top Control Bar (Screen only) */}
        <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between print:hidden">
          <div className="flex items-center gap-3">
            <CompanyLogo size={36} />
            <div>
              <h3 className="font-bold text-sm">Official Personnel Action Record (የሰራተኛ አስተዳደራዊ እርምጃ ቅጽ)</h3>
              <p className="text-xs text-slate-400">Ref: {action.actionNumber} | Status: {action.status}</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={() => window.print()}
              className="px-4 py-1.5 text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white rounded-lg flex items-center gap-1.5 shadow"
            >
              <Printer className="w-3.5 h-3.5" />
              Print Certificate
            </button>
            <button onClick={onClose} className="text-slate-400 hover:text-white transition">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Printable Document Sheet */}
        <div className="p-8 sm:p-12 space-y-6 text-slate-900 bg-white">
          {/* Header */}
          <div className="border-2 border-slate-900 p-4 rounded-xl flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <CompanyLogo size={64} />
              <div>
                <h1 className="text-lg font-black tracking-tight text-slate-900 leading-none">
                  {settings.companyNameEn}
                </h1>
                <h2 className="text-sm font-bold text-slate-700 mt-0.5">
                  {settings.companyNameAm}
                </h2>
                <p className="text-[10px] text-slate-500 uppercase tracking-widest mt-1">
                  Human Resources Administration Department
                </p>
              </div>
            </div>
            <div className="text-right border-l-2 border-slate-300 pl-4 space-y-0.5">
              <div className="text-[11px] font-bold text-slate-700">DOC NO: OF/AGA/HR/PAF-001</div>
              <div className="text-xs font-mono font-black text-blue-900">{action.actionNumber}</div>
              <div className="text-[10px] text-slate-500">Date: {formatDeterministicDate(action.effectiveDate)}</div>
            </div>
          </div>

          {/* Title Banner */}
          <div className="bg-slate-100 border border-slate-300 py-2 text-center rounded-lg">
            <h3 className="text-base font-black uppercase tracking-wide text-slate-900">
              OFFICIAL PERSONNEL ACTION NOTICE
            </h3>
            <p className="text-xs font-semibold text-slate-600">
              የሰራተኞች አስተዳደራዊ ውሳኔ እና ዝውውር ማረጋገጫ ሰነድ
            </p>
          </div>

          {/* Employee Metadata Block */}
          <div className="grid grid-cols-2 gap-4 border border-slate-300 rounded-lg p-4 text-xs bg-slate-50/50">
            <div>
              <span className="text-slate-500 font-semibold block">Employee Full Name:</span>
              <span className="text-sm font-bold text-slate-900">
                {action.employee?.firstName} {action.employee?.lastName}
              </span>
            </div>
            <div>
              <span className="text-slate-500 font-semibold block">Employee ID Code:</span>
              <span className="text-sm font-mono font-bold text-slate-900">{action.employee?.employeeCode}</span>
            </div>
            <div>
              <span className="text-slate-500 font-semibold block">Action Type:</span>
              <span className="font-bold text-blue-800 uppercase">{action.actionType?.replace(/_/g, " ")}</span>
            </div>
            <div>
              <span className="text-slate-500 font-semibold block">Effective Date:</span>
              <span className="font-bold text-slate-900">{formatDeterministicDate(action.effectiveDate)}</span>
            </div>
          </div>

          {/* Action Details Table */}
          <div className="border border-slate-300 rounded-lg overflow-hidden text-xs">
            <div className="bg-slate-800 text-white font-bold p-2.5">
              Action Description & Operational Specifics
            </div>
            <div className="p-4 space-y-3 bg-white">
              <div className="font-semibold text-slate-800 text-sm">{action.title}</div>
              {action.reason && (
                <div>
                  <span className="font-bold text-slate-700 block mb-0.5">Justification / Reason:</span>
                  <p className="text-slate-600 bg-slate-50 p-2 rounded border border-slate-200">
                    {action.reason}
                  </p>
                </div>
              )}

              {/* Conditional Highlights based on action type */}
              {action.transferAllowance > 0 && (
                <div className="flex justify-between border-t border-slate-200 pt-2 font-mono">
                  <span className="font-bold text-slate-700">Transfer Allowance:</span>
                  <span className="font-bold text-emerald-700">ETB {Number(action.transferAllowance).toLocaleString()}</span>
                </div>
              )}
              {action.newSalary && (
                <div className="flex justify-between border-t border-slate-200 pt-2 font-mono">
                  <span className="font-bold text-slate-700">Approved New Salary:</span>
                  <span className="font-bold text-emerald-700">ETB {Number(action.newSalary).toLocaleString()}</span>
                </div>
              )}
              {action.rehireDesignation && (
                <div className="flex justify-between border-t border-slate-200 pt-2 text-xs">
                  <span className="font-bold text-slate-700">Rehire Role &amp; Contract:</span>
                  <span className="font-bold text-indigo-800">
                    {action.rehireDesignation} ({action.contractType || "PERMANENT"})
                    {action.rehireSalary ? ` — ETB ${Number(action.rehireSalary).toLocaleString()}` : ""}
                  </span>
                </div>
              )}
              {action.officialLetterRef && (
                <div className="flex justify-between items-center border-t border-slate-200 pt-2 print:hidden">
                  <span className="font-bold text-slate-700">Linked Official TNT Letter:</span>
                  <Link
                    href={`/hr/letters/${action.officialLetterRef}`}
                    className="px-3 py-1 rounded bg-indigo-600 text-white text-xs font-bold hover:bg-indigo-700"
                  >
                    Open Official Letter
                  </Link>
                </div>
              )}
              {action.netSettlement && (
                <div className="flex justify-between border-t border-slate-200 pt-2 font-mono">
                  <span className="font-bold text-slate-700">Final Settlement Total:</span>
                  <span className="font-bold text-emerald-700">ETB {Number(action.netSettlement).toLocaleString()}</span>
                </div>
              )}
            </div>
          </div>

          {/* Verification Seal & Sign-Off Matrix */}
          <div className="pt-4 border-t-2 border-slate-300 flex items-center justify-between gap-4">
            {/* SVG Seal */}
            <div className="flex items-center gap-3">
              <svg viewBox="0 0 160 160" className="w-24 h-24 flex-shrink-0 text-blue-900 select-none">
                <circle cx="80" cy="80" r="74" fill="none" stroke="currentColor" strokeWidth="3" />
                <circle cx="80" cy="80" r="68" fill="none" stroke="currentColor" strokeWidth="1" strokeDasharray="3 2" />
                <circle cx="80" cy="80" r="50" fill="none" stroke="currentColor" strokeWidth="1.5" />
                <path id="curveSealHRTop" fill="none" d="M 22 80 A 58 58 0 0 1 138 80" />
                <text className="text-[8.5px] font-black uppercase tracking-widest fill-current">
                  <textPath href="#curveSealHRTop" startOffset="50%" textAnchor="middle">
                    ★ {settings.companyNameEn} ★
                  </textPath>
                </text>
                <path id="curveSealHRBottom" fill="none" d="M 138 80 A 58 58 0 0 1 22 80" />
                <text className="text-[7.5px] font-bold fill-current">
                  <textPath href="#curveSealHRBottom" startOffset="50%" textAnchor="middle">
                    የሰው ሀብት አስተዳደር ማህተም
                  </textPath>
                </text>
                <text x="80" y="74" textAnchor="middle" className="text-[8px] font-black fill-current uppercase">
                  VERIFIED
                </text>
                <text x="80" y="86" textAnchor="middle" className="text-[7px] font-mono fill-current font-bold">
                  HR-APPROVED
                </text>
                <text x="80" y="98" textAnchor="middle" className="text-[6.5px] fill-current">
                  ISO 9001:2015
                </text>
              </svg>
              <div className="text-[10px] text-slate-500 space-y-0.5">
                <div className="font-bold text-slate-700">Digital Institutional Seal</div>
                <div>Hash: SHA-256 Verified</div>
                <div>Authorized: {action.approvedBy || "HR Director"}</div>
              </div>
            </div>

            {/* Sign-offs */}
            <div className="grid grid-cols-2 gap-4 text-center text-xs">
              <div className="border-t border-slate-400 pt-2 w-32">
                <div className="font-bold text-slate-800">{action.requestedBy || "Site Engineer"}</div>
                <div className="text-[10px] text-slate-500 uppercase">Prepared By</div>
              </div>
              <div className="border-t border-slate-400 pt-2 w-32">
                <div className="font-bold text-slate-800">{action.approvedBy || "HR Director"}</div>
                <div className="text-[10px] text-slate-500 uppercase">Approved By</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ==========================================
// 14. SALARY & PER-DIEM ADJUSTMENT MODAL
// ==========================================
export function SalaryAdjustmentModal({
  isOpen,
  onClose,
  employees,
}: {
  isOpen: boolean;
  onClose: () => void;
  employees: EmployeeOption[];
}) {
  const router = useRouter();
  const [employeeId, setEmployeeId] = useState("");
  const [newBasicSalary, setNewBasicSalary] = useState("");
  const [transportAllowance, setTransportAllowance] = useState("1617");
  const [perDiemDailyRate, setPerDiemDailyRate] = useState("0");
  const [perDiemDays, setPerDiemDays] = useState("0");
  const [effectiveDate, setEffectiveDate] = useState(new Date().toISOString().split("T")[0]);
  const [reason, setReason] = useState("");
  const [issueOfficialLetter, setIssueOfficialLetter] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen) return null;

  const selectedEmp = employees.find((e) => e.id === employeeId);
  const calc = calculateUnifiedEthiopianPayroll({
    basicSalary: Number(newBasicSalary) || 0,
    allowances: Number(transportAllowance) || 0,
    perDiemAllowance: (Number(perDiemDailyRate) || 0) * (Number(perDiemDays) || 0),
    perDiemDays: Number(perDiemDays) || 1,
    perDiemControlMode: "ETHIOPIAN_FULL_EXEMPT",
  });

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!employeeId || !newBasicSalary) return;
    setIsSubmitting(true);
    try {
      const res = await adjustEmployeeSalary({
        employeeId,
        newBasicSalary: Number(newBasicSalary),
        transportAllowance: Number(transportAllowance) || 0,
        perDiemDailyRate: Number(perDiemDailyRate) || 0,
        perDiemDays: Number(perDiemDays) || 0,
        effectiveDate,
        reason,
        issueOfficialLetter,
      });
      if (res.success) {
        router.refresh();
        onClose();
      } else {
        alert(res.error);
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl max-w-xl w-full shadow-2xl border border-slate-200 overflow-hidden">
        <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-emerald-600/30 text-emerald-400 rounded-lg">
              <DollarSign className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-lg">Salary &amp; Per-Diem Adjustment (የደመወዝ ማስተካከያ)</h3>
              <p className="text-xs text-slate-400">Management Increment, Transport, Per Diem &amp; 7% POEPA Breakdown</p>
            </div>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white transition">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Select Active Employee *</label>
            <select
              required
              value={employeeId}
              onChange={(e) => {
                setEmployeeId(e.target.value);
                const emp = employees.find((x) => x.id === e.target.value);
                if (emp) setNewBasicSalary(Math.round(emp.basicSalary * 1.15).toString());
              }}
              className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2 bg-white"
            >
              <option value="">-- Choose Employee --</option>
              {employees.filter((e) => e.status === "ACTIVE").map((e) => (
                <option key={e.id} value={e.id}>
                  {e.employeeCode} - {e.firstName} {e.lastName} (Current: ETB {e.basicSalary.toLocaleString()})
                </option>
              ))}
            </select>
          </div>

          {selectedEmp && (
            <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-xs flex justify-between">
              <span className="text-slate-600">Current Basic Salary ({selectedEmp.position}):</span>
              <span className="font-mono font-bold text-slate-900">ETB {selectedEmp.basicSalary.toLocaleString()}</span>
            </div>
          )}

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="col-span-2">
              <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">New Gross Basic (ETB) *</label>
              <input
                type="number"
                required
                min="1"
                step="0.01"
                value={newBasicSalary}
                onChange={(e) => setNewBasicSalary(e.target.value)}
                className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2 font-mono"
              />
            </div>
            <div className="col-span-2">
              <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Transport Allowance</label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={transportAllowance}
                onChange={(e) => setTransportAllowance(e.target.value)}
                className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2 font-mono"
              />
            </div>
            <div className="col-span-2">
              <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Per Diem Rate / Day</label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={perDiemDailyRate}
                onChange={(e) => setPerDiemDailyRate(e.target.value)}
                className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2 font-mono"
              />
            </div>
            <div className="col-span-2">
              <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Per Diem Days</label>
              <input
                type="number"
                min="0"
                max="31"
                value={perDiemDays}
                onChange={(e) => setPerDiemDays(e.target.value)}
                className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2 font-mono"
              />
            </div>
          </div>

          <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
            <div><span className="text-slate-500 block">Gross</span><span className="font-mono font-bold">{calc.grossEarnings.toFixed(2)}</span></div>
            <div><span className="text-slate-500 block">Tax</span><span className="font-mono font-bold text-rose-700">-{calc.incomeTax.toFixed(2)}</span></div>
            <div><span className="text-slate-500 block">7% Pension</span><span className="font-mono font-bold text-rose-700">-{calc.employeePension7.toFixed(2)}</span></div>
            <div><span className="text-slate-500 block">Net Salary</span><span className="font-mono font-black text-emerald-700">ETB {calc.netPay.toFixed(2)}</span></div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Effective Date *</label>
              <input
                type="date"
                required
                value={effectiveDate}
                onChange={(e) => setEffectiveDate(e.target.value)}
                className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Management Reason</label>
              <input
                type="text"
                placeholder="Performance review / annual increment"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2"
              />
            </div>
          </div>

          <label className="flex items-center gap-2 text-xs font-semibold text-emerald-900 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2 cursor-pointer">
            <input
              type="checkbox"
              checked={issueOfficialLetter}
              onChange={(e) => setIssueOfficialLetter(e.target.checked)}
              className="rounded text-emerald-600"
            />
            Auto-generate Official TNT Salary Adjustment Letter (የደመወዝ ማስተካከያ ደብዳቤ)
          </label>

          <div className="pt-3 border-t border-slate-200 flex justify-end gap-3">
            <button type="button" onClick={onClose} className="px-4 py-2 text-sm text-slate-700 hover:bg-slate-100 rounded-lg">Cancel</button>
            <button type="submit" disabled={isSubmitting} className="px-5 py-2 text-sm font-bold text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 rounded-lg">
              {isSubmitting ? "Applying..." : "Approve Salary Adjustment"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ==========================================
// 15. ACTING / TEMPORARY DELEGATION MODAL
// ==========================================
export function ActingDelegationModal({
  isOpen,
  onClose,
  employees,
  projects = [],
}: {
  isOpen: boolean;
  onClose: () => void;
  employees: EmployeeOption[];
  projects?: ProjectOption[];
}) {
  const router = useRouter();
  const [employeeId, setEmployeeId] = useState("");
  const [actingRole, setActingRole] = useState("");
  const [targetProjectName, setTargetProjectName] = useState("");
  const [responsibilityAllowance, setResponsibilityAllowance] = useState("0");
  const [effectiveDate, setEffectiveDate] = useState(new Date().toISOString().split("T")[0]);
  const [reason, setReason] = useState("");
  const [issueOfficialLetter, setIssueOfficialLetter] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!employeeId || !actingRole) return;
    setIsSubmitting(true);
    try {
      const res = await createActingDelegation({
        employeeId,
        actingRole,
        targetProjectName: targetProjectName || undefined,
        responsibilityAllowance: Number(responsibilityAllowance) || 0,
        effectiveDate,
        reason,
        issueOfficialLetter,
      });
      if (res.success) {
        router.refresh();
        onClose();
      } else {
        alert(res.error);
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl max-w-xl w-full shadow-2xl border border-slate-200 overflow-hidden">
        <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-violet-600/30 text-violet-400 rounded-lg">
              <Scale className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-lg">Acting &amp; Temporary Delegation (ጊዜያዊ የሥራ ውክልና)</h3>
              <p className="text-xs text-slate-400">Assign Acting Authority &amp; Administrative Signatory Coverage</p>
            </div>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white transition">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Delegate To Employee *</label>
            <select
              required
              value={employeeId}
              onChange={(e) => setEmployeeId(e.target.value)}
              className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2 bg-white"
            >
              <option value="">-- Choose Active Employee --</option>
              {employees.filter((e) => e.status === "ACTIVE").map((e) => (
                <option key={e.id} value={e.id}>
                  {e.employeeCode} - {e.firstName} {e.lastName} ({e.position})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Acting Role / Covered Post *</label>
              <input
                type="text"
                required
                placeholder="e.g. Project Administration Head"
                value={actingRole}
                onChange={(e) => setActingRole(e.target.value)}
                className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Covered Project Site</label>
              <select
                value={targetProjectName}
                onChange={(e) => setTargetProjectName(e.target.value)}
                className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2 bg-white"
              >
                <option value="">Current Assigned Site</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.name}>
                    {p.code} - {p.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Responsibility Allowance (ETB)</label>
              <input
                type="number"
                min="0"
                value={responsibilityAllowance}
                onChange={(e) => setResponsibilityAllowance(e.target.value)}
                className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2 font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Effective Date *</label>
              <input
                type="date"
                required
                value={effectiveDate}
                onChange={(e) => setEffectiveDate(e.target.value)}
                className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Delegation Scope / Remarks</label>
            <textarea
              rows={2}
              placeholder="e.g. Authorized to co-sign site vouchers, SIVs, and payroll sheets pending permanent replacement."
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2"
            />
          </div>

          <label className="flex items-center gap-2 text-xs font-semibold text-violet-900 bg-violet-50 border border-violet-200 rounded-lg px-3 py-2 cursor-pointer">
            <input
              type="checkbox"
              checked={issueOfficialLetter}
              onChange={(e) => setIssueOfficialLetter(e.target.checked)}
              className="rounded text-violet-600"
            />
            Auto-generate Official TNT Delegation Letter (ጊዜያዊ የሥራ ውክልና ደብዳቤ)
          </label>

          <div className="pt-3 border-t border-slate-200 flex justify-end gap-3">
            <button type="button" onClick={onClose} className="px-4 py-2 text-sm text-slate-700 hover:bg-slate-100 rounded-lg">Cancel</button>
            <button type="submit" disabled={isSubmitting} className="px-5 py-2 text-sm font-bold text-white bg-violet-600 hover:bg-violet-700 disabled:opacity-50 rounded-lg">
              {isSubmitting ? "Assigning..." : "Authorize Acting Delegation"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ==========================================
// 16. SUSPENSION & REINSTATEMENT MODAL
// ==========================================
export function SuspensionReinstatementModal({
  isOpen,
  onClose,
  employees,
}: {
  isOpen: boolean;
  onClose: () => void;
  employees: EmployeeOption[];
}) {
  const router = useRouter();
  const [mode, setMode] = useState<"SUSPENSION" | "REINSTATEMENT">("SUSPENSION");
  const [employeeId, setEmployeeId] = useState("");
  const [effectiveDate, setEffectiveDate] = useState(new Date().toISOString().split("T")[0]);
  const [reason, setReason] = useState("");
  const [issueOfficialLetter, setIssueOfficialLetter] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!employeeId || !reason) return;
    setIsSubmitting(true);
    try {
      const res = await suspendOrReinstateEmployee({
        employeeId,
        mode,
        effectiveDate,
        reason,
        issueOfficialLetter,
      });
      if (res.success) {
        router.refresh();
        onClose();
      } else {
        alert(res.error);
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl max-w-xl w-full shadow-2xl border border-slate-200 overflow-hidden">
        <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-rose-600/30 text-rose-400 rounded-lg">
              <Ban className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-lg">Suspension &amp; Reinstatement (እገዳ እና ወደ ስራ መመለስ)</h3>
              <p className="text-xs text-slate-400">Proc. 1156/2011 Art. 27.4 Investigative Suspension or Return to Duty</p>
            </div>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white transition">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 rounded-xl">
            <button
              type="button"
              onClick={() => setMode("SUSPENSION")}
              className={`py-2 text-xs font-bold rounded-lg transition ${
                mode === "SUSPENSION" ? "bg-rose-600 text-white shadow" : "text-slate-600"
              }`}
            >
              Suspend (ከስራና ደመወዝ ማገድ)
            </button>
            <button
              type="button"
              onClick={() => setMode("REINSTATEMENT")}
              className={`py-2 text-xs font-bold rounded-lg transition ${
                mode === "REINSTATEMENT" ? "bg-emerald-600 text-white shadow" : "text-slate-600"
              }`}
            >
              Reinstate (ወደ ስራ መመለስ)
            </button>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Select Employee *</label>
            <select
              required
              value={employeeId}
              onChange={(e) => setEmployeeId(e.target.value)}
              className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2 bg-white"
            >
              <option value="">-- Choose Employee --</option>
              {employees
                .filter((e) =>
                  mode === "REINSTATEMENT"
                    ? e.status === "SUSPENDED" || e.status === "ABSCONDED"
                    : e.status === "ACTIVE" || e.status === "ON_LEAVE"
                )
                .map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.employeeCode} - {e.firstName} {e.lastName} ({e.status} | {e.position})
                  </option>
                ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Effective Date *</label>
            <input
              type="date"
              required
              value={effectiveDate}
              onChange={(e) => setEffectiveDate(e.target.value)}
              className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Statutory Reason / Investigation Summary *</label>
            <textarea
              rows={3}
              required
              placeholder={
                mode === "SUSPENSION"
                  ? "e.g. Pending discipline inquiry under Proclamation 1156/2011 Art. 27(4) regarding site property discrepancy..."
                  : "e.g. Investigation concluded / department explanation accepted; employee reinstated to regular duty..."
              }
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2"
            />
          </div>

          <label className="flex items-center gap-2 text-xs font-semibold text-slate-800 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 cursor-pointer">
            <input
              type="checkbox"
              checked={issueOfficialLetter}
              onChange={(e) => setIssueOfficialLetter(e.target.checked)}
              className="rounded text-rose-600"
            />
            Auto-generate Official TNT Notice Letter ({mode === "SUSPENSION" ? "ከስራ እና ከደመወዝ ማገድ" : "ወደ ስራ መመለስ"})
          </label>

          <div className="pt-3 border-t border-slate-200 flex justify-end gap-3">
            <button type="button" onClick={onClose} className="px-4 py-2 text-sm text-slate-700 hover:bg-slate-100 rounded-lg">Cancel</button>
            <button
              type="submit"
              disabled={isSubmitting}
              className={`px-5 py-2 text-sm font-bold text-white rounded-lg disabled:opacity-50 ${
                mode === "SUSPENSION" ? "bg-rose-600 hover:bg-rose-700" : "bg-emerald-600 hover:bg-emerald-700"
              }`}
            >
              {isSubmitting ? "Processing..." : mode === "SUSPENSION" ? "Execute Suspension" : "Reinstate to Active Duty"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

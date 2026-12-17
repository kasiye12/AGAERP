"use client";

import React, { useState, useMemo, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  Plus,
  Trash2,
  AlertTriangle,
  Award,
  ShieldCheck,
  Scale,
  Calendar,
  User,
  Building,
  CheckCircle2,
  DollarSign,
  Clock,
  Check,
  FileText,
  Briefcase,
  X,
  Eye,
  Edit3,
  CreditCard,
  Printer,
} from "lucide-react";
import {
  initiateClearanceProcess,
  updateClearanceRecord,
  toggleDepartmentClearance,
  disburseTerminalBenefit,
  deleteClearanceRecord,
} from "./actions";
import { formatDeterministicDate } from "@/lib/dateUtils";
import { formatBirrInWordsEn } from "@/lib/amountInWords";
import { SearchableSelect } from "@/components/common/SearchableSelect";
import {
  STATUTORY_TERMINATION_TYPES,
  CLEARANCE_DEPARTMENTS,
  calculateStatutorySeverance,
  calculateStatutoryDailyWage,
} from "@/lib/statutoryClearance";

interface EmployeeOption {
  id: string;
  employeeCode: string;
  firstName: string;
  lastName: string;
  department: string;
  position: string;
  basicSalary: number;
  hireDate: string;
  outstandingLoanBalance?: number;
  activeLoansCount?: number;
  activeLoanNumbers?: string[];
  accruedLeaveDays?: number;
}

interface ProjectOption {
  id: string;
  code: string;
  name: string;
}

export function InitiateClearanceModal({
  employees,
  projects,
}: {
  employees: EmployeeOption[];
  projects: ProjectOption[];
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [selectedEmpId, setSelectedEmpId] = useState(employees[0]?.id || "");
  const [selectedProjectId, setSelectedProjectId] = useState("");
  const [terminationType, setTerminationType] = useState("EXPIRY_OF_CONTRACT");
  const [terminationDateStr, setTerminationDateStr] = useState(
    new Date().toISOString().split("T")[0]
  );
  const [unusedLeaveDays, setUnusedLeaveDays] = useState(employees[0]?.accruedLeaveDays ?? 16);
  const [noticeDays, setNoticeDays] = useState(0);
  const [deductions, setDeductions] = useState(employees[0]?.outstandingLoanBalance ?? 0);
  const [error, setError] = useState<string | null>(null);

  const selectedEmployee = employees.find((e) => e.id === selectedEmpId) || employees[0];

  const handleEmployeeChange = (empId: string) => {
    setSelectedEmpId(empId);
    const emp = employees.find((e) => e.id === empId);
    if (emp) {
      if (emp.accruedLeaveDays !== undefined) {
        setUnusedLeaveDays(emp.accruedLeaveDays);
      }
      if (emp.outstandingLoanBalance !== undefined && emp.outstandingLoanBalance > 0) {
        setDeductions(emp.outstandingLoanBalance);
      } else {
        setDeductions(0);
      }
    }
  };

  const calculation = useMemo(() => {
    if (!selectedEmployee) return null;
    const hire = new Date(selectedEmployee.hireDate);
    const term = new Date(terminationDateStr);
    return calculateStatutorySeverance(
      selectedEmployee.basicSalary,
      hire,
      term,
      terminationType,
      {
        unusedLeaveDays,
        noticeDays,
        deductions,
      }
    );
  }, [selectedEmployee, terminationDateStr, terminationType, unusedLeaveDays, noticeDays, deductions]);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const formData = new FormData(e.currentTarget);

    try {
      const res = await initiateClearanceProcess(formData);
      if (res.success) {
        setIsOpen(false);
      } else {
        setError(res.message || "Failed to initiate clearance order.");
      }
    } catch (err: any) {
      setError(err.message || "An unexpected error occurred.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="flex items-center gap-2 px-4 py-2 bg-blue-700 hover:bg-blue-800 text-white rounded-lg shadow-sm font-semibold text-xs tracking-wide transition-colors"
      >
        <Plus className="w-4 h-4" />
        <span>Initiate Exit Clearance (Model TC-01)</span>
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
          <div className="relative w-full max-w-2xl bg-white dark:bg-slate-900 rounded-xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden my-6">
            
            {/* Modal Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800 bg-blue-900 text-white">
              <div className="flex items-center gap-2.5">
                <span className="p-2 bg-blue-800 rounded-lg">
                  <Award className="w-5 h-5 text-white" />
                </span>
                <div>
                  <h3 className="font-bold text-sm">
                    Initiate Statutory Exit Clearance &amp; Service Certificate (Model TC-01)
                  </h3>
                  <p className="text-[11px] text-blue-200 font-serif">
                    የሥራ ስንብትና ማጣሪያ ትዕዛዝ ሰነድ (አዋጅ ቁጥር 1156/2019 አንቀጽ 39፣ 40ና 45)
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="text-blue-200 hover:text-white p-1 rounded-lg hover:bg-blue-800"
              >
                ✕
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleSubmit} className="p-6 space-y-4 text-xs">
              {error && (
                <div className="p-3 bg-red-50 dark:bg-red-950/60 border border-red-200 dark:border-red-800 rounded-lg text-red-700 dark:text-red-400 flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              {/* Row 1: Employee & Project */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Exiting Employee (ተሰናባች ሠራተኛ) *
                  </label>
                  <SearchableSelect
                    name="employeeId"
                    required
                    size="sm"
                    allowCustom={false}
                    value={selectedEmpId}
                    onChange={(val) => handleEmployeeChange(val)}
                    placeholder="-- Search Exiting Employee --"
                    searchPlaceholder="Search name, badge, department..."
                    options={employees.map((emp) => ({
                      value: emp.id,
                      label: `${emp.firstName} ${emp.lastName}`,
                      subLabel: emp.department,
                      badge: emp.employeeCode,
                      badgeColor: "blue" as const,
                    }))}
                  />
                  {selectedEmployee && (
                    <div className="mt-1 text-[11px] text-slate-500 font-mono flex flex-wrap items-center gap-2">
                      <span>Hire Date: {selectedEmployee.hireDate.slice(0, 10)}</span>
                      <span>•</span>
                      <span>Salary: {selectedEmployee.basicSalary.toLocaleString()} ETB</span>
                      {selectedEmployee.accruedLeaveDays !== undefined && (
                        <>
                          <span>•</span>
                          <span className="text-blue-600 dark:text-blue-400 font-semibold">
                            Leave Entitlement: {selectedEmployee.accruedLeaveDays}d
                          </span>
                        </>
                      )}
                    </div>
                  )}
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Last Project Site Assignment
                  </label>
                  <SearchableSelect
                    name="projectId"
                    size="sm"
                    allowCustom={false}
                    value={selectedProjectId}
                    onChange={(val) => setSelectedProjectId(val)}
                    placeholder="Head Office / General Operations"
                    searchPlaceholder="Search project code or name..."
                    options={projects.map((proj) => ({
                      value: proj.id,
                      label: proj.name,
                      badge: proj.code,
                      badgeColor: "blue" as const,
                    }))}
                  />
                </div>
              </div>

              {/* Active Loan Alert Banner if Employee has Outstanding Balance */}
              {selectedEmployee?.outstandingLoanBalance && selectedEmployee.outstandingLoanBalance > 0 ? (
                <div className="p-3 bg-amber-50 dark:bg-amber-950/40 rounded-xl border border-amber-200 dark:border-amber-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-amber-900 dark:text-amber-200">
                  <div className="flex items-center gap-2">
                    <CreditCard className="w-4 h-4 text-amber-600 shrink-0" />
                    <div>
                      <span className="font-bold">Active Employee Loan Recoverable:</span>{" "}
                      <span>
                        {selectedEmployee.activeLoansCount} loan(s) ({selectedEmployee.activeLoanNumbers?.join(", ")}) with outstanding balance of{" "}
                        <strong className="font-mono text-amber-700 dark:text-amber-300">
                          {selectedEmployee.outstandingLoanBalance.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                        </strong>.
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setDeductions(selectedEmployee.outstandingLoanBalance || 0)}
                    className="px-2.5 py-1 rounded-lg bg-amber-200 hover:bg-amber-300 dark:bg-amber-900 dark:hover:bg-amber-800 text-[11px] font-bold shrink-0 transition text-amber-950 dark:text-amber-100"
                  >
                    Apply Full Loan Offset
                  </button>
                </div>
              ) : null}

              {/* Row 2: Termination Date & Reason Category */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Effective Exit Date (የስንብት ቀን) *
                  </label>
                  <input
                    type="date"
                    name="terminationDate"
                    value={terminationDateStr}
                    onChange={(e) => setTerminationDateStr(e.target.value)}
                    required
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Statutory Exit Category (የስንብት ምክንያት) *
                  </label>
                  <select
                    name="terminationType"
                    value={terminationType}
                    onChange={(e) => setTerminationType(e.target.value)}
                    required
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg font-medium"
                  >
                    {Object.entries(STATUTORY_TERMINATION_TYPES).map(([key, def]) => (
                      <option key={key} value={key}>
                        {def.nameEn} ({def.nameAm})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Row 3: Leave Balance & Severance Parameters */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Unused Annual Leave (Days) *
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    min="0"
                    max="90"
                    name="unusedLeaveDays"
                    value={unusedLeaveDays}
                    onChange={(e) => setUnusedLeaveDays(Number(e.target.value))}
                    required
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg"
                  />
                  <span className="text-[10px] text-slate-500">Art. 80(2) Encashment</span>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Notice Pay Days (if applicable)
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="90"
                    name="noticeDays"
                    value={noticeDays}
                    onChange={(e) => setNoticeDays(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg"
                  />
                  <span className="text-[10px] text-slate-500">Art. 44 Notice Indemnity</span>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Authorized Deductions (ETB)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    name="deductions"
                    value={deductions}
                    onChange={(e) => setDeductions(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg"
                  />
                  <span className="text-[10px] text-slate-500">Loans, unreturned gear</span>
                </div>
              </div>

              {/* LIVE STATUTORY SEVERANCE TELEMETRY PREVIEW */}
              {calculation && (
                <div className="p-3 bg-blue-50/70 dark:bg-blue-950/40 rounded-lg border border-blue-200 dark:border-blue-800 space-y-2 text-xs">
                  <div className="flex items-center justify-between text-blue-950 dark:text-blue-300 font-bold pb-1 border-b border-blue-200 dark:border-blue-800">
                    <span className="flex items-center gap-1.5">
                      <Scale className="w-4 h-4 text-blue-700" />
                      Statutory Terminal Benefit Calculation (Articles 40 &amp; 80)
                    </span>
                    <span className="font-mono text-[11px]">
                      Tenure: {calculation.tenureYears} yrs, {calculation.tenureMonths} mos
                    </span>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
                    <div>
                      <span className="text-slate-500 block text-[9px]">Daily Wage:</span>
                      <span className="font-mono font-bold text-slate-900 dark:text-white">
                        {calculation.dailyWage.toFixed(2)} ETB
                      </span>
                    </div>

                    <div>
                      <span className="text-slate-500 block text-[9px]">Severance Entitlement:</span>
                      <span className="font-mono font-bold text-blue-900 dark:text-blue-300">
                        {calculation.severanceDays} Days ({calculation.severancePay.toLocaleString()} ETB)
                      </span>
                    </div>

                    <div>
                      <span className="text-slate-500 block text-[9px]">Unused Leave Pay:</span>
                      <span className="font-mono font-bold text-emerald-800 dark:text-emerald-300">
                        {calculation.unusedLeavePayout.toLocaleString()} ETB
                      </span>
                    </div>

                    <div>
                      <span className="text-slate-500 block text-[9px]">Net Terminal Pay:</span>
                      <span className="font-mono font-black text-emerald-950 dark:text-emerald-400 text-xs">
                        {calculation.netTerminalPay.toLocaleString()} ETB
                      </span>
                    </div>
                  </div>

                  {calculation.cappedByCeiling && (
                    <div className="p-1.5 bg-amber-100 dark:bg-amber-950/80 rounded text-[10px] text-amber-900 dark:text-amber-200">
                      Art. 40(2) Maximum 12-Month Salary Ceiling Applied.
                    </div>
                  )}
                </div>
              )}

              {/* Row 4: Certificate of Service & Conduct */}
              <div className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Conduct Evaluation (Art. 45 Standard) *
                    </label>
                    <select
                      name="conductGrade"
                      defaultValue="EXCELLENT"
                      className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg font-bold text-blue-900 dark:text-blue-400"
                    >
                      <option value="EXCELLENT">EXCELLENT / በጣም ከፍተኛ ውጤትና መልካም ስነምግባር</option>
                      <option value="VERY_GOOD">VERY GOOD / ከፍተኛ ውጤትና መልካም ስነምግባር</option>
                      <option value="GOOD">GOOD / አጥጋቢ የሥራ አፈጻጸምና ስነምግባር</option>
                    </select>
                    <span className="text-[10px] text-slate-500">Must not contain derogatory remarks (Art. 45(2))</span>
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Duties &amp; Competency Summary (የሥራ ልምድ ማጠቃለያ)
                    </label>
                    <input
                      type="text"
                      name="jobSummary"
                      placeholder="e.g. Concrete structural inspection, material testing, laboratory supervision"
                      className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Exit &amp; Handover Administrative Remarks
                  </label>
                  <textarea
                    name="reasonDescription"
                    rows={2}
                    placeholder="Enter operational context, handover transition remarks, or site specific clearances..."
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg"
                  />
                </div>
              </div>

              {/* Modal Actions */}
              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="px-4 py-2 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-5 py-2 bg-blue-700 hover:bg-blue-800 text-white rounded-lg shadow-sm font-semibold flex items-center gap-1.5 disabled:opacity-50"
                >
                  {loading ? (
                    <span>Initiating...</span>
                  ) : (
                    <>
                      <Award className="w-4 h-4" />
                      <span>Issue Model TC-01 Order</span>
                    </>
                  )}
                </button>
              </div>
            </form>

          </div>
        </div>
      )}
    </>
  );
}

export function DepartmentChecklistModal({
  clearance,
}: {
  clearance: {
    id: string;
    clearanceNo: string;
    employeeName: string;
    siteToolsCleared: boolean;
    siteToolsOfficer?: string | null;
    storeInventoryCleared: boolean;
    storeKeeperOfficer?: string | null;
    fleetTransportCleared: boolean;
    fleetOfficer?: string | null;
    financeSettled: boolean;
    financeOfficer?: string | null;
    itAccessRevoked: boolean;
    itOfficer?: string | null;
    securityPassReturned: boolean;
    securityOfficer?: string | null;
  };
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [officerName, setOfficerName] = useState("Authorized Department Officer");

  const handleToggle = async (deptKey: "siteTools" | "store" | "fleet" | "finance" | "it" | "security") => {
    setLoading(true);
    try {
      await toggleDepartmentClearance(clearance.id, deptKey, officerName);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="px-2.5 py-1 text-xs font-semibold rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-300 dark:border-slate-700 flex items-center gap-1"
      >
        <ShieldCheck className="w-3.5 h-3.5 text-blue-600" />
        <span>Handover Checklist</span>
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-xs flex items-center justify-center p-3">
          <div className="w-full max-w-lg bg-white dark:bg-slate-900 rounded-xl shadow-xl border border-slate-200 dark:border-slate-800 p-5 space-y-4 text-xs">
            <div className="flex items-center justify-between pb-2 border-b border-slate-200 dark:border-slate-800">
              <div>
                <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                  6-Department Handover Checklist – {clearance.clearanceNo}
                </h3>
                <p className="text-[11px] text-slate-500">{clearance.employeeName}</p>
              </div>
              <button onClick={() => setIsOpen(false)} className="text-slate-400 hover:text-slate-600">
                ✕
              </button>
            </div>

            <div className="p-2.5 bg-slate-50 dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700 space-y-1">
              <label className="block text-[10px] font-bold text-slate-600 dark:text-slate-300 uppercase">
                Signatory Officer Name (የሚያጣራው ኃላፊ ስም)
              </label>
              <input
                type="text"
                value={officerName}
                onChange={(e) => setOfficerName(e.target.value)}
                className="w-full px-2.5 py-1 text-xs bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-600 rounded"
              />
            </div>

            <div className="space-y-2">
              {CLEARANCE_DEPARTMENTS.map((dept) => {
                const isCleared = (clearance as any)[dept.clearedField] as boolean;
                const officer = (clearance as any)[dept.officerField] as string | undefined;
                return (
                  <div
                    key={dept.key}
                    className={`p-3 rounded-lg border flex items-center justify-between ${
                      isCleared
                        ? "bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800"
                        : "bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700"
                    }`}
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-900 dark:text-white">
                          {dept.nameEn}
                        </span>
                        <span className="text-[10px] font-serif text-slate-500">
                          {dept.nameAm}
                        </span>
                      </div>
                      <p className="text-[10px] text-slate-500 mt-0.5">{dept.descriptionEn}</p>
                      {isCleared && officer && (
                        <div className="text-[10px] font-mono text-emerald-800 dark:text-emerald-300 mt-1">
                          Cleared by: {officer}
                        </div>
                      )}
                    </div>

                    <button
                      onClick={() => handleToggle(dept.key as any)}
                      disabled={loading}
                      className={`px-3 py-1 rounded text-xs font-bold transition-colors ${
                        isCleared
                          ? "bg-emerald-600 hover:bg-emerald-700 text-white"
                          : "bg-slate-200 hover:bg-slate-300 dark:bg-slate-700 dark:hover:bg-slate-600 text-slate-800 dark:text-slate-200"
                      }`}
                    >
                      {isCleared ? "CLEARED ✓" : "SIGN OFF"}
                    </button>
                  </div>
                );
              })}
            </div>

            <div className="flex justify-end pt-2 border-t border-slate-200 dark:border-slate-800">
              <button
                onClick={() => setIsOpen(false)}
                className="px-4 py-1.5 bg-blue-700 text-white font-semibold rounded-lg shadow-sm"
              >
                Close Checklist
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export function DisbursePaymentButton({
  clearanceId,
  clearanceNo,
  amount,
}: {
  clearanceId: string;
  clearanceNo: string;
  amount: number;
}) {
  const [loading, setLoading] = useState(false);

  const handleDisburse = async () => {
    if (
      !confirm(
        `Authorize and disburse net terminal benefit of ${amount.toLocaleString()} ETB for clearance ${clearanceNo}?`
      )
    )
      return;

    setLoading(true);
    try {
      await disburseTerminalBenefit(clearanceId, "Finance Controller / Cash Office");
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <button
      onClick={handleDisburse}
      disabled={loading}
      className="px-2.5 py-1 text-xs font-semibold rounded bg-emerald-100 hover:bg-emerald-200 dark:bg-emerald-950/60 dark:hover:bg-emerald-900 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800 flex items-center gap-1"
    >
      <DollarSign className="w-3.5 h-3.5" />
      <span>{loading ? "Disbursing..." : "Disburse Pay"}</span>
    </button>
  );
}

export function ViewClearanceRecordModal({
  clearance,
  onPrintClick,
}: {
  clearance: {
    id: string;
    clearanceNo: string;
    employee: {
      employeeCode: string;
      firstName: string;
      lastName: string;
      department: string;
      position: string;
      basicSalary: any;
    };
    terminationDate: Date | string;
    terminationDateEth?: string | null;
    terminationType: string;
    reasonDescription?: string | null;
    hireDateSnapshot: Date | string;
    tenureYears: any;
    tenureMonths: number;
    dailyWage: any;
    severanceDays: any;
    severancePay: any;
    unusedLeaveDays: any;
    unusedLeavePayout: any;
    noticePay: any;
    grossTerminalBenefit: any;
    deductions: any;
    netTerminalPay: any;
    siteToolsCleared: boolean;
    siteToolsOfficer?: string | null;
    storeInventoryCleared: boolean;
    storeKeeperOfficer?: string | null;
    fleetTransportCleared: boolean;
    fleetOfficer?: string | null;
    financeSettled: boolean;
    financeOfficer?: string | null;
    itAccessRevoked: boolean;
    itOfficer?: string | null;
    securityPassReturned: boolean;
    securityOfficer?: string | null;
    jobSummary?: string | null;
    conductGrade?: string;
    certificateNotes?: string | null;
    status: string;
    disbursedAt?: Date | string | null;
    approvedBy?: string | null;
  };
  onPrintClick?: () => void;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const termDef = STATUTORY_TERMINATION_TYPES[clearance.terminationType];

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="p-1.5 text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/40 rounded-lg transition-colors cursor-pointer"
        title="View 360° Clearance & Terminal Benefit Dossier"
      >
        <Eye className="w-4 h-4 text-blue-500" />
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 text-left">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-2xl w-full p-6 shadow-2xl border border-gray-200 dark:border-slate-800 max-h-[90vh] overflow-y-auto animate-in fade-in zoom-in-95 duration-150">
            {/* Header */}
            <div className="flex justify-between items-start pb-4 border-b border-gray-100 dark:border-slate-800">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600">
                  <Briefcase className="w-6 h-6" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-bold text-gray-900 dark:text-white">
                      Model TC-01 Terminal Clearance Dossier
                    </h3>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold tracking-wide uppercase border ${
                        clearance.status === "TERMINAL_PAY_DISBURSED"
                          ? "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300"
                          : clearance.status === "DEPARTMENTALLY_CLEARED"
                          ? "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/40 dark:text-blue-300"
                          : "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300"
                      }`}
                    >
                      {clearance.status}
                    </span>
                  </div>
                  <p className="text-xs text-gray-500 dark:text-gray-400 font-mono mt-0.5">
                    Order Ref: {clearance.clearanceNo} • Termination: {formatDeterministicDate(clearance.terminationDate)}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Dossier Body */}
            <div className="mt-4 space-y-4 text-xs">
              {/* Employee Summary Card */}
              <div className="p-3.5 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700/60 grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">Separated Staff</span>
                  <span className="font-bold text-gray-900 dark:text-white mt-0.5 block truncate">
                    {clearance.employee.firstName} {clearance.employee.lastName}
                  </span>
                  <span className="text-[11px] font-mono text-blue-600 dark:text-blue-400 block">
                    {clearance.employee.employeeCode}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">Position & Dept</span>
                  <span className="font-semibold text-gray-800 dark:text-gray-200 mt-0.5 block truncate">
                    {clearance.employee.position}
                  </span>
                  <span className="text-[10px] text-slate-500 block">
                    {clearance.employee.department}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">Tenure Completed</span>
                  <span className="font-medium text-gray-900 dark:text-white mt-0.5 block">
                    {Number(clearance.tenureYears)} yrs, {clearance.tenureMonths} mos
                  </span>
                  <span className="text-[10px] text-slate-500 block">
                    Hired: {formatDeterministicDate(clearance.hireDateSnapshot)}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">Exit Category</span>
                  <span className="font-semibold text-gray-900 dark:text-white mt-0.5 block truncate">
                    {termDef?.nameEn || clearance.terminationType}
                  </span>
                  <span className="text-[10px] text-slate-500 block">
                    {termDef?.statutoryBasis || "Proc. No. 1156/2019"}
                  </span>
                </div>
              </div>

              {/* Statutory Severance & Terminal Pay Breakdown */}
              <div className="p-3.5 bg-emerald-50/50 dark:bg-emerald-950/20 rounded-xl border border-emerald-200 dark:border-emerald-800/50 space-y-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-800 dark:text-emerald-300 block">
                  Statutory Severance & Terminal Compensation (Labour Proclamation 1156/2019 Art. 39–40)
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 font-mono text-center">
                  <div className="p-2 bg-white dark:bg-slate-800 rounded-lg border border-emerald-200 dark:border-emerald-800/40">
                    <span className="text-[10px] text-slate-500 block">Severance Pay</span>
                    <span className="font-bold text-slate-900 dark:text-white text-xs mt-0.5 block">
                      {Number(clearance.severancePay).toLocaleString()} ETB
                    </span>
                    <span className="text-[9px] text-slate-400 block">{Number(clearance.severanceDays)} days</span>
                  </div>

                  <div className="p-2 bg-white dark:bg-slate-800 rounded-lg border border-emerald-200 dark:border-emerald-800/40">
                    <span className="text-[10px] text-slate-500 block">Unused Leave Pay</span>
                    <span className="font-bold text-slate-900 dark:text-white text-xs mt-0.5 block">
                      {Number(clearance.unusedLeavePayout).toLocaleString()} ETB
                    </span>
                    <span className="text-[9px] text-slate-400 block">{Number(clearance.unusedLeaveDays)} days</span>
                  </div>

                  <div className="p-2 bg-white dark:bg-slate-800 rounded-lg border border-emerald-200 dark:border-emerald-800/40">
                    <span className="text-[10px] text-slate-500 block">Notice in Lieu</span>
                    <span className="font-bold text-slate-900 dark:text-white text-xs mt-0.5 block">
                      {Number(clearance.noticePay).toLocaleString()} ETB
                    </span>
                  </div>

                  <div className="p-2 bg-white dark:bg-slate-800 rounded-lg border border-rose-200 dark:border-rose-800/40">
                    <span className="text-[10px] text-rose-600 block">Deductions</span>
                    <span className="font-bold text-rose-700 dark:text-rose-400 text-xs mt-0.5 block">
                      -{Number(clearance.deductions).toLocaleString()} ETB
                    </span>
                  </div>
                </div>

                <div className="p-3 bg-white dark:bg-slate-800/90 rounded-xl border border-emerald-300 dark:border-emerald-700 text-center space-y-0.5">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-800 dark:text-emerald-300">
                    Net Terminal Compensation Certified
                  </span>
                  <div className="text-xl font-black text-emerald-700 dark:text-emerald-300 font-mono">
                    {Number(clearance.netTerminalPay).toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                  </div>
                  <p className="text-[10px] text-emerald-800 dark:text-emerald-400 italic">
                    {formatBirrInWordsEn(Number(clearance.netTerminalPay))}
                  </p>
                </div>
              </div>

              {/* 6-Department Sign-off Matrix */}
              <div className="p-3.5 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700/60 space-y-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
                  6-Department Handover & Property Clearance Checklist
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  <div className="p-2 bg-white dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700 flex items-center justify-between">
                    <div>
                      <span className="text-[11px] font-semibold block">Site Tools</span>
                      <span className="text-[9px] text-slate-400 block">{clearance.siteToolsOfficer || "Pending"}</span>
                    </div>
                    <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${clearance.siteToolsCleared ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"}`}>
                      {clearance.siteToolsCleared ? "Cleared" : "Pending"}
                    </span>
                  </div>

                  <div className="p-2 bg-white dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700 flex items-center justify-between">
                    <div>
                      <span className="text-[11px] font-semibold block">Store / Inventory</span>
                      <span className="text-[9px] text-slate-400 block">{clearance.storeKeeperOfficer || "Pending"}</span>
                    </div>
                    <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${clearance.storeInventoryCleared ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"}`}>
                      {clearance.storeInventoryCleared ? "Cleared" : "Pending"}
                    </span>
                  </div>

                  <div className="p-2 bg-white dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700 flex items-center justify-between">
                    <div>
                      <span className="text-[11px] font-semibold block">Fleet & Fuel</span>
                      <span className="text-[9px] text-slate-400 block">{clearance.fleetOfficer || "Pending"}</span>
                    </div>
                    <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${clearance.fleetTransportCleared ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"}`}>
                      {clearance.fleetTransportCleared ? "Cleared" : "Pending"}
                    </span>
                  </div>

                  <div className="p-2 bg-white dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700 flex items-center justify-between">
                    <div>
                      <span className="text-[11px] font-semibold block">Finance & Advances</span>
                      <span className="text-[9px] text-slate-400 block">{clearance.financeOfficer || "Pending"}</span>
                    </div>
                    <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${clearance.financeSettled ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"}`}>
                      {clearance.financeSettled ? "Cleared" : "Pending"}
                    </span>
                  </div>

                  <div className="p-2 bg-white dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700 flex items-center justify-between">
                    <div>
                      <span className="text-[11px] font-semibold block">IT & Digital Access</span>
                      <span className="text-[9px] text-slate-400 block">{clearance.itOfficer || "Pending"}</span>
                    </div>
                    <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${clearance.itAccessRevoked ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"}`}>
                      {clearance.itAccessRevoked ? "Cleared" : "Pending"}
                    </span>
                  </div>

                  <div className="p-2 bg-white dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700 flex items-center justify-between">
                    <div>
                      <span className="text-[11px] font-semibold block">Security ID Pass</span>
                      <span className="text-[9px] text-slate-400 block">{clearance.securityOfficer || "Pending"}</span>
                    </div>
                    <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${clearance.securityPassReturned ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"}`}>
                      {clearance.securityPassReturned ? "Cleared" : "Pending"}
                    </span>
                  </div>
                </div>
              </div>

              {/* Service & Conduct Details */}
              {(clearance.jobSummary || clearance.conductGrade) && (
                <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700/60 space-y-1">
                  <div className="flex justify-between items-center text-[10px] text-slate-500">
                    <span className="font-bold uppercase tracking-wider">Service Assessment</span>
                    <span>Conduct Grade: <strong>{clearance.conductGrade || "EXCELLENT"}</strong></span>
                  </div>
                  {clearance.jobSummary && (
                    <p className="text-slate-700 dark:text-slate-300 italic">{clearance.jobSummary}</p>
                  )}
                  {clearance.certificateNotes && (
                    <p className="text-[11px] text-slate-500 pt-1 border-t border-slate-200 dark:border-slate-700">
                      Notes: {clearance.certificateNotes}
                    </p>
                  )}
                </div>
              )}

              {clearance.disbursedAt && (
                <div className="p-2.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 text-emerald-800 dark:text-emerald-300 text-[11px] flex justify-between items-center">
                  <span>Disbursed on: {formatDeterministicDate(clearance.disbursedAt)}</span>
                  <span>Approved by: {clearance.approvedBy || "Finance Controller"}</span>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="flex justify-between items-center pt-4 mt-5 border-t border-gray-100 dark:border-slate-800">
              {onPrintClick ? (
                <button
                  type="button"
                  onClick={() => {
                    setIsOpen(false);
                    onPrintClick();
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-xl bg-blue-600 hover:bg-blue-700 text-white transition shadow-xs"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Print Model TC-01 Certificate</span>
                </button>
              ) : <div />}
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="px-4 py-1.5 text-xs font-semibold rounded-xl bg-gray-100 dark:bg-slate-800 hover:bg-gray-200 dark:hover:bg-slate-700 text-gray-700 dark:text-gray-300 transition"
              >
                Close Dossier
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export function EditClearanceRecordModal({
  clearance,
}: {
  clearance: {
    id: string;
    clearanceNo: string;
    employee: {
      firstName: string;
      lastName: string;
      employeeCode: string;
      basicSalary: any;
    };
    hireDateSnapshot: Date | string;
    terminationDate: Date | string;
    terminationType: string;
    reasonDescription?: string | null;
    unusedLeaveDays: any;
    deductions: any;
    jobSummary?: string | null;
    conductGrade?: string;
    certificateNotes?: string | null;
    status: string;
  };
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  const formattedTermDate = typeof clearance.terminationDate === "string"
    ? clearance.terminationDate.slice(0, 10)
    : new Date(clearance.terminationDate).toISOString().slice(0, 10);

  const [terminationDate, setTerminationDate] = useState(formattedTermDate);
  const [terminationType, setTerminationType] = useState(clearance.terminationType);
  const [reasonDescription, setReasonDescription] = useState(clearance.reasonDescription || "");
  const [unusedLeaveDays, setUnusedLeaveDays] = useState<number | string>(Number(clearance.unusedLeaveDays) || 0);
  const [noticeDays, setNoticeDays] = useState<number | string>(0);
  const [deductions, setDeductions] = useState<number | string>(Number(clearance.deductions) || 0);
  const [jobSummary, setJobSummary] = useState(clearance.jobSummary || "");
  const [conductGrade, setConductGrade] = useState(clearance.conductGrade || "EXCELLENT");
  const [certificateNotes, setCertificateNotes] = useState(clearance.certificateNotes || "");

  const liveCalc = useMemo(() => {
    return calculateStatutorySeverance(
      Number(clearance.employee.basicSalary),
      new Date(clearance.hireDateSnapshot),
      new Date(terminationDate || new Date()),
      terminationType,
      {
        unusedLeaveDays: Number(unusedLeaveDays) || 0,
        noticeDays: Number(noticeDays) || 0,
        deductions: Number(deductions) || 0,
      }
    );
  }, [clearance.employee.basicSalary, clearance.hireDateSnapshot, terminationDate, terminationType, unusedLeaveDays, noticeDays, deductions]);

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);

    const formData = new FormData();
    formData.append("id", clearance.id);
    formData.append("terminationDate", terminationDate);
    formData.append("terminationType", terminationType);
    if (reasonDescription) formData.append("reasonDescription", reasonDescription);
    formData.append("unusedLeaveDays", String(unusedLeaveDays));
    formData.append("noticeDays", String(noticeDays));
    formData.append("deductions", String(deductions));
    if (jobSummary) formData.append("jobSummary", jobSummary);
    formData.append("conductGrade", conductGrade);
    if (certificateNotes) formData.append("certificateNotes", certificateNotes);

    startTransition(async () => {
      const res = await updateClearanceRecord(formData);
      if (res.success) {
        setIsOpen(false);
        router.refresh();
      } else {
        setError(res.message || "Failed to update clearance record.");
      }
    });
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="p-1.5 text-slate-400 hover:text-amber-600 dark:hover:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-950/40 rounded-lg transition-colors cursor-pointer"
        title="Edit Clearance Order"
      >
        <Edit3 className="w-4 h-4 text-amber-500" />
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 text-left">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-xl w-full p-6 shadow-2xl border border-gray-200 dark:border-slate-800 max-h-[90vh] overflow-y-auto animate-in fade-in zoom-in-95 duration-150">
            <div className="flex justify-between items-center pb-3 border-b border-gray-100 dark:border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-amber-50 dark:bg-amber-950/60 text-amber-600">
                  <Edit3 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-gray-900 dark:text-white">
                    Edit Clearance Order
                  </h3>
                  <p className="text-xs text-gray-500 dark:text-gray-400 font-mono">
                    Ref: {clearance.clearanceNo} • {clearance.employee.firstName} {clearance.employee.lastName} ({clearance.employee.employeeCode})
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4 mt-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Termination / Exit Date *
                  </label>
                  <input
                    type="date"
                    required
                    value={terminationDate}
                    onChange={(e) => setTerminationDate(e.target.value)}
                    className="w-full text-xs rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Termination Exit Category *
                  </label>
                  <select
                    value={terminationType}
                    onChange={(e) => setTerminationType(e.target.value)}
                    className="w-full text-xs rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white"
                  >
                    {Object.entries(STATUTORY_TERMINATION_TYPES).map(([key, def]) => (
                      <option key={key} value={key}>
                        {def.nameEn} ({def.statutoryBasis})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-gray-700 dark:text-gray-300 mb-1">
                  Reason / Background Particulars
                </label>
                <input
                  type="text"
                  value={reasonDescription}
                  onChange={(e) => setReasonDescription(e.target.value)}
                  placeholder="e.g. End of fixed-term construction project contract"
                  className="w-full text-xs rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white"
                />
              </div>

              {/* Financial Inputs */}
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Unused Leave (Days)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={unusedLeaveDays}
                    onChange={(e) => setUnusedLeaveDays(e.target.value)}
                    className="w-full text-xs rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Notice In Lieu (Days)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={noticeDays}
                    onChange={(e) => setNoticeDays(e.target.value)}
                    className="w-full text-xs rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Liabilities / Deductions (ETB)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={deductions}
                    onChange={(e) => setDeductions(e.target.value)}
                    className="w-full text-xs rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white"
                  />
                </div>
              </div>

              {/* Live Terminal Benefit Calculation */}
              <div className="p-3 bg-emerald-50 dark:bg-emerald-950/40 rounded-xl border border-emerald-200 dark:border-emerald-800 flex justify-between items-center font-mono">
                <div>
                  <span className="text-[10px] font-bold uppercase text-emerald-800 dark:text-emerald-300 block">
                    Calculated Net Terminal Payout
                  </span>
                  <span className="text-xs text-slate-600 dark:text-slate-300">
                    Severance: {liveCalc.severancePay.toLocaleString()} ETB ({liveCalc.severanceDays}d)
                  </span>
                </div>
                <div className="text-right">
                  <span className="text-base font-black text-emerald-700 dark:text-emerald-300 block">
                    {liveCalc.netTerminalPay.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                  </span>
                  <span className="text-[10px] text-emerald-600 block">
                    Tenure: {liveCalc.tenureYears}y, {liveCalc.tenureMonths}m
                  </span>
                </div>
              </div>

              {/* Conduct & Notes */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Conduct Grade
                  </label>
                  <select
                    value={conductGrade}
                    onChange={(e) => setConductGrade(e.target.value)}
                    className="w-full text-xs rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white"
                  >
                    <option value="EXCELLENT">EXCELLENT (በጣም ጥሩ / ምስጉን)</option>
                    <option value="VERY_GOOD">VERY GOOD (በጣም ጥሩ)</option>
                    <option value="GOOD">GOOD (ጥሩ)</option>
                    <option value="SATISFACTORY">SATISFACTORY (አጥጋቢ)</option>
                    <option value="UNSATISFACTORY">UNSATISFACTORY (ዝቅተኛ)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Certificate Notes
                  </label>
                  <input
                    type="text"
                    value={certificateNotes}
                    onChange={(e) => setCertificateNotes(e.target.value)}
                    placeholder="Optional certificate remarks..."
                    className="w-full text-xs rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-gray-700 dark:text-gray-300 mb-1">
                  Job Summary
                </label>
                <textarea
                  rows={2}
                  value={jobSummary}
                  onChange={(e) => setJobSummary(e.target.value)}
                  placeholder="Summary of employee's role and contributions..."
                  className="w-full text-xs rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white"
                />
              </div>

              {error && (
                <div className="p-2.5 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 text-rose-700 dark:text-rose-300 text-xs">
                  {error}
                </div>
              )}

              <div className="flex justify-end gap-2 pt-3 border-t border-gray-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="px-3 py-1.5 text-xs font-medium rounded-xl border border-gray-300 dark:border-slate-700 text-gray-700 dark:text-gray-300 hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="px-4 py-1.5 text-xs font-semibold rounded-xl bg-amber-600 hover:bg-amber-700 text-white disabled:opacity-50"
                >
                  {isPending ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

export function DeleteClearanceButton({
  clearanceId,
  clearanceNo,
  employeeName,
  terminationType,
  netTerminalPay,
}: {
  clearanceId: string;
  clearanceNo?: string;
  employeeName?: string;
  terminationType?: string;
  netTerminalPay?: number;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  const handleDelete = () => {
    setError(null);
    startTransition(async () => {
      const res = await deleteClearanceRecord(clearanceId);
      if (res.success) {
        setIsOpen(false);
        router.refresh();
      } else {
        setError(res.message || "Failed to delete clearance record.");
      }
    });
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        disabled={isPending}
        className="p-1.5 text-slate-400 hover:text-red-600 dark:hover:text-red-400 rounded-lg hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors cursor-pointer"
        title="Delete Record"
      >
        <Trash2 className="w-4 h-4 text-rose-500" />
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 text-left">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-md w-full p-6 shadow-2xl border border-gray-200 dark:border-slate-800 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center gap-3 pb-3 border-b border-gray-100 dark:border-slate-800">
              <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/60 text-rose-600">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-gray-900 dark:text-white">
                  Delete Clearance Record
                </h3>
                <p className="text-xs text-gray-500 dark:text-gray-400 font-mono">
                  Ref: {clearanceNo || clearanceId.slice(0, 8)}
                </p>
              </div>
            </div>

            <div className="py-4 space-y-3 text-xs text-gray-600 dark:text-gray-300">
              <p>Are you sure you want to permanently delete this terminal clearance record?</p>

              {(employeeName || terminationType || netTerminalPay !== undefined) && (
                <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700/60 space-y-1">
                  {employeeName && (
                    <div className="flex justify-between">
                      <span className="text-gray-500">Employee:</span>
                      <span className="font-bold text-gray-900 dark:text-white">{employeeName}</span>
                    </div>
                  )}
                  {terminationType && (
                    <div className="flex justify-between">
                      <span className="text-gray-500">Exit Type:</span>
                      <span className="font-semibold text-rose-600">{terminationType}</span>
                    </div>
                  )}
                  {netTerminalPay !== undefined && (
                    <div className="flex justify-between">
                      <span className="text-gray-500">Net Terminal Pay:</span>
                      <span className="font-mono font-bold text-emerald-600">{netTerminalPay.toLocaleString()} ETB</span>
                    </div>
                  )}
                </div>
              )}

              {error && (
                <div className="p-2.5 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 text-rose-700 dark:text-rose-300 text-xs">
                  {error}
                </div>
              )}

              <p className="text-[11px] text-gray-500 dark:text-gray-400">
                Deleting this record will restore the employee&apos;s status to <strong>ACTIVE</strong> if no other clearance records exist. This action will be recorded in the audit log.
              </p>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-gray-100 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="px-3 py-1.5 text-xs font-medium rounded-xl border border-gray-300 dark:border-slate-700 text-gray-700 dark:text-gray-300 hover:bg-gray-50"
              >
                Keep Record
              </button>
              <button
                type="button"
                onClick={handleDelete}
                disabled={isPending}
                className="px-4 py-1.5 text-xs font-semibold rounded-xl bg-rose-600 hover:bg-rose-700 text-white disabled:opacity-50"
              >
                {isPending ? "Deleting..." : "Confirm Deletion"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

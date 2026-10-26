"use client";

import { useState, useTransition } from "react";
import {
  createAuditPlan,
  updateAuditPlan,
  deleteAuditPlan,
  createAuditFinding,
  resolveAuditFinding,
  reopenAuditFinding,
  updateAuditPlanStatus,
  deleteAuditFinding,
} from "./actions";
import {
  ShieldAlert,
  ShieldCheck,
  AlertTriangle,
  FileText,
  Plus,
  X,
  CheckCircle2,
  Clock,
  RotateCcw,
  Trash2,
  Briefcase,
  Building,
  Eye,
  Edit,
  Printer,
  AlertCircle,
} from "lucide-react";
import { IsoDocumentHeader } from "@/components/common/IsoDocumentHeader";
import { IsoDocumentFooter } from "@/components/common/IsoDocumentFooter";

interface AuditPlanOption {
  id: string;
  title: string;
  targetDepartment: string;
}

interface PaymentCertOption {
  id: string;
  certificateNo: string;
  subContractorName: string;
  amount: number;
}

export function NewAuditPlanModal() {
  const [isOpen, setIsOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    const formData = new FormData(e.currentTarget);

    startTransition(async () => {
      const res = await createAuditPlan(formData);
      if (res.success) {
        setIsOpen(false);
      } else {
        setError(res.message || "Failed to create audit plan.");
      }
    });
  };

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="inline-flex items-center justify-center rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-red-700 transition-colors"
      >
        <Plus className="-ml-1 mr-2 h-4 w-4" />
        New Audit Engagement
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="relative bg-white dark:bg-slate-900 rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-gray-200 dark:border-slate-800 animate-in fade-in zoom-in duration-150">
            <div className="flex items-center justify-between pb-4 border-b border-gray-100 dark:border-slate-800">
              <div className="flex items-center space-x-2.5">
                <div className="p-2 bg-red-50 dark:bg-red-900/30 rounded-xl text-red-600 dark:text-red-400">
                  <ShieldAlert className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-gray-900 dark:text-white">
                    Initiate Audit Mission (AS)
                  </h3>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    Internal Control Oversight & Subcontract Verification
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="text-gray-400 hover:text-gray-500 dark:hover:text-gray-300"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {error && (
              <div className="mt-4 p-3 bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-800 rounded-lg text-sm text-red-700 dark:text-red-300 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                  Audit Title / Mission Scope
                </label>
                <input
                  type="text"
                  name="title"
                  required
                  placeholder="e.g. Q3 Subcontract Payment & Physical Measurement Audit"
                  className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-red-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                    Target Department / Site
                  </label>
                  <input
                    type="text"
                    name="targetDepartment"
                    required
                    placeholder="e.g. Awash Bridge Project / Subcontracting"
                    className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-red-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                    Audit Status
                  </label>
                  <select
                    name="status"
                    defaultValue="PLANNED"
                    className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-red-500 font-semibold"
                  >
                    <option value="PLANNED">PLANNED - Scheduled Engagement</option>
                    <option value="IN_PROGRESS">IN_PROGRESS - Active Field Review</option>
                    <option value="COMPLETED">COMPLETED - Final Report Issued</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                  Audit Objective & Purpose
                </label>
                <textarea
                  name="purpose"
                  required
                  rows={2}
                  placeholder="Verify BOQ measurement accuracy, check 3% withholding tax deductions, and confirm consulting engineer approvals..."
                  className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-red-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                  Technical Audit Scope & Test Procedures
                </label>
                <textarea
                  name="scope"
                  required
                  rows={2}
                  placeholder="Review Interim Payment Certificates (IPCs), cross-verify weighbridge tickets, inspect site warehouse SIV/SRV logs..."
                  className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-red-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                    Start Date
                  </label>
                  <input
                    type="date"
                    name="startDate"
                    defaultValue={new Date().toISOString().split("T")[0]}
                    required
                    className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-red-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                    Completion Target Date
                  </label>
                  <input
                    type="date"
                    name="endDate"
                    defaultValue={new Date(Date.now() + 14 * 24 * 3600 * 1000).toISOString().split("T")[0]}
                    required
                    className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-red-500"
                  />
                </div>
              </div>

              <div className="pt-4 border-t border-gray-100 dark:border-slate-800 flex justify-end space-x-3">
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-800 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="inline-flex items-center px-4 py-2 text-sm font-semibold rounded-lg text-white bg-red-600 hover:bg-red-700 disabled:opacity-50"
                >
                  {isPending ? "Creating..." : "Authorize Audit Mission"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

export function LogFindingModal({
  auditPlans,
  paymentCerts = [],
  selectedPlanId,
}: {
  auditPlans: AuditPlanOption[];
  paymentCerts?: PaymentCertOption[];
  selectedPlanId?: string;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    const formData = new FormData(e.currentTarget);

    startTransition(async () => {
      const res = await createAuditFinding(formData);
      if (res.success) {
        setIsOpen(false);
      } else {
        setError(res.message || "Failed to log finding.");
      }
    });
  };

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="inline-flex items-center justify-center rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-semibold text-gray-700 dark:text-gray-200 shadow-xs hover:bg-gray-50 dark:hover:bg-slate-800 transition-colors"
      >
        <AlertTriangle className="w-3.5 h-3.5 mr-1.5 text-amber-500" />
        + Log Finding
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="relative bg-white dark:bg-slate-900 rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-gray-200 dark:border-slate-800 animate-in fade-in zoom-in duration-150">
            <div className="flex items-center justify-between pb-4 border-b border-gray-100 dark:border-slate-800">
              <div className="flex items-center space-x-2.5">
                <div className="p-2 bg-amber-50 dark:bg-amber-900/30 rounded-xl text-amber-600 dark:text-amber-400">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-gray-900 dark:text-white">
                    Record Audit Finding
                  </h3>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    Non-Compliance, Discrepancy or Payment Deviation
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="text-gray-400 hover:text-gray-500 dark:hover:text-gray-300"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {error && (
              <div className="mt-4 p-3 bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-800 rounded-lg text-sm text-red-700 dark:text-red-300 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                  Target Audit Engagement
                </label>
                <select
                  name="auditPlanId"
                  defaultValue={selectedPlanId || (auditPlans[0]?.id || "")}
                  required
                  className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-amber-500 font-medium"
                >
                  {auditPlans.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.title} ({p.targetDepartment})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                    Finding Code
                  </label>
                  <input
                    type="text"
                    name="findingCode"
                    placeholder="e.g. AUD-2026-F03 (Auto if blank)"
                    className="w-full px-3 py-2 text-sm font-mono border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-amber-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                    Risk Severity
                  </label>
                  <select
                    name="severity"
                    defaultValue="MEDIUM"
                    className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-amber-500 font-bold"
                  >
                    <option value="LOW">Low - Advisory / Procedural</option>
                    <option value="MEDIUM">Medium - Operational non-compliance</option>
                    <option value="HIGH">High - Substantial financial discrepancy</option>
                    <option value="CRITICAL">Critical - Material fraud or structural breach</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                  Finding & Non-Compliance Description
                </label>
                <textarea
                  name="description"
                  required
                  rows={2}
                  placeholder="Detail the audit exception, measurement variance, missing tax invoice, or unapproved variation..."
                  className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-amber-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                  Mandatory Corrective Action Plan
                </label>
                <textarea
                  name="correctiveAction"
                  rows={2}
                  placeholder="Required remedial measure: e.g. Deduct overpayment from IPC-010, collect certified tax withholding receipt..."
                  className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-amber-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                  Link Subcontract Payment Certificate (Optional)
                </label>
                <select
                  name="paymentCertId"
                  defaultValue="none"
                  className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-amber-500"
                >
                  <option value="none">-- No Subcontract IPC Link --</option>
                  {paymentCerts.map((pc) => (
                    <option key={pc.id} value={pc.id}>
                      {pc.certificateNo} &bull; {pc.subContractorName} (ETB {pc.amount.toLocaleString()})
                    </option>
                  ))}
                </select>
              </div>

              <div className="pt-4 border-t border-gray-100 dark:border-slate-800 flex justify-end space-x-3">
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-800 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="inline-flex items-center px-4 py-2 text-sm font-semibold rounded-lg text-white bg-amber-600 hover:bg-amber-700 disabled:opacity-50"
                >
                  {isPending ? "Logging..." : "Record Audit Finding"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

export function FindingStatusActions({
  findingId,
  isResolved,
  findingCode,
}: {
  findingId: string;
  isResolved: boolean;
  findingCode: string;
}) {
  const [isPending, startTransition] = useTransition();

  const handleResolve = () => {
    startTransition(async () => {
      await resolveAuditFinding(findingId);
    });
  };

  const handleReopen = () => {
    startTransition(async () => {
      await reopenAuditFinding(findingId);
    });
  };

  const handleDelete = () => {
    if (confirm(`Delete finding ${findingCode}?`)) {
      startTransition(async () => {
        await deleteAuditFinding(findingId);
      });
    }
  };

  return (
    <div className="flex items-center gap-1.5 justify-end">
      {!isResolved ? (
        <button
          onClick={handleResolve}
          disabled={isPending}
          className="inline-flex items-center px-2 py-1 text-xs font-bold rounded text-white bg-emerald-600 hover:bg-emerald-700 shadow-xs"
          title="Verify Resolution & Close Finding"
        >
          <CheckCircle2 className="w-3.5 h-3.5 mr-1" />
          Resolve
        </button>
      ) : (
        <button
          onClick={handleReopen}
          disabled={isPending}
          className="p-1 text-gray-400 hover:text-amber-600 dark:hover:text-amber-400 rounded"
          title="Re-open Finding"
        >
          <RotateCcw className="w-3.5 h-3.5" />
        </button>
      )}

      <button
        onClick={handleDelete}
        disabled={isPending}
        className="p-1 text-gray-400 hover:text-red-500 rounded transition-colors"
        title="Delete Finding"
      >
        <Trash2 className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}

export function PlanStatusButton({
  planId,
  currentStatus,
}: {
  planId: string;
  currentStatus: string;
}) {
  const [isPending, startTransition] = useTransition();

  const handleCycle = () => {
    const next =
      currentStatus === "PLANNED"
        ? "IN_PROGRESS"
        : currentStatus === "IN_PROGRESS"
        ? "COMPLETED"
        : "PLANNED";

    startTransition(async () => {
      await updateAuditPlanStatus(planId, next as any);
    });
  };

  return (
    <button
      onClick={handleCycle}
      disabled={isPending}
      className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase transition-colors ${
        currentStatus === "COMPLETED"
          ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
          : currentStatus === "IN_PROGRESS"
          ? "bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300"
          : "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300"
      }`}
      title="Click to cycle status (PLANNED -> IN_PROGRESS -> COMPLETED)"
    >
      {currentStatus}
    </button>
  );
}

export function ViewAuditPlanModal({
  plan,
}: {
  plan: {
    id: string;
    title: string;
    targetDepartment: string;
    purpose: string;
    scope: string;
    startDate: string;
    endDate: string;
    status: string;
    findingsCount: number;
    resolvedCount: number;
  };
}) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="p-1.5 text-gray-500 hover:text-blue-600 dark:hover:text-blue-400 rounded-lg hover:bg-gray-100 dark:hover:bg-slate-800 transition"
        title="View Audit Mission Dossier"
      >
        <Eye className="w-3.5 h-3.5" />
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-2xl max-w-2xl w-full p-6 text-gray-900 dark:text-white max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center pb-3 border-b border-gray-100 dark:border-slate-800 mb-4 print:hidden">
              <span className="font-mono text-xs font-bold text-amber-500">
                OF/AGA/AUD/001 • AUDIT MISSION PLAN
              </span>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-gray-300 text-xs font-semibold hover:bg-gray-200 dark:hover:bg-slate-700"
                >
                  <Printer className="w-3.5 h-3.5" /> Print
                </button>
                <button
                  onClick={() => setIsOpen(false)}
                  className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 font-bold px-2 py-1"
                >
                  ✕
                </button>
              </div>
            </div>

            <IsoDocumentHeader
              documentNo="OF/AGA/AUD/001"
              titleEnglish="INTERNAL TECHNICAL & FINANCIAL AUDIT MISSION PLAN"
              titleAmharic="የውስጥ ቴክኒካልና የፋይናንስ ኦዲት ዕቅድ እና ግኝቶች መዝገብ"
              department="Internal Audit & Quality Oversight Dept."
              issueNo="01"
              pageNo="Page 1 of 1"
            />

            <div className="mt-5 space-y-4 text-xs">
              <div className="p-4 rounded-xl bg-gray-50 dark:bg-slate-800/50 border border-gray-200 dark:border-slate-700 space-y-3">
                <div className="flex justify-between items-start">
                  <div>
                    <h4 className="font-bold text-base text-gray-900 dark:text-white">{plan.title}</h4>
                    <span className="text-gray-500 text-[11px]">
                      Audited Unit: {plan.targetDepartment}
                    </span>
                  </div>
                  <span
                    className={`px-2.5 py-0.5 rounded-full font-bold text-[10px] ${
                      plan.status === "COMPLETED"
                        ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300"
                        : plan.status === "IN_PROGRESS"
                        ? "bg-blue-100 text-blue-800 dark:bg-blue-950/80 dark:text-blue-300"
                        : "bg-amber-100 text-amber-800 dark:bg-amber-950/80 dark:text-amber-300"
                    }`}
                  >
                    {plan.status}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3 pt-2 border-t border-gray-200 dark:border-slate-700">
                  <div>
                    <span className="text-gray-500 block text-[11px]">Mission Timeline:</span>
                    <span className="font-semibold text-gray-800 dark:text-gray-200">
                      {new Date(plan.startDate).toLocaleDateString()} — {new Date(plan.endDate).toLocaleDateString()}
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-500 block text-[11px]">Audit Findings Tracked:</span>
                    <span className="font-semibold text-gray-800 dark:text-gray-200">
                      {plan.findingsCount} logged ({plan.resolvedCount} verified & closed)
                    </span>
                  </div>
                </div>

                <div>
                  <span className="text-gray-500 block text-[11px] mb-1">Audit Purpose & Objectives:</span>
                  <p className="p-3 bg-white dark:bg-slate-900 rounded-lg border border-gray-200 dark:border-slate-800 text-gray-700 dark:text-gray-300 leading-relaxed">
                    {plan.purpose}
                  </p>
                </div>

                <div>
                  <span className="text-gray-500 block text-[11px] mb-1">Scope of Review & Key Focus Areas:</span>
                  <p className="p-3 bg-white dark:bg-slate-900 rounded-lg border border-gray-200 dark:border-slate-800 text-gray-700 dark:text-gray-300 leading-relaxed">
                    {plan.scope}
                  </p>
                </div>
              </div>

              <div className="p-3 bg-amber-50 dark:bg-amber-950/30 rounded-xl border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300 text-[11px]">
                <strong>Governance & Oversight Standard:</strong> All technical and financial non-conformities identified during the audit mission require documented corrective and preventative actions (CAPA) signed by the department director.
              </div>
            </div>

            <div className="mt-6">
              <IsoDocumentFooter formRef="OF/AGA/AUD/001" />
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export function EditAuditPlanModal({
  plan,
}: {
  plan: {
    id: string;
    title: string;
    targetDepartment: string;
    purpose: string;
    scope: string;
    startDate: string;
    endDate: string;
    status: string;
  };
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    const formData = new FormData(e.currentTarget);
    formData.append("planId", plan.id);

    startTransition(async () => {
      const res = await updateAuditPlan(formData);
      if (res.success) {
        setIsOpen(false);
      } else {
        setError(res.message || "Failed to update audit plan.");
      }
    });
  };

  const defaultStart = plan.startDate ? plan.startDate.slice(0, 10) : "";
  const defaultEnd = plan.endDate ? plan.endDate.slice(0, 10) : "";

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="p-1.5 text-gray-500 hover:text-amber-600 dark:hover:text-amber-400 rounded-lg hover:bg-gray-100 dark:hover:bg-slate-800 transition"
        title="Edit Audit Plan"
      >
        <Edit className="w-3.5 h-3.5" />
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-2xl max-w-lg w-full p-6 text-gray-900 dark:text-white">
            <div className="flex justify-between items-center pb-4 border-b border-gray-100 dark:border-slate-800 mb-5">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 text-amber-600 border border-amber-200 dark:border-amber-800">
                  <Briefcase className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold">Edit Audit Mission</h3>
                  <p className="text-xs text-gray-500 dark:text-gray-400">Update scope, dates, and target department</p>
                </div>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 font-bold"
              >
                ✕
              </button>
            </div>

            {error && (
              <div className="mb-4 p-3 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-400 rounded-xl text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">
                  Audit Title *
                </label>
                <input
                  type="text"
                  name="title"
                  defaultValue={plan.title}
                  required
                  className="w-full rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">
                    Target Department *
                  </label>
                  <input
                    type="text"
                    name="targetDepartment"
                    defaultValue={plan.targetDepartment}
                    required
                    className="w-full rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">
                    Status *
                  </label>
                  <select
                    name="status"
                    defaultValue={plan.status}
                    required
                    className="w-full rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white font-medium"
                  >
                    <option value="PLANNED">PLANNED</option>
                    <option value="IN_PROGRESS">IN_PROGRESS</option>
                    <option value="COMPLETED">COMPLETED</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">
                    Start Date *
                  </label>
                  <input
                    type="date"
                    name="startDate"
                    defaultValue={defaultStart}
                    required
                    className="w-full rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">
                    End Date *
                  </label>
                  <input
                    type="date"
                    name="endDate"
                    defaultValue={defaultEnd}
                    required
                    className="w-full rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">
                  Purpose *
                </label>
                <textarea
                  name="purpose"
                  defaultValue={plan.purpose}
                  required
                  rows={2}
                  className="w-full rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">
                  Scope *
                </label>
                <textarea
                  name="scope"
                  defaultValue={plan.scope}
                  required
                  rows={2}
                  className="w-full rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white"
                />
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-gray-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="px-4 py-2 font-semibold text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-slate-800 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="px-5 py-2 font-bold bg-amber-500 hover:bg-amber-600 text-white rounded-xl shadow transition disabled:opacity-50"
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

export function DeleteAuditPlanButton({
  planId,
  title,
}: {
  planId: string;
  title: string;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  const handleDelete = () => {
    startTransition(async () => {
      await deleteAuditPlan(planId);
      setIsOpen(false);
    });
  };

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="p-1.5 text-gray-400 hover:text-red-600 dark:hover:text-red-400 rounded-lg hover:bg-gray-100 dark:hover:bg-slate-800 transition"
        title="Delete Audit Plan"
      >
        <Trash2 className="w-3.5 h-3.5" />
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-2xl max-w-sm w-full p-6 text-gray-900 dark:text-white">
            <div className="flex items-center gap-3 mb-4 text-red-600 dark:text-red-400">
              <AlertCircle className="w-6 h-6" />
              <h3 className="text-base font-bold text-gray-900 dark:text-white">Confirm Removal</h3>
            </div>
            <p className="text-xs text-gray-500 dark:text-gray-400 mb-6">
              Are you sure you want to delete audit mission <strong>"{title}"</strong>? All associated audit findings will also be removed.
            </p>
            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                disabled={isPending}
                className="px-4 py-2 text-xs font-semibold text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-slate-800 rounded-xl transition"
              >
                Cancel
              </button>
              <button
                onClick={handleDelete}
                disabled={isPending}
                className="px-4 py-2 text-xs font-bold bg-red-600 hover:bg-red-700 text-white rounded-xl shadow transition disabled:opacity-50"
              >
                {isPending ? "Deleting..." : "Delete Plan"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

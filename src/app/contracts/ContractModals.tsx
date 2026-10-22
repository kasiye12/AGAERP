"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  createContract,
  updateContract,
  recordVariationOrder,
  toggleContractStatus,
  deleteVariationOrder,
  deleteContract,
} from "./actions";
import {
  Plus,
  FileText,
  FileCheck,
  Building,
  AlertTriangle,
  X,
  Clock,
  DollarSign,
  TrendingUp,
  ShieldAlert,
  ShieldCheck,
  CheckCircle2,
  Trash2,
  Edit,
  Briefcase,
  Eye,
  MapPin,
  Layers,
  ChevronRight,
  ExternalLink,
} from "lucide-react";

interface ProjectOption {
  id: string;
  name: string;
}

interface ContractSummary {
  id: string;
  contractNo: string;
  title: string;
  clientName: string;
  contractType: string;
  contractValue: number;
  revisedValue?: number | null;
  status: string;
  projectId?: string | null;
  signingDate?: string | null;
  startDate?: string | null;
  completionDate?: string | null;
  revisedCompletionDate?: string | null;
  clientTin?: string | null;
  clientContact?: string | null;
  consultantName?: string | null;
  advancePayment?: number | null;
  advancePaymentCpo?: string | null;
  retentionPercent?: number | null;
  performanceBondNo?: string | null;
  scopeDescription?: string | null;
}

export function NewContractModal({ projects }: { projects: ProjectOption[] }) {
  const [isOpen, setIsOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    const formData = new FormData(e.currentTarget);

    startTransition(async () => {
      const res = await createContract(formData);
      if (res.success) {
        setIsOpen(false);
      } else {
        setError(res.message || "Failed to create contract.");
      }
    });
  };

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="inline-flex items-center justify-center rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-blue-700 transition-colors"
      >
        <Plus className="-ml-1 mr-2 h-4 w-4" />
        New Commercial Contract
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="relative bg-white dark:bg-slate-900 rounded-2xl max-w-2xl w-full p-6 shadow-2xl border border-gray-200 dark:border-slate-800 animate-in fade-in zoom-in duration-150 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-gray-100 dark:border-slate-800 sticky top-0 bg-white dark:bg-slate-900 z-10">
              <div className="flex items-center space-x-2.5">
                <div className="p-2 bg-blue-50 dark:bg-blue-900/30 rounded-xl text-blue-600 dark:text-blue-400">
                  <FileText className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-gray-900 dark:text-white">
                    Register Commercial Prime Contract
                  </h3>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    FIDIC Red Book / PPPA Public Works Agreement Master Record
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
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                    Contract Title / Project Scope
                  </label>
                  <input
                    type="text"
                    name="title"
                    required
                    placeholder="e.g. Awash Bridge Construction Main Contract"
                    className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                    Contract Reference No.
                  </label>
                  <input
                    type="text"
                    name="contractNo"
                    placeholder="e.g. CON-2026-002 (Leave blank for auto-code)"
                    className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white font-mono focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                    Employer / Client Name
                  </label>
                  <input
                    type="text"
                    name="clientName"
                    required
                    placeholder="e.g. Ethiopian Roads Authority (ERA)"
                    className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                    Client 10-Digit TIN
                  </label>
                  <input
                    type="text"
                    name="clientTin"
                    maxLength={10}
                    placeholder="e.g. 0001234567"
                    className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white font-mono focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                    Contract Agreement Type
                  </label>
                  <select
                    name="contractType"
                    defaultValue="PRIME_CONTRACT"
                    className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="PRIME_CONTRACT">Prime Contract (Employer Agreement)</option>
                    <option value="SUB_CONTRACT">Subcontract Agreement</option>
                    <option value="FRAMEWORK">Framework Rate Agreement</option>
                    <option value="CONSULTING">Consulting & Superintending</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                    Link Target Project
                  </label>
                  <select
                    name="projectId"
                    className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="">-- Standalone Corporate Contract --</option>
                    {projects.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                    Supervising Engineer / Consultant
                  </label>
                  <input
                    type="text"
                    name="consultantName"
                    placeholder="e.g. Saba Engineering PLC"
                    className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              {/* Financial Terms */}
              <div className="p-4 bg-gray-50 dark:bg-slate-800/40 rounded-xl border border-gray-200/70 dark:border-slate-700/60 space-y-4">
                <h4 className="text-xs font-black uppercase text-gray-700 dark:text-gray-300 tracking-wider flex items-center gap-1.5">
                  <DollarSign className="w-4 h-4 text-emerald-600" />
                  Commercial Valuation & Guarantees (ETB)
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-[11px] font-semibold text-gray-600 dark:text-gray-400 uppercase tracking-wider mb-1">
                      Original Contract Value (ETB)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      name="contractValue"
                      required
                      placeholder="150000000.00"
                      className="w-full px-3 py-2 text-sm font-mono font-bold border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900 text-gray-900 dark:text-white focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-gray-600 dark:text-gray-400 uppercase tracking-wider mb-1">
                      Advance Payment (ETB)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      name="advancePayment"
                      placeholder="e.g. 30000000.00 (20%)"
                      className="w-full px-3 py-2 text-sm font-mono border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900 text-gray-900 dark:text-white focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-gray-600 dark:text-gray-400 uppercase tracking-wider mb-1">
                      Retention Guarantee %
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      name="retentionPercent"
                      defaultValue="5.0"
                      className="w-full px-3 py-2 text-sm font-mono border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900 text-gray-900 dark:text-white focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[11px] font-semibold text-gray-600 dark:text-gray-400 uppercase tracking-wider mb-1">
                      Advance Payment Bank Guarantee CPO #
                    </label>
                    <input
                      type="text"
                      name="advancePaymentCpo"
                      placeholder="e.g. CBE-CPO-98234-ADV"
                      className="w-full px-3 py-2 text-sm font-mono border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900 text-gray-900 dark:text-white focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-gray-600 dark:text-gray-400 uppercase tracking-wider mb-1">
                      Performance Bond No. (10%)
                    </label>
                    <input
                      type="text"
                      name="performanceBondNo"
                      placeholder="e.g. BOA-PB-2026-443"
                      className="w-full px-3 py-2 text-sm font-mono border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900 text-gray-900 dark:text-white focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>
                </div>
              </div>

              {/* Milestones & Dates */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                    Contract Signing Date
                  </label>
                  <input
                    type="date"
                    name="signingDate"
                    defaultValue={new Date().toISOString().split("T")[0]}
                    className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                    Commencement Date
                  </label>
                  <input
                    type="date"
                    name="startDate"
                    className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                    Original Completion Date
                  </label>
                  <input
                    type="date"
                    name="completionDate"
                    className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                  Scope of Works Summary & Clauses
                </label>
                <textarea
                  name="scopeDescription"
                  rows={2}
                  placeholder="Key technical scope specifications, bill of quantities (BOQ) overview, or special conditions of contract..."
                  className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                />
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
                  className="inline-flex items-center px-5 py-2 text-sm font-semibold rounded-lg text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50"
                >
                  {isPending ? "Registering..." : "Execute Contract Record"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

export function RecordVariationOrderModal({
  contractId,
  contractNo,
  currentContractSum,
}: {
  contractId: string;
  contractNo: string;
  currentContractSum: number;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    const formData = new FormData(e.currentTarget);
    formData.set("contractId", contractId);

    startTransition(async () => {
      const res = await recordVariationOrder(formData);
      if (res.success) {
        setIsOpen(false);
      } else {
        setError(res.message || "Failed to record variation order.");
      }
    });
  };

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="inline-flex items-center px-3 py-1.5 text-xs font-semibold rounded-lg text-white bg-amber-600 hover:bg-amber-700 shadow-xs transition-colors"
      >
        <TrendingUp className="w-3.5 h-3.5 mr-1" />
        + Variation Order (VO)
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="relative bg-white dark:bg-slate-900 rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-gray-200 dark:border-slate-800 animate-in fade-in zoom-in duration-150">
            <div className="flex items-center justify-between pb-4 border-b border-gray-100 dark:border-slate-800">
              <div className="flex items-center space-x-2.5">
                <div className="p-2 bg-amber-50 dark:bg-amber-900/30 rounded-xl text-amber-600 dark:text-amber-400">
                  <TrendingUp className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-gray-900 dark:text-white">
                    Record Variation Order (FIDIC Cl. 13)
                  </h3>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    Contract: <strong className="font-mono text-gray-800 dark:text-gray-200">{contractNo}</strong>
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
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                    VO Number
                  </label>
                  <input
                    type="text"
                    name="voNumber"
                    placeholder="e.g. VO-001 (Auto if blank)"
                    className="w-full px-3 py-2 text-sm font-mono border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-amber-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                    Change Order Subject / Title
                  </label>
                  <input
                    type="text"
                    name="title"
                    required
                    placeholder="e.g. Deep Foundation Soil Stabilization"
                    className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-amber-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                  Scope Modification Description
                </label>
                <textarea
                  name="description"
                  required
                  rows={2}
                  placeholder="Detailed breakdown of additional or omitted bill of quantities items..."
                  className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-amber-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                    Financial Adjustment (ETB)
                  </label>
                  <div className="relative">
                    <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-xs font-bold text-gray-400">
                      ETB
                    </span>
                    <input
                      type="number"
                      step="0.01"
                      name="amount"
                      required
                      placeholder="+14200000 or -500000"
                      className="w-full pl-12 pr-3 py-2 text-sm font-mono font-bold border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-amber-500"
                    />
                  </div>
                  <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-1">
                    Positive for addition, negative for omission.
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                    Extension of Time (EOT Days)
                  </label>
                  <div className="relative">
                    <input
                      type="number"
                      name="eotDays"
                      defaultValue="0"
                      min="0"
                      className="w-full px-3 py-2 text-sm font-mono border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-amber-500"
                    />
                    <span className="absolute inset-y-0 right-0 pr-3 flex items-center text-xs text-gray-400 pointer-events-none">
                      Days
                    </span>
                  </div>
                  <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-1">
                    FIDIC Red Book Clause 8.4 Extension.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                    Approving Supervising Engineer
                  </label>
                  <input
                    type="text"
                    name="approvedBy"
                    required
                    placeholder="e.g. Eng. Dawit Haile (Consultant)"
                    className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-amber-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                    Formal Approval Date
                  </label>
                  <input
                    type="date"
                    name="approvalDate"
                    defaultValue={new Date().toISOString().split("T")[0]}
                    className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-amber-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                  Contractual Justification / Clause
                </label>
                <input
                  type="text"
                  name="justification"
                  placeholder="e.g. FIDIC Clause 13.1 - Unforeseen Geological Foundation Variance"
                  className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-amber-500"
                />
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
                  {isPending ? "Endorsing..." : "Approve Variation Order"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

export function EditContractModal({
  contract,
  projects,
  variant = "icon",
}: {
  contract: ContractSummary;
  projects: ProjectOption[];
  variant?: "button" | "icon";
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    const formData = new FormData(e.currentTarget);
    formData.set("contractId", contract.id);

    startTransition(async () => {
      const res = await updateContract(formData);
      if (res.success) {
        setIsOpen(false);
      } else {
        setError(res.message || "Failed to update contract.");
      }
    });
  };

  return (
    <>
      {variant === "button" ? (
        <button
          onClick={() => setIsOpen(true)}
          className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-gray-700 dark:text-gray-300 bg-gray-100 hover:bg-gray-200 dark:bg-slate-800 dark:hover:bg-slate-700 rounded-lg transition-colors"
        >
          <Edit className="w-3.5 h-3.5 text-blue-500" />
          Edit
        </button>
      ) : (
        <button
          onClick={() => setIsOpen(true)}
          className="p-1.5 text-gray-400 hover:text-blue-600 dark:hover:text-blue-400 rounded-lg hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors"
          title="Edit Contract Parameters"
        >
          <Edit className="w-4 h-4" />
        </button>
      )}

      {isOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="relative bg-white dark:bg-slate-900 rounded-2xl max-w-xl w-full p-6 shadow-2xl border border-gray-200 dark:border-slate-800 animate-in fade-in zoom-in duration-150 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-gray-100 dark:border-slate-800">
              <div className="flex items-center space-x-2">
                <div className="p-2 bg-blue-50 dark:bg-blue-900/30 rounded-xl text-blue-600 dark:text-blue-400">
                  <Edit className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-gray-900 dark:text-white">
                    Update Contract Particulars
                  </h3>
                  <p className="text-xs text-gray-500 dark:text-gray-400 font-mono">
                    {contract.contractNo}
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
                  Contract Title
                </label>
                <input
                  type="text"
                  name="title"
                  defaultValue={contract.title}
                  required
                  className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                    Client Name
                  </label>
                  <input
                    type="text"
                    name="clientName"
                    defaultValue={contract.clientName}
                    required
                    className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                    Client TIN (10 Digits)
                  </label>
                  <input
                    type="text"
                    name="clientTin"
                    defaultValue={contract.clientTin || ""}
                    maxLength={10}
                    className="w-full px-3 py-2 text-sm font-mono border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                    Target Project
                  </label>
                  <select
                    name="projectId"
                    defaultValue={contract.projectId || ""}
                    className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="">-- No Project Linkage --</option>
                    {projects.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                    Base Contract Sum (ETB)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    name="contractValue"
                    defaultValue={contract.contractValue}
                    required
                    className="w-full px-3 py-2 text-sm font-mono font-bold border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                    Supervising Engineer
                  </label>
                  <input
                    type="text"
                    name="consultantName"
                    defaultValue={contract.consultantName || ""}
                    className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                    Lifecycle Status
                  </label>
                  <select
                    name="status"
                    defaultValue={contract.status}
                    className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 font-semibold"
                  >
                    <option value="ACTIVE">ACTIVE - Under Execution</option>
                    <option value="PENDING_SIGNING">PENDING_SIGNING - Awaiting Award Endorsement</option>
                    <option value="ON_HOLD">ON_HOLD - Temporarily Suspended</option>
                    <option value="COMPLETED">COMPLETED - Works Delivered</option>
                    <option value="TERMINATED">TERMINATED - Contract Determined</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                  Scope Overview
                </label>
                <textarea
                  name="scopeDescription"
                  rows={2}
                  defaultValue={contract.scopeDescription || ""}
                  className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                />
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
                  className="inline-flex items-center px-4 py-2 text-sm font-semibold rounded-lg text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50"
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

export function ContractStatusButton({
  contractId,
  currentStatus,
}: {
  contractId: string;
  currentStatus: string;
}) {
  const [isPending, startTransition] = useTransition();

  const handleToggle = (nextStatus: "ACTIVE" | "COMPLETED" | "ON_HOLD" | "TERMINATED") => {
    startTransition(async () => {
      await toggleContractStatus(contractId, nextStatus);
    });
  };

  return (
    <div className="flex items-center gap-1">
      {currentStatus === "ACTIVE" ? (
        <button
          onClick={() => handleToggle("COMPLETED")}
          disabled={isPending}
          className="px-2 py-1 text-[11px] font-bold rounded text-purple-700 bg-purple-50 hover:bg-purple-100 dark:bg-purple-950/40 dark:text-purple-300"
          title="Mark Contract as Completed"
        >
          Complete
        </button>
      ) : (
        <button
          onClick={() => handleToggle("ACTIVE")}
          disabled={isPending}
          className="px-2 py-1 text-[11px] font-bold rounded text-emerald-700 bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/40 dark:text-emerald-300"
          title="Activate Contract"
        >
          Activate
        </button>
      )}
    </div>
  );
}

export function DeleteVOButton({
  voId,
  contractId,
  voNumber,
}: {
  voId: string;
  contractId: string;
  voNumber: string;
}) {
  const [isPending, startTransition] = useTransition();

  const handleDelete = () => {
    if (confirm(`Remove Variation Order ${voNumber}? Contract revised sum will be recalculated.`)) {
      startTransition(async () => {
        await deleteVariationOrder(voId, contractId);
      });
    }
  };

  return (
    <button
      onClick={handleDelete}
      disabled={isPending}
      className="p-1 text-gray-400 hover:text-red-500 rounded transition-colors"
      title="Delete Variation Order"
    >
      <Trash2 className="w-3.5 h-3.5" />
    </button>
  );
}

export function DeleteContractButton({
  contractId,
  contractNo,
  disabled,
  variant = "icon",
}: {
  contractId: string;
  contractNo: string;
  disabled?: boolean;
  variant?: "button" | "icon";
}) {
  const [isPending, startTransition] = useTransition();

  const handleDelete = () => {
    if (disabled) {
      alert(`Cannot delete contract ${contractNo}: it has linked variation orders, bank guarantees, or client invoices.`);
      return;
    }
    if (confirm(`Are you sure you want to permanently delete Contract ${contractNo}? This action cannot be undone.`)) {
      startTransition(async () => {
        const res = await deleteContract(contractId);
        if (!res.success) {
          alert(res.message || "Failed to delete contract.");
        }
      });
    }
  };

  if (variant === "button") {
    return (
      <button
        onClick={handleDelete}
        disabled={isPending || disabled}
        className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-lg transition-colors ${
          disabled
            ? "text-gray-400 bg-gray-100 dark:bg-slate-800/40 cursor-not-allowed"
            : "text-red-700 dark:text-red-400 bg-red-50 hover:bg-red-100 dark:bg-red-950/40 dark:hover:bg-red-900/60"
        }`}
        title={disabled ? "Cannot delete: linked records exist" : `Delete Contract ${contractNo}`}
      >
        <Trash2 className="w-3.5 h-3.5" />
        {isPending ? "Deleting..." : "Delete"}
      </button>
    );
  }

  return (
    <button
      onClick={handleDelete}
      disabled={isPending || disabled}
      className={`p-1.5 rounded-lg transition-colors ${
        disabled
          ? "text-gray-300 dark:text-slate-700 cursor-not-allowed"
          : "text-gray-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30"
      }`}
      title={disabled ? "Cannot delete: linked records exist" : `Delete Contract ${contractNo}`}
    >
      <Trash2 className="w-4 h-4" />
    </button>
  );
}

export function ViewContractModal({
  contract,
  variant = "icon",
}: {
  contract: any;
  variant?: "button" | "icon";
}) {
  const [isOpen, setIsOpen] = useState(false);

  const baseVal = Number(contract.contractValue) || 0;
  const voDelta = Number(contract.totalVODelta ?? 0);
  const effectiveVal = Number(contract.effectiveValue ?? contract.revisedValue ?? baseVal);
  const retentionVal = Number(contract.retentionAmount ?? (baseVal * (contract.retentionPercent ?? 5) / 100));

  return (
    <>
      {variant === "button" ? (
        <button
          onClick={() => setIsOpen(true)}
          className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-blue-700 dark:text-blue-300 bg-blue-50 hover:bg-blue-100 dark:bg-blue-900/30 dark:hover:bg-blue-900/50 rounded-lg transition-colors"
        >
          <Eye className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
          View 360°
        </button>
      ) : (
        <button
          onClick={() => setIsOpen(true)}
          className="p-1.5 text-gray-400 hover:text-blue-600 dark:hover:text-blue-400 rounded-lg hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors"
          title="View Contract 360° Dossier"
        >
          <Eye className="w-4 h-4" />
        </button>
      )}

      {isOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="relative bg-white dark:bg-slate-900 rounded-2xl max-w-4xl w-full p-6 shadow-2xl border border-gray-200 dark:border-slate-800 animate-in fade-in zoom-in duration-150 max-h-[92vh] overflow-y-auto">
            {/* Header */}
            <div className="flex items-center justify-between pb-4 border-b border-gray-100 dark:border-slate-800 sticky top-0 bg-white dark:bg-slate-900 z-10">
              <div className="flex items-center space-x-3">
                <div className="p-2.5 bg-blue-50 dark:bg-blue-900/30 rounded-xl text-blue-600 dark:text-blue-400">
                  <FileText className="w-6 h-6" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-lg font-bold text-gray-900 dark:text-white">
                      {contract.title}
                    </h3>
                    <span className="font-mono text-xs font-bold text-blue-700 dark:text-blue-400 bg-blue-100 dark:bg-blue-950/60 px-2 py-0.5 rounded border border-blue-200 dark:border-blue-900">
                      {contract.contractNo}
                    </span>
                    <span
                      className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
                        contract.status === "ACTIVE"
                          ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300"
                          : contract.status === "COMPLETED"
                          ? "bg-purple-100 text-purple-800 dark:bg-purple-950/50 dark:text-purple-300"
                          : "bg-gray-100 text-gray-800 dark:bg-slate-800 dark:text-gray-300"
                      }`}
                    >
                      {contract.status}
                    </span>
                  </div>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                    {contract.contractType || "FIDIC Red Book / Standard Works"} • Client:{" "}
                    <strong className="text-gray-700 dark:text-gray-300">{contract.clientName}</strong>
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="text-gray-400 hover:text-gray-500 dark:hover:text-gray-300 p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* 4 Hero KPI Cards */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 my-5">
              <div className="p-3.5 bg-blue-50/50 dark:bg-blue-950/20 border border-blue-100 dark:border-blue-900/40 rounded-xl">
                <span className="text-[10px] font-semibold uppercase text-blue-600 dark:text-blue-400 block tracking-wider">
                  Base Contract Sum
                </span>
                <span className="text-lg font-mono font-bold text-blue-900 dark:text-blue-200 mt-1 block">
                  {baseVal.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}{" "}
                  <span className="text-xs">ETB</span>
                </span>
                <span className="text-[10px] text-gray-400 mt-0.5 block">
                  {(baseVal / 1e6).toFixed(2)}M ETB Original Award
                </span>
              </div>

              <div className="p-3.5 bg-amber-50/50 dark:bg-amber-950/20 border border-amber-100 dark:border-amber-900/40 rounded-xl">
                <span className="text-[10px] font-semibold uppercase text-amber-600 dark:text-amber-400 block tracking-wider">
                  Variations Delta
                </span>
                <span className="text-lg font-mono font-bold text-amber-900 dark:text-amber-200 mt-1 block">
                  {voDelta >= 0 ? "+" : ""}
                  {voDelta.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}{" "}
                  <span className="text-xs">ETB</span>
                </span>
                <span className="text-[10px] text-gray-400 mt-0.5 block">
                  {contract.variationOrders?.length || 0} Approved VOs
                </span>
              </div>

              <div className="p-3.5 bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-100 dark:border-emerald-900/40 rounded-xl">
                <span className="text-[10px] font-semibold uppercase text-emerald-600 dark:text-emerald-400 block tracking-wider">
                  Revised Total Value
                </span>
                <span className="text-lg font-mono font-bold text-emerald-900 dark:text-emerald-200 mt-1 block">
                  {effectiveVal.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}{" "}
                  <span className="text-xs">ETB</span>
                </span>
                <span className="text-[10px] text-gray-400 mt-0.5 block">
                  {(effectiveVal / 1e6).toFixed(2)}M ETB Effective Sum
                </span>
              </div>

              <div className="p-3.5 bg-purple-50/50 dark:bg-purple-950/20 border border-purple-100 dark:border-purple-900/40 rounded-xl">
                <span className="text-[10px] font-semibold uppercase text-purple-600 dark:text-purple-400 block tracking-wider">
                  Retention ({contract.retentionPercent ?? 5}%)
                </span>
                <span className="text-lg font-mono font-bold text-purple-900 dark:text-purple-200 mt-1 block">
                  {retentionVal.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}{" "}
                  <span className="text-xs">ETB</span>
                </span>
                <span className="text-[10px] text-gray-400 mt-0.5 block">
                  DLP Security Reserve
                </span>
              </div>
            </div>

            {/* Content Details Grid */}
            <div className="space-y-4 text-xs">
              {/* Client & Project Profile */}
              <div className="p-4 bg-gray-50 dark:bg-slate-800/60 rounded-xl border border-gray-200 dark:border-slate-800">
                <h4 className="font-bold text-gray-900 dark:text-white uppercase text-[11px] tracking-wider mb-3 flex items-center gap-2">
                  <Building className="w-4 h-4 text-blue-500" />
                  Client & Project Profile
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                  <div>
                    <span className="text-gray-400 block">Employer / Client Name</span>
                    <span className="font-semibold text-gray-800 dark:text-gray-200">{contract.clientName}</span>
                  </div>
                  <div>
                    <span className="text-gray-400 block">Client TIN Number</span>
                    <span className="font-mono font-semibold text-gray-800 dark:text-gray-200">{contract.clientTin || "Not recorded"}</span>
                  </div>
                  <div>
                    <span className="text-gray-400 block">Client Contact / Focal</span>
                    <span className="font-semibold text-gray-800 dark:text-gray-200">{contract.clientContact || "Not recorded"}</span>
                  </div>
                  <div>
                    <span className="text-gray-400 block">Supervising Consultant</span>
                    <span className="font-semibold text-gray-800 dark:text-gray-200">{contract.consultantName || "Not assigned"}</span>
                  </div>
                  <div className="sm:col-span-2">
                    <span className="text-gray-400 block">Linked Engineering Project</span>
                    {contract.project ? (
                      <Link
                        href={`/projects/${contract.project.id}`}
                        className="font-bold text-blue-600 dark:text-blue-400 hover:underline inline-flex items-center gap-1 mt-0.5"
                      >
                        [{contract.project.code}] {contract.project.name}
                        <ExternalLink className="w-3 h-3" />
                      </Link>
                    ) : (
                      <span className="text-gray-400 italic">Unassigned (Corporate Contract)</span>
                    )}
                  </div>
                </div>
              </div>

              {/* Security & Bank Guarantees */}
              <div className="p-4 bg-gray-50 dark:bg-slate-800/60 rounded-xl border border-gray-200 dark:border-slate-800">
                <h4 className="font-bold text-gray-900 dark:text-white uppercase text-[11px] tracking-wider mb-3 flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-emerald-500" />
                  Advance Payment & Securities
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
                  <div>
                    <span className="text-gray-400 block">Advance Payment</span>
                    <span className="font-mono font-semibold text-gray-800 dark:text-gray-200">
                      {contract.advancePayment
                        ? `${Number(contract.advancePayment).toLocaleString()} ETB`
                        : "None"}
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-400 block">Advance Payment CPO #</span>
                    <span className="font-mono font-semibold text-gray-800 dark:text-gray-200">
                      {contract.advancePaymentCpo || "N/A"}
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-400 block">Performance Bond No.</span>
                    <span className="font-mono font-semibold text-gray-800 dark:text-gray-200">
                      {contract.performanceBondNo || "N/A"}
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-400 block">PB Expiry Date</span>
                    <span className="font-semibold text-gray-800 dark:text-gray-200">
                      {contract.performanceBondExpiry
                        ? new Date(contract.performanceBondExpiry).toLocaleDateString()
                        : "N/A"}
                    </span>
                  </div>
                </div>
              </div>

              {/* Milestones & Timeline */}
              <div className="p-4 bg-gray-50 dark:bg-slate-800/60 rounded-xl border border-gray-200 dark:border-slate-800">
                <h4 className="font-bold text-gray-900 dark:text-white uppercase text-[11px] tracking-wider mb-3 flex items-center gap-2">
                  <Clock className="w-4 h-4 text-amber-500" />
                  Milestones & Programme Schedule
                </h4>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                  <div>
                    <span className="text-gray-400 block">Signing Date</span>
                    <span className="font-semibold text-gray-800 dark:text-gray-200">
                      {contract.signingDate ? new Date(contract.signingDate).toLocaleDateString() : "N/A"}
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-400 block">Commencement</span>
                    <span className="font-semibold text-gray-800 dark:text-gray-200">
                      {contract.startDate ? new Date(contract.startDate).toLocaleDateString() : "N/A"}
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-400 block">Original Completion</span>
                    <span className="font-semibold text-gray-800 dark:text-gray-200">
                      {contract.completionDate ? new Date(contract.completionDate).toLocaleDateString() : "N/A"}
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-400 block">Total EOT Granted</span>
                    <span className="font-mono font-bold text-amber-600 dark:text-amber-400">
                      {contract.totalEotDays ?? 0} Days
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-400 block">Revised Completion</span>
                    <span className="font-semibold text-gray-800 dark:text-gray-200">
                      {contract.revisedCompletionDate
                        ? new Date(contract.revisedCompletionDate).toLocaleDateString()
                        : contract.completionDate
                        ? new Date(contract.completionDate).toLocaleDateString()
                        : "N/A"}
                    </span>
                  </div>
                </div>
              </div>

              {/* Scope Description */}
              {contract.scopeDescription && (
                <div className="p-4 bg-gray-50 dark:bg-slate-800/60 rounded-xl border border-gray-200 dark:border-slate-800">
                  <span className="text-gray-400 uppercase text-[10px] font-bold tracking-wider block mb-1">
                    Contract Scope of Works & Clauses
                  </span>
                  <p className="text-gray-700 dark:text-gray-300 whitespace-pre-wrap leading-relaxed">
                    {contract.scopeDescription}
                  </p>
                </div>
              )}

              {/* Itemized Variation Orders */}
              {contract.variationOrders && contract.variationOrders.length > 0 && (
                <div className="p-4 bg-gray-50 dark:bg-slate-800/60 rounded-xl border border-gray-200 dark:border-slate-800">
                  <h4 className="font-bold text-gray-900 dark:text-white uppercase text-[11px] tracking-wider mb-2 flex items-center justify-between">
                    <span className="flex items-center gap-1.5">
                      <TrendingUp className="w-4 h-4 text-amber-500" />
                      Approved Variation Orders ({contract.variationOrders.length})
                    </span>
                    <span className="font-mono text-amber-600 dark:text-amber-400">
                      Net: {voDelta >= 0 ? "+" : ""}{(voDelta / 1e6).toFixed(2)}M ETB
                    </span>
                  </h4>
                  <div className="overflow-x-auto">
                    <table className="min-w-full text-left divide-y divide-gray-200 dark:divide-slate-700">
                      <thead>
                        <tr className="text-[10px] text-gray-500 uppercase">
                          <th className="py-1.5 px-2">VO #</th>
                          <th className="py-1.5 px-2">Title / Scope</th>
                          <th className="py-1.5 px-2 text-right">Amount (ETB)</th>
                          <th className="py-1.5 px-2 text-right">EOT</th>
                          <th className="py-1.5 px-2">Approved By</th>
                          <th className="py-1.5 px-2">Date</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                        {contract.variationOrders.map((vo: any) => (
                          <tr key={vo.id}>
                            <td className="py-1.5 px-2 font-mono font-bold text-blue-600 dark:text-blue-400">
                              {vo.voNumber}
                            </td>
                            <td className="py-1.5 px-2 text-gray-700 dark:text-gray-300">
                              {vo.title}
                            </td>
                            <td className="py-1.5 px-2 text-right font-mono font-semibold">
                              {Number(vo.amount) >= 0 ? "+" : ""}{Number(vo.amount).toLocaleString()}
                            </td>
                            <td className="py-1.5 px-2 text-right font-mono">
                              {vo.eotDays} d
                            </td>
                            <td className="py-1.5 px-2 text-gray-500">{vo.approvedBy}</td>
                            <td className="py-1.5 px-2 text-gray-500">
                              {vo.approvalDate ? new Date(vo.approvalDate).toLocaleDateString() : ""}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="mt-6 pt-4 border-t border-gray-100 dark:border-slate-800 flex items-center justify-between">
              <div>
                {contract.project && (
                  <Link
                    href={`/projects/${contract.project.id}`}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline"
                  >
                    Open Project 360° View <ChevronRight className="w-4 h-4" />
                  </Link>
                )}
              </div>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="px-5 py-2 text-xs font-semibold rounded-lg bg-gray-100 hover:bg-gray-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-gray-700 dark:text-gray-300 transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

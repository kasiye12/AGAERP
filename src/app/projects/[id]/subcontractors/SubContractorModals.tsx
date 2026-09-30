"use client";

import { useState, useTransition } from "react";
import {
  registerSubContractor,
  updateSubContractorAgreement,
  rateSubContractorPerformance,
  toggleSubContractorStatus,
  deleteSubContractor,
} from "./actions";
import {
  Users,
  Plus,
  Star,
  CheckCircle2,
  AlertTriangle,
  X,
  Trash2,
  Edit,
  ShieldCheck,
  Building,
  Phone,
  UserCheck,
  DollarSign,
  HardHat,
  FileSignature,
  FileText,
} from "lucide-react";

interface SubContractorSummary {
  id: string;
  name: string;
  trade: string;
  performanceRating?: number | null;
  adequateManpower?: boolean | null;
  qualityOfWork?: string | null;
  evaluationNotes?: string | null;
  status: string;
  agreementNo?: string | null;
  tinNumber?: string | null;
  vatNumber?: string | null;
  contractSum?: number | null;
  advancePayment?: number | null;
  advanceRecoveryRate?: number | null;
  retentionRate?: number | null;
  contactPerson?: string | null;
  contactPhone?: string | null;
}

export function AddSubContractorModal({ projectId }: { projectId: string }) {
  const [isOpen, setIsOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    const formData = new FormData(e.currentTarget);
    formData.set("projectId", projectId);

    startTransition(async () => {
      const res = await registerSubContractor(formData);
      if (res.success) {
        setIsOpen(false);
      } else {
        setError(res.message || "Failed to register subcontractor.");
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
        Onboard Subcontractor
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="relative bg-white dark:bg-slate-900 rounded-2xl max-w-xl w-full p-6 shadow-2xl border border-gray-200 dark:border-slate-800 animate-in fade-in zoom-in duration-150 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-gray-100 dark:border-slate-800">
              <div className="flex items-center space-x-2.5">
                <div className="p-2 bg-blue-50 dark:bg-blue-900/30 rounded-xl text-blue-600 dark:text-blue-400">
                  <Users className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-gray-900 dark:text-white">
                    Prequalify & Onboard Subcontractor
                  </h3>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    FIDIC Subcontract Agreement & Trade Classification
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
                    Trade / Commercial Name
                  </label>
                  <input
                    type="text"
                    name="name"
                    required
                    placeholder="e.g. Alsam Earthworks & Paving PLC"
                    className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                    Trade Specialization
                  </label>
                  <select
                    name="trade"
                    required
                    className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="Earthworks & Grading">Earthworks & Grading</option>
                    <option value="Reinforcement Steel Fixing">Reinforcement Steel Fixing</option>
                    <option value="Concrete Pouring & Precast">Concrete Pouring & Precast</option>
                    <option value="Formwork & Scaffolding">Formwork & Scaffolding</option>
                    <option value="Electrical & MEP Installation">Electrical & MEP Installation</option>
                    <option value="Sanitary & Plumbing">Sanitary & Plumbing</option>
                    <option value="Asphalt Paving & Bitumen">Asphalt Paving & Bitumen</option>
                    <option value="Architectural Finishes & Glazing">Architectural Finishes & Glazing</option>
                    <option value="Masonry & Plastering">Masonry & Plastering</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                    Agreement Reference No.
                  </label>
                  <input
                    type="text"
                    name="agreementNo"
                    placeholder="e.g. SCA-2026-0001"
                    className="w-full px-3 py-2 text-sm font-mono border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                    VAT Registration Number
                  </label>
                  <input
                    type="text"
                    name="vatNumber"
                    maxLength={10}
                    placeholder="e.g. 9812749102"
                    className="w-full px-3 py-2 text-sm font-mono border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                    10-Digit Ethiopian TIN
                  </label>
                  <input
                    type="text"
                    name="tinNumber"
                    maxLength={10}
                    placeholder="e.g. 0004561234"
                    className="w-full px-3 py-2 text-sm font-mono border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                    Subcontract Sum Ceiling (ETB)
                  </label>
                  <div className="relative">
                    <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-xs font-bold text-gray-400">
                      ETB
                    </span>
                    <input
                      type="number"
                      step="0.01"
                      name="contractSum"
                      placeholder="e.g. 15000000.00"
                      className="w-full pl-12 pr-3 py-2 text-sm font-mono font-bold border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>
              </div>

              {/* Advance Payment & Retention Terms */}
              <div className="p-3.5 bg-blue-50/50 dark:bg-blue-950/20 rounded-xl border border-blue-200/60 dark:border-blue-900/40 space-y-3">
                <span className="text-xs font-bold text-blue-900 dark:text-blue-300 uppercase tracking-wider block">
                  Advance Payment &amp; Statutory Retention Terms (የቅድሚያና ዋስትና ክፍያ ውል)
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-gray-600 dark:text-gray-400 mb-1">
                      Agreed Advance (ETB)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      name="advancePayment"
                      defaultValue="0"
                      placeholder="0.00"
                      className="w-full px-2.5 py-1.5 text-xs font-mono border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-gray-600 dark:text-gray-400 mb-1">
                      Amortization Rate (%)
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      name="advanceRecoveryRate"
                      defaultValue="20"
                      className="w-full px-2.5 py-1.5 text-xs font-mono border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-gray-600 dark:text-gray-400 mb-1">
                      FIDIC Retention (%)
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      name="retentionRate"
                      defaultValue="5"
                      className="w-full px-2.5 py-1.5 text-xs font-mono border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                    Contact Person / Foreman
                  </label>
                  <input
                    type="text"
                    name="contactPerson"
                    placeholder="e.g. Ato Girma Tadesse"
                    className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                    Contact Phone Number
                  </label>
                  <input
                    type="text"
                    name="contactPhone"
                    placeholder="+251 911 234567"
                    className="w-full px-3 py-2 text-sm font-mono border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                    Agreement Execution Date
                  </label>
                  <input
                    type="date"
                    name="agreementDate"
                    defaultValue={new Date().toISOString().split("T")[0]}
                    required
                    className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                    Initial Quality Standard
                  </label>
                  <select
                    name="qualityOfWork"
                    defaultValue="GOOD"
                    className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="EXCELLENT">EXCELLENT - Exceeds EBCS Standards</option>
                    <option value="GOOD">GOOD - Fully Compliant with Specs</option>
                    <option value="SATISFACTORY">SATISFACTORY - Acceptable with Minor Snags</option>
                    <option value="POOR">POOR - Non-Compliant / Under Watch</option>
                  </select>
                </div>
              </div>

              <div className="p-3 bg-gray-50 dark:bg-slate-800/40 rounded-xl border border-gray-200/70 dark:border-slate-700/60 flex items-center justify-between">
                <div>
                  <span className="text-xs font-semibold text-gray-800 dark:text-gray-200">
                    Adequate Manpower & Plant Mobilized
                  </span>
                  <p className="text-[11px] text-gray-500 dark:text-gray-400">
                    Confirm labor force and required site machinery meet mobilization schedule.
                  </p>
                </div>
                <input
                  type="checkbox"
                  name="adequateManpower"
                  defaultChecked={true}
                  className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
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
                  {isPending ? "Onboarding..." : "Register Subcontractor"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

export function RatePerformanceModal({
  subContractor,
  projectId,
}: {
  subContractor: SubContractorSummary;
  projectId: string;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    const formData = new FormData(e.currentTarget);
    formData.set("subContractorId", subContractor.id);
    formData.set("projectId", projectId);

    startTransition(async () => {
      const res = await rateSubContractorPerformance(formData);
      if (res.success) {
        setIsOpen(false);
      } else {
        setError(res.message || "Failed to update performance rating.");
      }
    });
  };

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="inline-flex items-center px-2.5 py-1 text-xs font-semibold rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-slate-700 transition-colors shadow-2xs"
      >
        <Star className="w-3.5 h-3.5 mr-1 text-amber-500 fill-amber-500" />
        Rate Performance
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="relative bg-white dark:bg-slate-900 rounded-2xl max-w-md w-full p-6 shadow-2xl border border-gray-200 dark:border-slate-800 animate-in fade-in zoom-in duration-150">
            <div className="flex items-center justify-between pb-4 border-b border-gray-100 dark:border-slate-800">
              <div className="flex items-center space-x-2">
                <div className="p-2 bg-amber-50 dark:bg-amber-900/30 rounded-xl text-amber-600 dark:text-amber-400">
                  <Star className="w-5 h-5 fill-amber-500" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-gray-900 dark:text-white">
                    Rate Subcontractor Performance
                  </h3>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    {subContractor.name} ({subContractor.trade})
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
                  Overall Performance Score (1 - 5 Scale)
                </label>
                <select
                  name="performanceRating"
                  defaultValue={subContractor.performanceRating || 4}
                  className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-amber-500 font-bold"
                >
                  <option value="5">⭐⭐⭐⭐⭐ 5 - Exceptional Execution & Zero Snags</option>
                  <option value="4">⭐⭐⭐⭐ 4 - Good Delivery on Schedule</option>
                  <option value="3">⭐⭐⭐ 3 - Satisfactory (Minor Rectifications)</option>
                  <option value="2">⭐⭐ 2 - Below Standard (Labor/Schedule Delays)</option>
                  <option value="1">⭐ 1 - Critical Failure / Notice to Cure Issued</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                  Quality of Work Assessment
                </label>
                <select
                  name="qualityOfWork"
                  defaultValue={subContractor.qualityOfWork || "GOOD"}
                  className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-amber-500"
                >
                  <option value="EXCELLENT">EXCELLENT - Exceeds EBCS Standards</option>
                  <option value="GOOD">GOOD - Fully Compliant with Specs</option>
                  <option value="SATISFACTORY">SATISFACTORY - Minor remedial items</option>
                  <option value="POOR">POOR - Non-conforming workmanship</option>
                </select>
              </div>

              <div className="p-3 bg-gray-50 dark:bg-slate-800/40 rounded-xl border border-gray-200/70 dark:border-slate-700/60 flex items-center justify-between">
                <div>
                  <span className="text-xs font-semibold text-gray-800 dark:text-gray-200">
                    Adequate Manpower on Site
                  </span>
                  <p className="text-[11px] text-gray-500 dark:text-gray-400">
                    Trade crews maintain required headcount per contract program.
                  </p>
                </div>
                <input
                  type="checkbox"
                  name="adequateManpower"
                  defaultChecked={subContractor.adequateManpower !== false}
                  className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                  Supervising Engineer Evaluation Remarks
                </label>
                <textarea
                  name="evaluationNotes"
                  rows={2}
                  defaultValue={subContractor.evaluationNotes || ""}
                  placeholder="Notes regarding adherence to drawings, material waste minimization, and site safety compliance..."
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
                  {isPending ? "Recording..." : "Save Evaluation"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

export function SubContractorStatusButton({
  subContractorId,
  projectId,
  currentStatus,
}: {
  subContractorId: string;
  projectId: string;
  currentStatus: string;
}) {
  const [isPending, startTransition] = useTransition();

  const handleToggle = (next: "ACTIVE" | "COMPLETED" | "TERMINATED") => {
    startTransition(async () => {
      await toggleSubContractorStatus(subContractorId, projectId, next);
    });
  };

  return (
    <div className="flex items-center gap-1">
      {currentStatus === "ACTIVE" ? (
        <button
          onClick={() => handleToggle("COMPLETED")}
          disabled={isPending}
          className="px-2 py-0.5 text-[10px] font-bold rounded text-purple-700 bg-purple-50 hover:bg-purple-100 dark:bg-purple-950/40 dark:text-purple-300"
          title="Mark Subcontract Works as Completed"
        >
          Complete
        </button>
      ) : (
        <button
          onClick={() => handleToggle("ACTIVE")}
          disabled={isPending}
          className="px-2 py-0.5 text-[10px] font-bold rounded text-emerald-700 bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/40 dark:text-emerald-300"
          title="Reactivate Subcontractor"
        >
          Reactivate
        </button>
      )}
    </div>
  );
}

export function DeleteSubContractorButton({
  subContractorId,
  projectId,
  name,
}: {
  subContractorId: string;
  projectId: string;
  name: string;
}) {
  const [isPending, startTransition] = useTransition();

  const handleDelete = () => {
    if (confirm(`Remove subcontractor "${name}"? Only permitted if no payment certificates are linked.`)) {
      startTransition(async () => {
        const res = await deleteSubContractor(subContractorId, projectId);
        if (!res.success) {
          alert(res.message);
        }
      });
    }
  };

  return (
    <button
      onClick={handleDelete}
      disabled={isPending}
      className="p-1 text-gray-400 hover:text-red-500 rounded transition-colors"
      title="Delete Subcontractor"
    >
      <Trash2 className="w-3.5 h-3.5" />
    </button>
  );
}

export function EditSubContractorAgreementModal({
  subContractor,
  projectId,
}: {
  subContractor: SubContractorSummary;
  projectId: string;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    const formData = new FormData(e.currentTarget);
    formData.set("subContractorId", subContractor.id);
    formData.set("projectId", projectId);

    startTransition(async () => {
      const res = await updateSubContractorAgreement(formData);
      if (res.success) {
        setIsOpen(false);
      } else {
        setError(res.message || "Failed to update agreement.");
      }
    });
  };

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="p-1 text-gray-400 hover:text-blue-600 dark:hover:text-blue-400 rounded transition-colors"
        title="Edit Contract Agreement & Advance Terms"
      >
        <Edit className="w-3.5 h-3.5" />
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="relative bg-white dark:bg-slate-900 rounded-2xl max-w-xl w-full p-6 shadow-2xl border border-gray-200 dark:border-slate-800 animate-in fade-in zoom-in duration-150 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-gray-100 dark:border-slate-800">
              <div className="flex items-center space-x-2.5">
                <div className="p-2 bg-blue-50 dark:bg-blue-900/30 rounded-xl text-blue-600 dark:text-blue-400">
                  <FileSignature className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-gray-900 dark:text-white">
                    Edit Subcontract Agreement Terms
                  </h3>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    {subContractor.name} ({subContractor.trade})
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
                    Agreement Reference No.
                  </label>
                  <input
                    type="text"
                    name="agreementNo"
                    defaultValue={subContractor.agreementNo || ""}
                    placeholder="e.g. SCA-2026-0001"
                    className="w-full px-3 py-2 text-sm font-mono border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                    Subcontract Sum Ceiling (ETB)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    name="contractSum"
                    defaultValue={subContractor.contractSum ?? ""}
                    placeholder="0.00"
                    className="w-full px-3 py-2 text-sm font-mono font-bold border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                    10-Digit Ethiopian TIN
                  </label>
                  <input
                    type="text"
                    name="tinNumber"
                    defaultValue={subContractor.tinNumber || ""}
                    maxLength={10}
                    placeholder="e.g. 0004561234"
                    className="w-full px-3 py-2 text-sm font-mono border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                    VAT Registration Number
                  </label>
                  <input
                    type="text"
                    name="vatNumber"
                    defaultValue={subContractor.vatNumber || ""}
                    maxLength={10}
                    placeholder="e.g. 9812749102"
                    className="w-full px-3 py-2 text-sm font-mono border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              {/* Advance Payment & Retention Terms */}
              <div className="p-3.5 bg-blue-50/50 dark:bg-blue-950/20 rounded-xl border border-blue-200/60 dark:border-blue-900/40 space-y-3">
                <span className="text-xs font-bold text-blue-900 dark:text-blue-300 uppercase tracking-wider block">
                  Advance Payment &amp; Statutory Retention Terms
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-gray-600 dark:text-gray-400 mb-1">
                      Agreed Advance (ETB)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      name="advancePayment"
                      defaultValue={subContractor.advancePayment ?? 0}
                      className="w-full px-2.5 py-1.5 text-xs font-mono border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-gray-600 dark:text-gray-400 mb-1">
                      Amortization Rate (%)
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      name="advanceRecoveryRate"
                      defaultValue={subContractor.advanceRecoveryRate ?? 20}
                      className="w-full px-2.5 py-1.5 text-xs font-mono border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-gray-600 dark:text-gray-400 mb-1">
                      FIDIC Retention (%)
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      name="retentionRate"
                      defaultValue={subContractor.retentionRate ?? 5}
                      className="w-full px-2.5 py-1.5 text-xs font-mono border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                    Contact Person
                  </label>
                  <input
                    type="text"
                    name="contactPerson"
                    defaultValue={subContractor.contactPerson || ""}
                    placeholder="e.g. Ato Girma Tadesse"
                    className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                    Contact Phone
                  </label>
                  <input
                    type="text"
                    name="contactPhone"
                    defaultValue={subContractor.contactPhone || ""}
                    placeholder="+251 911 234567"
                    className="w-full px-3 py-2 text-sm font-mono border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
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
                  className="inline-flex items-center px-4 py-2 text-sm font-semibold rounded-lg text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50"
                >
                  {isPending ? "Saving..." : "Update Agreement"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

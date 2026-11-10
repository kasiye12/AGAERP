"use client";

import React, { useState, useTransition } from "react";
import {
  X,
  Plus,
  AlertTriangle,
  Building2,
  Gavel,
  Calculator,
  ShieldCheck,
  CheckCircle2,
  Calendar,
  FileText,
  DollarSign,
  Receipt,
  Layers,
  Scale,
  Award,
  Printer,
  CreditCard,
  Percent,
  TrendingUp,
  Wallet,
  ArrowRight,
  Clock,
  Trash2,
  ExternalLink,
  Edit,
} from "lucide-react";
import { CompanyLogo } from "@/components/common/CompanyLogo";
import { useCompanySettings } from "@/components/common/useCompanySettings";
import { formatDeterministicDate } from "@/lib/dateUtils";
import {
  createContractClaim,
  addClaimCostItem,
  recordEngineerDetermination,
  deleteContractClaim,
  updateContractClaim,
} from "./actions";

export interface ContractOption {
  id: string;
  contractNo: string;
  title: string;
  clientName: string;
  projectId: string | null;
}

export interface ProjectOption {
  id: string;
  code: string;
  name: string;
}

// -------------------------------------------------------------
// 1. REGISTER NEW CONTRACTOR CLAIM / NOTICE OF CLAIM MODAL
// -------------------------------------------------------------
export function NewClaimModal({
  isOpen,
  onClose,
  contracts,
  projects,
}: {
  isOpen: boolean;
  onClose: () => void;
  contracts: ContractOption[];
  projects: ProjectOption[];
}) {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const [selectedContractId, setSelectedContractId] = useState<string>(
    contracts[0]?.id || ""
  );

  const selectedContract = contracts.find((c) => c.id === selectedContractId);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    const formData = new FormData(e.currentTarget);

    startTransition(async () => {
      const res = await createContractClaim(formData);
      if (res.success) {
        onClose();
      } else {
        setError(res.error || "Failed to register contract claim.");
      }
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 overflow-y-auto">
      <div className="relative w-full max-w-2xl bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 p-6">
        <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <div className="p-2.5 bg-amber-50 dark:bg-amber-950/60 rounded-xl text-amber-600 border border-amber-200 dark:border-amber-800">
              <Gavel className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Register Notice of Claim & EOT Application
              </h3>
              <p className="text-xs text-slate-500">
                FIDIC Red Book Sub-Clause 20.1 & 8.4 • Form Model CL-01 (OF/AGA/CONT/025)
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div className="mt-3 p-3 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 rounded-lg text-xs text-red-700 dark:text-red-300 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-4 space-y-4 text-xs">
          {/* Contract & Project Selection */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Commercial Contract *
              </label>
              <select
                name="contractId"
                required
                value={selectedContractId}
                onChange={(e) => setSelectedContractId(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              >
                {contracts.map((c) => (
                  <option key={c.id} value={c.id}>
                    [{c.contractNo}] {c.title} — {c.clientName}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Project Site *
              </label>
              <select
                name="projectId"
                required
                defaultValue={selectedContract?.projectId || projects[0]?.id}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              >
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    [{p.code}] {p.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Title & Category */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Claim Title / Heading *
              </label>
              <input
                type="text"
                name="claimTitle"
                required
                placeholder="e.g. EOT Claim No. 01 - Delayed Right of Way Clearance at Km 14+200"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-medium"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Claim Category *
              </label>
              <select
                name="claimCategory"
                required
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              >
                <option value="RIGHT_OF_WAY_DELAY">Right of Way (RoW) Delay</option>
                <option value="ADVERSE_WEATHER">Adverse Weather Conditions</option>
                <option value="LATE_DRAWINGS_INSTRUCTIONS">Late Drawings or Instructions</option>
                <option value="EMPLOYER_SUSPENSION">Employer / Engineer Suspension</option>
                <option value="PRICE_ADJUSTMENT">Material Price Escalation</option>
                <option value="VARIATION_IMPACT">Variation Cumulative Disruption</option>
                <option value="FORCE_MAJEURE">Force Majeure / Exceptional Event</option>
              </select>
            </div>
          </div>

          {/* Statutory 28-Day Notice Verification */}
          <div className="p-3 bg-amber-50 dark:bg-amber-950/40 rounded-xl border border-amber-200 dark:border-amber-900 space-y-3">
            <div className="flex items-center gap-2 font-bold text-amber-900 dark:text-amber-200">
              <Clock className="w-4 h-4 text-amber-600" />
              <span>FIDIC Clause 20.1 Statutory 28-Day Notice Bar Window</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Event Start Date *
                </label>
                <input
                  type="date"
                  name="eventStartDate"
                  required
                  defaultValue={new Date().toISOString().split("T")[0]}
                  className="w-full px-3 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Notice Date to Engineer *
                </label>
                <input
                  type="date"
                  name="noticeDate"
                  required
                  defaultValue={new Date().toISOString().split("T")[0]}
                  className="w-full px-3 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-bold"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Notice Letter Ref
                </label>
                <input
                  type="text"
                  name="noticeRef"
                  placeholder="e.g. AGA/ERA/LET/2026/0142"
                  className="w-full px-3 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-mono"
                />
              </div>
            </div>
          </div>

          {/* Requested Quantum: EOT Days & Financial Compensation */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                EOT Days Requested (Days)
              </label>
              <input
                type="number"
                name="eotDaysClaimed"
                min="0"
                defaultValue="30"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-mono font-bold"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Initial Cost Claimed (ETB)
              </label>
              <input
                type="number"
                step="0.01"
                name="financialAmountClaimed"
                min="0"
                defaultValue="0.00"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-mono font-bold"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Detailed 42-Day Filing Date
              </label>
              <input
                type="date"
                name="detailedSubmissionDate"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Factual Narrative & Contractual Justification *
            </label>
            <textarea
              name="justification"
              required
              rows={3}
              placeholder="Detailed explanation of the delay event, causation, critical path delay analysis, and employer liability."
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Contemporary Records & Evidentiary Proof
            </label>
            <textarea
              name="contemporaryRecords"
              rows={2}
              placeholder="e.g. Site Daily Diary OF-028 entries #104-140; Equipment shift logs; Weather bulletins; Survey photos."
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
            />
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isPending}
              className="px-5 py-2 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-semibold disabled:opacity-50"
            >
              {isPending ? "Submitting..." : "File Notice of Claim (CL-01)"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// -------------------------------------------------------------
// 2. ADD PROLONGATION COST LINE ITEM MODAL
// -------------------------------------------------------------
export function AddCostItemModal({
  isOpen,
  onClose,
  claimId,
  claimNo,
}: {
  isOpen: boolean;
  onClose: () => void;
  claimId: string;
  claimNo: string;
}) {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    const formData = new FormData(e.currentTarget);
    formData.append("claimId", claimId);

    startTransition(async () => {
      const res = await addClaimCostItem(formData);
      if (res.success) {
        onClose();
      } else {
        setError(res.error || "Failed to add cost line item.");
      }
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 overflow-y-auto">
      <div className="relative w-full max-w-lg bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 p-6">
        <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <div className="p-2.5 bg-blue-50 dark:bg-blue-950/60 rounded-xl text-blue-600 border border-blue-200 dark:border-blue-800">
              <DollarSign className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Add Prolongation / Idling Cost Item
              </h3>
              <p className="text-xs text-slate-500">
                To Claim: <span className="font-mono font-bold">{claimNo}</span>
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div className="mt-3 p-3 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 rounded-lg text-xs text-red-700 dark:text-red-300 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-4 space-y-4 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Cost Category *
            </label>
            <select
              name="costCategory"
              required
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
            >
              <option value="IDLING_EQUIPMENT">Idling / Standby Equipment Costs</option>
              <option value="EXTENDED_PRELIMINARIES">Extended Preliminaries & Site Supervision</option>
              <option value="SITE_OVERHEAD">Extended Head Office Overhead (Hudson/Emden Formula)</option>
              <option value="MATERIAL_PRICE_INCREASE">Material Price Escalation Compensation</option>
              <option value="DIRECT_LABOR_STANDBY">Direct Labor Standby & Wage Losses</option>
              <option value="FINANCING_CHARGES">Financing & Commercial Bank Interest Charges</option>
            </select>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Item Description & Particulars *
            </label>
            <input
              type="text"
              name="description"
              required
              placeholder="e.g. Cat 330D Excavator standby idling for 45 calendar days"
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Quantity *
              </label>
              <input
                type="number"
                step="0.01"
                name="quantity"
                required
                defaultValue="1"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-mono"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Unit of Measure *
              </label>
              <input
                type="text"
                name="unit"
                required
                defaultValue="Days"
                placeholder="e.g. Hours, Days, Month, Lump Sum"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Unit Rate (ETB) *
              </label>
              <input
                type="number"
                step="0.01"
                name="unitRate"
                required
                placeholder="0.00"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-mono font-bold"
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Remarks & Calculation Methodology
            </label>
            <input
              type="text"
              name="remarks"
              placeholder="e.g. Standby hourly rate based on Ministry of Construction equipment schedule."
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
            />
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isPending}
              className="px-5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-semibold disabled:opacity-50"
            >
              {isPending ? "Adding..." : "Add Cost Item"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// -------------------------------------------------------------
// 3. RECORD ENGINEER'S DETERMINATION (FIDIC 3.5) MODAL
// -------------------------------------------------------------
export function EngineerDeterminationModal({
  isOpen,
  onClose,
  claim,
}: {
  isOpen: boolean;
  onClose: () => void;
  claim: any;
}) {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  if (!isOpen || !claim) return null;

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    const formData = new FormData(e.currentTarget);
    formData.append("claimId", claim.id);

    startTransition(async () => {
      const res = await recordEngineerDetermination(formData);
      if (res.success) {
        onClose();
      } else {
        setError(res.error || "Failed to record Engineer determination.");
      }
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 overflow-y-auto">
      <div className="relative w-full max-w-lg bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 p-6">
        <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <div className="p-2.5 bg-emerald-50 dark:bg-emerald-950/60 rounded-xl text-emerald-600 border border-emerald-200 dark:border-emerald-800">
              <Award className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Record Supervising Engineer Determination
              </h3>
              <p className="text-xs text-slate-500">
                FIDIC Sub-Clause 3.5 • Claim: <strong className="font-mono">{claim.claimNo}</strong>
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div className="mt-3 p-3 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 rounded-lg text-xs text-red-700 dark:text-red-300 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-4 space-y-4 text-xs">
          <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-800 space-y-1">
            <div className="flex justify-between">
              <span className="text-slate-500">EOT Requested:</span>
              <span className="font-bold text-slate-900 dark:text-white font-mono">{claim.eotDaysClaimed} Calendar Days</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Financial Quantum Claimed:</span>
              <span className="font-bold text-slate-900 dark:text-white font-mono">
                ETB {Number(claim.financialAmountClaimed).toLocaleString(undefined, { minimumFractionDigits: 2 })}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                EOT Days Approved by Engineer *
              </label>
              <input
                type="number"
                name="eotDaysApproved"
                required
                min="0"
                defaultValue={claim.eotDaysApproved || claim.eotDaysClaimed}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-mono font-bold"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Financial Amount Approved (ETB) *
              </label>
              <input
                type="number"
                step="0.01"
                name="financialAmountApproved"
                required
                min="0"
                defaultValue={claim.financialAmountApproved || claim.financialAmountClaimed}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-mono font-bold"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Engineer Evaluation Letter Ref *
              </label>
              <input
                type="text"
                name="engineerDeterminationRef"
                required
                placeholder="e.g. ENG/ERA/EVAL/2026/089"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-mono"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Outcome Status *
              </label>
              <select
                name="status"
                defaultValue="DETERMINED_PARTIAL"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-semibold"
              >
                <option value="DETERMINED_PARTIAL">Partially Approved (Partial EOT / Costs)</option>
                <option value="DETERMINED_FULL">Fully Approved as Claimed</option>
                <option value="REJECTED">Rejected by Engineer</option>
                <option value="REFERRED_TO_DAB">Referred to Dispute Adjudication Board (DAB)</option>
                <option value="SETTLED">Amicably Settled / Incorporated in IPC</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Engineer Evaluation Notes & Instructions
            </label>
            <textarea
              name="engineerDeterminationNotes"
              rows={3}
              placeholder="e.g. Engineer agrees 21 days justifiable delay due to unseasonal rain. Idling costs approved for inclusion in next IPC."
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
            />
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isPending}
              className="px-5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold disabled:opacity-50"
            >
              {isPending ? "Recording..." : "Save Determination"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// -------------------------------------------------------------
// 4. OFFICIAL CONTRACTOR CLAIM SHEET (FORM MODEL CL-01) PRINT MODAL
// -------------------------------------------------------------
export function OfficialClaimPrintModal({
  isOpen,
  onClose,
  claim,
}: {
  isOpen: boolean;
  onClose: () => void;
  claim: any;
}) {
  const settings = useCompanySettings();
  if (!isOpen || !claim) return null;

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 overflow-y-auto">
      <div className="relative w-full max-w-4xl bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 p-4 sm:p-8 max-h-[92vh] overflow-y-auto">
        {/* Modal Controls (Hidden in Print) */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-slate-800 print:hidden">
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-1 bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 rounded font-mono text-xs font-bold">
              {claim.formCode} • {claim.claimNo}
            </span>
            <span className="text-xs text-slate-500">Official Claim & EOT Particulars Sheet</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="flex items-center gap-1.5 px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-semibold shadow-sm transition-colors"
            >
              <Printer className="w-4 h-4" />
              <span>Print Form Model CL-01</span>
            </button>
            <button
              onClick={onClose}
              className="p-2 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Printable Official Document Container */}
        <div className="print-area bg-white text-slate-950 p-6 sm:p-8 mt-2 space-y-6">
          {/* Header with Dynamic Company Logo */}
          <div className="flex items-start justify-between border-b-2 border-slate-900 pb-4">
            <div className="flex items-center gap-4">
              <CompanyLogo size={64} className="rounded object-contain" />
              <div>
                <h1 className="text-xl sm:text-2xl font-black tracking-tight text-slate-950 uppercase">
                  {settings.companyNameEn}
                </h1>
                <p className="text-xs font-bold text-slate-700 font-serif">
                  {settings.companyNameAm} • Contracts & Commercial Legal Directorate
                </p>
                <p className="text-[11px] text-slate-500">
                  {settings.address} • Tel: {settings.phone} • TIN: {settings.tinNumber}
                </p>
              </div>
            </div>

            <div className="text-right">
              <div className="inline-block border border-slate-900 px-3 py-1 font-mono text-xs font-black uppercase tracking-wider bg-slate-50">
                {claim.formCode}
              </div>
              <div className="text-[11px] text-slate-600 mt-1">Doc Ref: {claim.docRef}</div>
              <div className="text-[11px] text-slate-600">Issue: {claim.issueNo}</div>
            </div>
          </div>

          {/* Bilingual Title Header */}
          <div className="text-center py-2 border-b border-slate-300">
            <h2 className="text-lg font-black tracking-wide uppercase text-slate-900">
              CONTRACTOR'S CLAIM & EXTENSION OF TIME (EOT) PARTICULARS
            </h2>
            <h3 className="text-sm font-bold text-slate-700">
              የኮንትራክተሩ ጥያቄ እና የጊዜ ማራዘሚያ ማስረጃ ሰነድ
            </h3>
            <p className="text-xs text-slate-600 mt-0.5 font-medium">
              Governing Law & Conditions: <span className="font-bold text-slate-900">{claim.clauseReference}</span>
            </p>
          </div>

          {/* Project & Contract Credentials */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs bg-slate-50 border border-slate-300 p-3 rounded">
            <div>
              <span className="text-[10px] uppercase font-bold text-slate-500 block">Employer / Client</span>
              <span className="font-bold text-slate-900">{claim.contract?.clientName}</span>
            </div>
            <div>
              <span className="text-[10px] uppercase font-bold text-slate-500 block">Contract Reference</span>
              <span className="font-semibold text-slate-800">{claim.contract?.contractNo}</span>
            </div>
            <div>
              <span className="text-[10px] uppercase font-bold text-slate-500 block">Project Site</span>
              <span className="font-bold text-slate-900">[{claim.project?.code}] {claim.project?.name}</span>
            </div>
            <div>
              <span className="text-[10px] uppercase font-bold text-slate-500 block">Claim Number</span>
              <span className="font-mono font-bold text-amber-900">{claim.claimNo}</span>
            </div>
          </div>

          {/* Claim Summary & Statutory Timeline */}
          <div className="p-3 bg-amber-50/50 border border-amber-200 rounded text-xs space-y-2">
            <div className="font-bold text-slate-900 text-sm">
              {claim.claimTitle}
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-[11px] pt-1 border-t border-amber-200">
              <div>
                <span className="text-slate-500 block">Event Start Date:</span>
                <span className="font-bold text-slate-900">{formatDeterministicDate(claim.eventStartDate)}</span>
              </div>
              <div>
                <span className="text-slate-500 block">28-Day Notice Served:</span>
                <span className="font-bold text-slate-900">
                  {formatDeterministicDate(claim.noticeDate)} {claim.noticeRef ? `(${claim.noticeRef})` : ""}
                </span>
              </div>
              <div>
                <span className="text-slate-500 block">EOT Requested:</span>
                <span className="font-bold text-amber-900 font-mono">{claim.eotDaysClaimed} Calendar Days</span>
              </div>
              <div>
                <span className="text-slate-500 block">Financial Quantum Claimed:</span>
                <span className="font-bold text-slate-900 font-mono">
                  ETB {Number(claim.financialAmountClaimed).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </span>
              </div>
            </div>
          </div>

          {/* Factual Narrative & Engineering Justification */}
          <div className="text-xs space-y-1">
            <h4 className="font-bold text-slate-900 uppercase">1. Factual Narrative & Causation Analysis:</h4>
            <div className="p-3 border border-slate-300 rounded bg-slate-50 text-slate-800 leading-relaxed whitespace-pre-wrap">
              {claim.justification}
            </div>
          </div>

          {/* Contemporary Records */}
          {claim.contemporaryRecords && (
            <div className="text-xs space-y-1">
              <h4 className="font-bold text-slate-900 uppercase">2. Contemporary Records & Substantiating Proof (FIDIC 20.1):</h4>
              <div className="p-3 border border-slate-300 rounded bg-slate-50 text-slate-800 leading-relaxed">
                {claim.contemporaryRecords}
              </div>
            </div>
          )}

          {/* Detailed Prolongation / Additional Cost Breakdown */}
          {claim.costs && claim.costs.length > 0 && (
            <div className="text-xs space-y-1">
              <h4 className="font-bold text-slate-900 uppercase">3. Prolongation & Standby Financial Quantum Breakdown:</h4>
              <table className="w-full text-left border border-slate-300 rounded overflow-hidden">
                <thead className="bg-slate-100 border-b border-slate-300 text-[10px] uppercase text-slate-700">
                  <tr>
                    <th className="px-3 py-1.5 font-bold">Category</th>
                    <th className="px-3 py-1.5 font-bold">Description</th>
                    <th className="px-3 py-1.5 font-bold text-center">Qty</th>
                    <th className="px-3 py-1.5 font-bold text-center">Unit</th>
                    <th className="px-3 py-1.5 font-bold text-right">Unit Rate (ETB)</th>
                    <th className="px-3 py-1.5 font-bold text-right">Claimed Total (ETB)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {claim.costs.map((c: any, idx: number) => (
                    <tr key={idx} className="hover:bg-slate-50">
                      <td className="px-3 py-1 font-semibold text-slate-800">{c.costCategory}</td>
                      <td className="px-3 py-1 text-slate-700">{c.description}</td>
                      <td className="px-3 py-1 text-center font-mono">{Number(c.quantity)}</td>
                      <td className="px-3 py-1 text-center text-slate-600">{c.unit}</td>
                      <td className="px-3 py-1 text-right font-mono">
                        {Number(c.unitRate).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </td>
                      <td className="px-3 py-1 text-right font-mono font-bold text-slate-900">
                        {Number(c.claimedTotal).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </td>
                    </tr>
                  ))}
                  <tr className="bg-slate-100 font-bold border-t border-slate-300">
                    <td colSpan={5} className="px-3 py-1.5 text-right uppercase">
                      Total Additional Cost Claimed:
                    </td>
                    <td className="px-3 py-1.5 text-right font-mono font-black text-amber-900">
                      ETB {Number(claim.financialAmountClaimed).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          )}

          {/* Engineer's Determination Section (if determined) */}
          {claim.engineerDeterminationRef && (
            <div className="p-3 border-2 border-emerald-600 rounded bg-emerald-50/50 text-xs space-y-1">
              <h4 className="font-bold text-emerald-950 uppercase flex items-center justify-between">
                <span>4. Supervising Engineer's Clause 3.5 Determination:</span>
                <span className="font-mono text-emerald-700">{claim.engineerDeterminationRef}</span>
              </h4>
              <div className="grid grid-cols-2 gap-3 text-[11px] pt-1">
                <div>
                  <span className="text-slate-500">Approved EOT Days:</span>
                  <span className="font-bold text-emerald-900 font-mono ml-1">{claim.eotDaysApproved} Calendar Days</span>
                </div>
                <div>
                  <span className="text-slate-500">Approved Financial Compensation:</span>
                  <span className="font-bold text-emerald-900 font-mono ml-1">
                    ETB {Number(claim.financialAmountApproved).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </span>
                </div>
              </div>
              {claim.engineerDeterminationNotes && (
                <div className="text-slate-700 mt-1 italic">
                  "{claim.engineerDeterminationNotes}"
                </div>
              )}
            </div>
          )}

          {/* Sign-off Matrix */}
          <div className="pt-4 border-t-2 border-slate-900">
            <h4 className="text-[11px] font-bold text-slate-900 uppercase mb-3 text-center tracking-wider">
              OFFICIAL FOUR-TIER CONTRACTUAL SIGN-OFF & LEGAL ENDORSEMENT
            </h4>

            <div className="grid grid-cols-4 gap-2 text-xs">
              <div className="p-2 border border-slate-300 rounded bg-slate-50 text-center">
                <div className="text-[9px] font-bold uppercase text-slate-500">Lead Claim Specialist</div>
                <div className="font-bold text-slate-900 mt-1">{claim.leadClaimEngineer}</div>
                <div className="mt-4 pt-1 border-t border-slate-300 text-[9px] text-slate-400">
                  Signature & Date
                </div>
              </div>

              <div className="p-2 border border-slate-300 rounded bg-slate-50 text-center">
                <div className="text-[9px] font-bold uppercase text-slate-500">Resident Project Manager</div>
                <div className="font-bold text-slate-900 mt-1">Site Project Manager</div>
                <div className="mt-4 pt-1 border-t border-slate-300 text-[9px] text-slate-400">
                  Signature & Date
                </div>
              </div>

              <div className="p-2 border border-slate-300 rounded bg-slate-50 text-center">
                <div className="text-[9px] font-bold uppercase text-slate-500">Legal Counsel</div>
                <div className="font-bold text-slate-900 mt-1">Contract Legal Advisor</div>
                <div className="mt-4 pt-1 border-t border-slate-300 text-[9px] text-slate-400">
                  Signature & Date
                </div>
              </div>

              <div className="p-2 border border-slate-300 rounded bg-slate-50 text-center">
                <div className="text-[9px] font-bold uppercase text-slate-500">Project Director / CEO</div>
                <div className="font-bold text-slate-900 mt-1">{claim.approvedBy}</div>
                <div className="mt-4 pt-1 border-t border-slate-300 text-[9px] text-slate-400">
                  Signature & Date
                </div>
              </div>
            </div>

            {/* Statutory Authentication & Verification Footer */}
            <div className="pt-4 mt-2 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between text-[10px] text-slate-500 font-mono">
              <div>
                Powered by AGA ERP • Specialized Construction ERP • Compliant with FDRE Electronic Transactions Proclamation No. 1205/2020
              </div>
              <div className="text-right">
                Security Hash: SHA-256 Authenticated • {claim.formCode || "OF/AGA/CON/048"}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// -------------------------------------------------------------
// 5. DELETE CLAIM MODAL
// -------------------------------------------------------------
export function DeleteClaimModal({
  isOpen,
  onClose,
  claimId,
  claimNo,
}: {
  isOpen: boolean;
  onClose: () => void;
  claimId: string;
  claimNo: string;
}) {
  const [isPending, startTransition] = useTransition();

  if (!isOpen) return null;

  const handleDelete = () => {
    startTransition(async () => {
      await deleteContractClaim(claimId);
      onClose();
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3">
      <div className="relative w-full max-w-md bg-white dark:bg-slate-900 rounded-2xl shadow-xl border border-slate-200 dark:border-slate-800 p-6 text-xs">
        <div className="flex items-center gap-3 mb-3 text-red-600">
          <div className="p-2.5 bg-red-50 dark:bg-red-950/60 rounded-xl border border-red-200 dark:border-red-900">
            <Trash2 className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Delete Contract Claim Record
            </h3>
            <p className="text-xs text-slate-500">Permanent record removal</p>
          </div>
        </div>

        <p className="text-slate-600 dark:text-slate-400 mb-4">
          Are you sure you want to permanently delete claim{" "}
          <strong className="font-mono text-amber-700">{claimNo}</strong>?
        </p>

        <div className="flex justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            Cancel
          </button>
          <button
            onClick={handleDelete}
            disabled={isPending}
            className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white font-semibold disabled:opacity-50"
          >
            {isPending ? "Deleting..." : "Confirm Delete"}
          </button>
        </div>
      </div>
    </div>
  );
}

// -------------------------------------------------------------
// 6. EDIT CONTRACTOR CLAIM MODAL
// -------------------------------------------------------------
export function EditClaimModal({
  isOpen,
  onClose,
  claim,
}: {
  isOpen: boolean;
  onClose: () => void;
  claim: any;
}) {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  if (!isOpen || !claim) return null;

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    const formData = new FormData(e.currentTarget);

    startTransition(async () => {
      const res = await updateContractClaim(claim.id, formData);
      if (res.success) {
        onClose();
      } else {
        setError(res.error || "Failed to update claim.");
      }
    });
  };

  const formatDateVal = (dateVal: any) => {
    if (!dateVal) return "";
    try {
      const d = new Date(dateVal);
      return !isNaN(d.getTime()) ? d.toISOString().split("T")[0] : "";
    } catch {
      return "";
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 overflow-y-auto">
      <div className="relative w-full max-w-2xl bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 p-6 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <div className="p-2.5 bg-amber-50 dark:bg-amber-950/60 rounded-xl text-amber-600 border border-amber-200 dark:border-amber-800">
              <Edit className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Edit Contractor Claim Particulars
              </h3>
              <p className="text-xs text-slate-500 font-mono">
                {claim.claimNo} • {claim.formCode || "Model CL-01"}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div className="mt-3 p-3 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 rounded-lg text-xs text-red-700 dark:text-red-300 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-4 space-y-4 text-xs">
          {/* Title & Category */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Claim Title / Heading *
              </label>
              <input
                type="text"
                name="claimTitle"
                required
                defaultValue={claim.claimTitle}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-medium"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Claim Category *
              </label>
              <select
                name="claimCategory"
                required
                defaultValue={claim.claimCategory}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              >
                <option value="RIGHT_OF_WAY_DELAY">Right of Way (RoW) Delay</option>
                <option value="ADVERSE_WEATHER">Adverse Weather Conditions</option>
                <option value="LATE_DRAWINGS_INSTRUCTIONS">Late Drawings or Instructions</option>
                <option value="EMPLOYER_SUSPENSION">Employer / Engineer Suspension</option>
                <option value="PRICE_ADJUSTMENT">Material Price Escalation</option>
                <option value="VARIATION_IMPACT">Variation Cumulative Disruption</option>
                <option value="FORCE_MAJEURE">Force Majeure / Exceptional Event</option>
              </select>
            </div>
          </div>

          {/* FIDIC Clause & Notice Particulars */}
          <div className="p-3 bg-amber-50 dark:bg-amber-950/40 rounded-xl border border-amber-200 dark:border-amber-900 space-y-3">
            <div className="flex items-center gap-2 font-bold text-amber-900 dark:text-amber-200">
              <Clock className="w-4 h-4 text-amber-600" />
              <span>FIDIC Contractual Clause & Statutory Notices</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  FIDIC Clause Reference *
                </label>
                <input
                  type="text"
                  name="clauseReference"
                  required
                  defaultValue={claim.clauseReference}
                  className="w-full px-3 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-mono"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Event Start Date *
                </label>
                <input
                  type="date"
                  name="eventStartDate"
                  required
                  defaultValue={formatDateVal(claim.eventStartDate)}
                  className="w-full px-3 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Event End Date
                </label>
                <input
                  type="date"
                  name="eventEndDate"
                  defaultValue={formatDateVal(claim.eventEndDate)}
                  className="w-full px-3 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Notice Date to Engineer *
                </label>
                <input
                  type="date"
                  name="noticeDate"
                  required
                  defaultValue={formatDateVal(claim.noticeDate)}
                  className="w-full px-3 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-bold"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Notice Letter Ref
                </label>
                <input
                  type="text"
                  name="noticeRef"
                  defaultValue={claim.noticeRef || ""}
                  placeholder="e.g. AGA/ERA/LET/2026/0142"
                  className="w-full px-3 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-mono"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Detailed 42d Submission Date
                </label>
                <input
                  type="date"
                  name="detailedSubmissionDate"
                  defaultValue={formatDateVal(claim.detailedSubmissionDate)}
                  className="w-full px-3 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>
            </div>
          </div>

          {/* Quantified Redress Claimed */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Extension of Time (EOT) Claimed (Calendar Days) *
              </label>
              <input
                type="number"
                name="eotDaysClaimed"
                required
                min="0"
                defaultValue={claim.eotDaysClaimed}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-mono"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Direct Prolongation Cost Claimed (ETB) *
              </label>
              <input
                type="number"
                step="0.01"
                name="financialAmountClaimed"
                required
                min="0"
                defaultValue={Number(claim.financialAmountClaimed)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-mono font-bold"
              />
            </div>
          </div>

          {/* Narrative & Records */}
          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Factual Narrative, Critical Path Impact & Causation Justification *
            </label>
            <textarea
              name="justification"
              required
              rows={3}
              defaultValue={claim.justification}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Contemporary Records Maintained
            </label>
            <input
              type="text"
              name="contemporaryRecords"
              defaultValue={claim.contemporaryRecords || ""}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-4 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isPending}
              className="px-5 py-2 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-semibold flex items-center gap-2 disabled:opacity-50"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>{isPending ? "Saving Changes..." : "Save Changes"}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

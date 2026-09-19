"use client";

import { useState, useTransition } from "react";
import {
  initiateProjectClosure,
  issueSubstantialCompletion,
  addSnagItem,
  updateSnagItemStatus,
  deleteSnagItem,
  releaseRetentionHalf,
  updateDemobilizationStatus,
  issueFinalAcceptance,
} from "./actions";
import {
  ShieldCheck,
  AlertTriangle,
  FileCheck,
  Wrench,
  Clock,
  CheckCircle2,
  DollarSign,
  X,
  Trash2,
  RotateCcw,
  Truck,
  Building,
  HardHat,
} from "lucide-react";

interface ClosureModalsProps {
  projectId: string;
  closureId?: string;
  projectBudget?: number;
  existingClosure?: {
    retentionTotalAmount: number;
    dlpDurationMonths: number;
    engineerSignOff?: string | null;
    clientSignOff?: string | null;
    contractorSignOff?: string | null;
    snagRemarks?: string | null;
    takingOverCertNo?: string | null;
    substantialDate?: string | null;
    asBuiltDrawingUrl?: string | null;
    demobilizationStatus?: string;
    retentionFirstHalf: boolean;
    retentionSecondHalf: boolean;
    clientAcceptance: boolean;
    closureStatus: string;
  } | null;
}

export function InitiateClosureModal({
  projectId,
  projectBudget = 0,
  existingClosure,
}: ClosureModalsProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const defaultRetention = existingClosure?.retentionTotalAmount
    ? existingClosure.retentionTotalAmount
    : Math.round(projectBudget * 0.05);

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    const formData = new FormData(e.currentTarget);
    formData.set("projectId", projectId);

    startTransition(async () => {
      const res = await initiateProjectClosure(formData);
      if (res.success) {
        setIsOpen(false);
      } else {
        setError(res.message || "Failed to save closure configuration.");
      }
    });
  };

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="inline-flex items-center px-4 py-2 text-sm font-medium rounded-lg text-white bg-blue-600 hover:bg-blue-700 shadow-sm transition-colors"
      >
        <Building className="w-4 h-4 mr-2" />
        {existingClosure ? "Reconfigure Handover & Retention" : "Initiate Handover Workflow"}
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="relative bg-white dark:bg-slate-900 rounded-xl max-w-xl w-full p-6 shadow-2xl border border-gray-200 dark:border-slate-800 animate-in fade-in zoom-in duration-150">
            <div className="flex items-center justify-between pb-4 border-b border-gray-100 dark:border-slate-800">
              <div className="flex items-center space-x-2">
                <div className="p-2 bg-blue-50 dark:bg-blue-900/30 rounded-lg text-blue-600 dark:text-blue-400">
                  <FileCheck className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-gray-900 dark:text-white">
                    Project Handover & Retention Setup
                  </h3>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    FIDIC Red Book Clause 10 & 14.9 / PPPA Directive Parameters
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
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                    Total Retention Ceiling (ETB)
                  </label>
                  <div className="relative">
                    <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-xs font-bold text-gray-400">
                      ETB
                    </span>
                    <input
                      type="number"
                      name="retentionTotalAmount"
                      step="0.01"
                      defaultValue={defaultRetention}
                      required
                      className="w-full pl-12 pr-3 py-2 text-sm border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-1">
                    Standard: 5% of Total Contract Value (ETB {projectBudget.toLocaleString()})
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                    Defects Liability Period (DLP)
                  </label>
                  <div className="relative">
                    <input
                      type="number"
                      name="dlpDurationMonths"
                      defaultValue={existingClosure?.dlpDurationMonths || 12}
                      min="1"
                      max="36"
                      required
                      className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                    />
                    <span className="absolute inset-y-0 right-0 pr-3 flex items-center text-xs text-gray-400 pointer-events-none">
                      Months
                    </span>
                  </div>
                  <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-1">
                    FIDIC / ERA Standard: 12 Months (365 Days)
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                    Supervising Engineer / Consultant
                  </label>
                  <input
                    type="text"
                    name="engineerSignOff"
                    placeholder="e.g., Eng. Dawit Haile (Lead Consultant)"
                    defaultValue={existingClosure?.engineerSignOff || ""}
                    className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                    Employer / Client Representative
                  </label>
                  <input
                    type="text"
                    name="clientSignOff"
                    placeholder="e.g., Ato Solomon Bekele (Project Director)"
                    defaultValue={existingClosure?.clientSignOff || ""}
                    className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                  TNT Project Manager / Contractor Rep
                </label>
                <input
                  type="text"
                  name="contractorSignOff"
                  placeholder="e.g., Eng. Kasahun T. (Project Manager)"
                  defaultValue={existingClosure?.contractorSignOff || ""}
                  className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                  Handover Scope & Contract Notes
                </label>
                <textarea
                  name="snagRemarks"
                  rows={2}
                  placeholder="Additional contractual notes regarding partial handovers, sectional completion, or access rights..."
                  defaultValue={existingClosure?.snagRemarks || ""}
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
                  className="inline-flex items-center px-4 py-2 text-sm font-medium rounded-lg text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50"
                >
                  {isPending ? "Saving..." : "Save Closure Setup"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

export function IssueSubstantialCompletionModal({
  projectId,
  existingClosure,
}: ClosureModalsProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const defaultCertNo =
    existingClosure?.takingOverCertNo ||
    `TOC-${new Date().getFullYear()}-001`;

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    const formData = new FormData(e.currentTarget);
    formData.set("projectId", projectId);

    startTransition(async () => {
      const res = await issueSubstantialCompletion(formData);
      if (res.success) {
        setIsOpen(false);
      } else {
        setError(res.message || "Failed to issue substantial completion.");
      }
    });
  };

  const firstRetentionAmount = (existingClosure?.retentionTotalAmount || 0) * 0.5;

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="inline-flex items-center px-4 py-2 text-sm font-medium rounded-lg text-white bg-emerald-600 hover:bg-emerald-700 shadow-sm transition-colors"
      >
        <ShieldCheck className="w-4 h-4 mr-2" />
        {existingClosure?.takingOverCertNo ? "Update Taking-Over Cert (TOC)" : "Issue Taking-Over Certificate (TOC)"}
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="relative bg-white dark:bg-slate-900 rounded-xl max-w-lg w-full p-6 shadow-2xl border border-gray-200 dark:border-slate-800 animate-in fade-in zoom-in duration-150">
            <div className="flex items-center justify-between pb-4 border-b border-gray-100 dark:border-slate-800">
              <div className="flex items-center space-x-2">
                <div className="p-2 bg-emerald-50 dark:bg-emerald-900/30 rounded-lg text-emerald-600 dark:text-emerald-400">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-gray-900 dark:text-white">
                    Taking-Over Certificate (FIDIC Clause 10.1)
                  </h3>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    Substantial Completion & Tranche 1 Retention Release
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
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                    Taking-Over Cert No. (TOC)
                  </label>
                  <input
                    type="text"
                    name="takingOverCertNo"
                    defaultValue={defaultCertNo}
                    required
                    className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-emerald-500 font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                    Substantial Completion Date
                  </label>
                  <input
                    type="date"
                    name="substantialDate"
                    defaultValue={
                      existingClosure?.substantialDate
                        ? new Date(existingClosure.substantialDate).toISOString().split("T")[0]
                        : new Date().toISOString().split("T")[0]
                    }
                    required
                    className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                  As-Built Drawings Archive URL / Drawing Ref
                </label>
                <input
                  type="text"
                  name="asBuiltDrawingUrl"
                  placeholder="e.g. DOC-VAULT/AS-BUILT-AAWASH-BRG-REV4.dwg"
                  defaultValue={existingClosure?.asBuiltDrawingUrl || ""}
                  className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-emerald-500"
                />
                <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-1">
                  Required under PPA Directive Art. 165 for official client facility takeover.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                    Consultant Sign-off
                  </label>
                  <input
                    type="text"
                    name="engineerSignOff"
                    placeholder="Consultant Engineer"
                    defaultValue={existingClosure?.engineerSignOff || ""}
                    className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                    Employer Sign-off
                  </label>
                  <input
                    type="text"
                    name="clientSignOff"
                    placeholder="Client Representative"
                    defaultValue={existingClosure?.clientSignOff || ""}
                    className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>

              <div className="p-3 bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800 rounded-lg">
                <label className="flex items-start space-x-3 cursor-pointer">
                  <input
                    type="checkbox"
                    name="releaseFirstRetention"
                    defaultChecked={true}
                    className="mt-1 h-4 w-4 rounded border-gray-300 text-emerald-600 focus:ring-emerald-500"
                  />
                  <div>
                    <span className="text-sm font-semibold text-gray-900 dark:text-white">
                      Disburse First 50% Retention Money (Tranche 1)
                    </span>
                    <p className="text-xs text-gray-600 dark:text-gray-400 mt-0.5">
                      Amount:{" "}
                      <span className="font-bold text-emerald-700 dark:text-emerald-400">
                        ETB {firstRetentionAmount.toLocaleString()}
                      </span>{" "}
                      (FIDIC Red Book Clause 14.9 - 50% released within 14 days of Taking-Over Certificate).
                    </p>
                  </div>
                </label>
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
                  className="inline-flex items-center px-4 py-2 text-sm font-medium rounded-lg text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50"
                >
                  {isPending ? "Certifying..." : "Endorse Taking-Over Certificate"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

export function AddSnagModal({
  closureId,
  projectId,
}: {
  closureId: string;
  projectId: string;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    const formData = new FormData(e.currentTarget);
    formData.set("closureId", closureId);
    formData.set("projectId", projectId);

    startTransition(async () => {
      const res = await addSnagItem(formData);
      if (res.success) {
        setIsOpen(false);
      } else {
        setError(res.message || "Failed to add snag item.");
      }
    });
  };

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="inline-flex items-center px-3 py-1.5 text-xs font-semibold rounded-lg text-white bg-amber-600 hover:bg-amber-700 shadow-sm transition-colors"
      >
        <Wrench className="w-3.5 h-3.5 mr-1.5" />
        + Log Snag / Punch Item
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="relative bg-white dark:bg-slate-900 rounded-xl max-w-lg w-full p-6 shadow-2xl border border-gray-200 dark:border-slate-800 animate-in fade-in zoom-in duration-150">
            <div className="flex items-center justify-between pb-4 border-b border-gray-100 dark:border-slate-800">
              <div className="flex items-center space-x-2">
                <div className="p-2 bg-amber-50 dark:bg-amber-900/30 rounded-lg text-amber-600 dark:text-amber-400">
                  <Wrench className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-gray-900 dark:text-white">
                    Log Punch List Defect / Snag
                  </h3>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    Defects Liability Period (DLP) Rectification Register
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
                  Defect Description
                </label>
                <textarea
                  name="description"
                  required
                  rows={2}
                  placeholder="Describe the defect, required remedial action, or finish correction..."
                  className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-amber-500"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                    Specific Location / Station
                  </label>
                  <input
                    type="text"
                    name="location"
                    required
                    placeholder="e.g. Pier 2 Cap, Chainage 14+300"
                    className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-amber-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                    Trade / Discipline
                  </label>
                  <select
                    name="tradeCategory"
                    className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-amber-500"
                  >
                    <option value="CIVIL">Civil & Earthworks</option>
                    <option value="STRUCTURAL">Structural & Concrete</option>
                    <option value="MEP">MEP & Electrical/Plumbing</option>
                    <option value="FINISHING">Architectural Finishing</option>
                    <option value="ROADWORKS">Roadworks & Asphalt</option>
                    <option value="DRAINAGE">Drainage & Culverts</option>
                    <option value="EXTERNAL">External & Landscaping</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                    Priority / Severity
                  </label>
                  <select
                    name="priority"
                    defaultValue="MEDIUM"
                    className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-amber-500 font-semibold"
                  >
                    <option value="LOW">Low - Cosmetic touch-up</option>
                    <option value="MEDIUM">Medium - Functional adjustment</option>
                    <option value="HIGH">High - Significant defect</option>
                    <option value="CRITICAL">Critical - Safety/Structural breach</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                    Target Due Date
                  </label>
                  <input
                    type="date"
                    name="dueDate"
                    defaultValue={new Date(Date.now() + 14 * 24 * 3600 * 1000).toISOString().split("T")[0]}
                    className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-amber-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                    Responsible Party / Subcontractor
                  </label>
                  <input
                    type="text"
                    name="responsibleParty"
                    placeholder="e.g. Alsam Steel, TNT Site Crew 1"
                    className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-amber-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                    Engineer Notes / Specs
                  </label>
                  <input
                    type="text"
                    name="engineerNotes"
                    placeholder="Reference spec code or standard"
                    className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-amber-500"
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
                  className="inline-flex items-center px-4 py-2 text-sm font-medium rounded-lg text-white bg-amber-600 hover:bg-amber-700 disabled:opacity-50"
                >
                  {isPending ? "Logging..." : "Record Snag Item"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

export function SnagStatusActions({
  snagId,
  currentStatus,
  projectId,
}: {
  snagId: string;
  currentStatus: string;
  projectId: string;
}) {
  const [isPending, startTransition] = useTransition();

  const handleUpdate = (nextStatus: "OPEN" | "IN_PROGRESS" | "RECTIFIED" | "VERIFIED") => {
    startTransition(async () => {
      await updateSnagItemStatus(snagId, nextStatus, projectId);
    });
  };

  const handleDelete = () => {
    if (confirm("Are you sure you want to remove this snag item?")) {
      startTransition(async () => {
        await deleteSnagItem(snagId, projectId);
      });
    }
  };

  return (
    <div className="flex items-center gap-1.5">
      {currentStatus === "OPEN" && (
        <>
          <button
            onClick={() => handleUpdate("IN_PROGRESS")}
            disabled={isPending}
            className="px-2 py-1 text-xs font-semibold rounded text-amber-700 bg-amber-50 hover:bg-amber-100 dark:bg-amber-900/30 dark:text-amber-300"
            title="Start Rectification"
          >
            Start Work
          </button>
          <button
            onClick={() => handleUpdate("RECTIFIED")}
            disabled={isPending}
            className="px-2 py-1 text-xs font-semibold rounded text-blue-700 bg-blue-50 hover:bg-blue-100 dark:bg-blue-900/30 dark:text-blue-300"
            title="Mark as Rectified by Contractor"
          >
            Rectified
          </button>
        </>
      )}

      {currentStatus === "IN_PROGRESS" && (
        <button
          onClick={() => handleUpdate("RECTIFIED")}
          disabled={isPending}
          className="px-2 py-1 text-xs font-semibold rounded text-blue-700 bg-blue-50 hover:bg-blue-100 dark:bg-blue-900/30 dark:text-blue-300"
          title="Mark as Rectified by Contractor"
        >
          Mark Rectified
        </button>
      )}

      {currentStatus === "RECTIFIED" && (
        <>
          <button
            onClick={() => handleUpdate("VERIFIED")}
            disabled={isPending}
            className="px-2.5 py-1 text-xs font-bold rounded text-white bg-emerald-600 hover:bg-emerald-700 dark:bg-emerald-600 shadow-xs flex items-center gap-1"
            title="Engineer Signs Off & Verifies Defect is Cleared"
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            Verify & Clear
          </button>
          <button
            onClick={() => handleUpdate("OPEN")}
            disabled={isPending}
            className="p-1 text-xs text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-900/20 rounded"
            title="Defect persists - Re-open"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </>
      )}

      {currentStatus === "VERIFIED" && (
        <button
          onClick={() => handleUpdate("OPEN")}
          disabled={isPending}
          className="px-2 py-0.5 text-[11px] text-gray-500 hover:text-rose-600 dark:text-gray-400"
          title="Re-open if recurrent defect"
        >
          Re-open
        </button>
      )}

      <button
        onClick={handleDelete}
        disabled={isPending}
        className="p-1 text-gray-400 hover:text-red-500 dark:hover:text-red-400 rounded transition-colors"
        title="Delete Snag Item"
      >
        <Trash2 className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}

export function ReleaseRetentionButton({
  closureId,
  half,
  projectId,
  amount,
  disabled = false,
}: {
  closureId: string;
  half: 1 | 2;
  projectId: string;
  amount: number;
  disabled?: boolean;
}) {
  const [isPending, startTransition] = useTransition();

  const handleRelease = () => {
    const clause = half === 1 ? "FIDIC Clause 14.9 Tranche 1 (Taking-Over)" : "FIDIC Clause 14.9 Tranche 2 (Final Acceptance)";
    if (confirm(`Authorize release of 50% Retention Guarantee (ETB ${amount.toLocaleString()}) under ${clause}?`)) {
      startTransition(async () => {
        const res = await releaseRetentionHalf(closureId, half, projectId);
        if (!res.success) {
          alert(res.message);
        }
      });
    }
  };

  return (
    <button
      onClick={handleRelease}
      disabled={disabled || isPending}
      className={`inline-flex items-center px-3 py-1.5 text-xs font-semibold rounded-lg shadow-xs transition-colors ${
        disabled
          ? "bg-gray-100 text-gray-400 dark:bg-slate-800 dark:text-gray-600 cursor-not-allowed"
          : "bg-emerald-600 text-white hover:bg-emerald-700"
      }`}
    >
      <DollarSign className="w-3.5 h-3.5 mr-1" />
      {isPending ? "Releasing..." : `Release Tranche ${half} (ETB ${amount.toLocaleString()})`}
    </button>
  );
}

export function FinalAcceptanceModal({
  closureId,
  projectId,
  existingClosure,
  unresolvedSnagCount = 0,
}: {
  closureId: string;
  projectId: string;
  existingClosure?: ClosureModalsProps["existingClosure"];
  unresolvedSnagCount?: number;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    const formData = new FormData(e.currentTarget);
    formData.set("closureId", closureId);
    formData.set("projectId", projectId);

    startTransition(async () => {
      const res = await issueFinalAcceptance(formData);
      if (res.success) {
        setIsOpen(false);
      } else {
        setError(res.message || "Failed to issue final acceptance.");
      }
    });
  };

  const secondRetentionAmount = (existingClosure?.retentionTotalAmount || 0) * 0.5;

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="inline-flex items-center px-4 py-2 text-sm font-medium rounded-lg text-white bg-purple-600 hover:bg-purple-700 shadow-sm transition-colors"
      >
        <FileCheck className="w-4 h-4 mr-2" />
        {existingClosure?.clientAcceptance ? "Contract Closed (Acceptance Certified)" : "Issue Final Acceptance Certificate (DLC)"}
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="relative bg-white dark:bg-slate-900 rounded-xl max-w-lg w-full p-6 shadow-2xl border border-gray-200 dark:border-slate-800 animate-in fade-in zoom-in duration-150">
            <div className="flex items-center justify-between pb-4 border-b border-gray-100 dark:border-slate-800">
              <div className="flex items-center space-x-2">
                <div className="p-2 bg-purple-50 dark:bg-purple-900/30 rounded-lg text-purple-600 dark:text-purple-400">
                  <FileCheck className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-gray-900 dark:text-white">
                    Defects Liability Certificate (DLC)
                  </h3>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    FIDIC Clause 11.9 / Final Contract Closure & Retention Release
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

            {unresolvedSnagCount > 0 && (
              <div className="mt-4 p-3 bg-amber-50 dark:bg-amber-900/30 border border-amber-200 dark:border-amber-800 rounded-lg text-sm text-amber-800 dark:text-amber-200 flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold">Notice: {unresolvedSnagCount} Snag Item(s) Pending</p>
                  <p className="text-xs mt-0.5">
                    FIDIC Red Book Clause 11.9 requires all defects to be rectified before the Engineer issues the Defects Liability Certificate.
                  </p>
                </div>
              </div>
            )}

            {error && (
              <div className="mt-4 p-3 bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-800 rounded-lg text-sm text-red-700 dark:text-red-300 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                  Final Acceptance / Handover Date
                </label>
                <input
                  type="date"
                  name="finalAcceptanceDate"
                  defaultValue={new Date().toISOString().split("T")[0]}
                  required
                  className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-purple-500"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                    Client Formal Sign-off
                  </label>
                  <input
                    type="text"
                    name="clientSignOff"
                    placeholder="Authorized Client Signatory"
                    defaultValue={existingClosure?.clientSignOff || ""}
                    required
                    className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-purple-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                    Supervising Engineer Sign-off
                  </label>
                  <input
                    type="text"
                    name="engineerSignOff"
                    placeholder="Consultant Lead Engineer"
                    defaultValue={existingClosure?.engineerSignOff || ""}
                    required
                    className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-purple-500"
                  />
                </div>
              </div>

              <div className="p-3 bg-purple-50 dark:bg-purple-900/20 border border-purple-200 dark:border-purple-800 rounded-lg">
                <label className="flex items-start space-x-3 cursor-pointer">
                  <input
                    type="checkbox"
                    name="releaseSecondRetention"
                    defaultChecked={true}
                    className="mt-1 h-4 w-4 rounded border-gray-300 text-purple-600 focus:ring-purple-500"
                  />
                  <div>
                    <span className="text-sm font-semibold text-gray-900 dark:text-white">
                      Release Remaining 50% Retention Guarantee (Tranche 2)
                    </span>
                    <p className="text-xs text-gray-600 dark:text-gray-400 mt-0.5">
                      Amount:{" "}
                      <span className="font-bold text-purple-700 dark:text-purple-400">
                        ETB {secondRetentionAmount.toLocaleString()}
                      </span>{" "}
                      (FIDIC Red Book Clause 14.9 - remaining 50% released following expiration of Defects Liability Period).
                    </p>
                  </div>
                </label>
              </div>

              <div className="p-3 bg-gray-50 dark:bg-slate-800/50 rounded-lg text-xs text-gray-600 dark:text-gray-400 space-y-1">
                <p className="font-semibold text-gray-700 dark:text-gray-300">Statutory Effect of Final Acceptance:</p>
                <p>1. Project status will be marked as officially <span className="font-bold text-green-600">COMPLETED</span>.</p>
                <p>2. Performance Security / Guarantee Bank CPO returned to TNT Construction & Trading.</p>
                <p>3. Site Demobilization status finalized to <span className="font-bold">COMPLETED</span>.</p>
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
                  className="inline-flex items-center px-4 py-2 text-sm font-medium rounded-lg text-white bg-purple-600 hover:bg-purple-700 disabled:opacity-50"
                >
                  {isPending ? "Finalizing..." : "Certify Final Acceptance & Close Contract"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

export function DemobilizationModal({
  closureId,
  projectId,
  currentStatus = "PENDING",
  asBuiltUrl,
}: {
  closureId: string;
  projectId: string;
  currentStatus?: string;
  asBuiltUrl?: string | null;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    const formData = new FormData(e.currentTarget);
    formData.set("closureId", closureId);
    formData.set("projectId", projectId);

    startTransition(async () => {
      const res = await updateDemobilizationStatus(formData);
      if (res.success) {
        setIsOpen(false);
      } else {
        setError(res.message || "Failed to update demobilization.");
      }
    });
  };

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="inline-flex items-center px-3 py-1.5 text-xs font-semibold rounded-lg text-gray-700 dark:text-gray-200 bg-gray-100 dark:bg-slate-800 hover:bg-gray-200 dark:hover:bg-slate-700 transition-colors"
      >
        <Truck className="w-3.5 h-3.5 mr-1.5 text-gray-500 dark:text-gray-400" />
        Site Demobilization: <span className="ml-1 font-bold">{currentStatus}</span>
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="relative bg-white dark:bg-slate-900 rounded-xl max-w-md w-full p-6 shadow-2xl border border-gray-200 dark:border-slate-800 animate-in fade-in zoom-in duration-150">
            <div className="flex items-center justify-between pb-4 border-b border-gray-100 dark:border-slate-800">
              <div className="flex items-center space-x-2">
                <div className="p-2 bg-blue-50 dark:bg-blue-900/30 rounded-lg text-blue-600 dark:text-blue-400">
                  <Truck className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-gray-900 dark:text-white">
                    Site Demobilization & Handover
                  </h3>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    Plant Clearance & As-Built Archive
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
                  Demobilization Stage
                </label>
                <select
                  name="demobilizationStatus"
                  defaultValue={currentStatus}
                  className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 font-medium"
                >
                  <option value="PENDING">PENDING - Site active, heavy plant on site</option>
                  <option value="IN_PROGRESS">IN_PROGRESS - Plant returning to depot, site cleanup underway</option>
                  <option value="COMPLETED">COMPLETED - Complete site clearance, utilities disconnected</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                  As-Built Drawings Reference / Vault Link
                </label>
                <input
                  type="text"
                  name="asBuiltDrawingUrl"
                  defaultValue={asBuiltUrl || ""}
                  placeholder="e.g. DOC-VAULT/AS-BUILT-REV3.dwg"
                  className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                  Site Clearance Handover Date
                </label>
                <input
                  type="date"
                  name="handoverDate"
                  defaultValue={new Date().toISOString().split("T")[0]}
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
                  className="inline-flex items-center px-4 py-2 text-sm font-medium rounded-lg text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50"
                >
                  {isPending ? "Updating..." : "Update Demobilization"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

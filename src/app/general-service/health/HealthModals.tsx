"use client";

import { useState, useTransition } from "react";
import {
  HeartPulse,
  Plus,
  X,
  Loader2,
  Calendar,
  DollarSign,
  UserCheck,
  Stethoscope,
  Building,
  CheckCircle2,
  AlertTriangle,
  FileText,
  ShieldCheck,
  Eye,
  Trash2,
  Printer,
  AlertCircle,
} from "lucide-react";
import {
  lodgeMedicalClaim,
  adjudicateMedicalClaim,
  registerHealthFacility,
  deleteMedicalClaim,
  deleteHealthFacility,
} from "./actions";
import { IsoDocumentHeader } from "@/components/common/IsoDocumentHeader";
import { IsoDocumentFooter } from "@/components/common/IsoDocumentFooter";

interface EmployeeOption {
  id: string;
  name: string;
  code: string;
  department: string;
}

interface FacilityOption {
  id: string;
  name: string;
  type: string;
}

export function LodgeClaimModal({
  employees,
  facilities,
}: {
  employees: EmployeeOption[];
  facilities: FacilityOption[];
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const formData = new FormData(form);

    startTransition(async () => {
      const res = await lodgeMedicalClaim(formData);
      if (res.success) {
        setIsOpen(false);
      } else {
        alert(res.message || "Failed to lodge claim.");
      }
    });
  };

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="inline-flex items-center gap-2 px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-xl shadow-xs font-semibold text-xs tracking-wide transition-all"
      >
        <Plus className="w-4 h-4" />
        Lodge Medical / Accident Claim
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs text-left">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-gray-200 dark:border-slate-800 max-w-lg w-full p-6 relative animate-in fade-in zoom-in-95 duration-150 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center pb-4 border-b border-gray-100 dark:border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-red-50 dark:bg-red-950/60 text-red-600">
                  <HeartPulse className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-gray-900 dark:text-white">
                    Occupational Health & Medical Claim (GS-SH)
                  </h3>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    Labour Proclamation No. 1156/2019 Injury & Medical Subsidy Filing
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4 mt-4 text-xs">
              {/* Employee & Facility */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Affected Employee *
                  </label>
                  <select
                    name="employeeId"
                    required
                    className="w-full rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white"
                  >
                    <option value="">-- Select Staff Member --</option>
                    {employees.map((e) => (
                      <option key={e.id} value={e.id}>
                        {e.name} ({e.code}) • {e.department}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Treating Healthcare Facility *
                  </label>
                  <select
                    name="facilityId"
                    required
                    className="w-full rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white"
                  >
                    <option value="">-- Select Medical Center --</option>
                    {facilities.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.name} ({f.type})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Claim Classification & Amount */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Incident / Claim Classification *
                  </label>
                  <select
                    name="claimType"
                    required
                    className="w-full rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white font-medium"
                  >
                    <option value="WORKPLACE_ACCIDENT">WORKPLACE ACCIDENT (Site Injury / OSHA)</option>
                    <option value="REIMBURSEMENT">MEDICAL REIMBURSEMENT (General / Co-Pay)</option>
                    <option value="REFERRAL">SPECIALIST REFERRAL (Hospitalization)</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Total Amount Claimed (ETB) *
                  </label>
                  <input
                    type="number"
                    name="amountClaimed"
                    required
                    min="1"
                    step="0.01"
                    placeholder="e.g. 4500.00"
                    className="w-full rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white font-mono"
                  />
                </div>
              </div>

              {/* Incident Date */}
              <div>
                <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                  Date of Incident / Treatment *
                </label>
                <input
                  type="date"
                  name="incidentDate"
                  required
                  defaultValue={new Date().toISOString().slice(0, 10)}
                  className="w-full rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white"
                />
              </div>

              {/* Narrative / Clinical Summary */}
              <div>
                <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                  Incident Narrative & Medical Scope *
                </label>
                <textarea
                  name="description"
                  required
                  rows={3}
                  placeholder="Detail incident location, machinery involved, nature of injury (e.g. fracture, chemical splash, puncture), and treatments administered..."
                  className="w-full rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white focus:ring-2 focus:ring-red-500"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-gray-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="px-4 py-2 font-medium rounded-xl border border-gray-300 dark:border-slate-700 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="px-5 py-2 font-medium rounded-xl bg-red-600 hover:bg-red-700 text-white flex items-center gap-1.5 disabled:opacity-50"
                >
                  {isPending && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  Submit Claim
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

export function AdjudicateClaimModal({
  claimId,
  claimNumber,
  employeeName,
  claimedAmount,
  currentStatus,
}: {
  claimId: string;
  claimNumber: string;
  employeeName: string;
  claimedAmount: number;
  currentStatus: string;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const formData = new FormData(form);

    startTransition(async () => {
      const res = await adjudicateMedicalClaim(formData);
      if (res.success) {
        setIsOpen(false);
      } else {
        alert(res.message || "Failed to adjudicate claim.");
      }
    });
  };

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline"
      >
        <FileText className="w-3.5 h-3.5" />
        Adjudicate
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs text-left">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-gray-200 dark:border-slate-800 max-w-md w-full p-6 relative animate-in fade-in zoom-in-95 duration-150">
            <div className="flex justify-between items-center pb-3 border-b border-gray-100 dark:border-slate-800">
              <div>
                <h3 className="text-base font-bold text-gray-900 dark:text-white flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-blue-600" />
                  Medical Claim Adjudication
                </h3>
                <p className="text-xs text-gray-500 dark:text-gray-400 font-mono">
                  {claimNumber} • {employeeName}
                </p>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4 mt-4 text-xs">
              <input type="hidden" name="claimId" value={claimId} />

              <div className="bg-gray-50 dark:bg-slate-950 p-3 rounded-xl border border-gray-100 dark:border-slate-800 flex justify-between items-center">
                <span className="text-gray-500 dark:text-gray-400">Claimed Amount:</span>
                <span className="font-mono font-bold text-sm text-gray-900 dark:text-white">
                  {claimedAmount.toLocaleString()} ETB
                </span>
              </div>

              <div>
                <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                  Adjudication Decision *
                </label>
                <select
                  name="status"
                  defaultValue={currentStatus}
                  className="w-full rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white font-medium"
                >
                  <option value="APPROVED">APPROVED (Authorized for Payout)</option>
                  <option value="UNDER_REVIEW">UNDER REVIEW (Pending Medical Board / Invoices)</option>
                  <option value="REJECTED">REJECTED (Non-Qualifying / Unsubstantiated)</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                  Settlement Amount Approved (ETB)
                </label>
                <input
                  type="number"
                  name="amountApproved"
                  step="0.01"
                  min="0"
                  defaultValue={claimedAmount}
                  placeholder="e.g. 4500.00"
                  className="w-full rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white font-mono"
                />
              </div>

              <div>
                <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                  Medical Officer / Adjudicator Notes
                </label>
                <input
                  type="text"
                  name="notes"
                  placeholder="e.g. Approved per Labour Proclamation Schedule; 100% workplace injury coverage"
                  className="w-full rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-gray-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="px-4 py-2 font-medium rounded-xl border border-gray-300 dark:border-slate-700 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="px-5 py-2 font-medium rounded-xl bg-blue-600 hover:bg-blue-700 text-white flex items-center gap-1.5 disabled:opacity-50"
                >
                  {isPending && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  Confirm Adjudication
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

export function AddFacilityModal() {
  const [isOpen, setIsOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const formData = new FormData(form);

    startTransition(async () => {
      const res = await registerHealthFacility(formData);
      if (res.success) {
        setIsOpen(false);
      } else {
        alert(res.message || "Failed to register facility.");
      }
    });
  };

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-xl border border-gray-300 dark:border-slate-700 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-slate-800 transition-colors"
      >
        <Plus className="w-3.5 h-3.5 text-blue-600" />
        Add Facility
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs text-left">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-gray-200 dark:border-slate-800 max-w-md w-full p-6 relative animate-in fade-in zoom-in-95 duration-150">
            <div className="flex justify-between items-center pb-3 border-b border-gray-100 dark:border-slate-800">
              <h3 className="text-base font-bold text-gray-900 dark:text-white flex items-center gap-2">
                <Stethoscope className="w-4 h-4 text-blue-600" />
                Register Approved Health Facility
              </h3>
              <button
                onClick={() => setIsOpen(false)}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4 mt-4 text-xs">
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Facility Code *
                  </label>
                  <input
                    type="text"
                    name="facilityCode"
                    required
                    placeholder="e.g. HOSP-006"
                    className="w-full rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white uppercase font-mono"
                  />
                </div>

                <div className="col-span-2">
                  <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Facility Type *
                  </label>
                  <select
                    name="type"
                    required
                    className="w-full rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white font-medium"
                  >
                    <option value="HOSPITAL">Specialized / General Hospital</option>
                    <option value="CLINIC">Site Occupational Health Clinic</option>
                    <option value="INSURER">Workers' Comp Insurance Provider</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                  Facility Name *
                </label>
                <input
                  type="text"
                  name="name"
                  required
                  placeholder="e.g. Balcha Hospital Medical Center"
                  className="w-full rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                  Location / Address *
                </label>
                <input
                  type="text"
                  name="location"
                  required
                  placeholder="e.g. Churchill Road, Addis Ababa"
                  className="w-full rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                  Emergency Phone / Contact
                </label>
                <input
                  type="text"
                  name="contactNumber"
                  placeholder="e.g. +251 11 551 2233"
                  className="w-full rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white font-mono"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-gray-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="px-4 py-2 font-medium rounded-xl border border-gray-300 dark:border-slate-700 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="px-5 py-2 font-medium rounded-xl bg-blue-600 hover:bg-blue-700 text-white flex items-center gap-1.5 disabled:opacity-50"
                >
                  {isPending && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  Register Facility
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

export function ViewMedicalClaimModal({
  claim,
}: {
  claim: {
    id: string;
    claimNumber: string;
    employeeName: string;
    employeeCode: string;
    department: string | null;
    facilityName: string;
    facilityType: string;
    claimType: string;
    description: string;
    amountClaimed: number;
    amountApproved: number | null;
    incidentDate: string;
    filingDate: string;
    status: string;
  };
}) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="p-1.5 text-gray-500 hover:text-blue-600 dark:hover:text-blue-400 rounded-lg hover:bg-gray-100 dark:hover:bg-slate-800 transition"
        title="View Medical Claim"
      >
        <Eye className="w-3.5 h-3.5" />
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-2xl max-w-2xl w-full p-6 text-gray-900 dark:text-white max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center pb-3 border-b border-gray-100 dark:border-slate-800 mb-4 print:hidden">
              <span className="font-mono text-xs font-bold text-emerald-600 dark:text-emerald-400">
                OF/AGA/HLT/001 • MEDICAL CLAIM DOSSIER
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
              documentNo="OF/AGA/HLT/001"
              titleEnglish="EMPLOYEE OCCUPATIONAL HEALTH & MEDICAL CLAIM"
              titleAmharic="የሠራተኛ የሕክምና እና የጤና ኢንሹራንስ ወጪ መጠየቂያ ቅጽ"
              department="Human Resources & General Services Dept."
              issueNo="01"
              pageNo="Page 1 of 1"
            />

            <div className="mt-5 space-y-4 text-xs">
              <div className="p-4 rounded-xl bg-gray-50 dark:bg-slate-800/50 border border-gray-200 dark:border-slate-700 space-y-3">
                <div className="flex justify-between items-start">
                  <div>
                    <span className="font-mono text-xs font-bold text-blue-600 dark:text-blue-400">
                      {claim.claimNumber}
                    </span>
                    <h4 className="text-base font-bold text-gray-900 dark:text-white mt-0.5">
                      {claim.employeeName} ({claim.employeeCode})
                    </h4>
                    <span className="text-gray-500 text-[11px]">
                      Department: {claim.department || "Field Operations"}
                    </span>
                  </div>
                  <span
                    className={`px-2.5 py-0.5 rounded-full font-bold text-[10px] ${
                      claim.status === "APPROVED"
                        ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300"
                        : claim.status === "REJECTED"
                        ? "bg-rose-100 text-rose-800 dark:bg-rose-950/80 dark:text-rose-300"
                        : "bg-amber-100 text-amber-800 dark:bg-amber-950/80 dark:text-amber-300"
                    }`}
                  >
                    {claim.status}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3 pt-2 border-t border-gray-200 dark:border-slate-700">
                  <div>
                    <span className="text-gray-500 block text-[11px]">Healthcare Provider:</span>
                    <span className="font-semibold text-gray-800 dark:text-gray-200">
                      {claim.facilityName} ({claim.facilityType})
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-500 block text-[11px]">Claim Classification:</span>
                    <span className="font-semibold text-gray-800 dark:text-gray-200">
                      {claim.claimType.replace(/_/g, " ")}
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-500 block text-[11px]">Incident / Treatment Date:</span>
                    <span className="font-semibold text-gray-800 dark:text-gray-200">
                      {new Date(claim.incidentDate).toLocaleDateString()}
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-500 block text-[11px]">Filing Date:</span>
                    <span className="font-semibold text-gray-800 dark:text-gray-200">
                      {new Date(claim.filingDate).toLocaleDateString()}
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-500 block text-[11px]">Claimed Amount:</span>
                    <span className="font-mono font-bold text-sm text-gray-900 dark:text-white">
                      {Number(claim.amountClaimed).toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-500 block text-[11px]">Approved Amount:</span>
                    <span className="font-mono font-bold text-sm text-emerald-600 dark:text-emerald-400">
                      {claim.amountApproved !== null
                        ? `${Number(claim.amountApproved).toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB`
                        : "Pending Adjudication"}
                    </span>
                  </div>
                </div>

                <div>
                  <span className="text-gray-500 block text-[11px] mb-1">Medical Description / Treatment Notes:</span>
                  <p className="p-3 bg-white dark:bg-slate-900 rounded-lg border border-gray-200 dark:border-slate-800 text-gray-700 dark:text-gray-300 leading-relaxed">
                    {claim.description}
                  </p>
                </div>
              </div>

              <div className="p-3 bg-blue-50 dark:bg-blue-950/30 rounded-xl border border-blue-200 dark:border-blue-800 text-blue-800 dark:text-blue-300 text-[11px]">
                <strong>Statutory Compliance:</strong> In accordance with Ethiopian Labour Proclamation No. 1156/2019, workplace accident medical expenses are 100% employer-covered through designated healthcare providers.
              </div>
            </div>

            <div className="mt-6">
              <IsoDocumentFooter formRef="OF/AGA/HLT/001" />
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export function DeleteClaimButton({
  claimId,
  claimNumber,
}: {
  claimId: string;
  claimNumber: string;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  const handleDelete = () => {
    startTransition(async () => {
      await deleteMedicalClaim(claimId);
      setIsOpen(false);
    });
  };

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="p-1.5 text-gray-400 hover:text-red-600 dark:hover:text-red-400 rounded-lg hover:bg-gray-100 dark:hover:bg-slate-800 transition"
        title="Delete Medical Claim"
      >
        <Trash2 className="w-3.5 h-3.5" />
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-2xl max-w-sm w-full p-6 text-gray-900 dark:text-white">
            <div className="flex items-center gap-3 mb-4 text-red-600 dark:text-red-400">
              <AlertCircle className="w-6 h-6" />
              <h3 className="text-base font-bold text-gray-900 dark:text-white">Delete Medical Claim</h3>
            </div>
            <p className="text-xs text-gray-500 dark:text-gray-400 mb-6">
              Are you sure you want to remove medical claim <strong>{claimNumber}</strong>? This action cannot be undone.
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
                {isPending ? "Deleting..." : "Delete Claim"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export function DeleteFacilityButton({
  facilityId,
  name,
}: {
  facilityId: string;
  name: string;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const handleDelete = () => {
    setError(null);
    startTransition(async () => {
      const res = await deleteHealthFacility(facilityId);
      if (res.success) {
        setIsOpen(false);
      } else {
        setError(res.message || "Failed to delete facility");
      }
    });
  };

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="p-1.5 text-gray-400 hover:text-red-600 dark:hover:text-red-400 rounded-lg hover:bg-gray-100 dark:hover:bg-slate-800 transition"
        title="Remove Healthcare Facility"
      >
        <Trash2 className="w-3.5 h-3.5" />
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-2xl max-w-sm w-full p-6 text-gray-900 dark:text-white">
            <div className="flex items-center gap-3 mb-4 text-red-600 dark:text-red-400">
              <AlertCircle className="w-6 h-6" />
              <h3 className="text-base font-bold text-gray-900 dark:text-white">Remove Facility</h3>
            </div>
            {error && (
              <div className="mb-4 p-3 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-400 rounded-xl text-xs">
                {error}
              </div>
            )}
            <p className="text-xs text-gray-500 dark:text-gray-400 mb-6">
              Are you sure you want to remove <strong>{name}</strong> from accredited health providers?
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
                {isPending ? "Removing..." : "Remove"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

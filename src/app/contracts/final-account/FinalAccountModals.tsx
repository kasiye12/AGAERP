"use client";

import React, { useState, useMemo } from "react";
import {
  X,
  Plus,
  AlertTriangle,
  Building2,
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
  CheckSquare,
  Lock,
} from "lucide-react";
import { CompanyLogo } from "@/components/common/CompanyLogo";
import { formatDeterministicDate } from "@/lib/dateUtils";
import {
  createSubcontractorFinalAccount,
  deleteFinalAccount,
  updateFinalAccountStatus,
} from "./actions";

export interface SubcontractorOption {
  id: string;
  name: string;
  trade: string;
  agreementNo: string | null;
  contractSum: number | null;
  advancePayment: number;
  recoveredAdvance: number;
  retentionRate: number;
  cumulativeRetention: number;
  projectId: string;
  project?: {
    id: string;
    code: string;
    name: string;
  };
}

export interface ProjectOption {
  id: string;
  name: string;
  code: string;
}

// -------------------------------------------------------------
// 1. NEW FINAL ACCOUNT & FPC INTAKE MODAL
// -------------------------------------------------------------
export function NewFinalAccountModal({
  isOpen,
  onClose,
  subcontractors,
  projects,
}: {
  isOpen: boolean;
  onClose: () => void;
  subcontractors: SubcontractorOption[];
  projects: ProjectOption[];
}) {
  const [selectedSubId, setSelectedSubId] = useState<string>(
    subcontractors[0]?.id || ""
  );
  const [title, setTitle] = useState("");
  const [scopeSummary, setScopeSummary] = useState("");
  
  // Numerical fields
  const [originalContractSum, setOriginalContractSum] = useState<number | "">(0);
  const [approvedVariationsSum, setApprovedVariationsSum] = useState<number | "">(0);
  const [claimsDayworksSum, setClaimsDayworksSum] = useState<number | "">(0);

  const [previousIpcGrossPaid, setPreviousIpcGrossPaid] = useState<number | "">(0);
  const [advancePaid, setAdvancePaid] = useState<number | "">(0);
  const [advanceRecovered, setAdvanceRecovered] = useState<number | "">(0);

  const [retentionWithheldTotal, setRetentionWithheldTotal] = useState<number | "">(0);
  const [retentionReleasedFinal, setRetentionReleasedFinal] = useState<number | "">(0);

  const [contraChargesTotal, setContraChargesTotal] = useState<number | "">(0);
  const [liquidatedDamagesTotal, setLiquidatedDamagesTotal] = useState<number | "">(0);
  const [otherAdjustments, setOtherAdjustments] = useState<number | "">(0);

  const [takingOverDate, setTakingOverDate] = useState("");
  const [defectLiabilityEndDate, setDefectLiabilityEndDate] = useState("");
  const [dischargeDeedRef, setDischargeDeedRef] = useState("DCD/TNT/2026/0101");
  const [status, setStatus] = useState("APPROVED");

  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const selectedSub = useMemo(() => {
    return subcontractors.find((s) => s.id === selectedSubId) || subcontractors[0];
  }, [subcontractors, selectedSubId]);

  // Auto-fill defaults when subcontractor changes
  React.useEffect(() => {
    if (selectedSub) {
      const base = Number(selectedSub.contractSum || 0);
      setOriginalContractSum(base);
      setAdvancePaid(Number(selectedSub.advancePayment || 0));
      setAdvanceRecovered(Number(selectedSub.recoveredAdvance || 0));
      const ret = Number(selectedSub.cumulativeRetention || base * 0.05);
      setRetentionWithheldTotal(ret);
      setRetentionReleasedFinal(ret); // 100% release default
      setPreviousIpcGrossPaid(Math.round(base * 0.95));
      setTitle(`Final Account & Final Payment Certificate - ${selectedSub.trade} Works`);
      setScopeSummary(`Full and final valuation for ${selectedSub.name} covering all completed ${selectedSub.trade} works and end of defect liability period.`);
    }
  }, [selectedSub]);

  // Numerical sanitization & real-time computations
  const origSumNum = typeof originalContractSum === "number" ? originalContractSum : 0;
  const voSumNum = typeof approvedVariationsSum === "number" ? approvedVariationsSum : 0;
  const claimsNum = typeof claimsDayworksSum === "number" ? claimsDayworksSum : 0;
  const finalContractVal = Math.round((origSumNum + voSumNum + claimsNum) * 100) / 100;

  const prevIpcNum = typeof previousIpcGrossPaid === "number" ? previousIpcGrossPaid : 0;
  const grossFinalWorkDelta = Math.round((finalContractVal - prevIpcNum) * 100) / 100;

  const advPaidNum = typeof advancePaid === "number" ? advancePaid : 0;
  const advRecNum = typeof advanceRecovered === "number" ? advanceRecovered : 0;
  const advUnrecovered = Math.max(0, advPaidNum - advRecNum);

  const retReleasedNum = typeof retentionReleasedFinal === "number" ? retentionReleasedFinal : 0;
  const contraNum = typeof contraChargesTotal === "number" ? contraChargesTotal : 0;
  const ldNum = typeof liquidatedDamagesTotal === "number" ? liquidatedDamagesTotal : 0;
  const otherAdjNum = typeof otherAdjustments === "number" ? otherAdjustments : 0;

  let vatFinal = 0;
  let whtFinal = 0;
  if (grossFinalWorkDelta > 0) {
    vatFinal = Math.round(grossFinalWorkDelta * 0.15 * 100) / 100;
    whtFinal = Math.round(grossFinalWorkDelta * 0.02 * 100) / 100;
  }

  const netFinalBalance = Math.round(
    (grossFinalWorkDelta + retReleasedNum - advUnrecovered - contraNum - ldNum + otherAdjNum + vatFinal - whtFinal) * 100
  ) / 100;

  if (!isOpen) return null;

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setErrorMessage("");

    const formData = new FormData();
    formData.append("subContractorId", selectedSubId);
    formData.append("projectId", selectedSub?.projectId || (projects[0]?.id ?? ""));
    formData.append("title", title);
    formData.append("scopeSummary", scopeSummary);
    formData.append("originalContractSum", String(origSumNum));
    formData.append("approvedVariationsSum", String(voSumNum));
    formData.append("claimsDayworksSum", String(claimsNum));
    formData.append("previousIpcGrossPaid", String(prevIpcNum));
    formData.append("advancePaid", String(advPaidNum));
    formData.append("advanceRecovered", String(advRecNum));
    formData.append("retentionWithheldTotal", String(typeof retentionWithheldTotal === "number" ? retentionWithheldTotal : 0));
    formData.append("retentionReleasedFinal", String(retReleasedNum));
    formData.append("contraChargesTotal", String(contraNum));
    formData.append("liquidatedDamagesTotal", String(ldNum));
    formData.append("otherAdjustments", String(otherAdjNum));
    if (takingOverDate) formData.append("takingOverDate", takingOverDate);
    if (defectLiabilityEndDate) formData.append("defectLiabilityEndDate", defectLiabilityEndDate);
    if (dischargeDeedRef) formData.append("dischargeDeedRef", dischargeDeedRef);
    formData.append("status", status);

    const res = await createSubcontractorFinalAccount(formData);
    setLoading(false);

    if (!res.success) {
      setErrorMessage(res.message);
    } else {
      onClose();
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs overflow-y-auto">
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl max-w-4xl w-full border border-slate-200 dark:border-slate-800 my-8 overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-slate-200 dark:border-slate-800 bg-linear-to-r from-emerald-800 via-teal-800 to-slate-900 text-white">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-white/10 backdrop-blur-xs rounded-xl border border-white/20">
              <Award className="w-6 h-6 text-emerald-300" />
            </div>
            <div>
              <h2 className="text-xl font-bold tracking-tight">
                New Subcontractor Final Account & FPC
              </h2>
              <p className="text-xs text-emerald-100 font-medium mt-0.5">
                Form OF-061 • FIDIC Subcontract 2011 Clause 14.11 / 14.13 • Final Settlement & Discharge
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-white/80 hover:text-white rounded-lg hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {errorMessage && (
            <div className="p-4 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 rounded-xl text-red-700 dark:text-red-400 text-sm flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* Subcontractor Partner & Title */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1.5">
                Subcontractor Partner *
              </label>
              <select
                value={selectedSubId}
                onChange={(e) => setSelectedSubId(e.target.value)}
                required
                className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
              >
                {subcontractors.map((sub) => (
                  <option key={sub.id} value={sub.id}>
                    {sub.name} ({sub.trade}) — {sub.project?.name || "Site"}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1.5">
                Settlement Statement Title *
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1.5">
              Scope & Final Account Executive Summary *
            </label>
            <textarea
              rows={2}
              required
              value={scopeSummary}
              onChange={(e) => setScopeSummary(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
            />
          </div>

          {/* Section 1: Final Contract Valuation */}
          <div className="p-4 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-800 space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-slate-200 flex items-center justify-between">
              <span className="flex items-center gap-2">
                <Layers className="w-4 h-4 text-emerald-600" /> 1. Final Contract Value Revisions (FIDIC Cl. 13 & 14)
              </span>
              <span className="text-emerald-700 dark:text-emerald-400 font-extrabold text-sm">
                Final Value: ETB {finalContractVal.toLocaleString()}
              </span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Original Subcontract Sum (ETB)
                </label>
                <input
                  type="number"
                  step="0.01"
                  required
                  value={originalContractSum}
                  onChange={(e) => setOriginalContractSum(e.target.value === "" ? "" : parseFloat(e.target.value))}
                  className="w-full px-3 py-2 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-sm font-semibold"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Approved Variations (Form OF-059)
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={approvedVariationsSum}
                  onChange={(e) => setApprovedVariationsSum(e.target.value === "" ? "" : parseFloat(e.target.value))}
                  placeholder="0.00"
                  className="w-full px-3 py-2 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-sm font-semibold"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Claims / Dayworks / Escalations
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={claimsDayworksSum}
                  onChange={(e) => setClaimsDayworksSum(e.target.value === "" ? "" : parseFloat(e.target.value))}
                  placeholder="0.00"
                  className="w-full px-3 py-2 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-sm font-semibold"
                />
              </div>
            </div>
          </div>

          {/* Section 2: Previous Payments & Deductions Recapitulation */}
          <div className="p-4 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-800 space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-slate-200 flex items-center gap-2">
              <Scale className="w-4 h-4 text-blue-600" /> 2. Payments & Deductions Recapitulation
            </h3>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Previous IPCs Certified (Gross)
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={previousIpcGrossPaid}
                  onChange={(e) => setPreviousIpcGrossPaid(e.target.value === "" ? "" : parseFloat(e.target.value))}
                  className="w-full px-3 py-2 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-sm font-semibold"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Retention Final Release (ETB)
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={retentionReleasedFinal}
                  onChange={(e) => setRetentionReleasedFinal(e.target.value === "" ? "" : parseFloat(e.target.value))}
                  className="w-full px-3 py-2 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-sm font-semibold text-purple-700"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Contra-Charges Debit (OF-056)
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={contraChargesTotal}
                  onChange={(e) => setContraChargesTotal(e.target.value === "" ? "" : parseFloat(e.target.value))}
                  className="w-full px-3 py-2 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Liquidated Damages (OF-058)
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={liquidatedDamagesTotal}
                  onChange={(e) => setLiquidatedDamagesTotal(e.target.value === "" ? "" : parseFloat(e.target.value))}
                  className="w-full px-3 py-2 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-sm"
                />
              </div>
            </div>

            {/* Advance payment reconciliation row */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-2 border-t border-slate-200 dark:border-slate-700">
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Advance Paid Total
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={advancePaid}
                  onChange={(e) => setAdvancePaid(e.target.value === "" ? "" : parseFloat(e.target.value))}
                  className="w-full px-3 py-1.5 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Advance Recovered in IPCs
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={advanceRecovered}
                  onChange={(e) => setAdvanceRecovered(e.target.value === "" ? "" : parseFloat(e.target.value))}
                  className="w-full px-3 py-1.5 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Unrecovered Advance Balance
                </label>
                <div className="px-3 py-1.5 bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-900 rounded-lg text-xs font-bold text-amber-800 dark:text-amber-300">
                  ETB {advUnrecovered.toLocaleString()}
                </div>
              </div>
            </div>
          </div>

          {/* Section 3: DLP Handover & Discharge Deed Details */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Taking-Over Certificate Date
              </label>
              <input
                type="date"
                value={takingOverDate}
                onChange={(e) => setTakingOverDate(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Defect Liability Period End Date
              </label>
              <input
                type="date"
                value={defectLiabilityEndDate}
                onChange={(e) => setDefectLiabilityEndDate(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Discharge Deed Ref (FIDIC Cl. 14.12)
              </label>
              <input
                type="text"
                value={dischargeDeedRef}
                onChange={(e) => setDischargeDeedRef(e.target.value)}
                placeholder="e.g. DCD/TNT/2026/0101"
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-sm font-mono"
              />
            </div>
          </div>

          {/* Live Final Settlement Computation Banner */}
          <div className="p-4 bg-emerald-50/80 dark:bg-emerald-950/30 rounded-xl border border-emerald-200 dark:border-emerald-900/60 space-y-2">
            <div className="flex items-center justify-between text-xs font-bold text-emerald-950 dark:text-emerald-200 uppercase tracking-wider pb-1 border-b border-emerald-200/60">
              <span>Final Settlement Arithmetic & Statutory Tax Summary</span>
              <span className="text-[11px] text-emerald-600 font-normal">FIDIC Cl. 14.11 / Ethiopian FPPA</span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-y-1 text-xs">
              <div>
                <span className="text-slate-500">Gross Work Balance:</span>
                <p className="font-semibold text-slate-900 dark:text-white">ETB {grossFinalWorkDelta.toLocaleString()}</p>
              </div>

              <div>
                <span className="text-slate-500">+ Retention Released:</span>
                <p className="font-semibold text-purple-700 dark:text-purple-400">ETB {retReleasedNum.toLocaleString()}</p>
              </div>

              <div>
                <span className="text-slate-500">+ VAT (15%):</span>
                <p className="font-semibold text-blue-700 dark:text-blue-400">ETB {vatFinal.toLocaleString()}</p>
              </div>

              <div>
                <span className="text-slate-500">- Withholding Tax (2%):</span>
                <p className="font-semibold text-red-700 dark:text-red-400">ETB {whtFinal.toLocaleString()}</p>
              </div>
            </div>

            <div className="pt-2 border-t border-emerald-200 dark:border-emerald-900/80 flex items-center justify-between">
              <div>
                <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                  Net Final Amount Due & Payable to Subcontractor:
                </span>
                <p className="text-[11px] text-slate-500">Inclusive of VAT & all settled claims</p>
              </div>
              <span className="text-lg font-extrabold text-emerald-700 dark:text-emerald-400">
                ETB {netFinalBalance.toLocaleString(undefined, { minimumFractionDigits: 2 })}
              </span>
            </div>
          </div>

          {/* Status selection */}
          <div className="flex items-center justify-between pt-2">
            <div className="flex items-center gap-2">
              <label className="text-xs font-medium text-slate-700 dark:text-slate-300">Initial Status:</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="px-2.5 py-1 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-semibold"
              >
                <option value="APPROVED">APPROVED (Commit Model PV-01 to Accounts Payable)</option>
                <option value="TECHNICAL_AUDIT">TECHNICAL_AUDIT (Internal Commercial Review)</option>
                <option value="DISCHARGE_PENDING">DISCHARGE_PENDING (Awaiting Subcontractor Signature)</option>
              </select>
            </div>
          </div>

          {/* Footer Actions */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="px-4 py-2.5 text-sm font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-xl text-sm shadow-md hover:shadow-lg transition-all flex items-center gap-2"
            >
              {loading ? (
                <span>Certifying Final Account...</span>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Issue Final Account & FPC (OF-061)</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// -------------------------------------------------------------
// 2. OFFICIAL PRINTABLE FORM OF-061 MODAL
// -------------------------------------------------------------
export function OfficialFinalAccountPrintModal({
  isOpen,
  onClose,
  fpc,
}: {
  isOpen: boolean;
  onClose: () => void;
  fpc: any | null;
}) {
  if (!isOpen || !fpc) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/70 backdrop-blur-xs overflow-y-auto print:p-0 print:bg-white print:static">
      <div className="bg-white text-black rounded-2xl shadow-2xl max-w-4xl w-full border border-gray-300 my-4 sm:my-8 overflow-hidden print:shadow-none print:border-none print:m-0 print:max-w-none print:rounded-none">
        {/* Action Bar (Hidden when printing) */}
        <div className="flex items-center justify-between p-4 bg-slate-900 text-white print:hidden">
          <div className="flex items-center gap-2">
            <Award className="w-5 h-5 text-emerald-400" />
            <span className="font-bold text-sm">
              Form OF-061 • {fpc.fpcNumber}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => window.print()}
              className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 shadow"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print Form OF-061</span>
            </button>
            <button
              onClick={onClose}
              className="p-1.5 text-gray-300 hover:text-white rounded-lg hover:bg-white/10"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Printable Sheet */}
        <div className="p-8 sm:p-12 space-y-6 text-black bg-white print:p-4">
          {/* Top ISO Header Box: 3 Columns with solid border */}
          <div className="border-2 border-black flex">
            {/* Col 1: Dynamic Logo */}
            <div className="w-40 sm:w-48 border-r-2 border-black p-3 flex flex-col items-center justify-center text-center shrink-0">
              <CompanyLogo size={64} />
              <span className="text-[10px] text-gray-700 font-bold uppercase tracking-wider mt-1">
                TNT Construction
              </span>
            </div>

            {/* Col 2: Central Title */}
            <div className="flex-1 p-3 flex flex-col items-center justify-center text-center">
              <div className="text-blue-800 font-bold text-sm sm:text-base">
                ቲኤንቲ ኮንስትራክሽንና ንግድ ሥራዎች
              </div>
              <div className="text-black font-extrabold text-base sm:text-lg uppercase tracking-wide mt-0.5">
                TNT CONSTRUCTION & TRADING
              </div>
              <div className="text-xs font-bold text-gray-800 mt-1 uppercase underline tracking-wider">
                Subcontractor Final Account Statement & Final Payment Certificate (FPC)
              </div>
              <div className="text-[11px] text-gray-600 font-medium">
                የንዑስ ተቋራጭ የመጨረሻ ሂሳብ ማጠቃለያ እና የክፍያ ሰርተፊኬት
              </div>
            </div>

            {/* Col 3: Metadata Box */}
            <div className="w-44 sm:w-52 border-l-2 border-black p-2.5 flex flex-col justify-center text-[11px] space-y-1 shrink-0 font-medium bg-gray-50/50">
              <div><strong>Form No:</strong> FORM OF-061</div>
              <div><strong>Doc. Ref:</strong> OF/TNT/CON/061</div>
              <div><strong>FPC No:</strong> <span className="font-bold text-blue-700">{fpc.fpcNumber}</span></div>
              <div><strong>Issue No:</strong> 02 • 2026</div>
              <div><strong>Date:</strong> {formatDeterministicDate(fpc.settlementDate || new Date())}</div>
            </div>
          </div>

          {/* Subcontract Metadata Table */}
          <div className="border-2 border-black divide-y-2 divide-black text-xs">
            <div className="grid grid-cols-2 divide-x-2 divide-black">
              <div className="p-2.5">
                <span className="text-gray-600 block text-[10px] uppercase font-bold">Subcontractor Partner:</span>
                <span className="font-bold text-sm text-black">{fpc.subContractor?.name}</span>
                <span className="text-gray-600 block text-[11px] font-medium">Trade: {fpc.subContractor?.trade} • Agreement: {fpc.subContractor?.agreementNo || "SCA-2026-001"}</span>
              </div>
              <div className="p-2.5">
                <span className="text-gray-600 block text-[10px] uppercase font-bold">Project Site & Location:</span>
                <span className="font-bold text-sm text-black">{fpc.project?.name}</span>
                <span className="text-gray-600 block text-[11px] font-medium">Project Code: {fpc.project?.code || "TNT-PRJ"}</span>
              </div>
            </div>

            <div className="p-2.5">
              <span className="text-gray-600 block text-[10px] uppercase font-bold">Scope Description:</span>
              <span className="font-semibold text-black">{fpc.title}</span>
              <p className="text-gray-700 mt-0.5 text-[11px] leading-relaxed">{fpc.scopeSummary}</p>
            </div>
          </div>

          {/* Final Financial Valuation Recapitulation Table */}
          <div className="space-y-1">
            <div className="text-xs font-bold uppercase tracking-wider text-black flex items-center justify-between">
              <span>Section I: Final Contract Value & Gross Work Valuation</span>
              <span className="font-mono text-[11px] text-gray-600">All figures in Ethiopian Birr (ETB)</span>
            </div>
            <table className="w-full text-xs border-2 border-black divide-y divide-black">
              <thead className="bg-gray-100 font-bold uppercase text-[11px]">
                <tr className="divide-x divide-black">
                  <th className="p-2 text-left w-12">Item</th>
                  <th className="p-2 text-left">Valuation Description</th>
                  <th className="p-2 text-center w-28">Ref / Standard</th>
                  <th className="p-2 text-right w-36">Amount (ETB)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black font-medium">
                <tr className="divide-x divide-black">
                  <td className="p-2 text-center">1.1</td>
                  <td className="p-2">Original Subcontract Agreement Sum</td>
                  <td className="p-2 text-center font-mono">FIDIC Cl. 14.1</td>
                  <td className="p-2 text-right font-bold">{Number(fpc.originalContractSum).toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                </tr>
                <tr className="divide-x divide-black">
                  <td className="p-2 text-center">1.2</td>
                  <td className="p-2">Cumulative Approved Variation Orders (Additions / Omissions)</td>
                  <td className="p-2 text-center font-mono">FORM OF-059</td>
                  <td className="p-2 text-right">{Number(fpc.approvedVariationsSum).toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                </tr>
                <tr className="divide-x divide-black">
                  <td className="p-2 text-center">1.3</td>
                  <td className="p-2">Settled Claims, Dayworks & Material Price Escalations</td>
                  <td className="p-2 text-center font-mono">FIDIC Cl. 13.6</td>
                  <td className="p-2 text-right">{Number(fpc.claimsDayworksSum).toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                </tr>
                <tr className="divide-x divide-black bg-gray-50 font-bold">
                  <td className="p-2 text-center font-bold">A</td>
                  <td className="p-2 font-bold uppercase">Total Agreed Final Subcontract Value (1.1 + 1.2 + 1.3)</td>
                  <td className="p-2 text-center font-mono font-bold">FINAL VALUE</td>
                  <td className="p-2 text-right font-extrabold text-blue-800">{Number(fpc.finalContractValue).toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                </tr>
                <tr className="divide-x divide-black">
                  <td className="p-2 text-center">1.4</td>
                  <td className="p-2">Less: Previous Cumulative Gross Certified in Interim Payment Certificates (IPCs)</td>
                  <td className="p-2 text-center font-mono">FORM OF-060</td>
                  <td className="p-2 text-right font-semibold text-red-700">({Number(fpc.previousIpcGrossPaid).toLocaleString(undefined, { minimumFractionDigits: 2 })})</td>
                </tr>
                <tr className="divide-x divide-black bg-gray-100 font-bold">
                  <td className="p-2 text-center">B</td>
                  <td className="p-2 uppercase font-bold">Gross Final Value of Work Executed Remaining (A - 1.4)</td>
                  <td className="p-2 text-center font-mono">BALANCE</td>
                  <td className="p-2 text-right font-extrabold">{Math.max(0, Number(fpc.finalContractValue) - Number(fpc.previousIpcGrossPaid)).toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Section II: Retention Release & Financial Deductions */}
          <div className="space-y-1">
            <div className="text-xs font-bold uppercase tracking-wider text-black">
              Section II: Retention Release, Deductions Recapitulation & Statutory Taxes
            </div>
            <table className="w-full text-xs border-2 border-black divide-y divide-black">
              <tbody className="divide-y divide-black font-medium">
                <tr className="divide-x divide-black">
                  <td className="p-2 text-center w-12">2.1</td>
                  <td className="p-2">Release of Retention Guarantee Reserve (Final 100% / DLP Expiry)</td>
                  <td className="p-2 text-center w-28 font-mono">FIDIC Cl. 14.9</td>
                  <td className="p-2 text-right w-36 font-bold text-purple-800">+{Number(fpc.retentionReleasedFinal).toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                </tr>
                <tr className="divide-x divide-black">
                  <td className="p-2 text-center">2.2</td>
                  <td className="p-2">Less: Unrecovered Advance Payment Mobilization Balance</td>
                  <td className="p-2 text-center font-mono">FIDIC Cl. 14.2</td>
                  <td className="p-2 text-right text-amber-800">({Number(fpc.advanceUnrecovered).toLocaleString(undefined, { minimumFractionDigits: 2 })})</td>
                </tr>
                <tr className="divide-x divide-black">
                  <td className="p-2 text-center">2.3</td>
                  <td className="p-2">Less: Contra-Charges (Materials, Fuel & Machinery Backcharges)</td>
                  <td className="p-2 text-center font-mono">FORM OF-056</td>
                  <td className="p-2 text-right text-gray-800">({Number(fpc.contraChargesTotal).toLocaleString(undefined, { minimumFractionDigits: 2 })})</td>
                </tr>
                <tr className="divide-x divide-black">
                  <td className="p-2 text-center">2.4</td>
                  <td className="p-2">Less: Milestone Delay Liquidated Damages</td>
                  <td className="p-2 text-center font-mono">FORM OF-058</td>
                  <td className="p-2 text-right text-red-800">({Number(fpc.liquidatedDamagesTotal).toLocaleString(undefined, { minimumFractionDigits: 2 })})</td>
                </tr>
                <tr className="divide-x divide-black">
                  <td className="p-2 text-center">2.5</td>
                  <td className="p-2">Add: Value Added Tax (VAT 15% Proc. 285/2002)</td>
                  <td className="p-2 text-center font-mono">VAT 15%</td>
                  <td className="p-2 text-right font-semibold text-blue-800">+{Number(fpc.vatAmountFinal).toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                </tr>
                <tr className="divide-x divide-black">
                  <td className="p-2 text-center">2.6</td>
                  <td className="p-2">Less: Withholding Tax (2% Proc. 979/2016 Art. 92)</td>
                  <td className="p-2 text-center font-mono">WHT 2%</td>
                  <td className="p-2 text-right font-semibold text-red-800">({Number(fpc.whtAmountFinal).toLocaleString(undefined, { minimumFractionDigits: 2 })})</td>
                </tr>
                <tr className="divide-x divide-black bg-emerald-50 border-t-2 border-black font-extrabold text-sm">
                  <td className="p-2.5 text-center font-extrabold">C</td>
                  <td className="p-2.5 uppercase text-emerald-950 font-extrabold">
                    Net Final Certified Sum Payable to Subcontractor
                  </td>
                  <td className="p-2.5 text-center font-mono text-emerald-900 font-bold">FPC DUE</td>
                  <td className="p-2.5 text-right font-extrabold text-emerald-800 text-base">
                    ETB {Number(fpc.netFinalPayable).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Written Discharge & Settlement Deed Clause (FIDIC Cl. 14.12) */}
          <div className="border-2 border-black p-3.5 bg-gray-50/70 text-[11px] space-y-2">
            <div className="font-bold uppercase tracking-wider text-black flex items-center gap-1.5">
              <Lock className="w-3.5 h-3.5 text-emerald-700" />
              <span>Discharge & Full Settlement Deed (FIDIC Subcontract Clause 14.12 / FPPA Standard)</span>
            </div>
            <p className="text-gray-800 leading-relaxed text-justify">
              The Subcontractor hereby confirms and covenants that the above Final Payment Certificate represents the final, complete, and conclusive settlement of all claims, sums, compensations, and accounts whatsoever arising out of or in connection with the Subcontract Agreement. Upon receipt of the Net Final Certified Sum, the Subcontractor irrevocably discharges the Main Contractor (TNT Construction & Trading) from all further obligations and liabilities. The Subcontractor warrants that all defects notified have been completed, as-built records submitted, and site cleared in compliance with the Taking-Over Certificate.
            </p>
            <div className="flex items-center justify-between text-[10px] text-gray-600 font-mono pt-1 border-t border-gray-300">
              <span>Discharge Deed Ref: <strong>{fpc.dischargeDeedRef || "DCD/TNT/2026/0042"}</strong></span>
              <span>Taking-Over: {fpc.takingOverDate ? formatDeterministicDate(fpc.takingOverDate) : "Completed"} • DLP End: {fpc.defectLiabilityEndDate ? formatDeterministicDate(fpc.defectLiabilityEndDate) : "Expired"}</span>
            </div>
          </div>

          {/* 5-Party Sign-off Matrix with Institutional Seal */}
          <div className="pt-2">
            <div className="text-[11px] font-bold uppercase tracking-wider text-black mb-2 flex items-center justify-between">
              <span>Multi-Tier Commercial Certification & Sign-off Matrix</span>
              <span className="text-[10px] font-normal text-gray-500">Form OF-061 Execution Authority</span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 border-2 border-black divide-x-2 divide-black text-center text-xs">
              {/* 1. Subcontractor */}
              <div className="p-2 flex flex-col justify-between min-h-[110px]">
                <div className="font-bold text-[10px] uppercase text-gray-700">Subcontractor Acceptance</div>
                <div className="my-auto font-serif italic text-xs text-blue-900 font-bold">
                  {fpc.subcontractorRep || "Alsam Belayneh"}
                </div>
                <div className="text-[10px] border-t border-gray-400 pt-1 text-gray-600">
                  Authorized Signatory<br />Date: _______________
                </div>
              </div>

              {/* 2. Site QS */}
              <div className="p-2 flex flex-col justify-between min-h-[110px]">
                <div className="font-bold text-[10px] uppercase text-gray-700">Prepared By (Site QS)</div>
                <div className="my-auto font-serif italic text-xs text-slate-800">
                  {fpc.preparedBy || "Senior Site QS"}
                </div>
                <div className="text-[10px] border-t border-gray-400 pt-1 text-gray-600">
                  Site Quantity Surveyor<br />Date: _______________
                </div>
              </div>

              {/* 3. Resident PM */}
              <div className="p-2 flex flex-col justify-between min-h-[110px]">
                <div className="font-bold text-[10px] uppercase text-gray-700">Verified By (PM)</div>
                <div className="my-auto font-serif italic text-xs text-slate-800">
                  {fpc.verifiedBy || "Resident PM"}
                </div>
                <div className="text-[10px] border-t border-gray-400 pt-1 text-gray-600">
                  Project Manager<br />Date: _______________
                </div>
              </div>

              {/* 4. Commercial Director */}
              <div className="p-2 flex flex-col justify-between min-h-[110px]">
                <div className="font-bold text-[10px] uppercase text-gray-700">Certified By (Commercial)</div>
                <div className="my-auto font-serif italic text-xs text-slate-800">
                  {fpc.certifiedBy || "Commercial Director"}
                </div>
                <div className="text-[10px] border-t border-gray-400 pt-1 text-gray-600">
                  Contracts Director<br />Date: _______________
                </div>
              </div>

              {/* 5. General Manager + Seal */}
              <div className="p-2 flex flex-col justify-between min-h-[110px] relative">
                <div className="font-bold text-[10px] uppercase text-gray-700">Approved By (GM)</div>
                {/* Institutional FIDIC Circular Seal SVG */}
                <div className="absolute inset-0 flex items-center justify-center opacity-15 pointer-events-none">
                  <svg viewBox="0 0 100 100" className="w-20 h-20 text-emerald-800">
                    <circle cx="50" cy="50" r="46" fill="none" stroke="currentColor" strokeWidth="2.5" />
                    <circle cx="50" cy="50" r="38" fill="none" stroke="currentColor" strokeWidth="1" strokeDasharray="3,2" />
                    <text x="50" y="24" textAnchor="middle" fontSize="6.5" fontWeight="bold" fill="currentColor">
                      ★ TNT CONSTRUCTION ★
                    </text>
                    <text x="50" y="52" textAnchor="middle" fontSize="8" fontWeight="extrabold" fill="currentColor">
                      FIDIC CL. 14.13
                    </text>
                    <text x="50" y="62" textAnchor="middle" fontSize="6" fontWeight="bold" fill="currentColor">
                      FINAL ACCOUNT
                    </text>
                    <text x="50" y="80" textAnchor="middle" fontSize="6.5" fontWeight="bold" fill="currentColor">
                      ★ APPROVED ★
                    </text>
                  </svg>
                </div>
                <div className="my-auto font-serif italic text-xs text-emerald-900 font-bold z-10">
                  {fpc.approvedBy || "General Manager"}
                </div>
                <div className="text-[10px] border-t border-gray-400 pt-1 text-gray-600 z-10">
                  General Manager<br />Date: _______________
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// -------------------------------------------------------------
// 3. DELETE FINAL ACCOUNT MODAL
// -------------------------------------------------------------
export function DeleteFinalAccountModal({
  isOpen,
  onClose,
  fpc,
}: {
  isOpen: boolean;
  onClose: () => void;
  fpc: any | null;
}) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  if (!isOpen || !fpc) return null;

  async function handleDelete() {
    setLoading(true);
    setError("");
    const res = await deleteFinalAccount(fpc.id);
    setLoading(false);

    if (!res.success) {
      setError(res.message);
    } else {
      onClose();
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl max-w-md w-full border border-slate-200 dark:border-slate-800 p-6 space-y-4">
        <div className="flex items-center gap-3 text-red-600">
          <div className="p-3 bg-red-100 dark:bg-red-950/60 rounded-xl">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">Delete Final Account</h3>
            <p className="text-xs text-slate-500">{fpc.fpcNumber}</p>
          </div>
        </div>

        {error && (
          <p className="text-xs text-red-600 bg-red-50 dark:bg-red-950 p-2.5 rounded-lg border border-red-200 dark:border-red-900">
            {error}
          </p>
        )}

        <p className="text-sm text-slate-600 dark:text-slate-400">
          Are you sure you want to delete Final Account statement{" "}
          <strong className="text-slate-900 dark:text-white">{fpc.fpcNumber}</strong> for{" "}
          <strong className="text-slate-900 dark:text-white">{fpc.subContractor?.name}</strong>?
          If approved, this will also remove the linked AP Model PV-01 payment voucher.
        </p>

        <div className="flex items-center justify-end gap-3 pt-3">
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="px-4 py-2 text-sm font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleDelete}
            disabled={loading}
            className="px-5 py-2 bg-red-600 hover:bg-red-700 text-white text-sm font-semibold rounded-xl shadow transition-colors"
          >
            {loading ? "Deleting..." : "Confirm Delete"}
          </button>
        </div>
      </div>
    </div>
  );
}

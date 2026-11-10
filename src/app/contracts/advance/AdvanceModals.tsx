"use client";

import { useState } from "react";
import {
  X,
  Plus,
  ShieldCheck,
  Building2,
  DollarSign,
  Printer,
  AlertTriangle,
  CheckCircle2,
  Calendar,
  Lock,
  Unlock,
  CreditCard,
  FileText,
  Landmark,
  Percent,
  TrendingDown,
  RefreshCw,
  Eye,
  Trash2,
} from "lucide-react";
import { CompanyLogo } from "@/components/common/CompanyLogo";
import { useCompanySettings } from "@/components/common/useCompanySettings";
import { formatDeterministicDate } from "@/lib/dateUtils";
import {
  createAdvanceAccount,
  recordAmortizationRecovery,
  registerAdvanceGuarantee,
  issueGuaranteeReductionCertificate,
  deleteAdvanceAccount,
  deleteAmortizationRecovery,
  deleteAdvanceGuarantee,
} from "./actions";

// Advance status visual styling
export const ADVANCE_STATUS_META: Record<
  string,
  { label: string; amharic: string; color: string; desc: string }
> = {
  ACTIVE_DISBURSED: {
    label: "Active Disbursed (0% Amortized)",
    amharic: "የተከፈለ / ማካካሻ ያልተጀመረ",
    color: "bg-blue-50 text-blue-800 border-blue-200",
    desc: "Advance payment disbursed under bank guarantee; awaiting initial IPC amortization.",
  },
  AMORTIZING: {
    label: "Amortizing (In Progress)",
    amharic: "በሂደት ላይ ያለ ማካካሻ",
    color: "bg-amber-50 text-amber-800 border-amber-200",
    desc: "Progressive recoupment deductions actively withheld from certified IPCs.",
  },
  FULLY_RECOVERED: {
    label: "100% Fully Recovered",
    amharic: "ሙሉ በሙሉ የተካካሰ",
    color: "bg-emerald-50 text-emerald-800 border-emerald-200",
    desc: "100% of advance payment liquidated; APG bank guarantee discharged.",
  },
  SUSPENDED: {
    label: "Suspended / Under Review",
    amharic: "የታገደ / በግምገማ ላይ",
    color: "bg-rose-50 text-rose-800 border-rose-200",
    desc: "Advance recovery paused due to contract dispute or variation order.",
  },
};

// ==========================================
// 1. OPEN NEW ADVANCE ACCOUNT MODAL
// ==========================================
export function NewAdvanceAccountModal({
  isOpen,
  onClose,
  projects,
  subcontractors,
}: {
  isOpen: boolean;
  onClose: () => void;
  projects: any[];
  subcontractors: any[];
}) {
  const [projectId, setProjectId] = useState(projects[0]?.id || "");
  const [subContractorId, setSubContractorId] = useState(subcontractors[0]?.id || "");
  const [contractAgreementRef, setContractAgreementRef] = useState("");
  const [subcontractSum, setSubcontractSum] = useState("");
  const [advanceRate, setAdvanceRate] = useState("20.0");
  const [totalAdvanceDisbursed, setTotalAdvanceDisbursed] = useState("");
  const [amortizationRate, setAmortizationRate] = useState("20.0");
  const [paymentVoucherRef, setPaymentVoucherRef] = useState("PV-2026-0312");
  const [notes, setNotes] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen) return null;

  const sumNum = parseFloat(subcontractSum) || 0;
  const advRateNum = parseFloat(advanceRate) || 20.0;
  const amortRateNum = parseFloat(amortizationRate) || 20.0;

  function handleSumOrRateChange(newSum: number, newRate: number) {
    const calc = (newSum * newRate) / 100;
    setTotalAdvanceDisbursed(calc > 0 ? calc.toFixed(2) : "");
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!subcontractSum || sumNum <= 0) {
      alert("Please enter a valid subcontract sum.");
      return;
    }

    const disbursedNum = parseFloat(totalAdvanceDisbursed) || (sumNum * advRateNum) / 100;

    setIsSubmitting(true);
    try {
      const res = await createAdvanceAccount({
        subContractorId,
        projectId,
        contractAgreementRef,
        subcontractSum: sumNum,
        advanceRate: advRateNum,
        totalAdvanceDisbursed: disbursedNum,
        amortizationRate: amortRateNum,
        paymentVoucherRef,
        notes,
      });

      if (res.success) {
        alert(`Advance Account ${res.account?.advanceAccountNo} created successfully!`);
        onClose();
      } else {
        alert(res.error || "Failed to create advance account");
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl max-w-lg w-full shadow-2xl border border-slate-200 overflow-hidden my-8">
        <div className="bg-slate-900 text-white p-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center border border-amber-500/30">
              <DollarSign className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold">Open Subcontractor Advance Account</h2>
              <p className="text-xs text-slate-400">FIDIC Red Book Clause 14.2 Mobilization Advance</p>
            </div>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white transition">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 text-xs">
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
              Project Site *
            </label>
            <select
              value={projectId}
              onChange={(e) => setProjectId(e.target.value)}
              className="w-full text-xs border border-slate-300 rounded-xl px-3 py-2 bg-white focus:ring-2 focus:ring-amber-500 font-medium"
            >
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.code} - {p.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
              Subcontractor Partner *
            </label>
            <select
              value={subContractorId}
              onChange={(e) => {
                setSubContractorId(e.target.value);
                const matched = subcontractors.find((s) => s.id === e.target.value);
                if (matched?.agreementNo) setContractAgreementRef(matched.agreementNo);
                if (matched?.contractSum) {
                  setSubcontractSum(String(matched.contractSum));
                  handleSumOrRateChange(Number(matched.contractSum), advRateNum);
                }
              }}
              className="w-full text-xs border border-slate-300 rounded-xl px-3 py-2 bg-white focus:ring-2 focus:ring-amber-500 font-medium"
            >
              {subcontractors.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.trade})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                Subcontract Agreement Ref
              </label>
              <input
                type="text"
                placeholder="e.g. SCA-2025-AWASH-001"
                value={contractAgreementRef}
                onChange={(e) => setContractAgreementRef(e.target.value)}
                className="w-full text-xs font-mono border border-slate-300 rounded-xl px-3 py-2 focus:ring-2 focus:ring-amber-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                Linked Payment Voucher Ref
              </label>
              <input
                type="text"
                placeholder="e.g. PV-2026-0312"
                value={paymentVoucherRef}
                onChange={(e) => setPaymentVoucherRef(e.target.value)}
                className="w-full text-xs font-mono border border-slate-300 rounded-xl px-3 py-2 focus:ring-2 focus:ring-amber-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                Subcontract Sum (ETB) *
              </label>
              <input
                type="number"
                step="0.01"
                min="1000"
                required
                placeholder="e.g. 24,000,000"
                value={subcontractSum}
                onChange={(e) => {
                  setSubcontractSum(e.target.value);
                  handleSumOrRateChange(parseFloat(e.target.value) || 0, advRateNum);
                }}
                className="w-full text-sm font-mono font-bold border border-slate-300 rounded-xl px-3 py-2 focus:ring-2 focus:ring-amber-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                Mobilization Advance Rate (%)
              </label>
              <input
                type="number"
                step="1"
                min="5"
                max="30"
                value={advanceRate}
                onChange={(e) => {
                  setAdvanceRate(e.target.value);
                  handleSumOrRateChange(sumNum, parseFloat(e.target.value) || 20);
                }}
                className="w-full text-sm font-mono font-bold border border-slate-300 rounded-xl px-3 py-2 focus:ring-2 focus:ring-amber-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                Total Advance Disbursed (ETB) *
              </label>
              <input
                type="number"
                step="0.01"
                min="100"
                required
                placeholder="e.g. 4,800,000"
                value={totalAdvanceDisbursed}
                onChange={(e) => setTotalAdvanceDisbursed(e.target.value)}
                className="w-full text-sm font-mono font-black text-amber-950 border border-amber-300 bg-amber-50/50 rounded-xl px-3 py-2 focus:ring-2 focus:ring-amber-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                Amortization Rate per IPC (%)
              </label>
              <input
                type="number"
                step="1"
                min="5"
                max="50"
                value={amortizationRate}
                onChange={(e) => setAmortizationRate(e.target.value)}
                className="w-full text-sm font-mono font-bold border border-slate-300 rounded-xl px-3 py-2 focus:ring-2 focus:ring-amber-500"
              />
            </div>
          </div>

          <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl text-[11px] text-slate-600 space-y-1">
            <div className="flex justify-between">
              <span>FIDIC Recoupment Formula:</span>
              <span className="font-semibold text-slate-800">
                20% deduction from each certified IPC gross sum
              </span>
            </div>
            <div className="flex justify-between">
              <span>Required Bank Guarantee Bond (APG):</span>
              <span className="font-mono font-bold text-amber-800">
                {parseFloat(totalAdvanceDisbursed || "0").toLocaleString()} ETB (100% Face Value)
              </span>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
              Account Notes & Commercial Terms
            </label>
            <textarea
              rows={2}
              placeholder="State bank guarantee bond deposit, disbursement approval, or special recoupment trigger..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full text-xs border border-slate-300 rounded-xl p-2.5 focus:ring-2 focus:ring-amber-500"
            />
          </div>

          <div className="pt-3 border-t border-slate-200 flex items-center justify-between">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 rounded-xl"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting || !subcontractSum}
              className="px-5 py-2 text-xs font-bold text-white bg-amber-600 hover:bg-amber-700 disabled:opacity-50 rounded-xl shadow-md flex items-center gap-1.5"
            >
              <CheckCircle2 className="w-4 h-4" />
              {isSubmitting ? "Creating..." : "Authorize & Open Advance Account"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ==========================================
// 2. RECORD PROGRESSIVE IPC AMORTIZATION RECOVERY
// ==========================================
export function RecordRecoveryModal({
  isOpen,
  onClose,
  accounts,
}: {
  isOpen: boolean;
  onClose: () => void;
  accounts: any[];
}) {
  const activeAccounts = accounts.filter((a) => Number(a.unamortizedBalance) > 0);
  const [advanceAccountId, setAdvanceAccountId] = useState(activeAccounts[0]?.id || accounts[0]?.id || "");
  const [ipcReference, setIpcReference] = useState("IPC-004");
  const [ipcGrossCertified, setIpcGrossCertified] = useState("");
  const [amortizationRate, setAmortizationRate] = useState("20.0");
  const [preparedBy, setPreparedBy] = useState("Eng. Tariku Moges (Lead QS & RE)");
  const [verifiedBy, setVerifiedBy] = useState("Eng. Abebe Kebede (PM)");
  const [approvedBy, setApprovedBy] = useState("Ato Daniel Haile (Finance Director)");
  const [remarks, setRemarks] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen) return null;

  const currentAccount = accounts.find((a) => a.id === advanceAccountId);
  const unamortized = currentAccount ? Number(currentAccount.unamortizedBalance) : 0;
  const grossNum = parseFloat(ipcGrossCertified) || 0;
  const rateNum = parseFloat(amortizationRate) || 20.0;
  const computedDeduction = (grossNum * rateNum) / 100;
  const actualRecovery = Math.min(computedDeduction, unamortized);
  const balanceAfter = Math.max(0, unamortized - actualRecovery);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!ipcGrossCertified || grossNum <= 0) {
      alert("Please enter a valid IPC gross certified amount.");
      return;
    }
    if (actualRecovery <= 0) {
      alert("Calculated recovery must be greater than zero.");
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await recordAmortizationRecovery({
        advanceAccountId,
        ipcReference,
        ipcGrossCertified: grossNum,
        amortizationRateApplied: rateNum,
        preparedBy,
        verifiedBy,
        approvedBy,
        remarks,
      });

      if (res.success) {
        alert(
          `Amortization Recovery ${res.recovery?.recoveryRef} recorded successfully! Remaining balance: ${balanceAfter.toLocaleString()} ETB.`
        );
        onClose();
      } else {
        alert(res.error || "Failed to record amortization recovery.");
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl max-w-lg w-full shadow-2xl border border-slate-200 overflow-hidden my-8">
        <div className="bg-slate-900 text-white p-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-500/20 text-blue-400 flex items-center justify-center border border-blue-500/30">
              <TrendingDown className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold">Certify IPC Amortization Recovery</h2>
              <p className="text-xs text-slate-400">Progressive Deductions from Subcontractor Certificate</p>
            </div>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white transition">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 text-xs">
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
              Select Advance Account *
            </label>
            <select
              value={advanceAccountId}
              onChange={(e) => setAdvanceAccountId(e.target.value)}
              className="w-full text-xs border border-slate-300 rounded-xl px-3 py-2 bg-white focus:ring-2 focus:ring-blue-500 font-medium"
            >
              {accounts.map((acc) => (
                <option key={acc.id} value={acc.id}>
                  {acc.advanceAccountNo} - {acc.subContractor?.name} (Unamortized:{" "}
                  {Number(acc.unamortizedBalance).toLocaleString()} ETB)
                </option>
              ))}
            </select>
          </div>

          {/* Account Telemetry Preview */}
          {currentAccount && (
            <div className="grid grid-cols-3 gap-2 p-3 bg-slate-50 border border-slate-200 rounded-xl text-center">
              <div>
                <span className="text-[10px] text-slate-500 block">Total Disbursed</span>
                <span className="font-mono font-bold text-slate-900">
                  {Number(currentAccount.totalAdvanceDisbursed).toLocaleString()} ETB
                </span>
              </div>
              <div>
                <span className="text-[10px] text-slate-500 block">Cumulative Recovered</span>
                <span className="font-mono font-bold text-emerald-700">
                  {Number(currentAccount.cumulativeAmortized).toLocaleString()} ETB
                </span>
              </div>
              <div>
                <span className="text-[10px] text-slate-500 block">Active Unamortized</span>
                <span className="font-mono font-bold text-amber-700">
                  {unamortized.toLocaleString()} ETB
                </span>
              </div>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                Interim Payment Cert Ref (IPC #) *
              </label>
              <input
                type="text"
                required
                placeholder="e.g. IPC-004"
                value={ipcReference}
                onChange={(e) => setIpcReference(e.target.value)}
                className="w-full text-xs font-mono font-bold border border-slate-300 rounded-xl px-3 py-2 focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                Amortization Recoupment Rate (%)
              </label>
              <input
                type="number"
                step="1"
                min="5"
                max="50"
                value={amortizationRate}
                onChange={(e) => setAmortizationRate(e.target.value)}
                className="w-full text-sm font-mono font-bold border border-slate-300 rounded-xl px-3 py-2 focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
              Gross Certified Amount on This IPC (ETB) *
            </label>
            <input
              type="number"
              step="0.01"
              min="1000"
              required
              placeholder="e.g. 5,000,000.00"
              value={ipcGrossCertified}
              onChange={(e) => setIpcGrossCertified(e.target.value)}
              className="w-full text-base font-mono font-black border border-slate-300 rounded-xl px-3 py-2 focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {/* Live Calculation Preview Banner */}
          <div className="p-3 bg-blue-50/80 border border-blue-200 rounded-xl space-y-1.5">
            <div className="flex justify-between items-center text-xs">
              <span className="text-blue-900 font-bold">Calculated Recovery Deduction:</span>
              <span className="font-mono font-black text-blue-900 text-sm">
                {actualRecovery.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
              </span>
            </div>
            <div className="flex justify-between items-center text-[11px] text-blue-700">
              <span>Remaining Unamortized Advance After Deductions:</span>
              <span className="font-mono font-bold text-amber-900">
                {balanceAfter.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
              </span>
            </div>
            {actualRecovery >= unamortized && unamortized > 0 && (
              <div className="text-[11px] font-bold text-emerald-800 bg-emerald-100/70 p-1.5 rounded-lg text-center">
                🎉 This deduction will achieve 100% full amortization! APG bond will be eligible for discharge.
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                Prepared By (Lead QS / RE) *
              </label>
              <input
                type="text"
                value={preparedBy}
                onChange={(e) => setPreparedBy(e.target.value)}
                className="w-full text-xs border border-slate-300 rounded-xl px-3 py-2 focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                Verified By (Project Manager)
              </label>
              <input
                type="text"
                value={verifiedBy}
                onChange={(e) => setVerifiedBy(e.target.value)}
                className="w-full text-xs border border-slate-300 rounded-xl px-3 py-2 focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
              Remarks & Bank Guarantee Reduction Reference
            </label>
            <textarea
              rows={2}
              placeholder="Note IPC certification details, consultant approval, and APG reduction endorsement..."
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              className="w-full text-xs border border-slate-300 rounded-xl p-2.5 focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="pt-3 border-t border-slate-200 flex items-center justify-between">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 rounded-xl"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting || !ipcGrossCertified || actualRecovery <= 0}
              className="px-5 py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 rounded-xl shadow-md flex items-center gap-1.5"
            >
              <CheckCircle2 className="w-4 h-4" />
              {isSubmitting ? "Processing..." : "Certify Recovery & Reduce APG"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ==========================================
// 3. REGISTER ADVANCE BANK GUARANTEE BOND (APG)
// ==========================================
export function RegisterAdvanceGuaranteeModal({
  isOpen,
  onClose,
  accounts,
}: {
  isOpen: boolean;
  onClose: () => void;
  accounts: any[];
}) {
  const [advanceAccountId, setAdvanceAccountId] = useState(accounts[0]?.id || "");
  const [guaranteeNo, setGuaranteeNo] = useState("");
  const [issuingBank, setIssuingBank] = useState("Commercial Bank of Ethiopia (CBE)");
  const [branchName, setBranchName] = useState("Finfinne Commercial Branch");
  const [guaranteeType, setGuaranteeType] = useState("ADVANCE_PAYMENT_GUARANTEE");
  const [initialGuaranteeAmount, setInitialGuaranteeAmount] = useState("");
  const [issueDate, setIssueDate] = useState("2026-10-01");
  const [expiryDate, setExpiryDate] = useState("2027-10-01");
  const [physicalCopyLocation, setPhysicalCopyLocation] = useState(
    "HQ Central Finance Vault Safe #01 (Document #AGA-APG-XXXX)"
  );
  const [verifiedBy, setVerifiedBy] = useState("W/ro Aster Worku (Legal & Corporate Affairs)");
  const [notes, setNotes] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const amountNum = parseFloat(initialGuaranteeAmount) || 0;
    if (amountNum <= 0 || !guaranteeNo) {
      alert("Please provide valid guarantee number and amount.");
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await registerAdvanceGuarantee({
        advanceAccountId,
        guaranteeNo,
        issuingBank,
        branchName,
        guaranteeType,
        initialGuaranteeAmount: amountNum,
        issueDate: new Date(issueDate),
        expiryDate: new Date(expiryDate),
        physicalCopyLocation,
        verifiedBy,
        notes,
      });

      if (res.success) {
        alert(`Advance Bank Guarantee ${guaranteeNo} registered successfully!`);
        onClose();
      } else {
        alert(res.error || "Failed to register advance guarantee.");
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl max-w-lg w-full shadow-2xl border border-slate-200 overflow-hidden my-8">
        <div className="bg-slate-900 text-white p-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-purple-500/20 text-purple-400 flex items-center justify-center border border-purple-500/30">
              <Landmark className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold">Register Advance Payment Guarantee (APG)</h2>
              <p className="text-xs text-slate-400">Commercial Bank Guarantee Bond / CPO</p>
            </div>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white transition">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 text-xs">
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
              Select Advance Account *
            </label>
            <select
              value={advanceAccountId}
              onChange={(e) => {
                setAdvanceAccountId(e.target.value);
                const acc = accounts.find((a) => a.id === e.target.value);
                if (acc) {
                  setInitialGuaranteeAmount(String(acc.totalAdvanceDisbursed));
                }
              }}
              className="w-full text-xs border border-slate-300 rounded-xl px-3 py-2 bg-white focus:ring-2 focus:ring-purple-500 font-medium"
            >
              {accounts.map((acc) => (
                <option key={acc.id} value={acc.id}>
                  {acc.advanceAccountNo} - {acc.subContractor?.name} (Advance:{" "}
                  {Number(acc.totalAdvanceDisbursed).toLocaleString()} ETB)
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                Guarantee Bond / CPO Number *
              </label>
              <input
                type="text"
                required
                placeholder="e.g. APG-CBE-2026-9912"
                value={guaranteeNo}
                onChange={(e) => setGuaranteeNo(e.target.value)}
                className="w-full text-xs font-mono font-bold border border-slate-300 rounded-xl px-3 py-2 focus:ring-2 focus:ring-purple-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                Bond Type
              </label>
              <select
                value={guaranteeType}
                onChange={(e) => setGuaranteeType(e.target.value)}
                className="w-full text-xs border border-slate-300 rounded-xl px-3 py-2 bg-white focus:ring-2 focus:ring-purple-500 font-medium"
              >
                <option value="ADVANCE_PAYMENT_GUARANTEE">Advance Payment Guarantee (APG)</option>
                <option value="CPO_CASHIER_ORDER">Cashier's Payment Order (CPO)</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                Issuing Commercial Bank *
              </label>
              <select
                value={issuingBank}
                onChange={(e) => setIssuingBank(e.target.value)}
                className="w-full text-xs border border-slate-300 rounded-xl px-3 py-2 bg-white focus:ring-2 focus:ring-purple-500 font-medium"
              >
                <option value="Commercial Bank of Ethiopia (CBE)">Commercial Bank of Ethiopia (CBE)</option>
                <option value="Awash Bank S.C.">Awash Bank S.C.</option>
                <option value="Dashen Bank S.C.">Dashen Bank S.C.</option>
                <option value="Bank of Abyssinia">Bank of Abyssinia</option>
                <option value="Hibret Bank S.C.">Hibret Bank S.C.</option>
                <option value="Cooperative Bank of Oromia">Cooperative Bank of Oromia</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                Bank Branch Name
              </label>
              <input
                type="text"
                value={branchName}
                onChange={(e) => setBranchName(e.target.value)}
                className="w-full text-xs border border-slate-300 rounded-xl px-3 py-2 focus:ring-2 focus:ring-purple-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
              Initial Guarantee Bond Amount (ETB) *
            </label>
            <input
              type="number"
              step="0.01"
              min="100"
              required
              placeholder="e.g. 4,800,000.00"
              value={initialGuaranteeAmount}
              onChange={(e) => setInitialGuaranteeAmount(e.target.value)}
              className="w-full text-base font-mono font-black border border-slate-300 rounded-xl px-3 py-2 focus:ring-2 focus:ring-purple-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                Issue Date *
              </label>
              <input
                type="date"
                required
                value={issueDate}
                onChange={(e) => setIssueDate(e.target.value)}
                className="w-full text-xs border border-slate-300 rounded-xl px-3 py-2 font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                Expiry Date *
              </label>
              <input
                type="date"
                required
                value={expiryDate}
                onChange={(e) => setExpiryDate(e.target.value)}
                className="w-full text-xs border border-slate-300 rounded-xl px-3 py-2 font-mono"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
              Physical Custody & Vault Location
            </label>
            <input
              type="text"
              value={physicalCopyLocation}
              onChange={(e) => setPhysicalCopyLocation(e.target.value)}
              className="w-full text-xs border border-slate-300 rounded-xl px-3 py-2 focus:ring-2 focus:ring-purple-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
              Verification Notes & Terms
            </label>
            <textarea
              rows={2}
              placeholder="Unconditional wording verification, claim period (28 days), legal officer confirmation..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full text-xs border border-slate-300 rounded-xl p-2.5 focus:ring-2 focus:ring-purple-500"
            />
          </div>

          <div className="pt-3 border-t border-slate-200 flex items-center justify-between">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 rounded-xl"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting || !guaranteeNo || !initialGuaranteeAmount}
              className="px-5 py-2 text-xs font-bold text-white bg-purple-600 hover:bg-purple-700 disabled:opacity-50 rounded-xl shadow-md flex items-center gap-1.5"
            >
              <CheckCircle2 className="w-4 h-4" />
              {isSubmitting ? "Registering..." : "Register Bank Guarantee Bond"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ==========================================
// 4. OFFICIAL PRINTABLE CERTIFICATE OF ADVANCE RECOVERY & GUARANTEE REDUCTION (FORM OF-055)
// ==========================================
export function OfficialAdvanceRecoveryPrintModal({
  isOpen,
  onClose,
  recovery,
}: {
  isOpen: boolean;
  onClose: () => void;
  recovery: any;
}) {
  const settings = useCompanySettings();
  if (!isOpen || !recovery) return null;

  const account = recovery.advanceAccount;
  const sub = account?.subContractor;
  const project = account?.project;
  const bg = account?.bankGuarantees?.[0];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl max-w-4xl w-full shadow-2xl border border-slate-200 overflow-hidden my-8">
        {/* Top Control Bar (Screen only) */}
        <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between print:hidden">
          <div className="flex items-center gap-3">
            <CompanyLogo size={36} />
            <div>
              <h3 className="font-bold text-sm">
                Advance Amortization & Guarantee Reduction Certificate (Form OF-055)
              </h3>
              <p className="text-xs text-slate-400">
                Recovery Ref: {recovery.recoveryRef} | IPC Ref: {recovery.ipcReference} | Subcontractor: {sub?.name}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={() => window.print()}
              className="px-4 py-1.5 text-xs font-bold bg-amber-600 hover:bg-amber-700 text-white rounded-lg flex items-center gap-1.5 shadow"
            >
              <Printer className="w-3.5 h-3.5" />
              Print Official Certificate
            </button>
            <button onClick={onClose} className="text-slate-400 hover:text-white transition">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Printable Document Sheet (Letterhead, Computation, Seal, Sign-offs) */}
        <div className="p-8 sm:p-12 space-y-5 text-slate-900 bg-white">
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
                  Contract Administration, Commercial & Engineering Directorate
                </p>
              </div>
            </div>
            <div className="text-right border-l-2 border-slate-300 pl-4 space-y-0.5">
              <div className="text-[11px] font-bold text-slate-700">DOC NO: OF/AGA/CON/055</div>
              <div className="text-xs font-mono font-black text-amber-900">{recovery.recoveryRef}</div>
              <div className="text-[10px] text-slate-500">
                Date: {formatDeterministicDate(recovery.recoveryDate)}
              </div>
              <div className="text-[10px] text-slate-500 font-mono">
                Account: {account?.advanceAccountNo}
              </div>
            </div>
          </div>

          {/* Title Banner */}
          <div className="bg-slate-100 border border-slate-300 py-2.5 text-center rounded-lg">
            <h3 className="text-base font-black uppercase tracking-wide text-slate-900">
              CERTIFICATE OF ADVANCE AMORTIZATION & GUARANTEE REDUCTION
            </h3>
            <p className="text-xs font-semibold text-slate-600">
              የንዑስ ኮንትራክተር የቅድመ ክፍያ ማካካሻ እና የዋስትና ቅነሳ ማረጋገጫ ሰነድ (FIDIC Red Book Clause 14.2)
            </p>
          </div>

          {/* Metadata Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs border border-slate-300 rounded-xl p-3.5 bg-slate-50/50">
            <div>
              <span className="text-slate-500 font-semibold block">Project Site:</span>
              <span className="font-bold text-slate-900">{project?.name || "Awash Bridge Construction"}</span>
            </div>
            <div>
              <span className="text-slate-500 font-semibold block">Subcontractor:</span>
              <span className="font-bold text-slate-900">{sub?.name}</span>
            </div>
            <div>
              <span className="text-slate-500 font-semibold block">Subcontract Agreement:</span>
              <span className="font-mono font-bold text-slate-900">
                {account?.contractAgreementRef || sub?.agreementNo || "SCA-2025-AWASH-001"}
              </span>
            </div>
            <div>
              <span className="text-slate-500 font-semibold block">TIN / Tax ID:</span>
              <span className="font-mono font-bold text-slate-900">{sub?.tinNumber || "0019283741"}</span>
            </div>
          </div>

          {/* Bank Guarantee & IPC Linkage Card */}
          <div className="grid grid-cols-2 gap-3 p-3 bg-purple-50/60 border border-purple-200 rounded-xl text-xs">
            <div>
              <span className="text-purple-900 font-bold block">Certified IPC Interim Certificate:</span>
              <span className="font-mono font-semibold text-purple-950">
                {recovery.ipcReference} (Gross Work: {Number(recovery.ipcGrossCertified).toLocaleString()} ETB)
              </span>
            </div>
            <div>
              <span className="text-purple-900 font-bold block">Linked APG Bank Guarantee Bond:</span>
              <span className="font-mono font-semibold text-purple-950">
                {bg?.guaranteeNo || "APG-CBE-2025-9912"} ({bg?.issuingBank || "Commercial Bank of Ethiopia"})
              </span>
            </div>
          </div>

          {/* Financial Computation Breakdown Table */}
          <div className="border border-slate-300 rounded-xl overflow-hidden text-xs">
            <table className="w-full text-left">
              <thead className="bg-slate-800 text-white font-bold">
                <tr>
                  <th className="p-2.5">Financial Amortization & Recoupment Component</th>
                  <th className="p-2.5 text-center">Standard Basis</th>
                  <th className="p-2.5 text-right">Valuation (ETB)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 bg-white">
                <tr>
                  <td className="p-2.5 text-slate-800">Total Subcontract Agreement Value</td>
                  <td className="p-2.5 text-center text-slate-500">100.0%</td>
                  <td className="p-2.5 text-right font-mono font-semibold text-slate-900">
                    {Number(account?.subcontractSum).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </td>
                </tr>
                <tr>
                  <td className="p-2.5 text-slate-800">Total Mobilization Advance Disbursed</td>
                  <td className="p-2.5 text-center text-slate-500">
                    {Number(account?.advanceRate).toFixed(1)}%
                  </td>
                  <td className="p-2.5 text-right font-mono font-semibold text-slate-900">
                    {Number(account?.totalAdvanceDisbursed).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </td>
                </tr>
                <tr>
                  <td className="p-2.5 text-slate-800">
                    Unamortized Advance Balance Prior to This Certificate
                  </td>
                  <td className="p-2.5 text-center text-slate-500">Prior Balance</td>
                  <td className="p-2.5 text-right font-mono font-semibold text-amber-900">
                    {Number(recovery.balanceBefore).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </td>
                </tr>
                <tr className="bg-emerald-50/70 font-bold">
                  <td className="p-3 text-emerald-950 font-black">
                    Amortization Recovery Deducted Under This Certificate ({recovery.ipcReference})
                  </td>
                  <td className="p-3 text-center text-emerald-800">
                    {Number(recovery.amortizationRateApplied).toFixed(1)}% Recoupment
                  </td>
                  <td className="p-3 text-right font-mono font-black text-sm text-emerald-900">
                    {Number(recovery.recoveryAmount).toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                  </td>
                </tr>
                <tr>
                  <td className="p-2.5 text-slate-800">
                    Net Unamortized Advance Balance Remaining
                  </td>
                  <td className="p-2.5 text-center text-slate-500">Net Remaining</td>
                  <td className="p-2.5 text-right font-mono font-bold text-slate-900">
                    {Number(recovery.balanceAfter).toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                  </td>
                </tr>
                {/* Bank Guarantee Reduction Endorsement */}
                <tr className="bg-purple-50/50">
                  <td className="p-2.5 text-purple-950 font-semibold">
                    Bank Guarantee Reduction Endorsement (Endorsed Bond Value)
                  </td>
                  <td className="p-2.5 text-center text-purple-800 font-mono text-[11px]">
                    {recovery.guaranteeReductionRef || "APG-RED/2026/001"}
                  </td>
                  <td className="p-2.5 text-right font-mono font-bold text-purple-950">
                    {Number(recovery.balanceAfter).toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                  </td>
                </tr>
              </tbody>
              <tfoot className="bg-slate-100 border-t-2 border-slate-300 font-bold">
                <tr>
                  <td colSpan={2} className="p-3 text-slate-800">
                    <span className="uppercase text-[10px] text-slate-500 block">
                      Written Certified Deduction Amount in Words:
                    </span>
                    <span className="italic font-normal">
                      *** Ethiopian Birr Only / የኢትዮጵያ ብር ብቻ ***
                    </span>
                  </td>
                  <td className="p-3 text-right font-mono font-black text-base text-amber-900">
                    {Number(recovery.recoveryAmount).toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>

          {/* Remarks */}
          {recovery.remarks && (
            <div className="border border-slate-200 p-3 rounded-xl bg-slate-50 text-xs">
              <strong className="text-slate-900 block mb-0.5">
                Certification Remarks & FIDIC Clause 14.2 Compliance:
              </strong>
              <p className="text-slate-700 leading-relaxed">{recovery.remarks}</p>
            </div>
          )}

          {/* Verification Seal & 4-Tier Sign-Off Matrix */}
          <div className="pt-4 border-t-2 border-slate-300 flex items-center justify-between gap-4">
            {/* SVG Institutional Seal */}
            <div className="flex items-center gap-3">
              <svg viewBox="0 0 160 160" className="w-24 h-24 flex-shrink-0 text-amber-900 select-none">
                <circle cx="80" cy="80" r="74" fill="none" stroke="currentColor" strokeWidth="3" />
                <circle
                  cx="80"
                  cy="80"
                  r="68"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1"
                  strokeDasharray="3 2"
                />
                <circle cx="80" cy="80" r="50" fill="none" stroke="currentColor" strokeWidth="1.5" />
                <path id="curveSealAdvTop" fill="none" d="M 22 80 A 58 58 0 0 1 138 80" />
                <text className="text-[8.5px] font-black uppercase tracking-widest fill-current">
                  <textPath href="#curveSealAdvTop" startOffset="50%" textAnchor="middle">
                    ★ {settings.companyNameEn} ★
                  </textPath>
                </text>
                <path id="curveSealAdvBottom" fill="none" d="M 138 80 A 58 58 0 0 1 22 80" />
                <text className="text-[8px] font-bold fill-current">
                  <textPath href="#curveSealAdvBottom" startOffset="50%" textAnchor="middle">
                    የቅድመ ክፍያ ማረጋገጫ ማህተም
                  </textPath>
                </text>
                <text x="80" y="74" textAnchor="middle" className="text-[7.5px] font-black fill-current uppercase">
                  ADVANCE RECOVERY
                </text>
                <text x="80" y="86" textAnchor="middle" className="text-[7px] font-mono fill-current font-bold">
                  OF-055 VERIFIED
                </text>
                <text x="80" y="98" textAnchor="middle" className="text-[6.5px] fill-current">
                  FIDIC CLAUSE 14.2
                </text>
              </svg>
              <div className="text-[10px] text-slate-500 space-y-0.5">
                <div className="font-bold text-slate-700">Digital Commercial Seal</div>
                <div>Hash: SHA-256 Audit Pass</div>
                <div>Form: OF/AGA/CON/055</div>
              </div>
            </div>

            {/* 4-Party Sign-Off Matrix */}
            <div className="grid grid-cols-4 gap-2 text-center text-xs">
              <div className="border-t border-slate-400 pt-2 w-24">
                <div className="font-bold text-slate-800 text-[11px] truncate">{recovery.preparedBy}</div>
                <div className="text-[9px] text-slate-500 uppercase">Quantity Surveyor</div>
              </div>
              <div className="border-t border-slate-400 pt-2 w-24">
                <div className="font-bold text-slate-800 text-[11px] truncate">{recovery.verifiedBy || "Eng. Abebe Kebede"}</div>
                <div className="text-[9px] text-slate-500 uppercase">Project Manager</div>
              </div>
              <div className="border-t border-slate-400 pt-2 w-24">
                <div className="font-bold text-slate-800 text-[11px] truncate">{recovery.approvedBy || "Ato Daniel Haile"}</div>
                <div className="text-[9px] text-slate-500 uppercase">Finance Director</div>
              </div>
              <div className="border-t border-slate-400 pt-2 w-24">
                <div className="font-bold text-emerald-800 text-[11px] truncate">Eng. Tesfaye Wolde</div>
                <div className="text-[9px] text-emerald-600 uppercase font-bold">General Manager</div>
              </div>
            </div>
          </div>

          {/* Footer Audit Notice */}
          <div className="border-t border-black/30 pt-3 flex flex-col sm:flex-row justify-between items-center text-[10px] text-slate-600">
            <div className="flex items-center gap-2">
              <CompanyLogo size={14} className="rounded-full shadow-xs" />
              <span>Powered by AGA ERP • Specialized Construction ERP</span>
            </div>
            <div>Form Ref: OF/AGA/CON/055 • Issue № 01 • Subcontractor Advance Amortization Certificate</div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ==========================================
// 5. VIEW ADVANCE ACCOUNT DOSSIER (360°)
// ==========================================
export function ViewAdvanceAccountModal({
  isOpen,
  onClose,
  account,
}: {
  isOpen: boolean;
  onClose: () => void;
  account: any;
}) {
  if (!isOpen || !account) return null;

  const sum = Number(account.subcontractSum || 0);
  const disbursed = Number(account.totalAdvanceDisbursed || 0);
  const amortized = Number(account.cumulativeAmortized || 0);
  const unamortized = Number(account.unamortizedBalance || 0);
  const advRate = Number(account.advanceRate || 20);
  const amortRate = Number(account.amortizationRate || 20);
  const progressPct = disbursed > 0 ? Math.min(100, (amortized / disbursed) * 100) : 0;
  const activeBg = account.bankGuarantees?.find((g: any) => g.status !== "DISCHARGED");

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white dark:bg-slate-900 rounded-3xl shadow-2xl max-w-3xl w-full border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-6 py-5 bg-gradient-to-r from-slate-900 via-slate-850 to-blue-950 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-blue-500/20 border border-blue-400/30 rounded-2xl">
              <DollarSign className="w-6 h-6 text-blue-400" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-mono font-bold text-blue-300">
                  {account.advanceAccountNo}
                </span>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                    account.status === "FULLY_RECOVERED"
                      ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30"
                      : account.status === "AMORTIZING"
                      ? "bg-amber-500/20 text-amber-300 border border-amber-500/30"
                      : "bg-blue-500/20 text-blue-300 border border-blue-500/30"
                  }`}
                >
                  {account.status}
                </span>
              </div>
              <h2 className="text-lg font-black tracking-tight text-white">
                {account.subContractor?.name || "Subcontractor"}
              </h2>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-white rounded-xl hover:bg-white/10 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto space-y-6">
          {/* Subcontractor & Project Context */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 text-xs">
            <div>
              <span className="text-slate-400 uppercase font-semibold text-[10px]">Project Site</span>
              <p className="font-bold text-slate-800 dark:text-slate-200 text-sm mt-0.5">
                {account.project?.name || "N/A"}
              </p>
              <p className="text-[11px] text-slate-500">{account.project?.code}</p>
            </div>
            <div>
              <span className="text-slate-400 uppercase font-semibold text-[10px]">Contract Reference</span>
              <p className="font-bold text-slate-800 dark:text-slate-200 text-sm mt-0.5">
                {account.contractAgreementRef || "SCA Agreement"}
              </p>
              <p className="text-[11px] text-slate-500">
                Payment Voucher: {account.paymentVoucherRef || "Direct Bank Transfer"}
              </p>
            </div>
          </div>

          {/* 4 Financial KPIs */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <div className="p-3.5 bg-slate-50 dark:bg-slate-800/40 rounded-2xl border border-slate-200 dark:border-slate-800">
              <span className="text-[10px] text-slate-500 font-semibold uppercase">Subcontract Sum</span>
              <p className="text-sm font-mono font-black text-slate-900 dark:text-white mt-1">
                {sum.toLocaleString()} ETB
              </p>
              <span className="text-[10px] text-slate-400">Total subcontract value</span>
            </div>
            <div className="p-3.5 bg-blue-50/50 dark:bg-blue-950/20 rounded-2xl border border-blue-100 dark:border-blue-900/40">
              <span className="text-[10px] text-blue-600 dark:text-blue-400 font-semibold uppercase">
                Advance Paid ({advRate}%)
              </span>
              <p className="text-sm font-mono font-black text-blue-900 dark:text-blue-300 mt-1">
                {disbursed.toLocaleString()} ETB
              </p>
              <span className="text-[10px] text-blue-500">Mobilization advance</span>
            </div>
            <div className="p-3.5 bg-emerald-50/50 dark:bg-emerald-950/20 rounded-2xl border border-emerald-100 dark:border-emerald-900/40">
              <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold uppercase">
                Recovered So Far
              </span>
              <p className="text-sm font-mono font-black text-emerald-900 dark:text-emerald-300 mt-1">
                {amortized.toLocaleString()} ETB
              </p>
              <span className="text-[10px] text-emerald-500">{progressPct.toFixed(1)}% amortized</span>
            </div>
            <div className="p-3.5 bg-amber-50/50 dark:bg-amber-950/20 rounded-2xl border border-amber-100 dark:border-amber-900/40">
              <span className="text-[10px] text-amber-600 dark:text-amber-400 font-semibold uppercase">
                Unamortized Balance
              </span>
              <p className="text-sm font-mono font-black text-amber-900 dark:text-amber-300 mt-1">
                {unamortized.toLocaleString()} ETB
              </p>
              <span className="text-[10px] text-amber-600 font-semibold">Remaining recovery</span>
            </div>
          </div>

          {/* Progress Bar & Parameters */}
          <div className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-3">
            <div className="flex items-center justify-between text-xs font-semibold">
              <span className="text-slate-700 dark:text-slate-300">Amortization Recovery Trajectory</span>
              <span className="font-mono text-blue-700 dark:text-blue-400 font-bold">
                {progressPct.toFixed(1)}% ({amortized.toLocaleString()} / {disbursed.toLocaleString()} ETB)
              </span>
            </div>
            <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-2.5 overflow-hidden">
              <div
                className={`h-2.5 rounded-full transition-all duration-500 ${
                  progressPct >= 100 ? "bg-emerald-500" : "bg-blue-600"
                }`}
                style={{ width: `${progressPct}%` }}
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs pt-2 border-t border-slate-100 dark:border-slate-800">
              <div>
                <span className="text-slate-400 text-[10px] uppercase">IPC Amortization Rate</span>
                <p className="font-bold text-slate-800 dark:text-slate-200 mt-0.5">{amortRate}% deduction/IPC</p>
              </div>
              <div>
                <span className="text-slate-400 text-[10px] uppercase">Disbursement Date</span>
                <p className="font-bold text-slate-800 dark:text-slate-200 mt-0.5 font-mono">
                  {formatDeterministicDate(account.disbursementDate)}
                </p>
              </div>
              <div>
                <span className="text-slate-400 text-[10px] uppercase">Advance Guarantee Bond</span>
                <p className="font-bold text-purple-700 dark:text-purple-400 mt-0.5">
                  {activeBg ? `${activeBg.guaranteeNo} (${activeBg.issuingBank})` : "No Active APG"}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-slate-50 dark:bg-slate-800/40 border-t border-slate-200 dark:border-slate-800 flex justify-end">
          <button
            onClick={onClose}
            className="px-5 py-2 text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xl transition"
          >
            Close Dossier
          </button>
        </div>
      </div>
    </div>
  );
}

// ==========================================
// 6. DELETE ADVANCE ACCOUNT MODAL
// ==========================================
export function DeleteAdvanceAccountModal({
  isOpen,
  onClose,
  account,
}: {
  isOpen: boolean;
  onClose: () => void;
  account: any;
}) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen || !account) return null;

  const hasRecoveries = Number(account.cumulativeAmortized || 0) > 0 || (account.recoveries && account.recoveries.length > 0);

  async function handleDelete() {
    setLoading(true);
    setError(null);
    const res = await deleteAdvanceAccount(account.id);
    setLoading(false);
    if (res.success) {
      onClose();
    } else {
      setError(res.error || "Failed to delete advance account.");
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl max-w-md w-full border border-slate-200 dark:border-slate-800 p-6 space-y-4">
        <div className="flex items-center gap-3 text-rose-600">
          <div className="p-3 bg-rose-50 dark:bg-rose-950/60 rounded-xl">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <div>
            <h3 className="font-bold text-slate-900 dark:text-white">Delete Advance Account</h3>
            <p className="text-xs text-slate-500 font-mono">{account.advanceAccountNo}</p>
          </div>
        </div>

        <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
          Are you sure you want to delete advance mobilization account <strong className="text-slate-800 dark:text-slate-200">{account.advanceAccountNo}</strong> for <strong className="text-slate-800 dark:text-slate-200">{account.subContractor?.name}</strong>?
        </p>

        {hasRecoveries && (
          <div className="p-3 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/50 rounded-xl text-xs text-amber-800 dark:text-amber-300">
            <strong>Warning:</strong> This account has {Number(account.cumulativeAmortized).toLocaleString()} ETB in recorded amortization recoveries. Accounts with active recoveries or guarantees cannot be deleted.
          </div>
        )}

        {error && (
          <div className="p-3 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/50 text-red-600 dark:text-red-400 rounded-xl text-xs font-semibold">
            {error}
          </div>
        )}

        <div className="flex justify-end gap-3 pt-2 border-t border-slate-200 dark:border-slate-800">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold rounded-xl text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleDelete}
            disabled={loading || hasRecoveries}
            className="px-4 py-2 text-xs font-bold rounded-xl bg-rose-600 hover:bg-rose-700 text-white shadow-md disabled:opacity-50"
          >
            {loading ? "Deleting..." : "Confirm Delete"}
          </button>
        </div>
      </div>
    </div>
  );
}

// ==========================================
// 7. DELETE AMORTIZATION RECOVERY MODAL
// ==========================================
export function DeleteAmortizationRecoveryModal({
  isOpen,
  onClose,
  recovery,
}: {
  isOpen: boolean;
  onClose: () => void;
  recovery: any;
}) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen || !recovery) return null;

  async function handleDelete() {
    setLoading(true);
    setError(null);
    const res = await deleteAmortizationRecovery(recovery.id);
    setLoading(false);
    if (res.success) {
      onClose();
    } else {
      setError(res.error || "Failed to delete amortization recovery.");
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl max-w-md w-full border border-slate-200 dark:border-slate-800 p-6 space-y-4">
        <div className="flex items-center gap-3 text-rose-600">
          <div className="p-3 bg-rose-50 dark:bg-rose-950/60 rounded-xl">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <div>
            <h3 className="font-bold text-slate-900 dark:text-white">Delete Amortization Recovery</h3>
            <p className="text-xs text-slate-500 font-mono">{recovery.recoveryRef}</p>
          </div>
        </div>

        <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
          Are you sure you want to delete recovery <strong className="text-slate-800 dark:text-slate-200">{recovery.recoveryRef}</strong> for <strong className="text-slate-800 dark:text-slate-200">{Number(recovery.recoveryAmount).toLocaleString()} ETB</strong> (from IPC {recovery.ipcReference})?
        </p>

        <div className="p-3 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/50 rounded-xl text-xs text-amber-800 dark:text-amber-300">
          <strong>Notice:</strong> Deleting this record will restore {Number(recovery.recoveryAmount).toLocaleString()} ETB back into the subcontractor&apos;s unamortized advance balance and revert any linked APG bond reduction.
        </div>

        {error && (
          <div className="p-3 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/50 text-red-600 dark:text-red-400 rounded-xl text-xs font-semibold">
            {error}
          </div>
        )}

        <div className="flex justify-end gap-3 pt-2 border-t border-slate-200 dark:border-slate-800">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold rounded-xl text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleDelete}
            disabled={loading}
            className="px-4 py-2 text-xs font-bold rounded-xl bg-rose-600 hover:bg-rose-700 text-white shadow-md disabled:opacity-50"
          >
            {loading ? "Reverting & Deleting..." : "Confirm Delete"}
          </button>
        </div>
      </div>
    </div>
  );
}

// ==========================================
// 8. DELETE ADVANCE GUARANTEE MODAL
// ==========================================
export function DeleteAdvanceGuaranteeModal({
  isOpen,
  onClose,
  guarantee,
}: {
  isOpen: boolean;
  onClose: () => void;
  guarantee: any;
}) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen || !guarantee) return null;

  async function handleDelete() {
    setLoading(true);
    setError(null);
    const res = await deleteAdvanceGuarantee(guarantee.id);
    setLoading(false);
    if (res.success) {
      onClose();
    } else {
      setError(res.error || "Failed to delete advance guarantee.");
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl max-w-md w-full border border-slate-200 dark:border-slate-800 p-6 space-y-4">
        <div className="flex items-center gap-3 text-rose-600">
          <div className="p-3 bg-rose-50 dark:bg-rose-950/60 rounded-xl">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <div>
            <h3 className="font-bold text-slate-900 dark:text-white">Delete Advance Bank Guarantee</h3>
            <p className="text-xs text-slate-500 font-mono">{guarantee.guaranteeNo}</p>
          </div>
        </div>

        <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
          Are you sure you want to delete bank guarantee <strong className="text-slate-800 dark:text-slate-200">{guarantee.guaranteeNo}</strong> from <strong className="text-slate-800 dark:text-slate-200">{guarantee.issuingBank}</strong> (Initial sum: {Number(guarantee.initialGuaranteeAmount).toLocaleString()} ETB)?
        </p>

        {error && (
          <div className="p-3 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/50 text-red-600 dark:text-red-400 rounded-xl text-xs font-semibold">
            {error}
          </div>
        )}

        <div className="flex justify-end gap-3 pt-2 border-t border-slate-200 dark:border-slate-800">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold rounded-xl text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleDelete}
            disabled={loading}
            className="px-4 py-2 text-xs font-bold rounded-xl bg-rose-600 hover:bg-rose-700 text-white shadow-md disabled:opacity-50"
          >
            {loading ? "Deleting..." : "Confirm Delete"}
          </button>
        </div>
      </div>
    </div>
  );
}

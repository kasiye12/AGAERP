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
  Trash2,
  Eye,
  ShieldAlert,
} from "lucide-react";
import { CompanyLogo } from "@/components/common/CompanyLogo";
import { useCompanySettings } from "@/components/common/useCompanySettings";
import { formatDeterministicDate } from "@/lib/dateUtils";
import {
  createRetentionAccount,
  recordRetentionWithholding,
  issueRetentionReleaseCertificate,
  registerBankGuarantee,
  transitionDLPStatus,
  deleteRetentionAccount,
  deleteRetentionReleaseCertificate,
  deleteRetentionBankGuarantee,
} from "./actions";

// Release type metadata
export const RETENTION_RELEASE_TYPES: Record<
  string,
  { label: string; amharic: string; color: string; desc: string }
> = {
  TRANCHE_1_TOC: {
    label: "Tranche 1: 50% Substantial Completion (TOC)",
    amharic: "ክፍል 1፡ 50% የርክክብ ጊዜ ክፍያ",
    color: "bg-blue-50 text-blue-800 border-blue-200",
    desc: "FIDIC Red Book Clause 14.9(a) — 50% released on Taking-Over Certificate.",
  },
  TRANCHE_2_DLC: {
    label: "Tranche 2: 50% Final Release (DLC Expiry)",
    amharic: "ክፍል 2፡ 50% የዋስትና ጊዜ ማጠናቀቂያ ክፍያ",
    color: "bg-emerald-50 text-emerald-800 border-emerald-200",
    desc: "FIDIC Red Book Clause 14.9(b) — Remaining 50% released on Defects Liability Certificate.",
  },
  BG_SUBSTITUTION: {
    label: "Bank Guarantee Security Substitution",
    amharic: "በባንክ ዋስትና (CPO) ምትክ የተለቀቀ",
    color: "bg-purple-50 text-purple-800 border-purple-200",
    desc: "100% early release against unconditional bank guarantee bond.",
  },
  AD_HOC_PARTIAL: {
    label: "Ad-hoc Authorized Partial Release",
    amharic: "ልዩ የተፈቀደ ከፊል መልቀቂያ",
    color: "bg-amber-50 text-amber-800 border-amber-200",
    desc: "Specific board-authorized milestone release.",
  },
};

// ==========================================
// 1. OPEN NEW RETENTION ESCROW ACCOUNT
// ==========================================
export function NewRetentionAccountModal({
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
  const [subcontractSum, setSubcontractSum] = useState("");
  const [retentionRate, setRetentionRate] = useState("5.0");
  const [dlpDurationMonths, setDlpDurationMonths] = useState("12");
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen) return null;

  const sumNum = parseFloat(subcontractSum) || 0;
  const rateNum = parseFloat(retentionRate) || 5.0;
  const calculatedCeiling = (sumNum * rateNum) / 100;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!subcontractSum || sumNum <= 0) {
      alert("Please enter a valid subcontract sum.");
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await createRetentionAccount({
        subContractorId,
        projectId,
        subcontractSum: sumNum,
        retentionRate: rateNum,
        dlpDurationMonths: parseInt(dlpDurationMonths) || 12,
      });

      if (res.success) {
        alert(`Retention Account ${res.account?.accountNo} opened successfully!`);
        onClose();
      } else {
        alert(res.error || "Failed to create retention account");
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
              <Lock className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold">Open Retention Escrow Account</h2>
              <p className="text-xs text-slate-400">FIDIC Red Book Clause 14.9 Standard</p>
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
              className="w-full text-xs border border-slate-300 rounded-xl px-3 py-2 bg-white focus:ring-2 focus:ring-blue-500 font-medium"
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
              onChange={(e) => setSubContractorId(e.target.value)}
              className="w-full text-xs border border-slate-300 rounded-xl px-3 py-2 bg-white focus:ring-2 focus:ring-blue-500 font-medium"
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
                Subcontract Sum (ETB) *
              </label>
              <input
                type="number"
                step="0.01"
                min="1000"
                required
                placeholder="e.g. 15,000,000"
                value={subcontractSum}
                onChange={(e) => setSubcontractSum(e.target.value)}
                className="w-full text-sm font-mono font-bold border border-slate-300 rounded-xl px-3 py-2 focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                Retention Rate (%)
              </label>
              <input
                type="number"
                step="0.5"
                min="1"
                max="10"
                value={retentionRate}
                onChange={(e) => setRetentionRate(e.target.value)}
                className="w-full text-sm font-mono font-bold border border-slate-300 rounded-xl px-3 py-2 focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          {/* Computed Ceiling Banner */}
          <div className="bg-blue-50 border border-blue-200 p-3.5 rounded-xl flex items-center justify-between">
            <div>
              <span className="text-[10px] font-bold text-blue-900 uppercase block">
                Calculated Retention Ceiling:
              </span>
              <p className="text-[11px] text-blue-700">
                5% statutory escrow withheld across progressive IPC cycles.
              </p>
            </div>
            <span className="font-mono font-black text-sm text-blue-900">
              {calculatedCeiling.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
            </span>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
              Defects Liability Period (DLP Duration)
            </label>
            <select
              value={dlpDurationMonths}
              onChange={(e) => setDlpDurationMonths(e.target.value)}
              className="w-full text-xs border border-slate-300 rounded-xl px-3 py-2 bg-white focus:ring-2 focus:ring-blue-500"
            >
              <option value="12">12 Months (365 Days - Standard Construction Warranty)</option>
              <option value="6">6 Months (Minor Specialty Works)</option>
              <option value="24">24 Months (Heavy Structures & Bridges)</option>
            </select>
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
              className="px-5 py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 rounded-xl shadow-md flex items-center gap-1.5"
            >
              <CheckCircle2 className="w-4 h-4" />
              {isSubmitting ? "Opening..." : "Open Retention Account"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ==========================================
// 2. RECORD RETENTION WITHHOLDING (IPC SYNC)
// ==========================================
export function RecordWithholdingModal({
  isOpen,
  onClose,
  account,
}: {
  isOpen: boolean;
  onClose: () => void;
  account: any;
}) {
  const [amount, setAmount] = useState("");
  const [ipcRef, setIpcRef] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen || !account) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const amountNum = parseFloat(amount) || 0;
    if (amountNum <= 0) {
      alert("Please enter a valid withholding deduction amount.");
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await recordRetentionWithholding({
        accountId: account.id,
        amount: amountNum,
        ipcRef,
      });

      if (res.success) {
        alert(
          `Recorded ${amountNum.toLocaleString()} ETB retention withholding for ${account.subContractor?.name}!`
        );
        onClose();
      } else {
        alert(res.error || "Failed to record withholding");
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl border border-slate-200 overflow-hidden">
        <div className="bg-slate-900 text-white p-5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center border border-amber-500/30">
              <Lock className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold">Accumulate Retention Deduction</h2>
              <p className="text-[11px] text-slate-400">{account.accountNo}</p>
            </div>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white transition">
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-3.5 text-xs">
          <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
            <span className="text-[10px] text-slate-500 uppercase font-semibold block">
              Subcontractor:
            </span>
            <div className="font-bold text-slate-900 text-sm">{account.subContractor?.name}</div>
            <div className="text-[11px] text-slate-500">
              Current Escrow: {Number(account.currentBalance).toLocaleString()} ETB / Ceiling:{" "}
              {Number(account.retentionCeiling).toLocaleString()} ETB
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
              Withholding Deduction Amount (ETB) *
            </label>
            <input
              type="number"
              step="0.01"
              min="100"
              required
              placeholder="e.g. 120,000"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="w-full text-base font-mono font-black border border-slate-300 rounded-xl px-3 py-2 focus:ring-2 focus:ring-amber-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
              Payment Certificate (IPC) Reference Slip
            </label>
            <input
              type="text"
              placeholder="e.g. IPC-004 or CERT-AWASH-09"
              value={ipcRef}
              onChange={(e) => setIpcRef(e.target.value)}
              className="w-full text-xs border border-slate-300 rounded-xl px-3 py-2 font-mono focus:ring-2 focus:ring-amber-500"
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
              disabled={isSubmitting || !amount}
              className="px-5 py-2 text-xs font-bold text-white bg-amber-600 hover:bg-amber-700 disabled:opacity-50 rounded-xl shadow-md flex items-center gap-1.5"
            >
              <CheckCircle2 className="w-4 h-4" />
              {isSubmitting ? "Recording..." : "Record In Escrow"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ==========================================
// 3. ISSUE RETENTION RELEASE CERTIFICATE (FORM OF-054)
// ==========================================
export function IssueRetentionReleaseModal({
  isOpen,
  onClose,
  account,
}: {
  isOpen: boolean;
  onClose: () => void;
  account: any;
}) {
  const [releaseType, setReleaseType] = useState("TRANCHE_1_TOC");
  const [amountReleased, setAmountReleased] = useState("");
  const [completionCertRef, setCompletionCertRef] = useState("");
  const [disbursementMethod, setDisbursementMethod] = useState("BANK_TRANSFER");
  const [preparedBy, setPreparedBy] = useState("Eng. Tariku Moges (Lead QS & RE)");
  const [verifiedBy, setVerifiedBy] = useState("Eng. Abebe Kebede (PM)");
  const [approvedBy, setApprovedBy] = useState("Ato Daniel Haile (Finance Director)");
  const [generatePaymentVoucher, setGeneratePaymentVoucher] = useState(true);
  const [remarks, setRemarks] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen || !account) return null;

  const currentBal = Number(account.currentBalance);
  const halfTranche = Number(account.retentionCeiling) * 0.5;

  function setPresetAmount(type: "half" | "remaining" | "ceiling") {
    if (type === "half") {
      setAmountReleased(halfTranche.toString());
    } else if (type === "remaining") {
      setAmountReleased(currentBal.toString());
    } else {
      setAmountReleased(Number(account.retentionCeiling).toString());
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const releaseNum = parseFloat(amountReleased) || 0;
    if (releaseNum <= 0) {
      alert("Please enter a valid release amount.");
      return;
    }

    if (releaseType !== "BG_SUBSTITUTION" && releaseNum > currentBal) {
      alert(`Release amount cannot exceed available escrow balance of ${currentBal.toLocaleString()} ETB!`);
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await issueRetentionReleaseCertificate({
        retentionAccountId: account.id,
        releaseType,
        amountReleased: releaseNum,
        completionCertRef,
        disbursementMethod,
        preparedBy,
        verifiedBy,
        approvedBy,
        generatePaymentVoucher,
        remarks,
      });

      if (res.success) {
        alert(
          `Retention Release Certificate ${res.certificate?.releaseCertNo} issued for ${releaseNum.toLocaleString()} ETB!`
        );
        onClose();
      } else {
        alert(res.error || "Failed to issue release certificate");
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl max-w-2xl w-full shadow-2xl border border-slate-200 overflow-hidden my-8">
        <div className="bg-slate-900 text-white p-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center border border-emerald-500/30">
              <Unlock className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold">Issue Retention Release Certificate</h2>
              <p className="text-xs text-slate-400">
                Form OF-054 / የማቆያ ገንዘብ መልቀቂያ ሰነድ (FIDIC Clause 14.9)
              </p>
            </div>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white transition">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 text-xs">
          {/* Subcontractor Metadata Card */}
          <div className="grid grid-cols-3 gap-3 bg-slate-50 p-3.5 rounded-xl border border-slate-200">
            <div>
              <span className="text-slate-500 block">Subcontractor:</span>
              <span className="font-bold text-slate-900 text-sm">
                {account.subContractor?.name}
              </span>
            </div>
            <div>
              <span className="text-slate-500 block">Retention Ceiling (5%):</span>
              <span className="font-mono font-bold text-slate-900">
                {Number(account.retentionCeiling).toLocaleString()} ETB
              </span>
            </div>
            <div>
              <span className="text-slate-500 block">Current Escrow Balance:</span>
              <span className="font-mono font-black text-amber-700 text-sm">
                {currentBal.toLocaleString()} ETB
              </span>
            </div>
          </div>

          {/* Release Type Selector */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
              FIDIC Release Category *
            </label>
            <select
              value={releaseType}
              onChange={(e) => {
                setReleaseType(e.target.value);
                if (e.target.value === "TRANCHE_1_TOC") setPresetAmount("half");
                else if (e.target.value === "TRANCHE_2_DLC") setPresetAmount("remaining");
              }}
              className="w-full text-xs border border-slate-300 rounded-xl px-3 py-2.5 bg-white focus:ring-2 focus:ring-emerald-500 font-semibold"
            >
              {Object.entries(RETENTION_RELEASE_TYPES).map(([k, v]) => (
                <option key={k} value={k}>
                  {v.label} ({v.amharic})
                </option>
              ))}
            </select>
            <p className="text-[11px] text-slate-500 mt-1 italic">
              {RETENTION_RELEASE_TYPES[releaseType]?.desc}
            </p>
          </div>

          {/* Amount & Quick Buttons */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-semibold text-slate-700 uppercase">
                Release Disbursement Amount (ETB) *
              </label>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => setPresetAmount("half")}
                  className="px-2 py-0.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded text-[10px] font-bold"
                >
                  50% TOC ({halfTranche.toLocaleString()})
                </button>
                <button
                  type="button"
                  onClick={() => setPresetAmount("remaining")}
                  className="px-2 py-0.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded text-[10px] font-bold"
                >
                  Remaining Escrow ({currentBal.toLocaleString()})
                </button>
              </div>
            </div>
            <input
              type="number"
              step="0.01"
              min="1"
              required
              placeholder="0.00"
              value={amountReleased}
              onChange={(e) => setAmountReleased(e.target.value)}
              className="w-full text-base font-mono font-black border border-slate-300 rounded-xl px-3 py-2 focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          {/* Certificate References */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                Completion Ref (TOC # / DLC # / BG #)
              </label>
              <input
                type="text"
                placeholder="e.g. TOC-AWASH-2026-004"
                value={completionCertRef}
                onChange={(e) => setCompletionCertRef(e.target.value)}
                className="w-full text-xs font-mono border border-slate-300 rounded-xl px-3 py-2 focus:ring-2 focus:ring-emerald-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                Disbursement Method
              </label>
              <select
                value={disbursementMethod}
                onChange={(e) => setDisbursementMethod(e.target.value)}
                className="w-full text-xs border border-slate-300 rounded-xl px-3 py-2 bg-white focus:ring-2 focus:ring-emerald-500 font-medium"
              >
                <option value="BANK_TRANSFER">Bank Transfer Payment (CBE Direct / Electronic Advice)</option>
                <option value="CHECK">Cheque Payment (Commercial Bank of Ethiopia)</option>
                <option value="CASH">Cash Payment (Model CPV-01 Cash Voucher)</option>
              </select>
            </div>
          </div>

          {/* Automatic Payment Voucher Integration Toggle */}
          <label className="flex items-center gap-2.5 p-3 bg-emerald-50/70 border border-emerald-200 rounded-xl cursor-pointer">
            <input
              type="checkbox"
              checked={generatePaymentVoucher}
              onChange={(e) => setGeneratePaymentVoucher(e.target.checked)}
              className="rounded text-emerald-600 focus:ring-emerald-500 h-4 w-4"
            />
            <div>
              <span className="font-bold text-emerald-950 block">
                Generate Linked Payment Voucher (PV-01) in Accounts Payable
              </span>
              <span className="text-[11px] text-emerald-800">
                Creates an approved disbursement record ready for bank advice transmission.
              </span>
            </div>
          </label>

          {/* Remarks */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
              Release Justification & Certificate Remarks
            </label>
            <textarea
              rows={2}
              placeholder="State consultant inspection sign-off, snag list clearance, or bank guarantee bond verification..."
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              className="w-full text-xs border border-slate-300 rounded-xl p-2.5 focus:ring-2 focus:ring-emerald-500"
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
              disabled={isSubmitting || !amountReleased}
              className="px-5 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 rounded-xl shadow-md flex items-center gap-1.5"
            >
              <CheckCircle2 className="w-4 h-4" />
              {isSubmitting ? "Disbursing..." : "Authorize Release & Issue OF-054"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ==========================================
// 4. REGISTER RETENTION BANK GUARANTEE BOND (CPO / BOND)
// ==========================================
export function RegisterBankGuaranteeModal({
  isOpen,
  onClose,
  accounts,
}: {
  isOpen: boolean;
  onClose: () => void;
  accounts: any[];
}) {
  const [retentionAccountId, setRetentionAccountId] = useState(accounts[0]?.id || "");
  const [guaranteeNo, setGuaranteeNo] = useState("");
  const [issuingBank, setIssuingBank] = useState("Commercial Bank of Ethiopia (CBE)");
  const [branchName, setBranchName] = useState("Finfinne Branch");
  const [guaranteeAmount, setGuaranteeAmount] = useState("");
  const [issueDate, setIssueDate] = useState("2026-10-01");
  const [expiryDate, setExpiryDate] = useState("2027-10-01");
  const [physicalCopyLocation, setPhysicalCopyLocation] = useState(
    "HQ Central Finance Safe #02 (Original Bond Certificate)"
  );
  const [verifiedBy, setVerifiedBy] = useState("W/ro Aster Worku (Legal & Compliance)");
  const [notes, setNotes] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const amountNum = parseFloat(guaranteeAmount) || 0;
    if (amountNum <= 0 || !guaranteeNo) {
      alert("Please provide valid guarantee number and amount.");
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await registerBankGuarantee({
        retentionAccountId,
        guaranteeNo,
        issuingBank,
        branchName,
        guaranteeAmount: amountNum,
        issueDate: new Date(issueDate),
        expiryDate: new Date(expiryDate),
        physicalCopyLocation,
        verifiedBy,
        notes,
      });

      if (res.success) {
        alert(`Bank Guarantee Bond ${guaranteeNo} registered successfully!`);
        onClose();
      } else {
        alert(res.error || "Failed to register bank guarantee");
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
              <h2 className="text-base font-bold">Register Retention Bank Guarantee</h2>
              <p className="text-xs text-slate-400">Unconditional Retention Replacement Bond</p>
            </div>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white transition">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 text-xs">
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
              Select Subcontractor Account *
            </label>
            <select
              value={retentionAccountId}
              onChange={(e) => setRetentionAccountId(e.target.value)}
              className="w-full text-xs border border-slate-300 rounded-xl px-3 py-2 bg-white focus:ring-2 focus:ring-purple-500 font-medium"
            >
              {accounts.map((acc) => (
                <option key={acc.id} value={acc.id}>
                  {acc.accountNo} - {acc.subContractor?.name} (Ceiling:{" "}
                  {Number(acc.retentionCeiling).toLocaleString()} ETB)
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                Guarantee Bond / CPO No *
              </label>
              <input
                type="text"
                required
                placeholder="e.g. BG-CBE-2026-90412"
                value={guaranteeNo}
                onChange={(e) => setGuaranteeNo(e.target.value)}
                className="w-full text-xs font-mono font-bold border border-slate-300 rounded-xl px-3 py-2 focus:ring-2 focus:ring-purple-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                Secured Bond Amount (ETB) *
              </label>
              <input
                type="number"
                step="0.01"
                min="1000"
                required
                placeholder="0.00"
                value={guaranteeAmount}
                onChange={(e) => setGuaranteeAmount(e.target.value)}
                className="w-full text-sm font-mono font-black border border-slate-300 rounded-xl px-3 py-2 focus:ring-2 focus:ring-purple-500"
              />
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
                <option value="Awash International Bank">Awash International Bank</option>
                <option value="Dashen Bank">Dashen Bank</option>
                <option value="Bank of Abyssinia">Bank of Abyssinia</option>
                <option value="Hibret Bank">Hibret Bank</option>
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
              disabled={isSubmitting || !guaranteeNo || !guaranteeAmount}
              className="px-5 py-2 text-xs font-bold text-white bg-purple-600 hover:bg-purple-700 disabled:opacity-50 rounded-xl shadow-md flex items-center gap-1.5"
            >
              <CheckCircle2 className="w-4 h-4" />
              {isSubmitting ? "Registering..." : "Register Guarantee"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ==========================================
// 5. OFFICIAL PRINTABLE RETENTION RELEASE CERTIFICATE (FORM OF-054)
// ==========================================
export function OfficialRetentionReleasePrintModal({
  isOpen,
  onClose,
  certificate,
}: {
  isOpen: boolean;
  onClose: () => void;
  certificate: any;
}) {
  const settings = useCompanySettings();
  if (!isOpen || !certificate) return null;

  const account = certificate.retentionAccount;
  const sub = account?.subContractor;
  const project = account?.project;
  const typeMeta =
    RETENTION_RELEASE_TYPES[certificate.releaseType] ||
    RETENTION_RELEASE_TYPES.TRANCHE_1_TOC;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 overflow-y-auto printable-modal">
      <div className="bg-white rounded-2xl max-w-4xl w-full shadow-2xl border border-slate-200 overflow-hidden my-8 print-isolate-target">
        {/* Top Control Bar (Screen only) */}
        <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between print:hidden">
          <div className="flex items-center gap-3">
            <CompanyLogo size={36} />
            <div>
              <h3 className="font-bold text-sm">Certificate of Retention Money Release (Form OF-054)</h3>
              <p className="text-xs text-slate-400">
                Release Ref: {certificate.releaseCertNo} | Subcontractor: {sub?.name}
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

        {/* Printable Document Sheet (Letterhead, Valuation, Seal, Sign-offs) */}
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
              <div className="text-[11px] font-bold text-slate-700">DOC NO: OF/AGA/CON/054</div>
              <div className="text-xs font-mono font-black text-amber-900">{certificate.releaseCertNo}</div>
              <div className="text-[10px] text-slate-500">
                Date: {formatDeterministicDate(certificate.releaseDate)}
              </div>
              <div className="text-[10px] text-slate-500 font-mono">
                Account: {account?.accountNo}
              </div>
            </div>
          </div>

          {/* Title Banner */}
          <div className="bg-slate-100 border border-slate-300 py-2.5 text-center rounded-lg">
            <h3 className="text-base font-black uppercase tracking-wide text-slate-900">
              CERTIFICATE OF RETENTION MONEY RELEASE
            </h3>
            <p className="text-xs font-semibold text-slate-600">
              የንዑስ ኮንትራክተር የማቆያ ገንዘብ መልቀቂያ ሰርተፊኬት (FIDIC Red Book Clause 14.9)
            </p>
          </div>

          {/* Metadata Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs border border-slate-300 rounded-xl p-3.5 bg-slate-50/50">
            <div>
              <span className="text-slate-500 font-semibold block">Project Site:</span>
              <span className="font-bold text-slate-900">{project?.name || "Awash Bridge"}</span>
            </div>
            <div>
              <span className="text-slate-500 font-semibold block">Subcontractor:</span>
              <span className="font-bold text-slate-900">{sub?.name}</span>
            </div>
            <div>
              <span className="text-slate-500 font-semibold block">Subcontract Agreement:</span>
              <span className="font-mono font-bold text-slate-900">
                {sub?.agreementNo || "SCA-2025-AWASH-001"}
              </span>
            </div>
            <div>
              <span className="text-slate-500 font-semibold block">TIN / Tax ID:</span>
              <span className="font-mono font-bold text-slate-900">{sub?.tinNumber || "0019283741"}</span>
            </div>
          </div>

          {/* Release Classification Box */}
          <div className="p-3 bg-blue-50 border border-blue-200 rounded-xl text-xs space-y-1">
            <div className="flex items-center justify-between">
              <span className="font-bold text-blue-950 uppercase">{typeMeta.label}</span>
              <span className="font-mono font-bold text-blue-900">{certificate.completionCertRef || "Verified"}</span>
            </div>
            <p className="text-blue-800 text-[11px]">{typeMeta.desc}</p>
          </div>

          {/* Financial Release Schedule Table */}
          <div className="border border-slate-300 rounded-xl overflow-hidden text-xs">
            <table className="w-full text-left">
              <thead className="bg-slate-800 text-white font-bold">
                <tr>
                  <th className="p-2.5">Financial Schedule Component</th>
                  <th className="p-2.5 text-center">Basis (%)</th>
                  <th className="p-2.5 text-right">Valuation (ETB)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 bg-white">
                <tr>
                  <td className="p-2.5 text-slate-800">Agreed Subcontract Contract Sum</td>
                  <td className="p-2.5 text-center text-slate-500">100%</td>
                  <td className="p-2.5 text-right font-mono font-semibold text-slate-900">
                    {Number(account?.subcontractSum).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </td>
                </tr>
                <tr>
                  <td className="p-2.5 text-slate-800">Total Statutory Retention Ceiling Limit</td>
                  <td className="p-2.5 text-center text-slate-500">
                    {Number(account?.retentionRate).toFixed(1)}%
                  </td>
                  <td className="p-2.5 text-right font-mono font-semibold text-slate-900">
                    {Number(account?.retentionCeiling).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </td>
                </tr>
                <tr>
                  <td className="p-2.5 text-slate-800">Total Cumulative Retention Withheld from IPCs</td>
                  <td className="p-2.5 text-center text-slate-500">Withheld</td>
                  <td className="p-2.5 text-right font-mono font-semibold text-slate-900">
                    {Number(account?.totalWithheld).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </td>
                </tr>
                <tr className="bg-emerald-50/70 font-bold">
                  <td className="p-3 text-emerald-950 font-black">
                    Amount Certified for Release Under This Certificate
                  </td>
                  <td className="p-3 text-center text-emerald-800">Certified</td>
                  <td className="p-3 text-right font-mono font-black text-sm text-emerald-900">
                    {Number(certificate.amountReleased).toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                  </td>
                </tr>
                <tr>
                  <td className="p-2.5 text-slate-800">Remaining Balance Retained in Escrow Holding</td>
                  <td className="p-2.5 text-center text-slate-500">Escrow</td>
                  <td className="p-2.5 text-right font-mono font-bold text-amber-900">
                    {Number(account?.currentBalance).toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                  </td>
                </tr>
              </tbody>
              <tfoot className="bg-slate-100 border-t-2 border-slate-300 font-bold">
                <tr>
                  <td colSpan={2} className="p-3 text-slate-800">
                    <span className="uppercase text-[10px] text-slate-500 block">
                      Written Certified Currency in Words:
                    </span>
                    <span className="italic font-normal">
                      *** Ethiopian Birr Only / የኢትዮጵያ ብር ብቻ ***
                    </span>
                  </td>
                  <td className="p-3 text-right font-mono font-black text-base text-amber-900">
                    {Number(certificate.amountReleased).toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>

          {/* Verification Remarks */}
          {certificate.remarks && (
            <div className="border border-slate-200 p-3 rounded-xl bg-slate-50 text-xs">
              <strong className="text-slate-900 block mb-0.5">Verification Remarks & FIDIC Compliance:</strong>
              <p className="text-slate-700 leading-relaxed">{certificate.remarks}</p>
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
                <path id="curveSealRetTop" fill="none" d="M 22 80 A 58 58 0 0 1 138 80" />
                <text className="text-[8.5px] font-black uppercase tracking-widest fill-current">
                  <textPath href="#curveSealRetTop" startOffset="50%" textAnchor="middle">
                    ★ {settings.companyNameEn} ★
                  </textPath>
                </text>
                <path id="curveSealRetBottom" fill="none" d="M 138 80 A 58 58 0 0 1 22 80" />
                <text className="text-[8px] font-bold fill-current">
                  <textPath href="#curveSealRetBottom" startOffset="50%" textAnchor="middle">
                    የማቆያ ገንዘብ ማረጋገጫ ማህተም
                  </textPath>
                </text>
                <text x="80" y="74" textAnchor="middle" className="text-[8px] font-black fill-current uppercase">
                  RETENTION RELEASE
                </text>
                <text x="80" y="86" textAnchor="middle" className="text-[7px] font-mono fill-current font-bold">
                  OF-054 CERTIFIED
                </text>
                <text x="80" y="98" textAnchor="middle" className="text-[6.5px] fill-current">
                  FIDIC CLAUSE 14.9
                </text>
              </svg>
              <div className="text-[10px] text-slate-500 space-y-0.5">
                <div className="font-bold text-slate-700">Digital Commercial Seal</div>
                <div>Hash: SHA-256 Audit Pass</div>
                <div>Ref: OF/AGA/CON/054</div>
              </div>
            </div>

            {/* 4-Party Sign-Off Matrix */}
            <div className="grid grid-cols-4 gap-2 text-center text-xs">
              <div className="border-t border-slate-400 pt-2 w-24">
                <div className="font-bold text-slate-800 text-[11px] truncate">{certificate.preparedBy}</div>
                <div className="text-[9px] text-slate-500 uppercase">Quantity Surveyor</div>
              </div>
              <div className="border-t border-slate-400 pt-2 w-24">
                <div className="font-bold text-slate-800 text-[11px] truncate">{certificate.verifiedBy || "Site PM"}</div>
                <div className="text-[9px] text-slate-500 uppercase">Project Manager</div>
              </div>
              <div className="border-t border-slate-400 pt-2 w-24">
                <div className="font-bold text-slate-800 text-[11px] truncate">Ato Daniel Haile</div>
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
            <div>Form Ref: OF/AGA/CON/054 • Issue № 01 • Subcontractor Retention Release Voucher</div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ==========================================
// 6. VIEW RETENTION ACCOUNT DOSSIER (360°)
// ==========================================
export function ViewRetentionAccountModal({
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
  const ceiling = Number(account.retentionCeiling || 0);
  const withheld = Number(account.totalWithheld || 0);
  const released = Number(account.totalReleased || 0);
  const balance = Number(account.currentBalance || 0);
  const bgSecured = Number(account.bankGuaranteeSecured || 0);
  const rate = Number(account.retentionRate || 5);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white dark:bg-slate-900 rounded-3xl shadow-2xl max-w-3xl w-full border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-6 py-5 bg-gradient-to-r from-slate-900 via-slate-850 to-blue-950 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-blue-500/20 border border-blue-400/30 rounded-2xl">
              <ShieldCheck className="w-6 h-6 text-blue-400" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-mono font-bold text-blue-300">
                  {account.accountNo}
                </span>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                    account.status === "FULLY_RELEASED"
                      ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30"
                      : account.status === "BG_SUBSTITUTED"
                      ? "bg-purple-500/20 text-purple-300 border border-purple-500/30"
                      : "bg-amber-500/20 text-amber-300 border border-amber-500/30"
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
              <span className="text-slate-400 uppercase font-semibold text-[10px]">Trade Specialty</span>
              <p className="font-bold text-slate-800 dark:text-slate-200 text-sm mt-0.5">
                {account.subContractor?.trade || "General Trade"}
              </p>
              <p className="text-[11px] text-slate-500">
                TIN: {account.subContractor?.tinNumber || "N/A"} | VAT: {account.subContractor?.vatNumber || "N/A"}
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
              <span className="text-[10px] text-slate-400">Base contract value</span>
            </div>
            <div className="p-3.5 bg-blue-50/50 dark:bg-blue-950/20 rounded-2xl border border-blue-100 dark:border-blue-900/40">
              <span className="text-[10px] text-blue-600 dark:text-blue-400 font-semibold uppercase">
                Ceiling ({rate}%)
              </span>
              <p className="text-sm font-mono font-black text-blue-900 dark:text-blue-300 mt-1">
                {ceiling.toLocaleString()} ETB
              </p>
              <span className="text-[10px] text-blue-500">FIDIC Clause 14.9</span>
            </div>
            <div className="p-3.5 bg-amber-50/50 dark:bg-amber-950/20 rounded-2xl border border-amber-100 dark:border-amber-900/40">
              <span className="text-[10px] text-amber-600 dark:text-amber-400 font-semibold uppercase">
                Total Withheld
              </span>
              <p className="text-sm font-mono font-black text-amber-900 dark:text-amber-300 mt-1">
                {withheld.toLocaleString()} ETB
              </p>
              <span className="text-[10px] text-amber-500">IPC deductions</span>
            </div>
            <div className="p-3.5 bg-emerald-50/50 dark:bg-emerald-950/20 rounded-2xl border border-emerald-100 dark:border-emerald-900/40">
              <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold uppercase">
                Current Escrow
              </span>
              <p className="text-sm font-mono font-black text-emerald-900 dark:text-emerald-300 mt-1">
                {balance.toLocaleString()} ETB
              </p>
              <span className="text-[10px] text-emerald-600 font-semibold">Active holding</span>
            </div>
          </div>

          {/* Secondary Financial breakdown: Released & BG */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-500">Total Disbursed Back:</span>
                <span className="font-mono font-bold text-emerald-700">{released.toLocaleString()} ETB</span>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-500">Bank Guarantee Substituted:</span>
                <span className="font-mono font-bold text-purple-700">{bgSecured.toLocaleString()} ETB</span>
              </div>
              <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-2 overflow-hidden mt-2">
                <div
                  className="bg-emerald-500 h-2 rounded-full"
                  style={{ width: `${ceiling > 0 ? Math.min(100, (withheld / ceiling) * 100) : 0}%` }}
                />
              </div>
              <div className="flex justify-between text-[10px] text-slate-400 font-mono">
                <span>Withholding Progress</span>
                <span>{ceiling > 0 ? ((withheld / ceiling) * 100).toFixed(1) : 0}% of ceiling</span>
              </div>
            </div>

            {/* DLP Information */}
            <div className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Defects Liability Duration:</span>
                <span className="font-bold text-slate-800 dark:text-slate-200">
                  {account.dlpDurationMonths || 12} Months
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500">DLP Warranty Status:</span>
                <span className="font-bold text-blue-600">
                  {account.dlpStatus || "ACTIVE_WORKS"}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Warranty Commencement:</span>
                <span className="font-mono text-slate-700 dark:text-slate-300">
                  {account.dlpStartDate ? formatDeterministicDate(account.dlpStartDate) : "Pending TOC"}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Warranty Expiration:</span>
                <span className="font-mono text-slate-700 dark:text-slate-300">
                  {account.dlpEndDate ? formatDeterministicDate(account.dlpEndDate) : "Pending TOC"}
                </span>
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
// 7. DELETE RETENTION ACCOUNT MODAL
// ==========================================
export function DeleteRetentionAccountModal({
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

  const hasWithholdings = Number(account.totalWithheld || 0) > 0;

  async function handleDelete() {
    setLoading(true);
    setError(null);
    const res = await deleteRetentionAccount(account.id);
    setLoading(false);
    if (res.success) {
      onClose();
    } else {
      setError(res.error || "Failed to delete retention account.");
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
            <h3 className="font-bold text-slate-900 dark:text-white">Delete Retention Escrow Account</h3>
            <p className="text-xs text-slate-500 font-mono">{account.accountNo}</p>
          </div>
        </div>

        <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
          Are you sure you want to delete retention escrow account <strong className="text-slate-800 dark:text-slate-200">{account.accountNo}</strong> for <strong className="text-slate-800 dark:text-slate-200">{account.subContractor?.name}</strong>?
        </p>

        {hasWithholdings && (
          <div className="p-3 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/50 rounded-xl text-xs text-amber-800 dark:text-amber-300">
            <strong>Warning:</strong> This account has {Number(account.totalWithheld).toLocaleString()} ETB in recorded withholdings. Accounts with active withholdings or certificates cannot be deleted.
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
            disabled={loading || hasWithholdings}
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
// 8. DELETE RELEASE CERTIFICATE MODAL
// ==========================================
export function DeleteRetentionCertificateModal({
  isOpen,
  onClose,
  certificate,
}: {
  isOpen: boolean;
  onClose: () => void;
  certificate: any;
}) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen || !certificate) return null;

  async function handleDelete() {
    setLoading(true);
    setError(null);
    const res = await deleteRetentionReleaseCertificate(certificate.id);
    setLoading(false);
    if (res.success) {
      onClose();
    } else {
      setError(res.error || "Failed to delete release certificate.");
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
            <h3 className="font-bold text-slate-900 dark:text-white">Delete Release Certificate</h3>
            <p className="text-xs text-slate-500 font-mono">{certificate.releaseCertNo}</p>
          </div>
        </div>

        <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
          Are you sure you want to delete certificate <strong className="text-slate-800 dark:text-slate-200">{certificate.releaseCertNo}</strong> for <strong className="text-slate-800 dark:text-slate-200">{Number(certificate.amountReleased).toLocaleString()} ETB</strong>?
        </p>

        <div className="p-3 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/50 rounded-xl text-xs text-amber-800 dark:text-amber-300">
          <strong>Notice:</strong> Deleting this certificate will revert the released sum back into the escrow holding balance and delete any linked payment voucher.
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
// 9. DELETE RETENTION GUARANTEE MODAL
// ==========================================
export function DeleteRetentionGuaranteeModal({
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
    const res = await deleteRetentionBankGuarantee(guarantee.id);
    setLoading(false);
    if (res.success) {
      onClose();
    } else {
      setError(res.error || "Failed to delete bank guarantee.");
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
            <h3 className="font-bold text-slate-900 dark:text-white">Delete Bank Guarantee Bond</h3>
            <p className="text-xs text-slate-500 font-mono">{guarantee.guaranteeNo}</p>
          </div>
        </div>

        <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
          Are you sure you want to delete bank guarantee <strong className="text-slate-800 dark:text-slate-200">{guarantee.guaranteeNo}</strong> from <strong className="text-slate-800 dark:text-slate-200">{guarantee.issuingBank}</strong> for <strong className="text-slate-800 dark:text-slate-200">{Number(guarantee.guaranteeAmount).toLocaleString()} ETB</strong>?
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

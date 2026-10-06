"use client";

import { useState } from "react";
import {
  X,
  Plus,
  Receipt,
  Printer,
  AlertTriangle,
  CheckCircle2,
  DollarSign,
  Wallet,
  ShieldCheck,
  Building2,
  User,
  FileText,
  ArrowRight,
  RefreshCw,
  Scale,
} from "lucide-react";
import { CompanyLogo } from "@/components/common/CompanyLogo";
import { formatDeterministicDate } from "@/lib/dateUtils";
import {
  issuePettyCashVoucher,
  requestImprestReplenishment,
  approveAndDisburseReplenishment,
  reconcileCashCount,
  createSiteImprestFloat,
} from "./actions";

// Category metadata
export const PETTY_CASH_CATEGORIES: Record<
  string,
  { label: string; amharic: string; color: string }
> = {
  EMERGENCY_PARTS: {
    label: "Emergency Machinery Parts & Fittings",
    amharic: "አስቸኳይ የመለዋወጫ ዕቃዎች",
    color: "bg-red-50 text-red-700 border-red-200",
  },
  SITE_RATIONS: {
    label: "Site Camp Provisions & Mess Rations",
    amharic: "የካምፕ ምግብና የሠራተኞች አቅርቦት",
    color: "bg-amber-50 text-amber-700 border-amber-200",
  },
  LOCAL_TRANSPORT_FUEL: {
    label: "Emergency Fuel & Convoy Transit",
    amharic: "አስቸኳይ ነዳጅና የትራንስፖርት ወጪ",
    color: "bg-blue-50 text-blue-700 border-blue-200",
  },
  MUNICIPALITY_KEBELE_FEES: {
    label: "Kebele, Municipal & Quarry Toll Fees",
    amharic: "የቀበሌ፣ ማዘጋጃ ቤትና መንገድ ክፍያዎች",
    color: "bg-purple-50 text-purple-700 border-purple-200",
  },
  CASUAL_LABOR: {
    label: "Daily Casual & Emergency Labor",
    amharic: "የዕለት የቀን ሠራተኞች ክፍያ",
    color: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
  MEDICAL_FIRST_AID: {
    label: "First Aid & Clinic Medicines",
    amharic: "የመጀመሪያ ህክምና እርዳታ መድኃኒቶች",
    color: "bg-teal-50 text-teal-700 border-teal-200",
  },
  COMMUNICATIONS_AIRTIME: {
    label: "Site Communications & Internet Top-ups",
    amharic: "የስልክና የኢንተርኔት ካርድ ወጪዎች",
    color: "bg-indigo-50 text-indigo-700 border-indigo-200",
  },
  OTHER: {
    label: "Other Incidental Site Out-of-Pockets",
    amharic: "ልዩ ልዩ ጥቃቅን ወጪዎች",
    color: "bg-slate-50 text-slate-700 border-slate-200",
  },
};

// ==========================================
// 1. ISSUE PETTY CASH VOUCHER (FORM OF-042)
// ==========================================
export function NewPettyCashVoucherModal({
  isOpen,
  onClose,
  floats,
}: {
  isOpen: boolean;
  onClose: () => void;
  floats: any[];
}) {
  const [imprestFloatId, setImprestFloatId] = useState(floats[0]?.id || "");
  const [payeeName, setPayeeName] = useState("");
  const [category, setCategory] = useState("EMERGENCY_PARTS");
  const [amount, setAmount] = useState("");
  const [receiptRef, setReceiptRef] = useState("");
  const [description, setDescription] = useState("");
  const [paidBy, setPaidBy] = useState("W/ro Selamawit Bekele (Site Cashier)");
  const [verifiedBy, setVerifiedBy] = useState("Eng. Tariku Moges (Site RE)");
  const [approvedBy, setApprovedBy] = useState("Eng. Abebe Kebede (PM)");
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen) return null;

  const selectedFloat = floats.find((f) => f.id === imprestFloatId) || floats[0];
  const currentCash = Number(selectedFloat?.currentCashBalance || 0);
  const requestedNum = parseFloat(amount) || 0;
  const isOverBalance = requestedNum > currentCash;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (isOverBalance) {
      alert(`Amount exceeds current safe balance of ${currentCash.toLocaleString()} ETB!`);
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await issuePettyCashVoucher({
        imprestFloatId,
        payeeName,
        category,
        description,
        amount: requestedNum,
        receiptRef,
        paidBy,
        verifiedBy,
        approvedBy,
      });

      if (res.success) {
        alert(`Voucher ${res.voucher?.voucherNo} issued successfully!`);
        onClose();
      } else {
        alert(res.error || "Failed to issue voucher");
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl max-w-2xl w-full shadow-2xl border border-slate-200 overflow-hidden my-8">
        {/* Header */}
        <div className="bg-slate-900 text-white p-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center border border-amber-500/30">
              <Receipt className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold">Issue Petty Cash Voucher</h2>
              <p className="text-xs text-slate-400">
                Form OF-042 / የጥቃቅን ወጪ ደረሰኝ ማውጫ ሰነድ
              </p>
            </div>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white transition">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {/* Float Selector & Cash Gauge */}
          <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-slate-700 uppercase">
                Select Site Imprest Float Account *
              </label>
              <span className="text-[11px] font-mono font-bold text-slate-500">
                Ceiling: {Number(selectedFloat?.authorizedCeiling || 0).toLocaleString()} ETB
              </span>
            </div>
            <select
              value={imprestFloatId}
              onChange={(e) => setImprestFloatId(e.target.value)}
              className="w-full text-sm border border-slate-300 rounded-xl px-3 py-2 bg-white focus:ring-2 focus:ring-amber-500 font-medium"
            >
              {floats.map((fl) => (
                <option key={fl.id} value={fl.id}>
                  {fl.floatCode} - {fl.project?.name || "Site"} (Vault: {Number(fl.currentCashBalance).toLocaleString()} ETB)
                </option>
              ))}
            </select>

            <div className="flex items-center justify-between pt-2 border-t border-slate-200 text-xs">
              <span className="text-slate-600">Current Cash in Vault Safe:</span>
              <span
                className={`font-mono font-black text-sm ${
                  currentCash < Number(selectedFloat?.lowFloatThreshold || 40000)
                    ? "text-red-600"
                    : "text-emerald-700"
                }`}
              >
                {currentCash.toLocaleString()} ETB
              </span>
            </div>
          </div>

          {/* Amount & Category */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                Disbursement Amount (ETB) *
              </label>
              <div className="relative">
                <input
                  type="number"
                  step="0.01"
                  min="1"
                  required
                  placeholder="0.00"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className={`w-full text-base font-mono font-black border rounded-xl px-3 py-2 pl-9 focus:ring-2 ${
                    isOverBalance
                      ? "border-red-500 text-red-600 focus:ring-red-400"
                      : "border-slate-300 focus:ring-amber-500"
                  }`}
                />
                <span className="absolute left-3 top-2.5 text-xs font-bold text-slate-400">
                  ETB
                </span>
              </div>
              {isOverBalance && (
                <p className="text-[11px] text-red-600 font-semibold mt-1 flex items-center gap-1">
                  <AlertTriangle className="w-3.5 h-3.5" /> Exceeds available cash in safe!
                </p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                Expense Category *
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full text-xs border border-slate-300 rounded-xl px-3 py-2.5 bg-white focus:ring-2 focus:ring-amber-500 font-medium"
              >
                {Object.entries(PETTY_CASH_CATEGORIES).map(([catKey, val]) => (
                  <option key={catKey} value={catKey}>
                    {val.label} ({val.amharic})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Payee Name & Receipt Reference */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                Payee / Beneficiary Name *
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Alazar Hydraulic Parts, Camp Mess Committee"
                value={payeeName}
                onChange={(e) => setPayeeName(e.target.value)}
                className="w-full text-sm border border-slate-300 rounded-xl px-3 py-2 focus:ring-2 focus:ring-amber-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                Vendor Receipt / Cash Slip Reference
              </label>
              <input
                type="text"
                placeholder="e.g. RCP-ALZ-8819 or Kebele Slip #401"
                value={receiptRef}
                onChange={(e) => setReceiptRef(e.target.value)}
                className="w-full text-sm border border-slate-300 rounded-xl px-3 py-2 focus:ring-2 focus:ring-amber-500 font-mono"
              />
            </div>
          </div>

          {/* Description */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
              Purpose & Operational Justification *
            </label>
            <textarea
              required
              rows={2}
              placeholder="State exact site breakdown reason, machine plate number, or emergency provision requirement..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full text-xs border border-slate-300 rounded-xl p-3 focus:ring-2 focus:ring-amber-500"
            />
          </div>

          {/* 3-Party Authorization Matrix */}
          <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
            <span className="text-[11px] font-bold text-slate-700 uppercase block">
              Authorization & Verification Sign-Off
            </span>
            <div className="grid grid-cols-3 gap-2 text-xs">
              <div>
                <label className="text-[10px] text-slate-500 font-semibold block">Paid By (Cashier)</label>
                <input
                  type="text"
                  value={paidBy}
                  onChange={(e) => setPaidBy(e.target.value)}
                  className="w-full text-[11px] border border-slate-300 rounded-lg p-1.5 bg-white"
                />
              </div>
              <div>
                <label className="text-[10px] text-slate-500 font-semibold block">Verified By (Site RE)</label>
                <input
                  type="text"
                  value={verifiedBy}
                  onChange={(e) => setVerifiedBy(e.target.value)}
                  className="w-full text-[11px] border border-slate-300 rounded-lg p-1.5 bg-white"
                />
              </div>
              <div>
                <label className="text-[10px] text-slate-500 font-semibold block">Approved By (PM)</label>
                <input
                  type="text"
                  value={approvedBy}
                  onChange={(e) => setApprovedBy(e.target.value)}
                  className="w-full text-[11px] border border-slate-300 rounded-lg p-1.5 bg-white"
                />
              </div>
            </div>
          </div>

          {/* Controls */}
          <div className="pt-4 border-t border-slate-200 flex items-center justify-between">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 rounded-xl"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting || isOverBalance || !amount || !payeeName}
              className="px-5 py-2 text-xs font-bold text-white bg-amber-600 hover:bg-amber-700 disabled:opacity-50 rounded-xl shadow-md flex items-center gap-2"
            >
              <CheckCircle2 className="w-4 h-4" />
              {isSubmitting ? "Deducting Float..." : "Disburse Cash & Issue OF-042"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ==========================================
// 2. REQUEST IMPREST REPLENISHMENT (FORM OF-043)
// ==========================================
export function RequestReplenishmentModal({
  isOpen,
  onClose,
  float,
  unsettledVouchers,
}: {
  isOpen: boolean;
  onClose: () => void;
  float: any;
  unsettledVouchers: any[];
}) {
  const [selectedIds, setSelectedIds] = useState<string[]>(
    unsettledVouchers.map((v) => v.id)
  );
  const [requestedBy, setRequestedBy] = useState(
    float?.custodianName || "Site Cashier"
  );
  const [remarks, setRemarks] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen || !float) return null;

  function toggleVoucher(id: string) {
    if (selectedIds.includes(id)) {
      setSelectedIds(selectedIds.filter((item) => item !== id));
    } else {
      setSelectedIds([...selectedIds, id]);
    }
  }

  function toggleSelectAll() {
    if (selectedIds.length === unsettledVouchers.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(unsettledVouchers.map((v) => v.id));
    }
  }

  const selectedTotal = unsettledVouchers
    .filter((v) => selectedIds.includes(v.id))
    .reduce((acc, v) => acc + Number(v.amount), 0);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (selectedIds.length === 0) {
      alert("Select at least one voucher to submit for replenishment.");
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await requestImprestReplenishment({
        imprestFloatId: float.id,
        voucherIds: selectedIds,
        requestedBy,
        remarks,
      });

      if (res.success) {
        alert(
          `Replenishment Request ${res.replenishment?.replenishmentNo} submitted to Head Office for ${selectedTotal.toLocaleString()} ETB!`
        );
        onClose();
      } else {
        alert(res.error || "Failed to submit replenishment request");
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl max-w-3xl w-full shadow-2xl border border-slate-200 overflow-hidden my-8">
        <div className="bg-slate-900 text-white p-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-500/20 text-blue-400 flex items-center justify-center border border-blue-500/30">
              <RefreshCw className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold">Request Imprest Float Replenishment</h2>
              <p className="text-xs text-slate-400">
                Form OF-043 / የጥቃቅን ወጪ ማካካሻ መጠየቂያ ሰነድ
              </p>
            </div>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white transition">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {/* Float Metadata Summary */}
          <div className="grid grid-cols-3 gap-3 bg-slate-50 p-3.5 rounded-xl border border-slate-200 text-xs">
            <div>
              <span className="text-slate-500 block">Float Account:</span>
              <span className="font-bold text-slate-900">{float.floatCode}</span>
            </div>
            <div>
              <span className="text-slate-500 block">Authorized Ceiling:</span>
              <span className="font-mono font-bold text-slate-900">
                {Number(float.authorizedCeiling).toLocaleString()} ETB
              </span>
            </div>
            <div>
              <span className="text-slate-500 block">Current Cash Balance:</span>
              <span className="font-mono font-black text-amber-700">
                {Number(float.currentCashBalance).toLocaleString()} ETB
              </span>
            </div>
          </div>

          {/* Vouchers Checklist */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-slate-700 uppercase">
                Select Settled Vouchers to Bundle ({selectedIds.length} of {unsettledVouchers.length} selected)
              </label>
              <button
                type="button"
                onClick={toggleSelectAll}
                className="text-xs text-amber-700 font-semibold hover:underline"
              >
                {selectedIds.length === unsettledVouchers.length ? "Deselect All" : "Select All"}
              </button>
            </div>

            <div className="border border-slate-200 rounded-xl max-h-56 overflow-y-auto divide-y divide-slate-100 bg-white">
              {unsettledVouchers.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-400 italic">
                  No unsettled vouchers available for this float.
                </div>
              ) : (
                unsettledVouchers.map((v) => {
                  const isChecked = selectedIds.includes(v.id);
                  return (
                    <div
                      key={v.id}
                      onClick={() => toggleVoucher(v.id)}
                      className={`p-3 flex items-center justify-between cursor-pointer text-xs transition ${
                        isChecked ? "bg-amber-50/60" : "hover:bg-slate-50"
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => {}} // handled by parent div
                          className="rounded text-amber-600 focus:ring-amber-500 h-4 w-4"
                        />
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-mono font-bold text-slate-900">
                              {v.voucherNo}
                            </span>
                            <span className="text-[10px] text-slate-500">
                              {formatDeterministicDate(v.voucherDate)}
                            </span>
                          </div>
                          <p className="text-slate-600 truncate max-w-sm">
                            {v.payeeName} - {v.description}
                          </p>
                        </div>
                      </div>
                      <span className="font-mono font-black text-slate-900 text-sm">
                        {Number(v.amount).toLocaleString()} ETB
                      </span>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Requested Amount Banner */}
          <div className="bg-amber-50 border border-amber-200 p-4 rounded-xl flex items-center justify-between">
            <div>
              <span className="text-xs font-bold text-amber-950 uppercase block">
                Total Replenishment Amount Requested:
              </span>
              <p className="text-[11px] text-amber-800">
                Upon Head Office approval, cash in safe will be restored to{" "}
                {(Number(float.currentCashBalance) + selectedTotal).toLocaleString()} ETB.
              </p>
            </div>
            <div className="text-right">
              <span className="text-lg font-mono font-black text-amber-900">
                {selectedTotal.toLocaleString()} ETB
              </span>
              <div className="text-[10px] text-amber-700 font-semibold">
                {selectedIds.length} Vouchers Attached
              </div>
            </div>
          </div>

          {/* Requested By & Remarks */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                Requested By (Site Custodian / Cashier) *
              </label>
              <input
                type="text"
                required
                value={requestedBy}
                onChange={(e) => setRequestedBy(e.target.value)}
                className="w-full text-sm border border-slate-300 rounded-xl px-3 py-2 focus:ring-2 focus:ring-amber-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                Batch Remarks & Dispatch Notes
              </label>
              <input
                type="text"
                placeholder="e.g. Month-end batch for concrete pouring operations"
                value={remarks}
                onChange={(e) => setRemarks(e.target.value)}
                className="w-full text-sm border border-slate-300 rounded-xl px-3 py-2 focus:ring-2 focus:ring-amber-500"
              />
            </div>
          </div>

          {/* Actions */}
          <div className="pt-4 border-t border-slate-200 flex items-center justify-between">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 rounded-xl"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting || selectedIds.length === 0}
              className="px-5 py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 rounded-xl shadow-md flex items-center gap-2"
            >
              <CheckCircle2 className="w-4 h-4" />
              {isSubmitting ? "Submitting..." : "Submit Form OF-043 to Head Office"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ==========================================
// 3. DISBURSE REPLENISHMENT (HEAD OFFICE FINANCE & PV-01 INTEGRATION)
// ==========================================
export function DisburseReplenishmentModal({
  isOpen,
  onClose,
  replenishment,
}: {
  isOpen: boolean;
  onClose: () => void;
  replenishment: any;
}) {
  const [approvedBy, setApprovedBy] = useState("Ato Daniel Haile (HO Finance Director)");
  const [disbursementMethod, setDisbursementMethod] = useState("BANK_TRANSFER");
  const [generatePV, setGeneratePV] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen || !replenishment) return null;

  async function handleDisburse() {
    setIsSubmitting(true);
    try {
      const res = await approveAndDisburseReplenishment({
        replenishmentId: replenishment.id,
        approvedBy,
        disbursementMethod,
        generatePV,
      });

      if (res.success) {
        alert(
          `Replenishment ${replenishment.replenishmentNo} disbursed successfully! Safe balance replenished.`
        );
        onClose();
      } else {
        alert(res.error || "Failed to disburse replenishment");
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
            <div className="w-9 h-9 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center border border-emerald-500/30">
              <DollarSign className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold">Approve & Disburse Imprest</h2>
              <p className="text-[11px] text-slate-400">{replenishment.replenishmentNo}</p>
            </div>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white transition">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4 text-xs">
          <div className="bg-emerald-50 border border-emerald-200 p-3.5 rounded-xl space-y-1">
            <span className="text-[10px] font-bold text-emerald-800 uppercase block">
              Disbursement Valuation:
            </span>
            <div className="text-xl font-mono font-black text-emerald-900">
              {Number(replenishment.amountRequested).toLocaleString()} ETB
            </div>
            <p className="text-[11px] text-emerald-700">
              Float: {replenishment.imprestFloat?.floatCode} ({replenishment.imprestFloat?.location})
            </p>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
              Disbursement Channel
            </label>
            <select
              value={disbursementMethod}
              onChange={(e) => setDisbursementMethod(e.target.value)}
              className="w-full text-xs border border-slate-300 rounded-xl px-3 py-2 bg-white focus:ring-2 focus:ring-emerald-500 font-medium"
            >
              <option value="BANK_TRANSFER">Electronic Bank Transfer (CBE / Awash)</option>
              <option value="CPO">Cashier's Payment Order (CPO)</option>
              <option value="CASH_COURIER">Head Office Physical Cash Courier</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
              Authorized Head Office Signatory *
            </label>
            <input
              type="text"
              required
              value={approvedBy}
              onChange={(e) => setApprovedBy(e.target.value)}
              className="w-full text-xs border border-slate-300 rounded-xl px-3 py-2 focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <label className="flex items-center gap-2 p-2.5 bg-slate-50 border border-slate-200 rounded-xl cursor-pointer">
            <input
              type="checkbox"
              checked={generatePV}
              onChange={(e) => setGeneratePV(e.target.checked)}
              className="rounded text-emerald-600 focus:ring-emerald-500 h-4 w-4"
            />
            <span className="text-[11px] text-slate-700 font-semibold">
              Automatically generate linked Head Office Payment Voucher (PV-01) in Accounts Payable
            </span>
          </label>

          <div className="pt-3 border-t border-slate-200 flex items-center justify-between">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 rounded-xl"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleDisburse}
              disabled={isSubmitting}
              className="px-5 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 rounded-xl shadow-md flex items-center gap-1.5"
            >
              <CheckCircle2 className="w-4 h-4" />
              {isSubmitting ? "Disbursing..." : "Confirm & Replenish Float"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ==========================================
// 4. SURPRISE CASH COUNT & RECONCILIATION
// ==========================================
export function CashCountReconciliationModal({
  isOpen,
  onClose,
  floats,
}: {
  isOpen: boolean;
  onClose: () => void;
  floats: any[];
}) {
  const [selectedFloatId, setSelectedFloatId] = useState(floats[0]?.id || "");
  const [notes200, setNotes200] = useState("");
  const [notes100, setNotes100] = useState("");
  const [notes50, setNotes50] = useState("");
  const [notes10, setNotes10] = useState("");
  const [coins5, setCoins5] = useState("");
  const [auditorName, setAuditorName] = useState("Eng. Tariku Moges (Resident Engineer)");
  const [remarks, setRemarks] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen) return null;

  const float = floats.find((f) => f.id === selectedFloatId) || floats[0];
  const ledgerCash = Number(float?.currentCashBalance || 0);

  const c200 = (parseInt(notes200) || 0) * 200;
  const c100 = (parseInt(notes100) || 0) * 100;
  const c50 = (parseInt(notes50) || 0) * 50;
  const c10 = (parseInt(notes10) || 0) * 10;
  const c5 = (parseInt(coins5) || 0) * 5;
  const totalCounted = c200 + c100 + c50 + c10 + c5;
  const variance = totalCounted - ledgerCash;

  async function handleReconcile(e: React.FormEvent) {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      const res = await reconcileCashCount({
        floatId: float.id,
        countedCash: totalCounted,
        auditorName,
        denominationBreakdown: {
          "200_ETB": parseInt(notes200) || 0,
          "100_ETB": parseInt(notes100) || 0,
          "50_ETB": parseInt(notes50) || 0,
          "10_ETB": parseInt(notes10) || 0,
          "5_ETB_Coins": parseInt(coins5) || 0,
        },
        remarks,
      });

      if (res.success) {
        alert(
          `Vault Cash Reconciliation registered! Counted: ${totalCounted.toLocaleString()} ETB (Variance: ${
            variance >= 0 ? "+" : ""
          }${variance.toLocaleString()} ETB).`
        );
        onClose();
      } else {
        alert(res.error || "Failed to record cash count");
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl max-w-xl w-full shadow-2xl border border-slate-200 overflow-hidden my-8">
        <div className="bg-slate-900 text-white p-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-purple-500/20 text-purple-400 flex items-center justify-center border border-purple-500/30">
              <Scale className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold">Surprise Cash Count & Audit</h2>
              <p className="text-xs text-slate-400">Site Vault Physical Reconciliation Desk</p>
            </div>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white transition">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleReconcile} className="p-6 space-y-4 text-xs">
          {/* Float Selector */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
              Select Site Safe / Vault *
            </label>
            <select
              value={selectedFloatId}
              onChange={(e) => setSelectedFloatId(e.target.value)}
              className="w-full text-xs border border-slate-300 rounded-xl px-3 py-2 bg-white focus:ring-2 focus:ring-purple-500 font-medium"
            >
              {floats.map((fl) => (
                <option key={fl.id} value={fl.id}>
                  {fl.floatCode} - {fl.location} (Ledger: {Number(fl.currentCashBalance).toLocaleString()} ETB)
                </option>
              ))}
            </select>
          </div>

          {/* Denominations Grid */}
          <div className="border border-slate-200 rounded-xl p-3.5 bg-slate-50 space-y-2">
            <span className="text-[11px] font-bold text-slate-700 uppercase block">
              Physical Denomination Tally (Ethiopian Birr Banknotes)
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              <div className="bg-white p-2 rounded-lg border border-slate-200">
                <span className="text-[10px] font-bold text-slate-600 block">200 ETB Notes</span>
                <input
                  type="number"
                  min="0"
                  placeholder="0"
                  value={notes200}
                  onChange={(e) => setNotes200(e.target.value)}
                  className="w-full text-center font-mono font-bold text-xs border border-slate-300 rounded p-1 mt-1"
                />
                <span className="text-[9px] text-slate-400 font-mono block text-right mt-0.5">
                  = {c200.toLocaleString()}
                </span>
              </div>
              <div className="bg-white p-2 rounded-lg border border-slate-200">
                <span className="text-[10px] font-bold text-slate-600 block">100 ETB Notes</span>
                <input
                  type="number"
                  min="0"
                  placeholder="0"
                  value={notes100}
                  onChange={(e) => setNotes100(e.target.value)}
                  className="w-full text-center font-mono font-bold text-xs border border-slate-300 rounded p-1 mt-1"
                />
                <span className="text-[9px] text-slate-400 font-mono block text-right mt-0.5">
                  = {c100.toLocaleString()}
                </span>
              </div>
              <div className="bg-white p-2 rounded-lg border border-slate-200">
                <span className="text-[10px] font-bold text-slate-600 block">50 ETB Notes</span>
                <input
                  type="number"
                  min="0"
                  placeholder="0"
                  value={notes50}
                  onChange={(e) => setNotes50(e.target.value)}
                  className="w-full text-center font-mono font-bold text-xs border border-slate-300 rounded p-1 mt-1"
                />
                <span className="text-[9px] text-slate-400 font-mono block text-right mt-0.5">
                  = {c50.toLocaleString()}
                </span>
              </div>
              <div className="bg-white p-2 rounded-lg border border-slate-200">
                <span className="text-[10px] font-bold text-slate-600 block">10 ETB Notes</span>
                <input
                  type="number"
                  min="0"
                  placeholder="0"
                  value={notes10}
                  onChange={(e) => setNotes10(e.target.value)}
                  className="w-full text-center font-mono font-bold text-xs border border-slate-300 rounded p-1 mt-1"
                />
                <span className="text-[9px] text-slate-400 font-mono block text-right mt-0.5">
                  = {c10.toLocaleString()}
                </span>
              </div>
              <div className="bg-white p-2 rounded-lg border border-slate-200">
                <span className="text-[10px] font-bold text-slate-600 block">5 ETB & Coins</span>
                <input
                  type="number"
                  min="0"
                  placeholder="0"
                  value={coins5}
                  onChange={(e) => setCoins5(e.target.value)}
                  className="w-full text-center font-mono font-bold text-xs border border-slate-300 rounded p-1 mt-1"
                />
                <span className="text-[9px] text-slate-400 font-mono block text-right mt-0.5">
                  = {c5.toLocaleString()}
                </span>
              </div>
            </div>
          </div>

          {/* Reconciliation Balance Meter */}
          <div className="grid grid-cols-3 gap-2 bg-slate-900 text-white p-3 rounded-xl text-center">
            <div>
              <span className="text-[10px] text-slate-400 uppercase block">Ledger Balance</span>
              <span className="font-mono font-bold text-sm">{ledgerCash.toLocaleString()} ETB</span>
            </div>
            <div>
              <span className="text-[10px] text-slate-400 uppercase block">Physical Counted</span>
              <span className="font-mono font-bold text-sm text-amber-400">
                {totalCounted.toLocaleString()} ETB
              </span>
            </div>
            <div>
              <span className="text-[10px] text-slate-400 uppercase block">Audit Variance</span>
              <span
                className={`font-mono font-bold text-sm ${
                  variance === 0
                    ? "text-emerald-400"
                    : variance > 0
                    ? "text-blue-400"
                    : "text-red-400"
                }`}
              >
                {variance >= 0 ? "+" : ""}
                {variance.toLocaleString()} ETB
              </span>
            </div>
          </div>

          {/* Auditor Name & Remarks */}
          <div className="space-y-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                Auditor / Inspecting Official *
              </label>
              <input
                type="text"
                required
                value={auditorName}
                onChange={(e) => setAuditorName(e.target.value)}
                className="w-full text-xs border border-slate-300 rounded-xl px-3 py-2 focus:ring-2 focus:ring-purple-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                Inspection Remarks & Observation
              </label>
              <textarea
                rows={2}
                placeholder="Note any damaged notes, coin shortages, or safe key custody status..."
                value={remarks}
                onChange={(e) => setRemarks(e.target.value)}
                className="w-full text-xs border border-slate-300 rounded-xl p-2.5 focus:ring-2 focus:ring-purple-500"
              />
            </div>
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
              disabled={isSubmitting || totalCounted === 0}
              className="px-5 py-2 text-xs font-bold text-white bg-purple-600 hover:bg-purple-700 disabled:opacity-50 rounded-xl shadow-md flex items-center gap-1.5"
            >
              <CheckCircle2 className="w-4 h-4" />
              {isSubmitting ? "Recording Audit..." : "Finalize Surprise Cash Count"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ==========================================
// 5. OFFICIAL PRINTABLE PETTY CASH VOUCHER (FORM OF-042)
// ==========================================
export function OfficialPettyCashPrintModal({
  isOpen,
  onClose,
  voucher,
}: {
  isOpen: boolean;
  onClose: () => void;
  voucher: any;
}) {
  if (!isOpen || !voucher) return null;

  const categoryMeta =
    PETTY_CASH_CATEGORIES[voucher.category] || PETTY_CASH_CATEGORIES.OTHER;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl max-w-3xl w-full shadow-2xl border border-slate-200 overflow-hidden my-8">
        {/* Top Control Bar (Screen only) */}
        <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between print:hidden">
          <div className="flex items-center gap-3">
            <CompanyLogo size={36} />
            <div>
              <h3 className="font-bold text-sm">Petty Cash Voucher (Form OF-042)</h3>
              <p className="text-xs text-slate-400">
                Voucher Ref: {voucher.voucherNo} | Doc: OF/TNT/FIN/042
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={() => window.print()}
              className="px-4 py-1.5 text-xs font-bold bg-amber-600 hover:bg-amber-700 text-white rounded-lg flex items-center gap-1.5 shadow"
            >
              <Printer className="w-3.5 h-3.5" />
              Print Official Voucher
            </button>
            <button onClick={onClose} className="text-slate-400 hover:text-white transition">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Printable Document Sheet (Letterhead, Voucher, Seal) */}
        <div className="p-8 sm:p-12 space-y-5 text-slate-900 bg-white">
          {/* Header */}
          <div className="border-2 border-slate-900 p-4 rounded-xl flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <CompanyLogo size={60} />
              <div>
                <h1 className="text-lg font-black tracking-tight text-slate-900 leading-none">
                  TNT CONSTRUCTION & TRADING
                </h1>
                <h2 className="text-sm font-bold text-slate-700 mt-0.5">
                  ቲኤንቲ ኮንስትራክሽን እና ትሬዲንግ
                </h2>
                <p className="text-[10px] text-slate-500 uppercase tracking-widest mt-1">
                  Finance, Accounts & Site Imprest Administration
                </p>
              </div>
            </div>
            <div className="text-right border-l-2 border-slate-300 pl-4 space-y-0.5">
              <div className="text-[11px] font-bold text-slate-700">DOC NO: OF/TNT/FIN/042</div>
              <div className="text-xs font-mono font-black text-amber-900">{voucher.voucherNo}</div>
              <div className="text-[10px] text-slate-500">
                Date: {formatDeterministicDate(voucher.voucherDate)}
              </div>
              <div className="text-[10px] text-slate-500 font-mono">
                Float: {voucher.imprestFloat?.floatCode}
              </div>
            </div>
          </div>

          {/* Title Banner */}
          <div className="bg-slate-100 border border-slate-300 py-2 text-center rounded-lg">
            <h3 className="text-base font-black uppercase tracking-wide text-slate-900">
              PETTY CASH VOUCHER (PCV)
            </h3>
            <p className="text-xs font-semibold text-slate-600">
              የጥቃቅን ወጪ ደረሰኝ / የሳይት ጥሬ ገንዘብ ክፍያ ማዘዣ
            </p>
          </div>

          {/* Project & Beneficiary Details */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs border border-slate-300 rounded-xl p-3.5 bg-slate-50/50">
            <div>
              <span className="text-slate-500 font-semibold block">Project Site:</span>
              <span className="font-bold text-slate-900">
                {voucher.imprestFloat?.project?.name || "Awash Bridge Construction"}
              </span>
            </div>
            <div>
              <span className="text-slate-500 font-semibold block">Paid To / Payee:</span>
              <span className="font-bold text-slate-900">{voucher.payeeName}</span>
            </div>
            <div>
              <span className="text-slate-500 font-semibold block">Receipt Ref / Cash Bill:</span>
              <span className="font-mono font-bold text-slate-900">
                {voucher.receiptRef || "N/A (Casual Pay Sheet)"}
              </span>
            </div>
          </div>

          {/* Expense Description Table */}
          <div className="border border-slate-300 rounded-xl overflow-hidden text-xs">
            <table className="w-full text-left">
              <thead className="bg-slate-800 text-white font-bold">
                <tr>
                  <th className="p-2.5">Category & Classification</th>
                  <th className="p-2.5">Particulars / Operational Justification</th>
                  <th className="p-2.5 text-right">Amount (ETB)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 bg-white">
                <tr>
                  <td className="p-3 align-top font-semibold text-slate-900">
                    <div>{categoryMeta.label}</div>
                    <div className="text-[10px] text-slate-500">{categoryMeta.amharic}</div>
                  </td>
                  <td className="p-3 align-top text-slate-700 leading-relaxed">
                    {voucher.description}
                  </td>
                  <td className="p-3 align-top text-right font-mono font-black text-sm text-slate-900">
                    {Number(voucher.amount).toLocaleString(undefined, {
                      minimumFractionDigits: 2,
                    })}{" "}
                    ETB
                  </td>
                </tr>
              </tbody>
              <tfoot className="bg-slate-100 border-t-2 border-slate-300 font-bold">
                <tr>
                  <td colSpan={2} className="p-3 text-slate-800">
                    <span className="uppercase text-[10px] text-slate-500 block">
                      Written Currency in Words:
                    </span>
                    <span className="italic font-normal">
                      *** Ethiopian Birr Only / የኢትዮጵያ ብር ብቻ ***
                    </span>
                  </td>
                  <td className="p-3 text-right font-mono font-black text-base text-amber-900">
                    {Number(voucher.amount).toLocaleString(undefined, {
                      minimumFractionDigits: 2,
                    })}{" "}
                    ETB
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>

          {/* Verification Seal & 3-Tier Sign-Off Matrix */}
          <div className="pt-4 border-t-2 border-slate-300 flex items-center justify-between gap-4">
            {/* SVG Institutional Finance Seal */}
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
                <path id="curveSealPCVTop" fill="none" d="M 22 80 A 58 58 0 0 1 138 80" />
                <text className="text-[8.5px] font-black uppercase tracking-widest fill-current">
                  <textPath href="#curveSealPCVTop" startOffset="50%" textAnchor="middle">
                    ★ TNT CONSTRUCTION & TRADING ★
                  </textPath>
                </text>
                <path id="curveSealPCVBottom" fill="none" d="M 138 80 A 58 58 0 0 1 22 80" />
                <text className="text-[8px] font-bold fill-current">
                  <textPath href="#curveSealPCVBottom" startOffset="50%" textAnchor="middle">
                    የፋይናንስ ማረጋገጫ ማህተም
                  </textPath>
                </text>
                <text x="80" y="74" textAnchor="middle" className="text-[8px] font-black fill-current uppercase">
                  FINANCIAL AUDIT
                </text>
                <text x="80" y="86" textAnchor="middle" className="text-[7px] font-mono fill-current font-bold">
                  OF-042 VERIFIED
                </text>
                <text x="80" y="98" textAnchor="middle" className="text-[6.5px] fill-current">
                  IMPREST FLOAT
                </text>
              </svg>
              <div className="text-[10px] text-slate-500 space-y-0.5">
                <div className="font-bold text-slate-700">Digital Financial Seal</div>
                <div>Hash: SHA-256 Audit Pass</div>
                <div>Ref: OF/TNT/FIN/042</div>
              </div>
            </div>

            {/* 3-Party Sign-Off Matrix */}
            <div className="grid grid-cols-3 gap-3 text-center text-xs">
              <div className="border-t border-slate-400 pt-2 w-28">
                <div className="font-bold text-slate-800">{voucher.paidBy}</div>
                <div className="text-[10px] text-slate-500 uppercase">Paid By (Cashier)</div>
              </div>
              <div className="border-t border-slate-400 pt-2 w-28">
                <div className="font-bold text-slate-800">{voucher.verifiedBy || "Resident Eng."}</div>
                <div className="text-[10px] text-slate-500 uppercase">Verified By (Site RE)</div>
              </div>
              <div className="border-t border-slate-400 pt-2 w-28">
                <div className="font-bold text-emerald-800">{voucher.approvedBy || "Project Manager"}</div>
                <div className="text-[10px] text-emerald-600 uppercase font-semibold">
                  Approved By (PM)
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

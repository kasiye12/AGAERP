"use client";

import React, { useState, useEffect } from "react";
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
  Eye,
  Edit3,
  Trash2,
  Phone,
  MapPin,
  Calendar,
} from "lucide-react";
import { CompanyLogo } from "@/components/common/CompanyLogo";
import { useCompanySettings } from "@/components/common/useCompanySettings";
import { formatDeterministicDate } from "@/lib/dateUtils";
import {
  issuePettyCashVoucher,
  updatePettyCashVoucher,
  deletePettyCashVoucher,
  requestImprestReplenishment,
  approveAndDisburseReplenishment,
  deleteImprestReplenishment,
  reconcileCashCount,
  createSiteImprestFloat,
  updateSiteImprestFloat,
  deleteSiteImprestFloat,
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
  const settings = useCompanySettings();
  if (!isOpen || !voucher) return null;

  const categoryMeta =
    PETTY_CASH_CATEGORIES[voucher.category] || PETTY_CASH_CATEGORIES.OTHER;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 overflow-y-auto printable-modal print-isolate-target print:p-0 print:bg-white print:static">
      <div className="bg-white rounded-2xl max-w-3xl w-full shadow-2xl border border-slate-200 overflow-hidden my-8 print:border-none print:shadow-none print:my-0 print:max-w-none">
        {/* Top Control Bar (Screen only) */}
        <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between print:hidden">
          <div className="flex items-center gap-3">
            <CompanyLogo size={36} />
            <div>
              <h3 className="font-bold text-sm">Petty Cash Voucher (Form OF-042)</h3>
              <p className="text-xs text-slate-400">
                Voucher Ref: {voucher.voucherNo} | Doc: OF/AGA/FIN/042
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
                  {settings.companyNameEn}
                </h1>
                <h2 className="text-sm font-bold text-slate-700 mt-0.5">
                  {settings.companyNameAm}
                </h2>
                <p className="text-[10px] text-slate-500 uppercase tracking-widest mt-1">
                  Finance, Accounts & Site Imprest Administration
                </p>
              </div>
            </div>
            <div className="text-right border-l-2 border-slate-300 pl-4 space-y-0.5">
              <div className="text-[11px] font-bold text-slate-700">DOC NO: OF/AGA/FIN/042</div>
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
                    ★ {settings.companyNameEn} ★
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
                <div>Ref: OF/AGA/FIN/042</div>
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

          {/* Statutory Verification & Platform Notice */}
          <div className="pt-2 border-t border-slate-200 text-center text-[10px] text-slate-500">
            Powered by AGA ERP • Specialized Construction ERP • Compliant with FDRE Electronic Transactions Proclamation No. 1205/2020
          </div>
        </div>
      </div>
    </div>
  );
}

// ==========================================
// 6. VIEW PETTY CASH VOUCHER (FORM OF-042) DOSSIER
// ==========================================
export function ViewPettyCashVoucherModal({
  isOpen,
  onClose,
  voucher,
  onPrint,
  onEdit,
}: {
  isOpen: boolean;
  onClose: () => void;
  voucher: any | null;
  onPrint?: () => void;
  onEdit?: () => void;
}) {
  if (!isOpen || !voucher) return null;

  const cat =
    PETTY_CASH_CATEGORIES[voucher.category] || PETTY_CASH_CATEGORIES.OTHER;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl max-w-xl w-full border border-slate-200 dark:border-slate-800 overflow-hidden">
        {/* Header */}
        <div className="p-6 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-800/50">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-400 rounded-xl">
              <Receipt className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-lg font-black text-slate-900 dark:text-white">
                  {voucher.voucherNo}
                </h3>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                    voucher.status === "SETTLED"
                      ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                      : voucher.status === "INCLUDED_IN_REPLENISHMENT"
                      ? "bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300"
                      : "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                  }`}
                >
                  {voucher.status}
                </span>
              </div>
              <p className="text-xs text-slate-500 font-mono">
                Official Form OF-042 • {formatDeterministicDate(voucher.voucherDate)}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded-lg"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6 space-y-4 text-xs">
          {/* Amount Hero Banner */}
          <div className="p-4 bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/50 rounded-xl flex items-center justify-between">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-400 block">
                Disbursed Petty Cash Amount
              </span>
              <div className="text-2xl font-black text-amber-900 dark:text-amber-300 font-mono">
                ETB {Number(voucher.amount).toLocaleString(undefined, { minimumFractionDigits: 2 })}
              </div>
            </div>
            <span
              className={`px-2.5 py-1 rounded-full text-xs font-bold border ${cat.color}`}
            >
              {cat.label}
            </span>
          </div>

          {/* Details Grid */}
          <div className="grid grid-cols-2 gap-3 p-3.5 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-200/80 dark:border-slate-800">
            <div>
              <span className="text-slate-400 uppercase text-[10px] font-semibold block">Payee / Recipient</span>
              <strong className="text-slate-900 dark:text-white text-xs">{voucher.payeeName}</strong>
            </div>
            <div>
              <span className="text-slate-400 uppercase text-[10px] font-semibold block">Safe Imprest Float</span>
              <strong className="text-slate-900 dark:text-white font-mono text-xs">
                {voucher.imprestFloat?.floatCode || "N/A"} ({voucher.imprestFloat?.location || "Site"})
              </strong>
            </div>
            <div>
              <span className="text-slate-400 uppercase text-[10px] font-semibold block">Receipt Ref Slip</span>
              <span className="font-mono text-slate-700 dark:text-slate-300 font-bold">
                {voucher.receiptRef || "No external slip attached"}
              </span>
            </div>
            <div>
              <span className="text-slate-400 uppercase text-[10px] font-semibold block">Associated Project</span>
              <span className="text-slate-700 dark:text-slate-300">
                {voucher.imprestFloat?.project?.name || "General Site Operations"}
              </span>
            </div>
          </div>

          {/* Description */}
          <div className="space-y-1">
            <span className="text-slate-400 uppercase text-[10px] font-semibold">Expense Description & Purpose</span>
            <div className="p-3 bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 leading-relaxed font-sans">
              {voucher.description}
            </div>
          </div>

          {/* Sign-off Matrix */}
          <div className="pt-2 border-t border-slate-200 dark:border-slate-800">
            <span className="text-slate-400 uppercase text-[10px] font-semibold block mb-2">3-Tier Verification Signatures</span>
            <div className="grid grid-cols-3 gap-2 text-center text-[11px]">
              <div className="p-2 bg-slate-50 dark:bg-slate-800/50 rounded-lg border border-slate-200 dark:border-slate-700">
                <span className="text-[10px] text-slate-400 block uppercase">Cashier</span>
                <strong className="text-slate-800 dark:text-slate-200 truncate block">{voucher.paidBy}</strong>
              </div>
              <div className="p-2 bg-slate-50 dark:bg-slate-800/50 rounded-lg border border-slate-200 dark:border-slate-700">
                <span className="text-[10px] text-slate-400 block uppercase">Site RE</span>
                <strong className="text-slate-800 dark:text-slate-200 truncate block">{voucher.verifiedBy || "Not Recorded"}</strong>
              </div>
              <div className="p-2 bg-slate-50 dark:bg-slate-800/50 rounded-lg border border-slate-200 dark:border-slate-700">
                <span className="text-[10px] text-slate-400 block uppercase">Project Manager</span>
                <strong className="text-emerald-700 dark:text-emerald-400 truncate block">{voucher.approvedBy || "Not Recorded"}</strong>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 flex items-center justify-between">
          <button
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xl transition"
          >
            Close
          </button>
          <div className="flex items-center gap-2">
            {onEdit && voucher.status !== "INCLUDED_IN_REPLENISHMENT" && (
              <button
                onClick={() => {
                  onClose();
                  onEdit();
                }}
                className="px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl shadow flex items-center gap-1.5 transition"
              >
                <Edit3 className="w-3.5 h-3.5" />
                Edit Voucher
              </button>
            )}
            {onPrint && (
              <button
                onClick={() => {
                  onClose();
                  onPrint();
                }}
                className="px-3.5 py-2 bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold rounded-xl shadow flex items-center gap-1.5 transition"
              >
                <Printer className="w-3.5 h-3.5" />
                Print OF-042
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// ==========================================
// 7. EDIT PETTY CASH VOUCHER
// ==========================================
export function EditPettyCashVoucherModal({
  isOpen,
  onClose,
  voucher,
}: {
  isOpen: boolean;
  onClose: () => void;
  voucher: any | null;
}) {
  const [payeeName, setPayeeName] = useState(voucher?.payeeName || "");
  const [category, setCategory] = useState(voucher?.category || "EMERGENCY_PARTS");
  const [amount, setAmount] = useState(voucher ? String(voucher.amount) : "");
  const [receiptRef, setReceiptRef] = useState(voucher?.receiptRef || "");
  const [description, setDescription] = useState(voucher?.description || "");
  const [verifiedBy, setVerifiedBy] = useState(voucher?.verifiedBy || "");
  const [approvedBy, setApprovedBy] = useState(voucher?.approvedBy || "");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (voucher) {
      setPayeeName(voucher.payeeName);
      setCategory(voucher.category);
      setAmount(String(voucher.amount));
      setReceiptRef(voucher.receiptRef || "");
      setDescription(voucher.description);
      setVerifiedBy(voucher.verifiedBy || "");
      setApprovedBy(voucher.approvedBy || "");
      setError("");
    }
  }, [voucher]);

  if (!isOpen || !voucher) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");

    const parsedAmount = parseFloat(amount);
    if (isNaN(parsedAmount) || parsedAmount <= 0) {
      setError("Please enter a valid positive voucher amount.");
      setLoading(false);
      return;
    }

    const res = await updatePettyCashVoucher(voucher.id, {
      payeeName,
      category,
      amount: parsedAmount,
      receiptRef,
      description,
      verifiedBy,
      approvedBy,
    });

    setLoading(false);
    if (!res.success) {
      setError(res.error || "Failed to update petty cash voucher.");
    } else {
      onClose();
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl max-w-lg w-full border border-slate-200 dark:border-slate-800 p-6 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Edit Petty Cash Voucher
            </h3>
            <p className="text-xs text-slate-500 font-mono">{voucher.voucherNo}</p>
          </div>
          <button onClick={onClose} className="p-1 text-slate-400 hover:text-slate-600">
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div className="p-3 bg-red-50 dark:bg-red-950/50 text-red-700 dark:text-red-300 rounded-xl text-xs flex items-center gap-2 border border-red-200 dark:border-red-900">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3.5 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-600 dark:text-slate-400 font-semibold mb-1">
                Payee / Recipient *
              </label>
              <input
                type="text"
                value={payeeName}
                onChange={(e) => setPayeeName(e.target.value)}
                required
                className="w-full px-3 py-2 border border-slate-300 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="block text-slate-600 dark:text-slate-400 font-semibold mb-1">
                Amount (ETB) *
              </label>
              <input
                type="number"
                step="0.01"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                required
                className="w-full px-3 py-2 border border-slate-300 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 font-mono font-bold"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-600 dark:text-slate-400 font-semibold mb-1">
                Category *
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 font-medium"
              >
                {Object.entries(PETTY_CASH_CATEGORIES).map(([key, val]) => (
                  <option key={key} value={key}>
                    {val.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-slate-600 dark:text-slate-400 font-semibold mb-1">
                Receipt / Tax Invoice Ref
              </label>
              <input
                type="text"
                value={receiptRef}
                onChange={(e) => setReceiptRef(e.target.value)}
                placeholder="e.g. REC-99238"
                className="w-full px-3 py-2 border border-slate-300 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 font-mono"
              />
            </div>
          </div>

          <div>
            <label className="block text-slate-600 dark:text-slate-400 font-semibold mb-1">
              Description / Business Justification *
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              required
              className="w-full px-3 py-2 border border-slate-300 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-600 dark:text-slate-400 font-semibold mb-1">
                Verified By (Site RE)
              </label>
              <input
                type="text"
                value={verifiedBy}
                onChange={(e) => setVerifiedBy(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="block text-slate-600 dark:text-slate-400 font-semibold mb-1">
                Approved By (PM)
              </label>
              <input
                type="text"
                value={approvedBy}
                onChange={(e) => setApprovedBy(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl shadow transition"
            >
              {loading ? "Saving..." : "Save Changes"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ==========================================
// 8. DELETE PETTY CASH VOUCHER
// ==========================================
export function DeletePettyCashVoucherModal({
  isOpen,
  onClose,
  voucher,
}: {
  isOpen: boolean;
  onClose: () => void;
  voucher: any | null;
}) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  if (!isOpen || !voucher) return null;

  async function handleDelete() {
    setLoading(true);
    setError("");

    const res = await deletePettyCashVoucher(voucher.id);
    setLoading(false);

    if (!res.success) {
      setError(res.error || "Failed to delete voucher.");
    } else {
      onClose();
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl max-w-md w-full border border-slate-200 dark:border-slate-800 p-6 space-y-4">
        <div className="flex items-center gap-3 text-red-600">
          <div className="p-3 bg-red-100 dark:bg-red-950/60 rounded-xl">
            <Trash2 className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">Delete Petty Cash Voucher</h3>
            <p className="text-xs text-slate-500 font-mono">{voucher.voucherNo}</p>
          </div>
        </div>

        {error && (
          <p className="text-xs text-red-600 bg-red-50 dark:bg-red-950 p-2.5 rounded-lg border border-red-200 dark:border-red-900">
            {error}
          </p>
        )}

        <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700 space-y-1.5 text-xs font-mono">
          <div className="flex justify-between">
            <span className="text-slate-500">Payee:</span>
            <strong className="text-slate-900 dark:text-white font-sans">{voucher.payeeName}</strong>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">Amount:</span>
            <strong className="text-red-600">ETB {Number(voucher.amount).toLocaleString(undefined, { minimumFractionDigits: 2 })}</strong>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">Float Safe:</span>
            <strong className="text-slate-900 dark:text-white">{voucher.imprestFloat?.floatCode || "Site Float"}</strong>
          </div>
        </div>

        <div className="p-3 bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 rounded-xl text-xs text-emerald-800 dark:text-emerald-300 leading-relaxed">
          <div className="font-bold flex items-center gap-1.5 mb-1">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            Physical Cash Reversal
          </div>
          Deleting this voucher will automatically restore <strong>ETB {Number(voucher.amount).toLocaleString()}</strong> back to the float safe balance and reduce unreplenished expenditure.
        </div>

        <div className="flex items-center justify-end gap-3 pt-3">
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleDelete}
            disabled={loading}
            className="px-5 py-2 bg-red-600 hover:bg-red-700 text-white text-xs font-bold rounded-xl shadow transition"
          >
            {loading ? "Deleting..." : "Confirm Delete"}
          </button>
        </div>
      </div>
    </div>
  );
}

// ==========================================
// 9. DELETE IMPREST REPLENISHMENT BATCH
// ==========================================
export function DeleteReplenishmentModal({
  isOpen,
  onClose,
  replenishment,
}: {
  isOpen: boolean;
  onClose: () => void;
  replenishment: any | null;
}) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  if (!isOpen || !replenishment) return null;

  async function handleDelete() {
    setLoading(true);
    setError("");

    const res = await deleteImprestReplenishment(replenishment.id);
    setLoading(false);

    if (!res.success) {
      setError(res.error || "Failed to delete replenishment.");
    } else {
      onClose();
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl max-w-md w-full border border-slate-200 dark:border-slate-800 p-6 space-y-4">
        <div className="flex items-center gap-3 text-red-600">
          <div className="p-3 bg-red-100 dark:bg-red-950/60 rounded-xl">
            <Trash2 className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">Delete Replenishment Request</h3>
            <p className="text-xs text-slate-500 font-mono">{replenishment.replenishmentNo}</p>
          </div>
        </div>

        {error && (
          <p className="text-xs text-red-600 bg-red-50 dark:bg-red-950 p-2.5 rounded-lg border border-red-200 dark:border-red-900">
            {error}
          </p>
        )}

        <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700 space-y-1.5 text-xs font-mono">
          <div className="flex justify-between">
            <span className="text-slate-500">Requested By:</span>
            <strong className="text-slate-900 dark:text-white font-sans">{replenishment.requestedBy}</strong>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">Amount Requested:</span>
            <strong className="text-red-600">ETB {Number(replenishment.amountRequested).toLocaleString(undefined, { minimumFractionDigits: 2 })}</strong>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">Vouchers Count:</span>
            <strong className="text-slate-900 dark:text-white">{replenishment.vouchersCount} vouchers</strong>
          </div>
        </div>

        <div className="p-3 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 rounded-xl text-xs text-amber-800 dark:text-amber-300 leading-relaxed">
          <div className="font-bold flex items-center gap-1.5 mb-1">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
            Voucher Release Notice
          </div>
          Deleting this replenishment request will unbind all {replenishment.vouchersCount} linked vouchers and return them to the active register so they can be re-bundled or edited.
        </div>

        <div className="flex items-center justify-end gap-3 pt-3">
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleDelete}
            disabled={loading}
            className="px-5 py-2 bg-red-600 hover:bg-red-700 text-white text-xs font-bold rounded-xl shadow transition"
          >
            {loading ? "Cancelling..." : "Confirm Delete"}
          </button>
        </div>
      </div>
    </div>
  );
}

// ==========================================
// 10. NEW SITE IMPREST FLOAT MODAL
// ==========================================
export function NewSiteImprestFloatModal({
  isOpen,
  onClose,
  projects,
}: {
  isOpen: boolean;
  onClose: () => void;
  projects: any[];
}) {
  const [projectId, setProjectId] = useState(projects[0]?.id || "");
  const [floatCode, setFloatCode] = useState("");
  const [custodianName, setCustodianName] = useState("");
  const [custodianPhone, setCustodianPhone] = useState("");
  const [location, setLocation] = useState("");
  const [authorizedCeiling, setAuthorizedCeiling] = useState("100000");
  const [lowFloatThreshold, setLowFloatThreshold] = useState("25000");
  const [bankAccountRef, setBankAccountRef] = useState("CBE - 1000293847291");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  if (!isOpen) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");

    const ceiling = parseFloat(authorizedCeiling);
    if (isNaN(ceiling) || ceiling <= 0) {
      setError("Authorized ceiling must be a positive number.");
      setLoading(false);
      return;
    }

    const threshold = lowFloatThreshold ? parseFloat(lowFloatThreshold) : ceiling * 0.25;

    const res = await createSiteImprestFloat({
      floatCode: floatCode.toUpperCase().trim(),
      projectId,
      custodianName,
      custodianPhone,
      location,
      authorizedCeiling: ceiling,
      lowFloatThreshold: threshold,
      bankAccountRef,
    });

    setLoading(false);
    if (!res.success) {
      setError(res.error || "Failed to create site float.");
    } else {
      onClose();
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl max-w-lg w-full border border-slate-200 dark:border-slate-800 p-6 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 rounded-lg">
              <Building2 className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Register New Site Imprest Float
              </h3>
              <p className="text-xs text-slate-500">Project Safe & Cashier Authorization</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1 text-slate-400 hover:text-slate-600">
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div className="p-3 bg-red-50 text-red-700 rounded-xl text-xs flex items-center gap-2 border border-red-200">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3.5 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-600 dark:text-slate-400 font-semibold mb-1">
                Project Site *
              </label>
              <select
                value={projectId}
                onChange={(e) => setProjectId(e.target.value)}
                required
                className="w-full px-3 py-2 border border-slate-300 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800"
              >
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.code})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-slate-600 dark:text-slate-400 font-semibold mb-1">
                Float Code *
              </label>
              <input
                type="text"
                placeholder="e.g. IMP-AWASH-02"
                value={floatCode}
                onChange={(e) => setFloatCode(e.target.value)}
                required
                className="w-full px-3 py-2 border border-slate-300 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 font-mono font-bold uppercase"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-600 dark:text-slate-400 font-semibold mb-1">
                Custodian / Cashier Name *
              </label>
              <input
                type="text"
                value={custodianName}
                onChange={(e) => setCustodianName(e.target.value)}
                required
                className="w-full px-3 py-2 border border-slate-300 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="block text-slate-600 dark:text-slate-400 font-semibold mb-1">
                Custodian Phone
              </label>
              <input
                type="text"
                placeholder="+251 9..."
                value={custodianPhone}
                onChange={(e) => setCustodianPhone(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 font-mono"
              />
            </div>
          </div>

          <div>
            <label className="block text-slate-600 dark:text-slate-400 font-semibold mb-1">
              Physical Vault / Safe Location *
            </label>
            <input
              type="text"
              placeholder="e.g. Awash Site Camp Office Vault Room #2"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              required
              className="w-full px-3 py-2 border border-slate-300 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-600 dark:text-slate-400 font-semibold mb-1">
                Authorized Ceiling (ETB) *
              </label>
              <input
                type="number"
                step="0.01"
                value={authorizedCeiling}
                onChange={(e) => setAuthorizedCeiling(e.target.value)}
                required
                className="w-full px-3 py-2 border border-slate-300 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 font-mono font-bold"
              />
            </div>
            <div>
              <label className="block text-slate-600 dark:text-slate-400 font-semibold mb-1">
                Low Float Alarm Threshold (ETB)
              </label>
              <input
                type="number"
                step="0.01"
                value={lowFloatThreshold}
                onChange={(e) => setLowFloatThreshold(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 font-mono"
              />
            </div>
          </div>

          <div>
            <label className="block text-slate-600 dark:text-slate-400 font-semibold mb-1">
              Bank Account Ref
            </label>
            <input
              type="text"
              placeholder="e.g. CBE Awash Branch - 1000293847291"
              value={bankAccountRef}
              onChange={(e) => setBankAccountRef(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 font-mono"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 rounded-xl"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl shadow transition"
            >
              {loading ? "Registering..." : "Create Imprest Float"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ==========================================
// 11. EDIT SITE IMPREST FLOAT MODAL
// ==========================================
export function EditSiteImprestFloatModal({
  isOpen,
  onClose,
  float,
}: {
  isOpen: boolean;
  onClose: () => void;
  float: any | null;
}) {
  const [custodianName, setCustodianName] = useState(float?.custodianName || "");
  const [custodianPhone, setCustodianPhone] = useState(float?.custodianPhone || "");
  const [location, setLocation] = useState(float?.location || "");
  const [authorizedCeiling, setAuthorizedCeiling] = useState(float ? String(float.authorizedCeiling) : "");
  const [lowFloatThreshold, setLowFloatThreshold] = useState(float ? String(float.lowFloatThreshold) : "");
  const [bankAccountRef, setBankAccountRef] = useState(float?.bankAccountRef || "");
  const [status, setStatus] = useState(float?.status || "ACTIVE");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (float) {
      setCustodianName(float.custodianName);
      setCustodianPhone(float.custodianPhone || "");
      setLocation(float.location);
      setAuthorizedCeiling(String(float.authorizedCeiling));
      setLowFloatThreshold(String(float.lowFloatThreshold));
      setBankAccountRef(float.bankAccountRef || "");
      setStatus(float.status || "ACTIVE");
      setError("");
    }
  }, [float]);

  if (!isOpen || !float) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");

    const ceiling = parseFloat(authorizedCeiling);
    if (isNaN(ceiling) || ceiling <= 0) {
      setError("Authorized ceiling must be a positive number.");
      setLoading(false);
      return;
    }

    const res = await updateSiteImprestFloat(float.id, {
      custodianName,
      custodianPhone,
      location,
      authorizedCeiling: ceiling,
      lowFloatThreshold: lowFloatThreshold ? parseFloat(lowFloatThreshold) : undefined,
      bankAccountRef,
      status,
    });

    setLoading(false);
    if (!res.success) {
      setError(res.error || "Failed to update site float.");
    } else {
      onClose();
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl max-w-lg w-full border border-slate-200 dark:border-slate-800 p-6 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Edit Site Imprest Float
            </h3>
            <p className="text-xs text-slate-500 font-mono">{float.floatCode}</p>
          </div>
          <button onClick={onClose} className="p-1 text-slate-400 hover:text-slate-600">
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div className="p-3 bg-red-50 text-red-700 rounded-xl text-xs flex items-center gap-2 border border-red-200">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3.5 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-600 dark:text-slate-400 font-semibold mb-1">
                Custodian Name *
              </label>
              <input
                type="text"
                value={custodianName}
                onChange={(e) => setCustodianName(e.target.value)}
                required
                className="w-full px-3 py-2 border border-slate-300 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="block text-slate-600 dark:text-slate-400 font-semibold mb-1">
                Custodian Phone
              </label>
              <input
                type="text"
                value={custodianPhone}
                onChange={(e) => setCustodianPhone(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 font-mono"
              />
            </div>
          </div>

          <div>
            <label className="block text-slate-600 dark:text-slate-400 font-semibold mb-1">
              Physical Safe Location *
            </label>
            <input
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              required
              className="w-full px-3 py-2 border border-slate-300 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-600 dark:text-slate-400 font-semibold mb-1">
                Authorized Ceiling (ETB) *
              </label>
              <input
                type="number"
                step="0.01"
                value={authorizedCeiling}
                onChange={(e) => setAuthorizedCeiling(e.target.value)}
                required
                className="w-full px-3 py-2 border border-slate-300 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 font-mono font-bold"
              />
            </div>
            <div>
              <label className="block text-slate-600 dark:text-slate-400 font-semibold mb-1">
                Low Float Alarm Threshold (ETB)
              </label>
              <input
                type="number"
                step="0.01"
                value={lowFloatThreshold}
                onChange={(e) => setLowFloatThreshold(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-600 dark:text-slate-400 font-semibold mb-1">
                Bank Account Ref
              </label>
              <input
                type="text"
                value={bankAccountRef}
                onChange={(e) => setBankAccountRef(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 font-mono"
              />
            </div>
            <div>
              <label className="block text-slate-600 dark:text-slate-400 font-semibold mb-1">
                Float Status *
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 font-bold"
              >
                <option value="ACTIVE">ACTIVE</option>
                <option value="FROZEN">FROZEN</option>
                <option value="CLOSED">CLOSED</option>
              </select>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 rounded-xl"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl shadow transition"
            >
              {loading ? "Saving..." : "Save Changes"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ==========================================
// 12. DELETE SITE IMPREST FLOAT MODAL
// ==========================================
export function DeleteSiteImprestFloatModal({
  isOpen,
  onClose,
  float,
}: {
  isOpen: boolean;
  onClose: () => void;
  float: any | null;
}) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  if (!isOpen || !float) return null;

  async function handleDelete() {
    setLoading(true);
    setError("");

    const res = await deleteSiteImprestFloat(float.id);
    setLoading(false);

    if (!res.success) {
      setError(res.error || "Failed to delete float.");
    } else {
      onClose();
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl max-w-md w-full border border-slate-200 dark:border-slate-800 p-6 space-y-4">
        <div className="flex items-center gap-3 text-red-600">
          <div className="p-3 bg-red-100 dark:bg-red-950/60 rounded-xl">
            <Trash2 className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">Delete Site Imprest Float</h3>
            <p className="text-xs text-slate-500 font-mono">{float.floatCode}</p>
          </div>
        </div>

        {error && (
          <p className="text-xs text-red-600 bg-red-50 dark:bg-red-950 p-2.5 rounded-lg border border-red-200 dark:border-red-900">
            {error}
          </p>
        )}

        <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700 space-y-1.5 text-xs font-mono">
          <div className="flex justify-between">
            <span className="text-slate-500">Custodian:</span>
            <strong className="text-slate-900 dark:text-white font-sans">{float.custodianName}</strong>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">Ceiling:</span>
            <strong className="text-slate-900 dark:text-white">ETB {Number(float.authorizedCeiling).toLocaleString()}</strong>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">Location:</span>
            <strong className="text-slate-900 dark:text-white font-sans">{float.location}</strong>
          </div>
        </div>

        <div className="p-3 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800 rounded-xl text-xs text-red-800 dark:text-red-300 leading-relaxed">
          <div className="font-bold flex items-center gap-1.5 mb-1">
            <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
            Permanent Account Deletion
          </div>
          This operation will permanently remove the site imprest float account. A float can only be deleted if it has 0 associated vouchers and 0 replenishment records.
        </div>

        <div className="flex items-center justify-end gap-3 pt-3">
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleDelete}
            disabled={loading}
            className="px-5 py-2 bg-red-600 hover:bg-red-700 text-white text-xs font-bold rounded-xl shadow transition"
          >
            {loading ? "Deleting..." : "Confirm Delete"}
          </button>
        </div>
      </div>
    </div>
  );
}


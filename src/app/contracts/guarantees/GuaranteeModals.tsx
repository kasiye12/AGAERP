"use client";

import React, { useState, useTransition } from "react";
import {
  Plus,
  Landmark,
  Calendar,
  DollarSign,
  ShieldCheck,
  AlertTriangle,
  ArrowRightLeft,
  X,
  Clock,
  CheckCircle2,
  Trash2,
} from "lucide-react";
import {
  createBankGuarantee,
  amortizeBankGuarantee,
  extendBankGuarantee,
  releaseBankGuarantee,
  deleteBankGuarantee,
} from "./actions";
import { BankGuaranteeData } from "@/components/common/BankGuaranteeModal";

export function IssueGuaranteeModal({
  contracts,
  isOpen,
  onClose,
}: {
  contracts: { id: string; contractNo: string; title: string; clientName: string }[];
  isOpen: boolean;
  onClose: () => void;
}) {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    const formData = new FormData(e.currentTarget);

    startTransition(async () => {
      const res = await createBankGuarantee(formData);
      if (res.success) {
        onClose();
      } else {
        setError(res.error || "Failed to issue bank guarantee.");
      }
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 overflow-y-auto">
      <div className="relative w-full max-w-xl bg-white dark:bg-slate-900 rounded-2xl shadow-xl border border-gray-200 dark:border-slate-800 p-6">
        <div className="flex items-center justify-between pb-3 border-b border-gray-200 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <div className="p-2 bg-purple-50 dark:bg-purple-950/60 rounded-xl text-purple-600 border border-purple-200 dark:border-purple-800">
              <Landmark className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-gray-900 dark:text-white">
                Issue Bank Guarantee / CPO Bond
              </h3>
              <p className="text-xs text-gray-500">
                Register unconditional commercial banking security (Model BG-01)
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div className="mt-3 p-3 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 rounded-lg text-xs text-red-700 dark:text-red-300">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-4 space-y-4 text-xs">
          {/* Target Contract */}
          <div>
            <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
              Commercial Contract *
            </label>
            <select
              name="contractId"
              required
              className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white"
            >
              {contracts.map((c) => (
                <option key={c.id} value={c.id}>
                  [{c.contractNo}] {c.title} — {c.clientName}
                </option>
              ))}
            </select>
          </div>

          {/* Guarantee Reference & Type */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                Guarantee / Bond Reference No *
              </label>
              <input
                type="text"
                name="guaranteeNo"
                placeholder="e.g. CBE-AA-APG-2024-001"
                required
                className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white font-mono"
              />
            </div>
            <div>
              <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                Guarantee Type *
              </label>
              <select
                name="guaranteeType"
                defaultValue="ADVANCE_PAYMENT"
                className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white"
              >
                <option value="ADVANCE_PAYMENT">Advance Payment Guarantee (APG - 20-30%)</option>
                <option value="PERFORMANCE_BOND">Performance Bond (PB - 10%)</option>
                <option value="RETENTION_MONEY">Retention Money Guarantee (RMG - 5%)</option>
                <option value="BID_BOND">Bid Security / Tender CPO (1-2%)</option>
                <option value="MAINTENANCE_BOND">Maintenance Bond (DLP Warranty)</option>
              </select>
            </div>
          </div>

          {/* Issuing Bank & Branch */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                Issuing Financial Institution *
              </label>
              <select
                name="issuingBank"
                defaultValue="Commercial Bank of Ethiopia (CBE)"
                className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white"
              >
                <option value="Commercial Bank of Ethiopia (CBE)">Commercial Bank of Ethiopia (CBE)</option>
                <option value="Awash Bank">Awash Bank</option>
                <option value="Dashen Bank">Dashen Bank</option>
                <option value="Bank of Abyssinia">Bank of Abyssinia</option>
                <option value="Nib International Bank">Nib International Bank</option>
                <option value="Hibret Bank">Hibret Bank</option>
                <option value="Zemen Bank">Zemen Bank</option>
                <option value="Cooperative Bank of Oromia">Cooperative Bank of Oromia</option>
                <option value="Wegagen Bank">Wegagen Bank</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                Bank Branch Name
              </label>
              <input
                type="text"
                name="bankBranch"
                placeholder="e.g. Addis Ababa Main Branch"
                className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white"
              />
            </div>
          </div>

          {/* Beneficiary & Guarantee Amount */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                Beneficiary (Employer / Client) *
              </label>
              <input
                type="text"
                name="beneficiary"
                placeholder="e.g. Ethiopian Roads Administration"
                required
                className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                Guarantee Face Value (ETB) *
              </label>
              <input
                type="number"
                name="amount"
                step="0.01"
                placeholder="e.g. 30000000.00"
                required
                className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white font-mono font-bold"
              />
            </div>
          </div>

          {/* Dates & Validity */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                Issue Date
              </label>
              <input
                type="date"
                name="issueDate"
                defaultValue={new Date().toISOString().slice(0, 10)}
                className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                Expiry Date *
              </label>
              <input
                type="date"
                name="expiryDate"
                required
                className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white font-semibold"
              />
            </div>
            <div>
              <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                Claim Grace Days
              </label>
              <input
                type="number"
                name="claimPeriodDays"
                defaultValue={28}
                className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white font-mono"
              />
            </div>
          </div>

          {/* CPO Cheque Ref & Collateral */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                CPO Cheque Ref / Voucher
              </label>
              <input
                type="text"
                name="cpoNumber"
                placeholder="e.g. CBE-CPO-9812401"
                className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white font-mono"
              />
            </div>
            <div>
              <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                Collateral / Margin Ref
              </label>
              <input
                type="text"
                name="collateralRef"
                placeholder="e.g. 10% Cash Margin Lien / Debenture"
                className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white"
              />
            </div>
          </div>

          {/* Notes */}
          <div>
            <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
              Remarks & Amortization Conditions
            </label>
            <textarea
              name="remarks"
              rows={2}
              placeholder="e.g. 25% gross IPC deduction per FIDIC Clause 14.2 until fully amortized..."
              className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white"
            />
          </div>

          {/* Buttons */}
          <div className="flex items-center justify-end gap-2 pt-3 border-t border-gray-200 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold rounded-lg border border-gray-300 dark:border-slate-700 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-slate-800 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isPending}
              className="px-5 py-2 text-xs font-bold rounded-lg bg-purple-600 hover:bg-purple-700 text-white shadow-xs transition-colors flex items-center gap-1.5"
            >
              {isPending ? "Securing Guarantee..." : "Issue Bank Guarantee"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function AmortizeGuaranteeModal({
  guarantee,
  isOpen,
  onClose,
}: {
  guarantee: BankGuaranteeData | null;
  isOpen: boolean;
  onClose: () => void;
}) {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  if (!isOpen || !guarantee) return null;

  const faceValue = Number(guarantee.amount);
  const amortized = Number(guarantee.amortizedAmount);
  const outstanding = Math.max(0, faceValue - amortized);

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    const formData = new FormData(e.currentTarget);
    formData.append("id", guarantee.id);

    startTransition(async () => {
      const res = await amortizeBankGuarantee(formData);
      if (res.success) {
        onClose();
      } else {
        setError(res.error || "Failed to process amortization.");
      }
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 overflow-y-auto">
      <div className="relative w-full max-w-lg bg-white dark:bg-slate-900 rounded-2xl shadow-xl border border-gray-200 dark:border-slate-800 p-6">
        <div className="flex items-center justify-between pb-3 border-b border-gray-200 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <div className="p-2 bg-emerald-50 dark:bg-emerald-950/60 rounded-xl text-emerald-600 border border-emerald-200 dark:border-emerald-800">
              <DollarSign className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-gray-900 dark:text-white">
                Progressive Guarantee Amortization
              </h3>
              <p className="text-xs text-gray-500 font-mono">
                {guarantee.guaranteeNo} ({guarantee.issuingBank})
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div className="mt-3 p-3 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 rounded-lg text-xs text-red-700 dark:text-red-300">
            {error}
          </div>
        )}

        {/* Current State Summary */}
        <div className="grid grid-cols-3 gap-2 mt-4 p-3 bg-purple-50/50 dark:bg-purple-950/30 rounded-xl border border-purple-100 dark:border-purple-900/60 text-center text-xs">
          <div>
            <span className="text-[10px] text-gray-500 block uppercase font-semibold">Face Value</span>
            <span className="font-mono font-bold text-gray-900 dark:text-white">
              {faceValue.toLocaleString()} ETB
            </span>
          </div>
          <div>
            <span className="text-[10px] text-gray-500 block uppercase font-semibold">Amortized</span>
            <span className="font-mono font-bold text-emerald-600">
              {amortized.toLocaleString()} ETB
            </span>
          </div>
          <div>
            <span className="text-[10px] text-gray-500 block uppercase font-semibold">Outstanding</span>
            <span className="font-mono font-bold text-purple-700 dark:text-purple-300">
              {outstanding.toLocaleString()} ETB
            </span>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4 text-xs">
          <div>
            <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
              Amortization Recovery Amount (ETB) *
            </label>
            <input
              type="number"
              name="recoveryAmount"
              step="0.01"
              max={outstanding}
              placeholder={`Max: ${outstanding.toFixed(2)}`}
              required
              className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white font-mono font-bold text-sm"
            />
          </div>

          <div>
            <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
              Interim Payment Certificate (IPC) Reference *
            </label>
            <input
              type="text"
              name="ipcReference"
              placeholder="e.g. IPC #05 Certified Payment Voucher"
              required
              className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white"
            />
          </div>

          <div>
            <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
              Deduction Notes / Supervising Engineer Remarks
            </label>
            <textarea
              name="deductionNotes"
              rows={2}
              placeholder="e.g. 25% mobilization recovery certified on progress payment #5..."
              className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-gray-200 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold rounded-lg border border-gray-300 dark:border-slate-700 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isPending}
              className="px-5 py-2 text-xs font-bold rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs transition-colors flex items-center gap-1.5"
            >
              {isPending ? "Recording Amortization..." : "Post Amortization Recovery"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function ExtendGuaranteeModal({
  guarantee,
  isOpen,
  onClose,
}: {
  guarantee: BankGuaranteeData | null;
  isOpen: boolean;
  onClose: () => void;
}) {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  if (!isOpen || !guarantee) return null;

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    const formData = new FormData(e.currentTarget);
    formData.append("id", guarantee.id);

    startTransition(async () => {
      const res = await extendBankGuarantee(formData);
      if (res.success) {
        onClose();
      } else {
        setError(res.error || "Failed to extend validity.");
      }
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 overflow-y-auto">
      <div className="relative w-full max-w-lg bg-white dark:bg-slate-900 rounded-2xl shadow-xl border border-gray-200 dark:border-slate-800 p-6">
        <div className="flex items-center justify-between pb-3 border-b border-gray-200 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <div className="p-2 bg-blue-50 dark:bg-blue-950/60 rounded-xl text-blue-600 border border-blue-200 dark:border-blue-800">
              <Clock className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-gray-900 dark:text-white">
                Extend Guarantee Validity
              </h3>
              <p className="text-xs text-gray-500 font-mono">
                {guarantee.guaranteeNo} ({guarantee.issuingBank})
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div className="mt-3 p-3 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 rounded-lg text-xs text-red-700 dark:text-red-300">
            {error}
          </div>
        )}

        <div className="mt-3 p-3 bg-amber-50 dark:bg-amber-950/40 rounded-xl border border-amber-200 dark:border-amber-900 text-xs text-amber-800 dark:text-amber-200">
          Current Expiry Date: <strong className="font-mono">{new Date(guarantee.expiryDate).toISOString().slice(0, 10)}</strong>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4 text-xs">
          <div>
            <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
              New Extended Expiry Date *
            </label>
            <input
              type="date"
              name="newExpiryDate"
              min={new Date(guarantee.expiryDate).toISOString().slice(0, 10)}
              required
              className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white font-semibold"
            />
          </div>

          <div>
            <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
              Bank Rider Letter Reference *
            </label>
            <input
              type="text"
              name="riderReference"
              placeholder="e.g. CBE Rider Letter Ref #CBE-CORP-EXT-2024-991"
              required
              className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white"
            />
          </div>

          <div>
            <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
              Justification / Client Extension Order
            </label>
            <textarea
              name="reason"
              rows={2}
              placeholder="e.g. Project completion date extended by 180 days via approved Variation Order VO-002..."
              className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-gray-200 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold rounded-lg border border-gray-300 dark:border-slate-700 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isPending}
              className="px-5 py-2 text-xs font-bold rounded-lg bg-blue-600 hover:bg-blue-700 text-white shadow-xs transition-colors flex items-center gap-1.5"
            >
              {isPending ? "Extending Validity..." : "Confirm Validity Extension"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function ReleaseGuaranteeModal({
  guarantee,
  isOpen,
  onClose,
}: {
  guarantee: BankGuaranteeData | null;
  isOpen: boolean;
  onClose: () => void;
}) {
  const [isPending, startTransition] = useTransition();

  if (!isOpen || !guarantee) return null;

  const handleRelease = () => {
    startTransition(async () => {
      await releaseBankGuarantee(guarantee.id, "Taking-Over Certificate TOC-01 / Final Acceptance TOC-02 verified");
      onClose();
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3">
      <div className="relative w-full max-w-md bg-white dark:bg-slate-900 rounded-2xl shadow-xl border border-gray-200 dark:border-slate-800 p-6 text-center space-y-4">
        <div className="w-12 h-12 bg-emerald-100 dark:bg-emerald-950 text-emerald-600 rounded-full flex items-center justify-center mx-auto">
          <CheckCircle2 className="w-6 h-6" />
        </div>

        <div>
          <h3 className="text-base font-bold text-gray-900 dark:text-white">
            Discharge & Release Guarantee?
          </h3>
          <p className="text-xs text-gray-500 mt-1">
            Confirm full contractual discharge for <strong className="font-mono text-purple-600">{guarantee.guaranteeNo}</strong> issued by <strong>{guarantee.issuingBank}</strong> for {Number(guarantee.amount).toLocaleString()} ETB.
          </p>
        </div>

        <div className="p-3 bg-gray-50 dark:bg-slate-800 rounded-xl text-left text-[11px] text-gray-600 dark:text-gray-300">
          <div>• Original guarantee letter will be released from bank lien.</div>
          <div>• Status will transition to <strong className="text-emerald-600">RELEASED</strong>.</div>
          <div>• Unlocks fixed deposit / collateral counter-guarantee.</div>
        </div>

        <div className="flex items-center justify-center gap-2 pt-2">
          <button
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold rounded-lg border border-gray-300 dark:border-slate-700 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-slate-800"
          >
            Cancel
          </button>
          <button
            onClick={handleRelease}
            disabled={isPending}
            className="px-5 py-2 text-xs font-bold rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs transition-colors"
          >
            {isPending ? "Discharging..." : "Confirm Release & Discharge"}
          </button>
        </div>
      </div>
    </div>
  );
}

export function DeleteGuaranteeModal({
  guarantee,
  isOpen,
  onClose,
}: {
  guarantee: BankGuaranteeData | null;
  isOpen: boolean;
  onClose: () => void;
}) {
  const [isPending, startTransition] = useTransition();

  if (!isOpen || !guarantee) return null;

  const handleDelete = () => {
    startTransition(async () => {
      await deleteBankGuarantee(guarantee.id);
      onClose();
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3">
      <div className="relative w-full max-w-md bg-white dark:bg-slate-900 rounded-2xl shadow-xl border border-gray-200 dark:border-slate-800 p-6 text-xs">
        <div className="flex items-center gap-3 mb-3 text-red-600">
          <div className="p-2.5 bg-red-50 dark:bg-red-950/60 rounded-xl border border-red-200 dark:border-red-900">
            <Trash2 className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-gray-900 dark:text-white">
              Delete Bank Guarantee Record
            </h3>
            <p className="text-xs text-gray-500">Security bond registry cleanup</p>
          </div>
        </div>

        <p className="text-gray-600 dark:text-gray-400 mb-4">
          Are you sure you want to permanently delete bank guarantee{" "}
          <strong className="font-mono text-purple-600">{guarantee.guaranteeNo}</strong> issued by{" "}
          <strong>{guarantee.issuingBank}</strong>?
        </p>

        <div className="flex justify-end gap-2 pt-2 border-t border-gray-200 dark:border-slate-800">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-lg border border-gray-300 dark:border-slate-700 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-800"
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

"use client";

import React, { useState } from "react";
import {
  X,
  BookOpen,
  Layers,
  Ban,
  CheckCircle2,
  AlertTriangle,
  Shield,
  Printer,
  Calendar,
  Building,
  DollarSign,
  User,
  Hash,
  AlertCircle,
  FileText,
  Clock,
  ArrowRight,
} from "lucide-react";
import {
  createChequeBook,
  registerChequebookLeaves,
  voidBlankCheque,
  clearIssuedCheque,
  bounceIssuedCheque,
  cancelIssuedCheque,
  issueSecurityCheque,
} from "@/app/finance/checks/actions";

// ============================================================================
// 1. NEW / EDIT CHEQUEBOOK MODAL
// ============================================================================

interface NewChequeBookModalProps {
  isOpen: boolean;
  onClose: () => void;
  bankAccounts: any[];
  onCreated: () => void;
}

export const NewChequeBookModal: React.FC<NewChequeBookModalProps> = ({
  isOpen,
  onClose,
  bankAccounts,
  onCreated,
}) => {
  if (!isOpen) return null;

  const [bankAccountId, setBankAccountId] = useState(bankAccounts[0]?.id || "");
  const [bookNumber, setBookNumber] = useState(`CB-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 900)}`);
  const [seriesPrefix, setSeriesPrefix] = useState("");
  const [startCheckNo, setStartCheckNo] = useState("00482901");
  const [totalLeaves, setTotalLeaves] = useState(50);
  const [receivedDate, setReceivedDate] = useState(new Date().toISOString().slice(0, 10));
  const [custodian, setCustodian] = useState("");
  const [notes, setNotes] = useState("");
  const [autoRegisterLeaves, setAutoRegisterLeaves] = useState(true);

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Auto-compute endCheckNo
  const startNum = parseInt(startCheckNo.replace(/\D/g, ""), 10);
  const endNum = !isNaN(startNum) ? startNum + totalLeaves - 1 : 0;
  const computedEndCheckNo = !isNaN(startNum)
    ? String(endNum).padStart(startCheckNo.length, "0")
    : "";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bookNumber.trim() || !startCheckNo.trim()) {
      setErrorMsg("Book number and starting check number are required.");
      return;
    }

    setSubmitting(true);
    setErrorMsg(null);

    const res = await createChequeBook({
      bankAccountId,
      bookNumber: bookNumber.trim(),
      seriesPrefix: seriesPrefix.trim() || undefined,
      startCheckNo: startCheckNo.trim(),
      endCheckNo: computedEndCheckNo || startCheckNo.trim(),
      totalLeaves: Number(totalLeaves),
      receivedDate,
      custodian: custodian.trim() || undefined,
      notes: notes.trim() || undefined,
      autoRegisterLeaves,
    });

    setSubmitting(false);

    if (res.success) {
      onCreated();
      onClose();
    } else {
      setErrorMsg(res.error || "Failed to create chequebook.");
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-2xl max-w-lg w-full overflow-hidden text-slate-800 dark:text-slate-100">
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-blue-50/70 dark:bg-blue-950/30">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-blue-100 dark:bg-blue-900/50 text-blue-700 dark:text-blue-300">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-black text-slate-900 dark:text-white">
                New Chequebook Registration
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                አዲስ የባንክ ቼክ ደብተር መመዝገቢያ
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 text-xs">
          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 font-bold">
              {errorMsg}
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                Bank Account *
              </label>
              <select
                value={bankAccountId}
                onChange={(e) => setBankAccountId(e.target.value)}
                className="w-full px-3 py-2 border rounded-xl bg-white dark:bg-slate-800 dark:border-slate-700 font-medium"
                required
              >
                {bankAccounts.map((acc) => (
                  <option key={acc.id} value={acc.id}>
                    {acc.bankName} - {acc.accountNumber}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                Chequebook Identifier / Ref *
              </label>
              <input
                type="text"
                value={bookNumber}
                onChange={(e) => setBookNumber(e.target.value)}
                className="w-full px-3 py-2 border rounded-xl bg-white dark:bg-slate-800 dark:border-slate-700 font-mono font-bold"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                Prefix (Optional)
              </label>
              <input
                type="text"
                value={seriesPrefix}
                onChange={(e) => setSeriesPrefix(e.target.value.toUpperCase())}
                placeholder="e.g. CBE"
                className="w-full px-3 py-2 border rounded-xl bg-white dark:bg-slate-800 dark:border-slate-700 font-mono"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                Start Check № *
              </label>
              <input
                type="text"
                value={startCheckNo}
                onChange={(e) => setStartCheckNo(e.target.value)}
                className="w-full px-3 py-2 border rounded-xl bg-white dark:bg-slate-800 dark:border-slate-700 font-mono font-bold"
                required
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                Total Leaves
              </label>
              <select
                value={totalLeaves}
                onChange={(e) => setTotalLeaves(parseInt(e.target.value))}
                className="w-full px-3 py-2 border rounded-xl bg-white dark:bg-slate-800 dark:border-slate-700 font-bold"
              >
                <option value={25}>25 Leaves</option>
                <option value={50}>50 Leaves</option>
                <option value={100}>100 Leaves</option>
              </select>
            </div>
          </div>

          <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700 flex items-center justify-between font-mono">
            <span className="text-slate-500">End Check № (Calculated):</span>
            <span className="font-bold text-blue-600 dark:text-blue-400">
              {seriesPrefix ? `${seriesPrefix}${computedEndCheckNo}` : computedEndCheckNo}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                Received Date
              </label>
              <input
                type="date"
                value={receivedDate}
                onChange={(e) => setReceivedDate(e.target.value)}
                className="w-full px-3 py-2 border rounded-xl bg-white dark:bg-slate-800 dark:border-slate-700 font-mono"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                Physical Custodian / Holder
              </label>
              <input
                type="text"
                value={custodian}
                onChange={(e) => setCustodian(e.target.value)}
                placeholder="e.g. Finance Treasurer"
                className="w-full px-3 py-2 border rounded-xl bg-white dark:bg-slate-800 dark:border-slate-700"
              />
            </div>
          </div>

          <div>
            <label className="flex items-center gap-2 cursor-pointer py-1">
              <input
                type="checkbox"
                checked={autoRegisterLeaves}
                onChange={(e) => setAutoRegisterLeaves(e.target.checked)}
                className="rounded text-blue-600 focus:ring-blue-500 w-4 h-4"
              />
              <span className="font-bold text-slate-800 dark:text-slate-200">
                Auto-generate all {totalLeaves} individual check leaves with status "AVAILABLE"
              </span>
            </label>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl font-bold text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 rounded-xl font-black uppercase tracking-wider text-white bg-blue-600 hover:bg-blue-700 active:scale-95 disabled:opacity-60 shadow-md flex items-center gap-1.5"
            >
              <BookOpen className="w-4 h-4" />
              <span>{submitting ? "Saving..." : "Register Chequebook"}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// ============================================================================
// 2. VOID BLANK CHEQUE MODAL
// ============================================================================

interface VoidBlankChequeModalProps {
  isOpen: boolean;
  onClose: () => void;
  bankAccounts: any[];
  availableChecks?: any[];
  onVoided: () => void;
}

export const VoidBlankChequeModal: React.FC<VoidBlankChequeModalProps> = ({
  isOpen,
  onClose,
  bankAccounts,
  availableChecks = [],
  onVoided,
}) => {
  if (!isOpen) return null;

  const [bankAccountId, setBankAccountId] = useState(bankAccounts[0]?.id || "");
  const [checkNumber, setCheckNumber] = useState("");
  const [reason, setReason] = useState("Damaged physical leaf / paper jam during tray test");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!checkNumber.trim()) {
      setErrorMsg("Check leaf number is required.");
      return;
    }
    if (!reason.trim()) {
      setErrorMsg("A detailed void justification is required by auditing standards.");
      return;
    }

    setSubmitting(true);
    setErrorMsg(null);

    const res = await voidBlankCheque({
      bankAccountId,
      checkNumber: checkNumber.trim(),
      reason: reason.trim(),
    });

    setSubmitting(false);

    if (res.success) {
      onVoided();
      onClose();
    } else {
      setErrorMsg(res.error || "Failed to void blank check.");
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-2xl max-w-lg w-full overflow-hidden text-slate-800 dark:text-slate-100">
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-rose-50/70 dark:bg-rose-950/30">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-rose-100 dark:bg-rose-900/50 text-rose-700 dark:text-rose-300">
              <Ban className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-black text-slate-900 dark:text-white">
                Void Blank Cheque Leaf
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                ያልተጻፈበትን ባዶ ቼክ ማበላሸት/መሰረዝ
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 text-xs">
          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 font-bold">
              {errorMsg}
            </div>
          )}

          <div>
            <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
              Bank Account *
            </label>
            <select
              value={bankAccountId}
              onChange={(e) => setBankAccountId(e.target.value)}
              className="w-full px-3 py-2 border rounded-xl bg-white dark:bg-slate-800 dark:border-slate-700 font-medium"
              required
            >
              {bankAccounts.map((acc) => (
                <option key={acc.id} value={acc.id}>
                  {acc.bankName} - {acc.accountNumber}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
              Blank Check Leaf Serial Number *
            </label>
            <input
              type="text"
              value={checkNumber}
              onChange={(e) => setCheckNumber(e.target.value)}
              placeholder="e.g. 00482915"
              className="w-full px-3 py-2 border rounded-xl bg-white dark:bg-slate-800 dark:border-slate-700 font-mono font-bold"
              required
            />
          </div>

          <div>
            <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
              Defacement / Ruined Reason *
            </label>
            <textarea
              rows={3}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Specify whether the leaf was torn, misfed, water-damaged, or spoiled..."
              className="w-full px-3 py-2 border rounded-xl bg-white dark:bg-slate-800 dark:border-slate-700"
              required
            />
          </div>

          <div className="p-3 bg-amber-50/50 dark:bg-amber-950/20 rounded-xl border border-amber-200/60 dark:border-amber-900/40 text-[11px] text-amber-800 dark:text-amber-300 flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 text-amber-600 mt-0.5" />
            <span>
              The physical blank leaf must be permanently defaced with two diagonal VOID lines across the face and filed with spoiled stock records for bank audit inspection.
            </span>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl font-bold text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 rounded-xl font-black uppercase tracking-wider text-white bg-rose-600 hover:bg-rose-700 active:scale-95 disabled:opacity-60 shadow-md flex items-center gap-1.5"
            >
              <Ban className="w-4 h-4" />
              <span>{submitting ? "Defacing..." : "Void Blank Cheque"}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// ============================================================================
// 3. ISSUED CHEQUE CLEARANCE MODAL
// ============================================================================

interface IssuedChequeClearanceModalProps {
  isOpen: boolean;
  onClose: () => void;
  issuedChecks: any[];
  onCleared: () => void;
}

export const IssuedChequeClearanceModal: React.FC<IssuedChequeClearanceModalProps> = ({
  isOpen,
  onClose,
  issuedChecks,
  onCleared,
}) => {
  if (!isOpen) return null;

  const eligibleChecks = issuedChecks.filter((c) => ["ISSUED", "PRINTED"].includes(c.status));
  const [selectedCheckId, setSelectedCheckId] = useState(eligibleChecks[0]?.id || "");
  const [clearanceDate, setClearanceDate] = useState(new Date().toISOString().slice(0, 10));
  const [clearanceRef, setClearanceRef] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const selectedCheck = eligibleChecks.find((c) => c.id === selectedCheckId);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCheckId) {
      setErrorMsg("Please select an issued check to clear.");
      return;
    }

    setSubmitting(true);
    setErrorMsg(null);

    const res = await clearIssuedCheque({
      checkId: selectedCheckId,
      clearanceDate,
      clearanceRef: clearanceRef.trim() || undefined,
    });

    setSubmitting(false);

    if (res.success) {
      onCleared();
      onClose();
    } else {
      setErrorMsg(res.error || "Failed to mark check as cleared.");
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-2xl max-w-lg w-full overflow-hidden text-slate-800 dark:text-slate-100">
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-emerald-50/70 dark:bg-emerald-950/30">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-emerald-100 dark:bg-emerald-900/50 text-emerald-700 dark:text-emerald-300">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-black text-slate-900 dark:text-white">
                Issued Cheque Clearance
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                የተጻፈ ቼክ ማጽደቅ/ማሳለፍ (Bank Statement Debit)
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 text-xs">
          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 font-bold">
              {errorMsg}
            </div>
          )}

          <div>
            <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
              Select Issued Cheque to Clear *
            </label>
            <select
              value={selectedCheckId}
              onChange={(e) => setSelectedCheckId(e.target.value)}
              className="w-full px-3 py-2 border rounded-xl bg-white dark:bg-slate-800 dark:border-slate-700 font-medium"
              required
            >
              {eligibleChecks.map((c) => (
                <option key={c.id} value={c.id}>
                  № {c.checkNumber} • {c.payeeName} • ETB {Number(c.amount).toLocaleString()}
                </option>
              ))}
            </select>
          </div>

          {selectedCheck && (
            <div className="p-3.5 bg-slate-50 dark:bg-slate-800/60 rounded-2xl border border-slate-200 dark:border-slate-700 space-y-1">
              <div className="flex justify-between">
                <span className="text-slate-500">Payee:</span>
                <span className="font-bold uppercase">{selectedCheck.payeeName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Amount:</span>
                <span className="font-mono font-bold text-blue-600">
                  ETB {Number(selectedCheck.amount).toLocaleString()}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Bank:</span>
                <span>{selectedCheck.bankAccount?.bankName}</span>
              </div>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                Bank Debit Date *
              </label>
              <input
                type="date"
                value={clearanceDate}
                onChange={(e) => setClearanceDate(e.target.value)}
                className="w-full px-3 py-2 border rounded-xl bg-white dark:bg-slate-800 dark:border-slate-700 font-mono"
                required
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                Bank Statement Debit Ref
              </label>
              <input
                type="text"
                value={clearanceRef}
                onChange={(e) => setClearanceRef(e.target.value)}
                placeholder="e.g. STMT-2026-0428"
                className="w-full px-3 py-2 border rounded-xl bg-white dark:bg-slate-800 dark:border-slate-700 font-mono"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl font-bold text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 rounded-xl font-black uppercase tracking-wider text-white bg-emerald-600 hover:bg-emerald-700 active:scale-95 disabled:opacity-60 shadow-md flex items-center gap-1.5"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>{submitting ? "Clearing..." : "Confirm Clearance"}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// ============================================================================
// 4. ISSUED CHEQUE BOUNCE MODAL
// ============================================================================

interface IssuedChequeBounceModalProps {
  isOpen: boolean;
  onClose: () => void;
  issuedChecks: any[];
  onBounced: () => void;
}

export const IssuedChequeBounceModal: React.FC<IssuedChequeBounceModalProps> = ({
  isOpen,
  onClose,
  issuedChecks,
  onBounced,
}) => {
  if (!isOpen) return null;

  const eligibleChecks = issuedChecks.filter((c) => ["ISSUED", "PRINTED"].includes(c.status));
  const [selectedCheckId, setSelectedCheckId] = useState(eligibleChecks[0]?.id || "");
  const [bouncedDate, setBouncedDate] = useState(new Date().toISOString().slice(0, 10));
  const [bouncedReason, setBouncedReason] = useState("Insufficient bank balance at presentation");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCheckId) {
      setErrorMsg("Please select a check.");
      return;
    }

    setSubmitting(true);
    setErrorMsg(null);

    const res = await bounceIssuedCheque({
      checkId: selectedCheckId,
      bouncedDate,
      bouncedReason: bouncedReason.trim(),
    });

    setSubmitting(false);

    if (res.success) {
      onBounced();
      onClose();
    } else {
      setErrorMsg(res.error || "Failed to record bounced cheque.");
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-2xl max-w-lg w-full overflow-hidden text-slate-800 dark:text-slate-100">
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-amber-50/70 dark:bg-amber-950/30">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-amber-100 dark:bg-amber-900/50 text-amber-700 dark:text-amber-300">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-black text-slate-900 dark:text-white">
                Record Issued Cheque Bounce
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                የተመለሰ/ያልተከፈለ ቼክ መመዝገቢያ
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 text-xs">
          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 font-bold">
              {errorMsg}
            </div>
          )}

          <div>
            <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
              Select Cheque *
            </label>
            <select
              value={selectedCheckId}
              onChange={(e) => setSelectedCheckId(e.target.value)}
              className="w-full px-3 py-2 border rounded-xl bg-white dark:bg-slate-800 dark:border-slate-700 font-medium"
              required
            >
              {eligibleChecks.map((c) => (
                <option key={c.id} value={c.id}>
                  № {c.checkNumber} • {c.payeeName} • ETB {Number(c.amount).toLocaleString()}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                Bounce Date *
              </label>
              <input
                type="date"
                value={bouncedDate}
                onChange={(e) => setBouncedDate(e.target.value)}
                className="w-full px-3 py-2 border rounded-xl bg-white dark:bg-slate-800 dark:border-slate-700 font-mono"
                required
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                Bank Return Reason *
              </label>
              <select
                value={bouncedReason}
                onChange={(e) => setBouncedReason(e.target.value)}
                className="w-full px-3 py-2 border rounded-xl bg-white dark:bg-slate-800 dark:border-slate-700"
              >
                <option value="Insufficient bank balance at presentation">
                  Insufficient Funds
                </option>
                <option value="Signature mismatch / Unapproved signatory">
                  Signature Mismatch
                </option>
                <option value="Post-dated cheque presented prematurely">
                  Post-Dated Cheque
                </option>
                <option value="Amount in words and figures mismatch">
                  Amount Discrepancy
                </option>
                <option value="Alteration without drawer signature">
                  Unauthorized Alteration
                </option>
                <option value="Stop payment order issued by drawer">
                  Stop Payment Placed
                </option>
              </select>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl font-bold text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 rounded-xl font-black uppercase tracking-wider text-white bg-amber-600 hover:bg-amber-700 active:scale-95 disabled:opacity-60 shadow-md flex items-center gap-1.5"
            >
              <AlertTriangle className="w-4 h-4" />
              <span>{submitting ? "Recording..." : "Record Bounced Cheque"}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// ============================================================================
// 5. ISSUED CHEQUE CANCELLATION MODAL
// ============================================================================

interface IssuedChequeCancellationModalProps {
  isOpen: boolean;
  onClose: () => void;
  issuedChecks: any[];
  onCancelled: () => void;
}

export const IssuedChequeCancellationModal: React.FC<IssuedChequeCancellationModalProps> = ({
  isOpen,
  onClose,
  issuedChecks,
  onCancelled,
}) => {
  if (!isOpen) return null;

  const eligibleChecks = issuedChecks.filter((c) => ["ISSUED", "PRINTED"].includes(c.status));
  const [selectedCheckId, setSelectedCheckId] = useState(eligibleChecks[0]?.id || "");
  const [cancelledDate, setCancelledDate] = useState(new Date().toISOString().slice(0, 10));
  const [cancelledReason, setCancelledReason] = useState("");
  const [stopPaymentNoticeRef, setStopPaymentNoticeRef] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCheckId) {
      setErrorMsg("Please select a check.");
      return;
    }
    if (!cancelledReason.trim()) {
      setErrorMsg("Cancellation reason is required.");
      return;
    }

    setSubmitting(true);
    setErrorMsg(null);

    const res = await cancelIssuedCheque({
      checkId: selectedCheckId,
      cancelledDate,
      cancelledReason: cancelledReason.trim(),
      stopPaymentNoticeRef: stopPaymentNoticeRef.trim() || undefined,
    });

    setSubmitting(false);

    if (res.success) {
      onCancelled();
      onClose();
    } else {
      setErrorMsg(res.error || "Failed to cancel cheque.");
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-2xl max-w-lg w-full overflow-hidden text-slate-800 dark:text-slate-100">
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50/70 dark:bg-slate-950/30">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
              <Ban className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-black text-slate-900 dark:text-white">
                Issued Cheque Cancellation / Stop Payment
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                የተጻፈ ቼክ መሰረዝ/ክፍያ ማቆም
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 text-xs">
          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 font-bold">
              {errorMsg}
            </div>
          )}

          <div>
            <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
              Select Issued Cheque *
            </label>
            <select
              value={selectedCheckId}
              onChange={(e) => setSelectedCheckId(e.target.value)}
              className="w-full px-3 py-2 border rounded-xl bg-white dark:bg-slate-800 dark:border-slate-700 font-medium"
              required
            >
              {eligibleChecks.map((c) => (
                <option key={c.id} value={c.id}>
                  № {c.checkNumber} • {c.payeeName} • ETB {Number(c.amount).toLocaleString()}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                Cancellation Date *
              </label>
              <input
                type="date"
                value={cancelledDate}
                onChange={(e) => setCancelledDate(e.target.value)}
                className="w-full px-3 py-2 border rounded-xl bg-white dark:bg-slate-800 dark:border-slate-700 font-mono"
                required
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                Stop Payment Bank Notice Ref
              </label>
              <input
                type="text"
                value={stopPaymentNoticeRef}
                onChange={(e) => setStopPaymentNoticeRef(e.target.value)}
                placeholder="e.g. CBE-STP-2026-91"
                className="w-full px-3 py-2 border rounded-xl bg-white dark:bg-slate-800 dark:border-slate-700 font-mono"
              />
            </div>
          </div>

          <div>
            <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
              Cancellation Justification *
            </label>
            <textarea
              rows={3}
              value={cancelledReason}
              onChange={(e) => setCancelledReason(e.target.value)}
              placeholder="State reason: lost check in transit, contractor contract termination, commercial invoice dispute..."
              className="w-full px-3 py-2 border rounded-xl bg-white dark:bg-slate-800 dark:border-slate-700"
              required
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl font-bold text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 rounded-xl font-black uppercase tracking-wider text-white bg-slate-800 hover:bg-slate-900 dark:bg-slate-700 dark:hover:bg-slate-600 active:scale-95 disabled:opacity-60 shadow-md flex items-center gap-1.5"
            >
              <Ban className="w-4 h-4" />
              <span>{submitting ? "Cancelling..." : "Cancel Cheque"}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// ============================================================================
// 6. ISSUE SECURITY CHEQUE MODAL (Guarantee / Collateral Cheque)
// ============================================================================

interface IssueSecurityChequeModalProps {
  isOpen: boolean;
  onClose: () => void;
  bankAccounts: any[];
  onIssued: () => void;
}

export const IssueSecurityChequeModal: React.FC<IssueSecurityChequeModalProps> = ({
  isOpen,
  onClose,
  bankAccounts,
  onIssued,
}) => {
  if (!isOpen) return null;

  const [bankAccountId, setBankAccountId] = useState(bankAccounts[0]?.id || "");
  const [checkNumber, setCheckNumber] = useState("");
  const [payeeName, setPayeeName] = useState("");
  const [amount, setAmount] = useState<number | string>("");
  const [securityPurpose, setSecurityPurpose] = useState("Excavator & Dump Truck Rental Guarantee");
  const [securityBeneficiary, setSecurityBeneficiary] = useState("");
  const [securityExpiryDate, setSecurityExpiryDate] = useState("");
  const [memo, setMemo] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!checkNumber.trim() || !payeeName.trim() || !amount || Number(amount) <= 0) {
      setErrorMsg("Check number, payee, and guarantee amount are required.");
      return;
    }

    setSubmitting(true);
    setErrorMsg(null);

    const res = await issueSecurityCheque({
      bankAccountId,
      checkNumber: checkNumber.trim(),
      payeeName: payeeName.trim(),
      amount: Number(amount),
      securityPurpose: securityPurpose.trim(),
      securityBeneficiary: securityBeneficiary.trim() || undefined,
      securityExpiryDate: securityExpiryDate || undefined,
      memo: memo.trim() || undefined,
    });

    setSubmitting(false);

    if (res.success) {
      onIssued();
      onClose();
    } else {
      setErrorMsg(res.error || "Failed to issue security cheque.");
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-2xl max-w-lg w-full overflow-hidden text-slate-800 dark:text-slate-100">
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-purple-50/70 dark:bg-purple-950/30">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-purple-100 dark:bg-purple-900/50 text-purple-700 dark:text-purple-300">
              <Shield className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-black text-slate-900 dark:text-white">
                Issue Security Cheque (የዋስትና ቼክ)
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Collateral / Contract Performance Guarantee
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 text-xs">
          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 font-bold">
              {errorMsg}
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                Bank Account *
              </label>
              <select
                value={bankAccountId}
                onChange={(e) => setBankAccountId(e.target.value)}
                className="w-full px-3 py-2 border rounded-xl bg-white dark:bg-slate-800 dark:border-slate-700 font-medium"
                required
              >
                {bankAccounts.map((acc) => (
                  <option key={acc.id} value={acc.id}>
                    {acc.bankName} - {acc.accountNumber}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                Check Leaf Serial No *
              </label>
              <input
                type="text"
                value={checkNumber}
                onChange={(e) => setCheckNumber(e.target.value)}
                placeholder="e.g. 00482930"
                className="w-full px-3 py-2 border rounded-xl bg-white dark:bg-slate-800 dark:border-slate-700 font-mono font-bold"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                Payee / Beneficiary *
              </label>
              <input
                type="text"
                value={payeeName}
                onChange={(e) => setPayeeName(e.target.value)}
                placeholder="e.g. Heavy Equipment Rental Corp"
                className="w-full px-3 py-2 border rounded-xl bg-white dark:bg-slate-800 dark:border-slate-700 font-bold uppercase font-mono"
                required
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                Guarantee Amount (ETB) *
              </label>
              <input
                type="number"
                step="0.01"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0.00"
                className="w-full px-3 py-2 border rounded-xl bg-white dark:bg-slate-800 dark:border-slate-700 font-mono font-bold text-purple-600"
                required
              />
            </div>
          </div>

          <div>
            <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
              Security / Guarantee Purpose *
            </label>
            <input
              type="text"
              value={securityPurpose}
              onChange={(e) => setSecurityPurpose(e.target.value)}
              placeholder="e.g. Project site machinery rental deposit guarantee"
              className="w-full px-3 py-2 border rounded-xl bg-white dark:bg-slate-800 dark:border-slate-700"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                Guarantee Expiry Date (Optional)
              </label>
              <input
                type="date"
                value={securityExpiryDate}
                onChange={(e) => setSecurityExpiryDate(e.target.value)}
                className="w-full px-3 py-2 border rounded-xl bg-white dark:bg-slate-800 dark:border-slate-700 font-mono"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                Contract Ref / Remarks
              </label>
              <input
                type="text"
                value={memo}
                onChange={(e) => setMemo(e.target.value)}
                placeholder="e.g. Contract EQ-2026-08"
                className="w-full px-3 py-2 border rounded-xl bg-white dark:bg-slate-800 dark:border-slate-700"
              />
            </div>
          </div>

          <div className="p-3 bg-purple-50/50 dark:bg-purple-950/20 rounded-xl border border-purple-200/60 dark:border-purple-900/40 text-[11px] text-purple-800 dark:text-purple-300 flex items-start gap-2">
            <Shield className="w-4 h-4 shrink-0 text-purple-600 mt-0.5" />
            <span>
              Security cheques are held by the beneficiary as collateral. They are not cleared automatically unless presented, and should be returned/cancelled upon completion of obligations.
            </span>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl font-bold text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 rounded-xl font-black uppercase tracking-wider text-white bg-purple-600 hover:bg-purple-700 active:scale-95 disabled:opacity-60 shadow-md flex items-center gap-1.5"
            >
              <Shield className="w-4 h-4" />
              <span>{submitting ? "Issuing..." : "Issue Security Cheque"}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

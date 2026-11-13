"use client";

import React, { useState } from "react";
import {
  X,
  ShieldAlert,
  ShieldCheck,
  AlertTriangle,
  History,
  FileCheck,
  KeyRound,
  Lock,
  Printer,
  Calendar,
  DollarSign,
  User,
  Building,
  CheckCircle2,
  Clock,
  Ban,
  FileText,
  AlertCircle,
  HelpCircle,
} from "lucide-react";
import {
  submitCheckReprintRequest,
  reviewCheckReprintRequest,
  directAdminAuthorizeReprint,
  createBankCheck,
  getCheckPrintLogs,
} from "@/app/finance/checks/actions";

// ============================================================================
// 1. REQUEST CHECK REPRINT MODAL
// ============================================================================

interface RequestCheckReprintModalProps {
  isOpen: boolean;
  onClose: () => void;
  check: any;
  onSubmitted: () => void;
}

export const RequestCheckReprintModal: React.FC<RequestCheckReprintModalProps> = ({
  isOpen,
  onClose,
  check,
  onSubmitted,
}) => {
  if (!isOpen || !check) return null;

  const [reasonCategory, setReasonCategory] = useState("PRINTER_JAM");
  const [reason, setReason] = useState("");
  const [spoiledCheckLeafNo, setSpoiledCheckLeafNo] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reason.trim() || reason.trim().length < 5) {
      setErrorMsg("Please provide a clear justification (minimum 5 characters) for reprinting.");
      return;
    }

    setSubmitting(true);
    setErrorMsg(null);

    const res = await submitCheckReprintRequest(check.id, {
      reasonCategory,
      reason,
      spoiledCheckLeafNo: spoiledCheckLeafNo.trim() || undefined,
    });

    setSubmitting(false);

    if (res.success) {
      onSubmitted();
      onClose();
    } else {
      setErrorMsg(res.error || "Failed to submit reprint request.");
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-2xl max-w-lg w-full overflow-hidden text-slate-800 dark:text-slate-100">
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-amber-50/70 dark:bg-amber-950/30">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-amber-100 dark:bg-amber-900/50 text-amber-700 dark:text-amber-300">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-black text-slate-900 dark:text-white">
                Request Check Reprint Authorization
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Check #{check.checkNumber} • {check.payeeName}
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

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs">
              {errorMsg}
            </div>
          )}

          <div className="p-3.5 bg-slate-50 dark:bg-slate-800/60 rounded-2xl border border-slate-200 dark:border-slate-700 text-xs space-y-1">
            <div className="flex justify-between">
              <span className="text-slate-500">Bank Account:</span>
              <span className="font-bold">
                {check.bankAccount?.bankName} ({check.bankAccount?.accountNumber})
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Amount:</span>
              <span className="font-mono font-bold text-blue-600 dark:text-blue-400">
                ETB {Number(check.amount).toLocaleString()}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Original Print Status:</span>
              <span className="font-bold text-amber-600">
                Printed {check.printCount} time(s) • Locked
              </span>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              Reprint Reason Category *
            </label>
            <select
              value={reasonCategory}
              onChange={(e) => setReasonCategory(e.target.value)}
              className="w-full px-3 py-2 text-xs border rounded-xl bg-white dark:bg-slate-800 dark:border-slate-700 font-medium"
            >
              <option value="PRINTER_JAM">Printer Paper Jam / Physical Tear</option>
              <option value="INK_SMUDGE">Ink Ribbon Smudge / Illegible Print</option>
              <option value="DAMAGED_LEAF">Damaged / Spoiled Physical Leaf</option>
              <option value="WRONG_ALIGNMENT">Misaligned Check Leaf Margin</option>
              <option value="PAYEE_CORRECTION">Payee or Amount Typo Correction</option>
              <option value="OTHER">Other Operational Justification</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              Spoiled Check Leaf Serial Number (If Ruined/Retained)
            </label>
            <input
              type="text"
              value={spoiledCheckLeafNo}
              onChange={(e) => setSpoiledCheckLeafNo(e.target.value)}
              placeholder="e.g. Ruined Leaf # 00482914"
              className="w-full px-3 py-2 text-xs border rounded-xl bg-white dark:bg-slate-800 dark:border-slate-700 font-mono"
            />
            <p className="text-[10px] text-slate-400 mt-1">
              Physical damaged check leaves must be defaced/voided and retained for bank audit.
            </p>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              Detailed Reason & Explanation *
            </label>
            <textarea
              rows={3}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Explain why this check must be reprinted and confirm disposal/marking of the original leaf..."
              className="w-full px-3 py-2 text-xs border rounded-xl bg-white dark:bg-slate-800 dark:border-slate-700"
              required
            />
          </div>

          <div className="p-3 bg-amber-50/50 dark:bg-amber-950/20 rounded-xl border border-amber-200/60 dark:border-amber-900/40 text-[11px] text-amber-800 dark:text-amber-300 flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 text-amber-600 mt-0.5" />
            <span>
              Authorized reprint checks will feature a bold, indelible{" "}
              <strong>REPRINT WATERMARK</strong> and security token. Duplicate printing without authorization is strictly prohibited.
            </span>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider text-white bg-amber-600 hover:bg-amber-700 active:scale-95 disabled:opacity-60 transition-all shadow-md flex items-center gap-1.5"
            >
              <ShieldAlert className="w-4 h-4" />
              <span>{submitting ? "Submitting..." : "Submit for Approval"}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// ============================================================================
// 2. REVIEW REPRINT REQUEST MODAL (Admin Approval / Denial)
// ============================================================================

interface ReviewReprintRequestModalProps {
  isOpen: boolean;
  onClose: () => void;
  request: any;
  onReviewed: () => void;
}

export const ReviewReprintRequestModal: React.FC<ReviewReprintRequestModalProps> = ({
  isOpen,
  onClose,
  request,
  onReviewed,
}) => {
  if (!isOpen || !request) return null;

  const [decision, setDecision] = useState<"APPROVE" | "REJECT">("APPROVE");
  const [adminNotes, setAdminNotes] = useState("");
  const [expiresInHours, setExpiresInHours] = useState(24);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg(null);

    const res = await reviewCheckReprintRequest(request.id, {
      decision,
      adminNotes,
      expiresInHours: Number(expiresInHours),
    });

    setSubmitting(false);

    if (res.success) {
      onReviewed();
      onClose();
    } else {
      setErrorMsg(res.error || "Failed to process review.");
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-2xl max-w-lg w-full overflow-hidden text-slate-800 dark:text-slate-100">
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-blue-50/70 dark:bg-blue-950/30">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-blue-100 dark:bg-blue-900/50 text-blue-700 dark:text-blue-300">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-black text-slate-900 dark:text-white">
                Admin Review: Check Reprint Request
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Check #{request.check?.checkNumber} • Requested by {request.requestedBy}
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

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs">
              {errorMsg}
            </div>
          )}

          {/* Request Dossier */}
          <div className="p-4 bg-slate-50 dark:bg-slate-800/60 rounded-2xl border border-slate-200 dark:border-slate-700 text-xs space-y-2">
            <div className="flex justify-between items-center pb-2 border-b border-slate-200 dark:border-slate-700">
              <span className="font-bold text-slate-500">Payee:</span>
              <span className="font-bold text-slate-900 dark:text-white uppercase">
                {request.check?.payeeName}
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-slate-500">Amount:</span>
              <span className="font-mono font-bold text-blue-600 dark:text-blue-400">
                ETB {Number(request.check?.amount || 0).toLocaleString()}
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-slate-500">Bank Account:</span>
              <span>
                {request.check?.bankAccount?.bankName} ({request.check?.bankAccount?.accountNumber})
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-slate-500">Reason Category:</span>
              <span className="px-2 py-0.5 rounded bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300 font-bold">
                {request.reasonCategory}
              </span>
            </div>
            {request.spoiledCheckLeafNo && (
              <div className="flex justify-between items-center">
                <span className="text-slate-500">Spoiled Leaf Serial:</span>
                <span className="font-mono font-bold text-rose-600">
                  {request.spoiledCheckLeafNo}
                </span>
              </div>
            )}
            <div className="pt-2 border-t border-slate-200 dark:border-slate-700">
              <span className="text-slate-500 block mb-0.5 font-bold">User Justification:</span>
              <p className="italic text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-900 p-2 rounded-lg border border-slate-200 dark:border-slate-800">
                "{request.reason}"
              </p>
            </div>
          </div>

          {/* Decision Selector */}
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">
              Administrative Decision *
            </label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setDecision("APPROVE")}
                className={`py-2.5 px-3 rounded-2xl border text-xs font-bold flex items-center justify-center gap-2 transition-all ${
                  decision === "APPROVE"
                    ? "border-emerald-600 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 ring-2 ring-emerald-500"
                    : "border-slate-200 dark:border-slate-800 text-slate-600 hover:bg-slate-50"
                }`}
              >
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>Approve & Authorize</span>
              </button>

              <button
                type="button"
                onClick={() => setDecision("REJECT")}
                className={`py-2.5 px-3 rounded-2xl border text-xs font-bold flex items-center justify-center gap-2 transition-all ${
                  decision === "REJECT"
                    ? "border-rose-600 bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 ring-2 ring-rose-500"
                    : "border-slate-200 dark:border-slate-800 text-slate-600 hover:bg-slate-50"
                }`}
              >
                <Ban className="w-4 h-4 text-rose-600" />
                <span>Reject & Keep Locked</span>
              </button>
            </div>
          </div>

          {decision === "APPROVE" && (
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Authorization Token Expiration
              </label>
              <select
                value={expiresInHours}
                onChange={(e) => setExpiresInHours(parseInt(e.target.value))}
                className="w-full px-3 py-2 text-xs border rounded-xl bg-white dark:bg-slate-800 dark:border-slate-700"
              >
                <option value={8}>8 Hours</option>
                <option value={24}>24 Hours (Standard)</option>
                <option value={48}>48 Hours</option>
                <option value={72}>72 Hours</option>
              </select>
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              Administrator Notes / Audit Remarks
            </label>
            <textarea
              rows={2}
              value={adminNotes}
              onChange={(e) => setAdminNotes(e.target.value)}
              placeholder="Optional notes for internal audit trail..."
              className="w-full px-3 py-2 text-xs border rounded-xl bg-white dark:bg-slate-800 dark:border-slate-700"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider text-white transition-all shadow-md flex items-center gap-1.5 ${
                decision === "APPROVE"
                  ? "bg-emerald-600 hover:bg-emerald-700"
                  : "bg-rose-600 hover:bg-rose-700"
              }`}
            >
              <KeyRound className="w-4 h-4" />
              <span>{submitting ? "Processing..." : `Confirm ${decision}`}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// ============================================================================
// 3. CHECK AUDIT TRAIL MODAL (Complete Non-Editable History)
// ============================================================================

interface CheckAuditTrailModalProps {
  isOpen: boolean;
  onClose: () => void;
  check: any;
}

export const CheckAuditTrailModal: React.FC<CheckAuditTrailModalProps> = ({
  isOpen,
  onClose,
  check,
}) => {
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  React.useEffect(() => {
    if (isOpen && check?.id) {
      setLoading(true);
      getCheckPrintLogs(check.id, 50)
        .then((data) => {
          setLogs(data);
          setLoading(false);
        })
        .catch(() => setLoading(false));
    }
  }, [isOpen, check?.id]);

  if (!isOpen || !check) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-2xl max-w-2xl w-full overflow-hidden text-slate-800 dark:text-slate-100">
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50/80 dark:bg-slate-950/40">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-900">
              <History className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-black text-slate-900 dark:text-white">
                Check Security Audit Trail
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Check #{check.checkNumber} • Print Count: {check.printCount} • Status: {check.status}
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

        <div className="p-6 max-h-[70vh] overflow-y-auto space-y-4">
          {/* Check Header Summary */}
          <div className="p-3.5 bg-slate-50 dark:bg-slate-800/60 rounded-2xl border border-slate-200 dark:border-slate-700 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div>
              <span className="text-slate-400 block text-[10px] uppercase font-bold">Payee</span>
              <span className="font-bold truncate block">{check.payeeName}</span>
            </div>
            <div>
              <span className="text-slate-400 block text-[10px] uppercase font-bold">Amount</span>
              <span className="font-mono font-bold text-blue-600">
                ETB {Number(check.amount).toLocaleString()}
              </span>
            </div>
            <div>
              <span className="text-slate-400 block text-[10px] uppercase font-bold">Bank</span>
              <span className="font-medium truncate block">
                {check.bankAccount?.bankName}
              </span>
            </div>
            <div>
              <span className="text-slate-400 block text-[10px] uppercase font-bold">Locked</span>
              <span className={`font-bold ${check.isLockedForReprint ? "text-rose-600" : "text-emerald-600"}`}>
                {check.isLockedForReprint ? "YES (Security Lock)" : "NO (Open)"}
              </span>
            </div>
          </div>

          {/* Timeline of Logs */}
          <div className="space-y-3">
            <h4 className="text-xs font-black uppercase tracking-wider text-slate-500">
              Immutable Action History ({logs.length} Event{logs.length !== 1 ? "s" : ""})
            </h4>

            {loading ? (
              <div className="p-6 text-center text-xs text-slate-400">Loading audit history...</div>
            ) : logs.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-400">
                No print actions recorded yet.
              </div>
            ) : (
              <div className="space-y-2.5">
                {logs.map((log) => {
                  const isBlocked = log.printType === "BLOCKED_ATTEMPT";
                  const isReprint = log.printType === "AUTHORIZED_REPRINT";
                  const isOriginal = log.printType === "ORIGINAL_PRINT";

                  return (
                    <div
                      key={log.id}
                      className={`p-3.5 rounded-2xl border text-xs transition-all ${
                        isBlocked
                          ? "bg-rose-50/50 dark:bg-rose-950/20 border-rose-200 dark:border-rose-900/50"
                          : isReprint
                          ? "bg-amber-50/50 dark:bg-amber-950/20 border-amber-200 dark:border-amber-900/50"
                          : isOriginal
                          ? "bg-emerald-50/50 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-900/50"
                          : "bg-slate-50 dark:bg-slate-800/40 border-slate-200 dark:border-slate-800"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <div className="flex items-center gap-2">
                          <span
                            className={`px-2 py-0.5 rounded-md font-mono text-[10px] font-bold uppercase tracking-wider ${
                              isBlocked
                                ? "bg-rose-600 text-white"
                                : isReprint
                                ? "bg-amber-600 text-white"
                                : isOriginal
                                ? "bg-emerald-600 text-white"
                                : "bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-slate-200"
                            }`}
                          >
                            {log.printType}
                          </span>
                          <span className="font-bold text-slate-700 dark:text-slate-300">
                            Attempt #{log.printCount}
                          </span>
                        </div>
                        <span className="text-[11px] text-slate-500 font-mono">
                          {new Date(log.printedAt).toLocaleString("en-GB")}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-600 dark:text-slate-400 mt-2">
                        <div>
                          <span className="text-slate-400">User: </span>
                          <span className="font-mono font-bold text-slate-800 dark:text-slate-200">
                            {log.printedBy}
                          </span>
                        </div>
                        {log.reprintRequest?.authToken && (
                          <div>
                            <span className="text-slate-400">Auth Token: </span>
                            <span className="font-mono font-bold text-blue-600">
                              {log.reprintRequest.authToken}
                            </span>
                          </div>
                        )}
                      </div>

                      {log.watermarkText && (
                        <div className="mt-1.5 p-1.5 bg-white/70 dark:bg-slate-900/70 rounded-lg text-[10px] font-mono text-slate-700 dark:text-slate-300 border border-slate-200/50 dark:border-slate-800">
                          Watermark: {log.watermarkText}
                        </div>
                      )}

                      {log.notes && (
                        <p className="mt-1.5 text-[11px] text-slate-700 dark:text-slate-300">
                          {log.notes}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        <div className="px-6 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-1.5 rounded-xl text-xs font-bold bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 4. ISSUE BANK CHECK MODAL
// ============================================================================

interface IssueBankCheckModalProps {
  isOpen: boolean;
  onClose: () => void;
  bankAccounts: any[];
  templates: any[];
  paymentVouchers?: any[];
  onIssued: () => void;
}

export const IssueBankCheckModal: React.FC<IssueBankCheckModalProps> = ({
  isOpen,
  onClose,
  bankAccounts,
  templates,
  paymentVouchers = [],
  onIssued,
}) => {
  if (!isOpen) return null;

  const [bankAccountId, setBankAccountId] = useState(bankAccounts[0]?.id || "");
  const [templateId, setTemplateId] = useState("");
  const [checkNumber, setCheckNumber] = useState("");
  const [payeeName, setPayeeName] = useState("");
  const [amount, setAmount] = useState<number | string>("");
  const [checkDate, setCheckDate] = useState(new Date().toISOString().slice(0, 10));
  const [memo, setMemo] = useState("");
  const [paymentVoucherId, setPaymentVoucherId] = useState("");
  const [isAccountPayee, setIsAccountPayee] = useState(true);
  const [isBearerStruck, setIsBearerStruck] = useState(true);

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Auto-fill from Payment Voucher if selected
  const handleSelectVoucher = (vId: string) => {
    setPaymentVoucherId(vId);
    if (!vId) return;

    const v = paymentVouchers.find((pv) => pv.id === vId);
    if (v) {
      if (v.payeeName) setPayeeName(v.payeeName);
      if (v.netPayable) setAmount(Number(v.netPayable));
      else if (v.amount) setAmount(Number(v.amount));
      if (v.voucherNo) setMemo(`Payment for Voucher ${v.voucherNo}`);
      if (v.checkOrReferenceNo) setCheckNumber(v.checkOrReferenceNo);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!checkNumber.trim()) {
      setErrorMsg("Check leaf serial number is required.");
      return;
    }
    if (!payeeName.trim()) {
      setErrorMsg("Payee name is required.");
      return;
    }
    if (!amount || Number(amount) <= 0) {
      setErrorMsg("Please enter a valid check amount.");
      return;
    }

    setSubmitting(true);
    setErrorMsg(null);

    const res = await createBankCheck({
      bankAccountId,
      templateId: templateId || undefined,
      checkNumber: checkNumber.trim(),
      payeeName: payeeName.trim(),
      amount: Number(amount),
      checkDate,
      memo: memo.trim() || undefined,
      paymentVoucherId: paymentVoucherId || undefined,
      isAccountPayee,
      isBearerStruck,
    });

    setSubmitting(false);

    if (res.success) {
      onIssued();
      onClose();
    } else {
      setErrorMsg(res.error || "Failed to issue check.");
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-2xl max-w-lg w-full overflow-hidden text-slate-800 dark:text-slate-100">
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50/80 dark:bg-slate-950/40">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 border border-blue-200 dark:border-blue-900">
              <Printer className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-black text-slate-900 dark:text-white">
                Issue Bank Check Leaf
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Register physical check leaf in the ERP check register.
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

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs">
              {errorMsg}
            </div>
          )}

          {/* Optional Payment Voucher Link */}
          {paymentVouchers.length > 0 && (
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Link to Payment Voucher (Optional)
              </label>
              <select
                value={paymentVoucherId}
                onChange={(e) => handleSelectVoucher(e.target.value)}
                className="w-full px-3 py-2 text-xs border rounded-xl bg-white dark:bg-slate-800 dark:border-slate-700"
              >
                <option value="">-- Manual Check Entry --</option>
                {paymentVouchers.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.voucherNo} • {v.payeeName} • ETB {Number(v.netPayable || v.amount || 0).toLocaleString()}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Bank Account *
              </label>
              <select
                value={bankAccountId}
                onChange={(e) => setBankAccountId(e.target.value)}
                className="w-full px-3 py-2 text-xs border rounded-xl bg-white dark:bg-slate-800 dark:border-slate-700"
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
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Print Template (Layout)
              </label>
              <select
                value={templateId}
                onChange={(e) => setTemplateId(e.target.value)}
                className="w-full px-3 py-2 text-xs border rounded-xl bg-white dark:bg-slate-800 dark:border-slate-700"
              >
                <option value="">-- Bank Default Layout --</option>
                {templates.map((tpl) => (
                  <option key={tpl.id} value={tpl.id}>
                    {tpl.name} ({tpl.checkWidthMm}×{tpl.checkHeightMm}mm)
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Check Leaf Serial No *
              </label>
              <input
                type="text"
                value={checkNumber}
                onChange={(e) => setCheckNumber(e.target.value)}
                placeholder="e.g. 00482914"
                className="w-full px-3 py-2 text-xs border rounded-xl bg-white dark:bg-slate-800 dark:border-slate-700 font-mono font-bold"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Check Date *
              </label>
              <input
                type="date"
                value={checkDate}
                onChange={(e) => setCheckDate(e.target.value)}
                className="w-full px-3 py-2 text-xs border rounded-xl bg-white dark:bg-slate-800 dark:border-slate-700 font-mono"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              Payee Name *
            </label>
            <input
              type="text"
              value={payeeName}
              onChange={(e) => setPayeeName(e.target.value)}
              placeholder="e.g. DAN TECH ENGINEERING PLC"
              className="w-full px-3 py-2 text-xs border rounded-xl bg-white dark:bg-slate-800 dark:border-slate-700 font-bold uppercase font-mono"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Check Amount (ETB) *
              </label>
              <input
                type="number"
                step="0.01"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0.00"
                className="w-full px-3 py-2 text-xs border rounded-xl bg-white dark:bg-slate-800 dark:border-slate-700 font-mono font-bold text-blue-600"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Memo / Reference
              </label>
              <input
                type="text"
                value={memo}
                onChange={(e) => setMemo(e.target.value)}
                placeholder="e.g. Site fuel purchase"
                className="w-full px-3 py-2 text-xs border rounded-xl bg-white dark:bg-slate-800 dark:border-slate-700"
              />
            </div>
          </div>

          {/* Security Features Toggles */}
          <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-200 dark:border-slate-700 space-y-1.5 text-xs">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={isAccountPayee}
                onChange={(e) => setIsAccountPayee(e.target.checked)}
                className="rounded text-blue-600 focus:ring-blue-500"
              />
              <span className="font-bold">Cross check with "A/C PAYEE ONLY"</span>
            </label>

            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={isBearerStruck}
                onChange={(e) => setIsBearerStruck(e.target.checked)}
                className="rounded text-blue-600 focus:ring-blue-500"
              />
              <span className="font-bold">Strike out "or Bearer" phrase</span>
            </label>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider text-white bg-blue-600 hover:bg-blue-700 active:scale-95 disabled:opacity-60 transition-all shadow-md flex items-center gap-1.5"
            >
              <FileCheck className="w-4 h-4" />
              <span>{submitting ? "Registering..." : "Issue Check"}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

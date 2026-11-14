"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Printer,
  ShieldCheck,
  ShieldAlert,
  ArrowLeft,
  Lock,
  RotateCcw,
  Sliders,
  CheckCircle2,
  AlertTriangle,
  Grid,
} from "lucide-react";
import { CheckPrintLeaf } from "@/components/common/CheckPrintLeaf";
import { executeCheckPrint } from "@/app/finance/checks/actions";
import { RequestCheckReprintModal } from "@/components/common/CheckSecurityModals";

interface PrintCheckClientViewProps {
  check: any;
  templates: any[];
  defaultTemplate: any;
  isReprint: boolean;
  authToken?: string | null;
  watermarkText?: string | null;
}

export const PrintCheckClientView: React.FC<PrintCheckClientViewProps> = ({
  check,
  templates,
  defaultTemplate,
  isReprint,
  authToken,
  watermarkText,
}) => {
  const [selectedTemplateId, setSelectedTemplateId] = useState(defaultTemplate?.id || "");
  const [showGrid, setShowGrid] = useState(false);
  const [hasPrinted, setHasPrinted] = useState(false);
  const [printing, setPrinting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isReprintModalOpen, setIsReprintModalOpen] = useState(false);

  // Active template
  const activeTemplate =
    templates.find((t) => t.id === selectedTemplateId) || defaultTemplate || templates[0];

  const handlePrint = async () => {
    setPrinting(true);
    setErrorMsg(null);

    try {
      // 1. Execute on server: atomically increments count, locks check, consumes token, logs audit
      const res = await executeCheckPrint(check.id, {
        templateId: selectedTemplateId,
        authToken: authToken || undefined,
      });

      if (!res.success) {
        setErrorMsg(res.error || "Server blocked check print execution.");
        setPrinting(false);
        return;
      }

      setHasPrinted(true);
      setPrinting(false);

      // 2. Trigger browser native print dialog
      setTimeout(() => {
        window.print();
      }, 300);
    } catch (e: any) {
      setErrorMsg(e.message || "An unexpected error occurred during print execution.");
      setPrinting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 dark:bg-slate-950 p-4 sm:p-6 lg:p-8 print:min-h-0 print:h-auto print:bg-transparent print:p-0 print:m-0 print-isolate-target">
      {/* Top Navigation & Controls (Hidden when physical printing) */}
      <div className="no-print max-w-5xl mx-auto space-y-4 mb-6">
        <div className="flex items-center justify-between">
          <Link
            href="/finance/checks"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Check Register</span>
          </Link>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowGrid(!showGrid)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all flex items-center gap-1.5 ${
                showGrid
                  ? "bg-blue-50 text-blue-700 border-blue-300 dark:bg-blue-950 dark:text-blue-300"
                  : "bg-white text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300"
              }`}
            >
              <Grid className="w-4 h-4" />
              <span>{showGrid ? "Hide Grid" : "Show Alignment Grid"}</span>
            </button>

            <button
              onClick={handlePrint}
              disabled={printing || hasPrinted}
              className={`px-5 py-2 rounded-xl text-xs font-black uppercase tracking-wider text-white shadow-lg flex items-center gap-2 transition-all ${
                hasPrinted
                  ? "bg-slate-400 cursor-not-allowed"
                  : isReprint
                  ? "bg-purple-600 hover:bg-purple-700 active:scale-95"
                  : "bg-blue-600 hover:bg-blue-700 active:scale-95"
              }`}
            >
              <Printer className="w-4 h-4" />
              <span>
                {printing
                  ? "Authorizing & Printing..."
                  : hasPrinted
                  ? "Printed & Locked"
                  : isReprint
                  ? "Print Authorized Reprint"
                  : "Print Check to Printer"}
              </span>
            </button>
          </div>
        </div>

        {/* Security Notification Banner */}
        <div
          className={`p-4 rounded-2xl border flex items-start gap-3 shadow-sm ${
            isReprint
              ? "bg-purple-50 dark:bg-purple-950/40 border-purple-200 dark:border-purple-800 text-purple-900 dark:text-purple-200"
              : "bg-blue-50 dark:bg-blue-950/40 border-blue-200 dark:border-blue-800 text-blue-900 dark:text-blue-200"
          }`}
        >
          {isReprint ? (
            <ShieldAlert className="w-5 h-5 text-purple-600 shrink-0 mt-0.5" />
          ) : (
            <ShieldCheck className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
          )}

          <div className="flex-1 text-xs space-y-1">
            <div className="flex items-center gap-2">
              <span className="font-black uppercase tracking-wider">
                {isReprint
                  ? "AUTHORIZED REPRINT SESSION (የተፈቀደ ድጋሚ ህትመት)"
                  : "ORIGINAL CHECK PRINTING (ዋና የቼክ ህትመት)"}
              </span>
              {isReprint && (
                <span className="bg-purple-200 dark:bg-purple-900 text-purple-800 dark:text-purple-200 px-2 py-0.5 rounded font-mono font-bold text-[10px]">
                  Token: {authToken}
                </span>
              )}
            </div>
            <p className="opacity-90 leading-relaxed">
              {isReprint
                ? "This print session is authorized under a single-use token. An indelible REPRINT watermark is embedded to distinguish it from the original check leaf. Once printed, this token is permanently consumed."
                : "Upon printing, the system will automatically mark this check as PRINTED on the server and lock it against duplicate printing. Any future print will require administrator reprint authorization."}
            </p>
          </div>
        </div>

        {errorMsg && (
          <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-xs font-bold flex items-center justify-between">
            <span>{errorMsg}</span>
            <button onClick={() => setErrorMsg(null)} className="text-rose-500 font-bold ml-2">
              Dismiss
            </button>
          </div>
        )}

        {hasPrinted && (
          <div className="p-4 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-2xl text-emerald-800 dark:text-emerald-200 text-xs flex items-center justify-between shadow-xs">
            <div className="flex items-center gap-2 font-bold">
              <CheckCircle2 className="w-5 h-5 text-emerald-600" />
              <span>
                Check № {check.checkNumber} printed successfully and locked on the server.
              </span>
            </div>
            <Link
              href="/finance/checks"
              className="px-3 py-1.5 rounded-xl bg-emerald-600 text-white font-bold hover:bg-emerald-700 text-xs shadow-xs"
            >
              Return to Check Register
            </Link>
          </div>
        )}

        {/* Template Selector Card */}
        <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-3">
            <span className="font-bold text-slate-700 dark:text-slate-300">
              Active Check Template:
            </span>
            <select
              value={selectedTemplateId}
              onChange={(e) => setSelectedTemplateId(e.target.value)}
              className="px-3 py-1.5 font-bold border rounded-xl bg-slate-50 dark:bg-slate-800 dark:border-slate-700 text-slate-900 dark:text-white"
            >
              {templates.map((tpl) => (
                <option key={tpl.id} value={tpl.id}>
                  {tpl.name} ({tpl.checkWidthMm}mm × {tpl.checkHeightMm}mm) {tpl.isDefault ? "• [Default]" : ""}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-4 text-slate-500 font-mono text-[11px]">
            <span>
              Bank: <strong>{check.bankAccount?.bankName}</strong>
            </span>
            <span>
              Size:{" "}
              <strong>
                {activeTemplate.checkWidthMm}mm × {activeTemplate.checkHeightMm}mm
              </strong>
            </span>
          </div>
        </div>
      </div>

      {/* Main Check Leaf Render Area */}
      <div className="flex items-center justify-center py-6 sm:py-10 overflow-x-auto print:p-0 print:m-0 print:overflow-visible">
        <CheckPrintLeaf
          check={{
            id: check.id,
            checkNumber: check.checkNumber,
            payeeName: check.payeeName,
            amount: Number(check.amount),
            checkDate: check.checkDate,
            memo: check.memo,
            voucherRef: check.paymentVoucher?.voucherNo,
            bankName: check.bankAccount?.bankName,
            branchName: check.bankAccount?.branchName || "BOLE Branch",
            accountNumber: check.bankAccount?.accountNumber,
            signatories: check.bankAccount?.signatories,
            isAccountPayee: check.isAccountPayee,
            isBearerStruck: check.isBearerStruck,
          }}
          template={activeTemplate}
          isReprint={isReprint}
          reprintAuthToken={authToken}
          printCount={(check.printCount || 0) + 1}
          showCalibrationGrid={showGrid}
          showCheckBorder={true}
        />
      </div>

      {/* Footer Instructions (Screen Only) */}
      <div className="no-print max-w-2xl mx-auto text-center text-xs text-slate-400 mt-6 space-y-1">
        <p>
          💡 <strong>Printing Advice:</strong> Place physical check leaves in the manual feed tray with the right edge fed first. Set margins to "None" and Scale to "100% (Actual Size)" in the browser print dialog.
        </p>
      </div>

      {/* Request Reprint Modal (if needed) */}
      <RequestCheckReprintModal
        isOpen={isReprintModalOpen}
        onClose={() => setIsReprintModalOpen(false)}
        check={check}
        onSubmitted={() => {
          window.location.href = "/finance/checks";
        }}
      />
    </div>
  );
};

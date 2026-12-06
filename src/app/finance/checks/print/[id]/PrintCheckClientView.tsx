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
  Minus,
  X,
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
  const [branchName, setBranchName] = useState(check.bankAccount?.branchName || "");
  const [printBranchName, setPrintBranchName] = useState(false);
  const [cleanLeafMode, setCleanLeafMode] = useState(true);
  const [includeAcPayee, setIncludeAcPayee] = useState(false);
  const [offsetXMm, setOffsetXMm] = useState(0);
  const [offsetYMm, setOffsetYMm] = useState(0);
  const [showGrid, setShowGrid] = useState(false);
  const [hasPrinted, setHasPrinted] = useState(false);
  const [printing, setPrinting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [isReprintModalOpen, setIsReprintModalOpen] = useState(false);
  const [isValidationPromptOpen, setIsValidationPromptOpen] = useState(false);
  const [isCommittingPrint, setIsCommittingPrint] = useState(false);

  // Active template
  const activeTemplate =
    templates.find((t) => t.id === selectedTemplateId) || defaultTemplate || templates[0];

  const handlePrint = async () => {
    setErrorMsg(null);
    setSuccessMsg(null);

    // 1. Trigger browser native print dialog
    window.print();

    // 2. Open the Axolon validation modal after sending to printer
    setTimeout(() => {
      setIsValidationPromptOpen(true);
    }, 400);
  };

  const handleConfirmPrintSuccess = async () => {
    setIsCommittingPrint(true);
    try {
      const res = await executeCheckPrint(check.id, {
        templateId: selectedTemplateId,
        authToken: authToken || undefined,
      });

      setIsCommittingPrint(false);
      setIsValidationPromptOpen(false);

      if (!res.success) {
        setErrorMsg(res.error || "Server blocked check print execution.");
        return;
      }

      setHasPrinted(true);
      setSuccessMsg(`Cheque № ${check.checkNumber} printed successfully and marked as PRINTED.`);
    } catch (e: any) {
      setIsCommittingPrint(false);
      setIsValidationPromptOpen(false);
      setErrorMsg(e.message || "An unexpected error occurred during print execution.");
    }
  };

  const handleCancelPrintMarking = () => {
    setIsValidationPromptOpen(false);
    setSuccessMsg(
      "Cheque was NOT marked as printed. Status remains ISSUED. You may adjust paper alignment or printer settings and print again."
    );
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

        {/* Branch Name, Clean Pre-Printed Mode & Millimeter Calibration Card */}
        <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-3 text-xs">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-4">
              <label className="inline-flex items-center gap-2 cursor-pointer font-bold text-slate-800 dark:text-slate-100">
                <input
                  type="checkbox"
                  checked={cleanLeafMode}
                  onChange={(e) => setCleanLeafMode(e.target.checked)}
                  className="rounded text-blue-600 w-4 h-4 border-slate-300"
                />
                <span>Pre-Printed Bank Leaf Mode (Date, Payee, Words &amp; Amount Only)</span>
              </label>

              <label className="inline-flex items-center gap-2 cursor-pointer font-semibold text-slate-700 dark:text-slate-300">
                <input
                  type="checkbox"
                  checked={includeAcPayee}
                  onChange={(e) => setIncludeAcPayee(e.target.checked)}
                  className="rounded text-blue-600 w-4 h-4 border-slate-300"
                />
                <span>Include A/C Payee Crossing</span>
              </label>

              <label className="inline-flex items-center gap-2 cursor-pointer font-semibold text-slate-700 dark:text-slate-300">
                <input
                  type="checkbox"
                  checked={printBranchName}
                  onChange={(e) => setPrintBranchName(e.target.checked)}
                  className="rounded text-blue-600 w-4 h-4 border-slate-300"
                />
                <span>Print Branch Name</span>
              </label>
            </div>

            {printBranchName && (
              <div className="flex items-center gap-2 max-w-xs w-full">
                <span className="font-bold text-slate-600 dark:text-slate-400 shrink-0">
                  Branch:
                </span>
                <input
                  type="text"
                  value={branchName}
                  onChange={(e) => setBranchName(e.target.value)}
                  placeholder="e.g. Meri Branch, Bole"
                  className="flex-1 px-2.5 py-1 font-medium border rounded-lg bg-slate-50 dark:bg-slate-800 dark:border-slate-700 text-slate-900 dark:text-white"
                />
              </div>
            )}
          </div>

          <div className="pt-2.5 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 text-[11px] text-slate-600 dark:text-slate-400">
            <div className="flex flex-wrap items-center gap-4">
              <span className="font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                <Sliders className="w-3.5 h-3.5 text-blue-600" />
                Printer Tray Fine-Tune (mm):
              </span>
              <label className="inline-flex items-center gap-1.5 font-mono">
                <span>X Offset:</span>
                <input
                  type="number"
                  step="0.5"
                  min="-15"
                  max="15"
                  value={offsetXMm}
                  onChange={(e) => setOffsetXMm(Number(e.target.value) || 0)}
                  className="w-16 px-2 py-0.5 border rounded-md bg-slate-50 dark:bg-slate-800 dark:border-slate-700 text-slate-900 dark:text-white text-center"
                />
                <span>mm</span>
              </label>
              <label className="inline-flex items-center gap-1.5 font-mono">
                <span>Y Offset:</span>
                <input
                  type="number"
                  step="0.5"
                  min="-15"
                  max="15"
                  value={offsetYMm}
                  onChange={(e) => setOffsetYMm(Number(e.target.value) || 0)}
                  className="w-16 px-2 py-0.5 border rounded-md bg-slate-50 dark:bg-slate-800 dark:border-slate-700 text-slate-900 dark:text-white text-center"
                />
                <span>mm</span>
              </label>
              {(offsetXMm !== 0 || offsetYMm !== 0) && (
                <button
                  type="button"
                  onClick={() => {
                    setOffsetXMm(0);
                    setOffsetYMm(0);
                  }}
                  className="text-blue-600 hover:underline font-semibold cursor-pointer"
                >
                  Reset (0, 0)
                </button>
              )}
            </div>
            <span className="text-slate-400">
              Dashed margin guides show printable bounds on screen only &mdash; they never print on paper.
            </span>
          </div>
        </div>
      </div>

      {/* Main Check Leaf Render Area (Neutral Report-Designer Canvas Matching Pre-Printed Leaf Preview) */}
      <div className="max-w-5xl mx-auto rounded-2xl bg-[#cccccc] dark:bg-slate-900 border border-slate-300 dark:border-slate-800 shadow-inner flex items-center justify-center py-8 sm:py-12 px-4 overflow-x-auto print:max-w-none print:rounded-none print:border-none print:bg-transparent print:shadow-none print:p-0 print:m-0 print:overflow-visible">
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
            branchName: branchName,
            printBranchName: printBranchName && !!branchName.trim(),
            accountNumber: check.bankAccount?.accountNumber,
            signatories: check.bankAccount?.signatories,
            isAccountPayee: cleanLeafMode ? includeAcPayee : check.isAccountPayee,
            isNonNegotiable: cleanLeafMode ? false : check.isNonNegotiable,
            isBearerStruck: cleanLeafMode ? false : check.isBearerStruck,
          }}
          template={activeTemplate}
          isReprint={isReprint}
          reprintAuthToken={authToken}
          printCount={(check.printCount || 0) + 1}
          showCalibrationGrid={showGrid}
          showCheckBorder={true}
          showMarginGuides={true}
          cleanLeafMode={cleanLeafMode}
          offsetXMm={offsetXMm}
          offsetYMm={offsetYMm}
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

      {/* ========================================================================= */}
      {/* AXOLON POST-PRINT VALIDATION MODAL (Matches user screenshot Image 2 100%) */}
      {/* ========================================================================= */}
      {isValidationPromptOpen && (
        <div className="fixed inset-0 z-70 bg-black/40 backdrop-blur-2xs flex items-center justify-center p-3 print:hidden">
          <div className="w-full max-w-[390px] bg-[#f0f0f0] dark:bg-slate-900 border border-[#718096] dark:border-slate-700 rounded-[5px] shadow-2xl flex flex-col text-[12px] text-slate-800 dark:text-slate-200 overflow-hidden animate-in fade-in zoom-in-95 duration-100">
            {/* WINDOW TITLE BAR */}
            <div className="bg-gradient-to-r from-slate-200 via-slate-100 to-slate-200 dark:from-slate-800 dark:via-slate-850 dark:to-slate-800 px-3 py-1.5 border-b border-[#c0c0c0] dark:border-slate-700 flex items-center justify-between">
              <span className="font-bold text-[12px] text-slate-800 dark:text-slate-100 tracking-wide">
                Axolon
              </span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  className="w-5 h-4 bg-slate-200 hover:bg-slate-300 dark:bg-slate-700 text-slate-600 dark:text-slate-300 flex items-center justify-center rounded-[2px] border border-slate-300 dark:border-slate-600 text-[10px]"
                >
                  <Minus className="w-2.5 h-2.5" />
                </button>
                <button
                  type="button"
                  onClick={handleCancelPrintMarking}
                  className="w-5 h-4 bg-slate-200 hover:bg-rose-500 hover:text-white dark:bg-slate-700 text-slate-600 dark:text-slate-300 flex items-center justify-center rounded-[2px] border border-slate-300 dark:border-slate-600 text-[10px] transition-colors"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            </div>

            {/* MESSAGE BODY */}
            <div className="p-5 flex items-center gap-4 bg-white dark:bg-slate-850">
              <div className="w-9 h-9 rounded-full bg-gradient-to-b from-[#2b72d5] to-[#1c54a8] flex items-center justify-center text-white shrink-0 shadow-sm border border-[#1b4f9e]">
                <span className="font-serif font-black text-xl leading-none">?</span>
              </div>
              <p className="text-[12.5px] font-medium text-slate-800 dark:text-slate-200 leading-snug">
                Is your cheque printed successfully and mark it as printed?
              </p>
            </div>

            {/* BUTTONS BAR */}
            <div className="p-3 bg-[#f0f0f0] dark:bg-slate-900 border-t border-[#d8d8d8] dark:border-slate-800 flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={handleConfirmPrintSuccess}
                disabled={isCommittingPrint}
                className="min-w-[76px] px-4 py-1 text-[12px] font-medium border border-[#0055ea] dark:border-blue-500 bg-gradient-to-b from-white to-[#e5e5e5] dark:from-slate-700 dark:to-slate-800 hover:from-blue-50 hover:to-blue-100 active:from-[#d0d0d0] text-slate-900 dark:text-white rounded-[2px] shadow-2xs cursor-pointer focus:outline-hidden ring-1 ring-[#0055ea]/60"
                style={{ outline: "1px dotted #333", outlineOffset: "-3px" }}
              >
                {isCommittingPrint ? "Saving..." : "Yes"}
              </button>
              <button
                type="button"
                onClick={handleCancelPrintMarking}
                disabled={isCommittingPrint}
                className="min-w-[76px] px-4 py-1 text-[12px] font-medium border border-[#7f9db9] dark:border-slate-600 bg-gradient-to-b from-white to-[#e5e5e5] dark:from-slate-700 dark:to-slate-800 hover:from-slate-50 hover:to-slate-200 active:from-[#d0d0d0] text-slate-900 dark:text-white rounded-[2px] shadow-2xs cursor-pointer"
              >
                No
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

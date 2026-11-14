"use client";

import React, { useState, useEffect, useMemo, useRef } from "react";
import {
  Printer,
  Search,
  CheckCircle2,
  AlertTriangle,
  Lock,
  Eye,
  X,
  Minus,
  Square,
  ShieldAlert,
  Sliders,
  ExternalLink,
} from "lucide-react";
import { CheckPrintLeaf } from "@/components/common/CheckPrintLeaf";
import { executeCheckPrint, verifyCheckPrintEligibility } from "@/app/finance/checks/actions";
import { RequestCheckReprintModal } from "@/components/common/CheckSecurityModals";

export interface DesktopPrintChequeModalProps {
  isOpen: boolean;
  onClose: () => void;
  availableChecks: any[];
  templates: any[];
  defaultTemplateId?: string;
  initialSelectedCheckId?: string;
  onPrinted?: () => void;
}

export const DesktopPrintChequeModal: React.FC<DesktopPrintChequeModalProps> = ({
  isOpen,
  onClose,
  availableChecks,
  templates,
  defaultTemplateId,
  initialSelectedCheckId,
  onPrinted,
}) => {
  if (!isOpen) return null;

  // Selected check state
  const [selectedCheckId, setSelectedCheckId] = useState<string>(
    initialSelectedCheckId || availableChecks[0]?.id || ""
  );

  // Form fields
  const [chqNumber, setChqNumber] = useState("");
  const [chequebookName, setChequebookName] = useState("");
  const [payeeName, setPayeeName] = useState("");
  const [printName, setPrintName] = useState("");
  const [checkDate, setCheckDate] = useState(new Date().toISOString().slice(0, 10));
  const [amount, setAmount] = useState<number | string>(0);
  const [selectedTemplateId, setSelectedTemplateId] = useState(defaultTemplateId || templates[0]?.id || "");
  const [isAcPayeeOnly, setIsAcPayeeOnly] = useState(true);
  const [isNonNegotiable, setIsNonNegotiable] = useState(true);
  const [isBearerCrossed, setIsBearerCrossed] = useState(true);

  // Lookup modal state
  const [isLookupOpen, setIsLookupOpen] = useState(false);
  const [lookupSearch, setLookupSearch] = useState("");
  const [lookupHighlightedId, setLookupHighlightedId] = useState<string>("");
  const [showAllCheques, setShowAllCheques] = useState(false);

  // Preview & execution states
  const [showPreview, setShowPreview] = useState(false);
  const [isPrinting, setIsPrinting] = useState(false);
  const [securityBlockReason, setSecurityBlockReason] = useState<string | null>(null);
  const [isReprintModalOpen, setIsReprintModalOpen] = useState(false);
  const [successNotice, setSuccessNotice] = useState<string | null>(null);

  const lookupInputRef = useRef<HTMLInputElement>(null);

  // Find currently selected check object
  const currentCheck = useMemo(() => {
    return availableChecks.find((c) => c.id === selectedCheckId) || availableChecks[0] || null;
  }, [availableChecks, selectedCheckId]);

  // Sync form when selected check changes
  useEffect(() => {
    if (currentCheck) {
      setChqNumber(currentCheck.checkNumber || "");
      setChequebookName(
        currentCheck.chequeBook?.bookNumber ||
          (currentCheck.bankAccount ? `${currentCheck.bankAccount.bankName} (${currentCheck.bankAccount.branchName || "Main"})` : "CBE Meri Branch 1000")
      );
      setPayeeName(currentCheck.payeeName || "");
      setPrintName(currentCheck.payeeName || "");
      const d = currentCheck.checkDate ? new Date(currentCheck.checkDate).toISOString().slice(0, 10) : new Date().toISOString().slice(0, 10);
      setCheckDate(d);
      setAmount(Number(currentCheck.amount || 0));
      if (currentCheck.templateId) {
        setSelectedTemplateId(currentCheck.templateId);
      }
      setIsAcPayeeOnly(currentCheck.isAccountPayee ?? true);
      setIsBearerCrossed(currentCheck.isBearerStruck ?? true);
    }
  }, [currentCheck]);

  // Focus lookup search input when lookup opens
  useEffect(() => {
    if (isLookupOpen) {
      setTimeout(() => lookupInputRef.current?.focus(), 50);
      if (currentCheck) {
        setLookupHighlightedId(currentCheck.id);
      }
    }
  }, [isLookupOpen, currentCheck]);

  // Filtered cheques in the lookup dialog
  const filteredLookupChecks = useMemo(() => {
    return availableChecks.filter((c) => {
      // Show all or only unprinted/available
      if (!showAllCheques && c.status === "PRINTED" && c.printCount > 0 && !c.isLockedForReprint) {
        // can still show if search specifically asks
        if (!lookupSearch) return true; // keep visible for easy selection
      }

      if (!lookupSearch) return true;
      const q = lookupSearch.toLowerCase();
      const num = (c.checkNumber || "").toLowerCase();
      const payee = (c.payeeName || "").toLowerCase();
      const book = (c.chequeBook?.bookNumber || c.bankAccount?.bankName || "").toLowerCase();
      const amt = String(c.amount || "");
      return num.includes(q) || payee.includes(q) || book.includes(q) || amt.includes(q);
    });
  }, [availableChecks, lookupSearch, showAllCheques]);

  // Active template configuration
  const activeTemplate = useMemo(() => {
    return (
      templates.find((t) => t.id === selectedTemplateId) ||
      templates.find((t) => t.isDefault) ||
      templates[0] || {
        checkWidthMm: 205,
        checkHeightMm: 85,
        fieldPositions: {},
      }
    );
  }, [templates, selectedTemplateId]);

  // Select check from lookup
  const handleConfirmSelect = (checkId: string) => {
    setSelectedCheckId(checkId);
    setIsLookupOpen(false);
    setShowPreview(false);
    setSecurityBlockReason(null);
  };

  // Handle Print Action
  const handlePrintClick = async () => {
    if (!currentCheck) {
      alert("Please select a valid cheque first.");
      return;
    }

    setIsPrinting(true);
    setSecurityBlockReason(null);
    setSuccessNotice(null);

    // 1. Verify eligibility on server
    const checkVerify = await verifyCheckPrintEligibility(currentCheck.id);
    if (!checkVerify.eligible) {
      setIsPrinting(false);
      setSecurityBlockReason(checkVerify.reason || "This check cannot be printed due to security lock.");
      return;
    }

    // 2. Execute print on server
    const res = await executeCheckPrint(currentCheck.id, {
      templateId: selectedTemplateId,
    });

    setIsPrinting(false);

    if (res.success) {
      setSuccessNotice(`Cheque № ${currentCheck.checkNumber} printed and locked successfully.`);
      // Launch native print for the leaf
      setTimeout(() => {
        window.print();
        if (onPrinted) onPrinted();
      }, 300);
    } else {
      setSecurityBlockReason(res.error || "Server blocked check print execution.");
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-3 font-sans select-none overflow-y-auto printable-modal print-isolate-target print:p-0 print:m-0 print:bg-transparent print:static">
      {/* ========================================================================= */}
      {/* MAIN DIALOG: PRINT CHEQUE (Classic Axolon/ERP Window) */}
      {/* ========================================================================= */}
      <div
        className="w-full max-w-[620px] bg-[#f0f0f0] dark:bg-slate-900 border border-[#718096] dark:border-slate-700 rounded-[5px] shadow-2xl flex flex-col text-[12px] text-slate-800 dark:text-slate-200 overflow-hidden print:hidden"
        style={{ minHeight: "340px" }}
      >
        {/* WINDOW TITLE BAR */}
        <div className="bg-gradient-to-r from-slate-200 via-slate-100 to-slate-200 dark:from-slate-800 dark:via-slate-850 dark:to-slate-800 px-3 py-1.5 border-b border-[#c0c0c0] dark:border-slate-700 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Printer className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
            <span className="font-bold text-[12px] text-slate-800 dark:text-slate-100 tracking-wide">
              Print Cheque
            </span>
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              className="w-5 h-4 bg-slate-200 hover:bg-slate-300 dark:bg-slate-700 text-slate-600 dark:text-slate-300 flex items-center justify-center rounded-[2px] border border-slate-300 dark:border-slate-600 text-[10px]"
              title="Minimize"
            >
              <Minus className="w-2.5 h-2.5" />
            </button>
            <button
              type="button"
              className="w-5 h-4 bg-slate-200 hover:bg-slate-300 dark:bg-slate-700 text-slate-600 dark:text-slate-300 flex items-center justify-center rounded-[2px] border border-slate-300 dark:border-slate-600 text-[10px]"
              title="Maximize"
            >
              <Square className="w-2.5 h-2.5" />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="w-5 h-4 bg-slate-200 hover:bg-rose-500 hover:text-white dark:bg-slate-700 text-slate-600 dark:text-slate-300 flex items-center justify-center rounded-[2px] border border-slate-300 dark:border-slate-600 text-[10px] transition-colors"
              title="Close"
            >
              <X className="w-3 h-3" />
            </button>
          </div>
        </div>

        {/* WINDOW BODY */}
        <div className="p-3.5 space-y-3">
          {/* GROUP BOX: - Select the cheque to print */}
          <fieldset className="border border-[#c0c0c0] dark:border-slate-700 rounded-[3px] p-3 bg-white dark:bg-slate-850/60 shadow-2xs">
            <legend className="px-1.5 text-[11px] font-medium text-slate-600 dark:text-slate-300 ml-1">
              - Select the cheque to print
            </legend>

            <div className="space-y-2 mt-1">
              {/* ROW 1: Chq Number + [...] + Chequebook */}
              <div className="grid grid-cols-12 gap-2 items-center">
                <label className="col-span-3 text-right text-[11.5px] font-medium text-slate-700 dark:text-slate-300">
                  Chq Number:
                </label>
                <div className="col-span-4 flex items-center gap-1">
                  <input
                    type="text"
                    value={chqNumber}
                    onChange={(e) => setChqNumber(e.target.value)}
                    className="w-full h-6 px-1.5 text-[12px] font-mono font-bold bg-white dark:bg-slate-900 border border-[#7f9db9] dark:border-slate-600 rounded-[2px] text-slate-900 dark:text-white focus:outline-hidden focus:border-blue-500"
                    placeholder="Enter or browse..."
                  />
                  <button
                    type="button"
                    onClick={() => setIsLookupOpen(true)}
                    className="h-6 px-2.5 text-[11px] font-bold border border-[#7f9db9] dark:border-slate-600 bg-gradient-to-b from-slate-50 to-slate-200 dark:from-slate-700 dark:to-slate-800 hover:from-blue-50 hover:to-blue-200 active:from-slate-300 active:to-slate-400 rounded-[2px] shadow-2xs cursor-pointer flex items-center justify-center shrink-0"
                    title="Browse and select cheque from book"
                  >
                    ...
                  </button>
                </div>

                <label className="col-span-2 text-right text-[11.5px] font-medium text-slate-700 dark:text-slate-300 truncate">
                  Chequebook:
                </label>
                <div className="col-span-3">
                  <input
                    type="text"
                    value={chequebookName}
                    readOnly
                    className="w-full h-6 px-1.5 text-[11px] bg-slate-100 dark:bg-slate-800 border border-[#b8b8b8] dark:border-slate-700 rounded-[2px] text-slate-600 dark:text-slate-300 select-all cursor-default"
                  />
                </div>
              </div>

              {/* ROW 2: Payee Name */}
              <div className="grid grid-cols-12 gap-2 items-center">
                <label className="col-span-3 text-right text-[11.5px] font-medium text-slate-700 dark:text-slate-300">
                  Payee Name:
                </label>
                <div className="col-span-9">
                  <input
                    type="text"
                    value={payeeName}
                    onChange={(e) => {
                      setPayeeName(e.target.value);
                      if (!printName || printName === payeeName) {
                        setPrintName(e.target.value);
                      }
                    }}
                    className="w-full h-6 px-1.5 text-[12px] bg-white dark:bg-slate-900 border border-[#7f9db9] dark:border-slate-600 rounded-[2px] text-slate-900 dark:text-white focus:outline-hidden focus:border-blue-500"
                  />
                </div>
              </div>

              {/* ROW 3: Print Name */}
              <div className="grid grid-cols-12 gap-2 items-center">
                <label className="col-span-3 text-right text-[11.5px] font-medium text-slate-700 dark:text-slate-300">
                  Print Name:
                </label>
                <div className="col-span-9">
                  <input
                    type="text"
                    value={printName}
                    onChange={(e) => setPrintName(e.target.value)}
                    className="w-full h-6 px-1.5 text-[12px] bg-white dark:bg-slate-900 border border-[#7f9db9] dark:border-slate-600 rounded-[2px] text-slate-900 dark:text-white focus:outline-hidden focus:border-blue-500"
                  />
                </div>
              </div>

              {/* ROW 4: Date + Amount */}
              <div className="grid grid-cols-12 gap-2 items-center">
                <label className="col-span-3 text-right text-[11.5px] font-medium text-slate-700 dark:text-slate-300">
                  Date:
                </label>
                <div className="col-span-4">
                  <input
                    type="date"
                    value={checkDate}
                    onChange={(e) => setCheckDate(e.target.value)}
                    className="w-full h-6 px-1.5 text-[12px] bg-white dark:bg-slate-900 border border-[#7f9db9] dark:border-slate-600 rounded-[2px] text-slate-900 dark:text-white focus:outline-hidden focus:border-blue-500"
                  />
                </div>

                <label className="col-span-2 text-right text-[11.5px] font-medium text-slate-700 dark:text-slate-300">
                  Amount:
                </label>
                <div className="col-span-3">
                  <input
                    type="text"
                    value={Number(amount).toLocaleString("en-US", {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })}
                    readOnly
                    className="w-full h-6 px-1.5 text-[12px] font-mono font-bold text-right bg-slate-50 dark:bg-slate-900 border border-[#7f9db9] dark:border-slate-600 rounded-[2px] text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              {/* ROW 5: Template */}
              <div className="grid grid-cols-12 gap-2 items-center">
                <label className="col-span-3 text-right text-[11.5px] font-medium text-slate-700 dark:text-slate-300">
                  Template:
                </label>
                <div className="col-span-9">
                  <select
                    value={selectedTemplateId}
                    onChange={(e) => setSelectedTemplateId(e.target.value)}
                    className="w-full h-6 px-1.5 text-[11.5px] bg-white dark:bg-slate-900 border border-[#7f9db9] dark:border-slate-600 rounded-[2px] text-slate-900 dark:text-white focus:outline-hidden focus:border-blue-500"
                  >
                    {templates.map((tpl) => (
                      <option key={tpl.id} value={tpl.id}>
                        {tpl.name} ({tpl.checkWidthMm}×{tpl.checkHeightMm}mm) {tpl.isDefault ? "[Default]" : ""}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* ROW 6: Stamps Checkboxes */}
              <div className="grid grid-cols-12 gap-2 items-center pt-1">
                <label className="col-span-3 text-right text-[11.5px] font-medium text-slate-700 dark:text-slate-300">
                  Stamps:
                </label>
                <div className="col-span-9 flex items-center gap-4 text-[11.5px]">
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isAcPayeeOnly}
                      onChange={(e) => setIsAcPayeeOnly(e.target.checked)}
                      className="rounded-[2px] text-blue-600 w-3.5 h-3.5 border-slate-400"
                    />
                    <span>A/C PAYEE ONLY</span>
                  </label>

                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isNonNegotiable}
                      onChange={(e) => setIsNonNegotiable(e.target.checked)}
                      className="rounded-[2px] text-blue-600 w-3.5 h-3.5 border-slate-400"
                    />
                    <span>NON NEGOTIABLE</span>
                  </label>

                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isBearerCrossed}
                      onChange={(e) => setIsBearerCrossed(e.target.checked)}
                      className="rounded-[2px] text-blue-600 w-3.5 h-3.5 border-slate-400"
                    />
                    <span>Cross &quot;Or Bearer&quot;</span>
                  </label>
                </div>
              </div>
            </div>
          </fieldset>

          {/* SECURITY STATUS BANNER (If printed or locked) */}
          {currentCheck && currentCheck.printCount > 0 && (
            <div className="p-2.5 rounded-[3px] border border-amber-300 bg-amber-50 dark:bg-amber-950/40 dark:border-amber-800 text-[11.5px] flex items-center justify-between">
              <div className="flex items-center gap-2 text-amber-800 dark:text-amber-200">
                <Lock className="w-4 h-4 text-amber-600 shrink-0" />
                <span>
                  <strong>Printed & Locked:</strong> This check has already been printed{" "}
                  <strong>{currentCheck.printCount} time(s)</strong>.
                </span>
              </div>
              <button
                type="button"
                onClick={() => setIsReprintModalOpen(true)}
                className="px-2.5 py-1 text-[11px] font-bold text-white bg-amber-600 hover:bg-amber-700 rounded-[2px] shadow-2xs cursor-pointer shrink-0"
              >
                Request Reprint Authorization
              </button>
            </div>
          )}

          {/* ERROR / SECURITY LOCK NOTICE */}
          {securityBlockReason && (
            <div className="p-2.5 rounded-[3px] border border-rose-300 bg-rose-50 dark:bg-rose-950/50 dark:border-rose-800 text-[11.5px] text-rose-800 dark:text-rose-200 flex items-start gap-2">
              <ShieldAlert className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <div>
                <strong>Security Lock Enforcement:</strong> {securityBlockReason}
              </div>
            </div>
          )}

          {/* SUCCESS NOTICE */}
          {successNotice && (
            <div className="p-2.5 rounded-[3px] border border-emerald-300 bg-emerald-50 dark:bg-emerald-950/50 dark:border-emerald-800 text-[11.5px] text-emerald-800 dark:text-emerald-200 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{successNotice}</span>
            </div>
          )}

          {/* EMBEDDED LEAF PREVIEW PANE (When [Preview] is active) */}
          {showPreview && currentCheck && (
            <div className="p-3 bg-slate-200 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-[3px] overflow-x-auto shadow-inner">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-bold text-slate-600 dark:text-slate-400">
                  Interactive Calibrated Check Preview ({activeTemplate.name})
                </span>
                <span className="text-[10px] text-slate-500 font-mono">
                  {activeTemplate.checkWidthMm}mm × {activeTemplate.checkHeightMm}mm
                </span>
              </div>
              <div className="flex justify-center bg-white dark:bg-slate-900 p-2 border border-slate-300 dark:border-slate-800 rounded-sm overflow-hidden">
                <CheckPrintLeaf
                  check={{
                    checkNumber: chqNumber,
                    payeeName: printName || payeeName,
                    amount: Number(amount),
                    checkDate: checkDate,
                    isAccountPayee: isAcPayeeOnly,
                    isBearerStruck: isBearerCrossed,
                  }}
                  template={activeTemplate}
                  showCheckBorder={true}
                  isReprint={currentCheck.printCount > 0}
                  printCount={currentCheck.printCount}
                />
              </div>
            </div>
          )}

          {/* ACTION BUTTONS (Classic Desktop Style with mnemonic underlines) */}
          <div className="flex items-center justify-between pt-1">
            <div className="flex items-center gap-2">
              {/* [ Print_ ] */}
              <button
                type="button"
                onClick={handlePrintClick}
                disabled={isPrinting || !currentCheck}
                className="min-w-[80px] px-4 py-1.5 text-[12px] font-medium border border-[#7f9db9] dark:border-slate-600 bg-gradient-to-b from-slate-50 to-slate-200 dark:from-slate-700 dark:to-slate-800 hover:from-blue-50 hover:to-blue-200 active:from-slate-300 active:to-slate-400 text-slate-800 dark:text-slate-100 rounded-[3px] shadow-2xs cursor-pointer flex items-center justify-center gap-1.5 transition-all disabled:opacity-50"
              >
                <Printer className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                <span>
                  <u>P</u>rint_
                </span>
              </button>

              {/* [ Preview ] */}
              <button
                type="button"
                onClick={() => setShowPreview(!showPreview)}
                disabled={!currentCheck}
                className={`min-w-[80px] px-4 py-1.5 text-[12px] font-medium border border-[#7f9db9] dark:border-slate-600 rounded-[3px] shadow-2xs cursor-pointer flex items-center justify-center gap-1.5 transition-all ${
                  showPreview
                    ? "bg-blue-600 text-white border-blue-700"
                    : "bg-gradient-to-b from-slate-50 to-slate-200 dark:from-slate-700 dark:to-slate-800 hover:from-blue-50 hover:to-blue-200 active:from-slate-300 active:to-slate-400 text-slate-800 dark:text-slate-100"
                }`}
              >
                <Eye className="w-3.5 h-3.5 opacity-80" />
                <span>Preview</span>
              </button>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="px-4 py-1.5 text-[12px] font-medium border border-[#7f9db9] dark:border-slate-600 bg-gradient-to-b from-slate-50 to-slate-200 dark:from-slate-700 dark:to-slate-800 hover:from-slate-100 hover:to-slate-300 active:from-slate-300 active:to-slate-400 text-slate-800 dark:text-slate-100 rounded-[3px] shadow-2xs cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* FLOATING LOOKUP DIALOG: SELECT CHEQUE (Matches screenshot 100%) */}
      {/* ========================================================================= */}
      {isLookupOpen && (
        <div className="fixed inset-0 z-60 bg-black/40 backdrop-blur-2xs flex items-center justify-center p-3 print:hidden">
          <div
            className="w-full max-w-[520px] bg-[#f0f0f0] dark:bg-slate-900 border border-[#718096] dark:border-slate-700 rounded-[5px] shadow-2xl flex flex-col text-[12px] text-slate-800 dark:text-slate-200 overflow-hidden animate-in fade-in zoom-in-95 duration-100"
            style={{ height: "380px" }}
          >
            {/* LOOKUP TITLE BAR */}
            <div className="bg-gradient-to-r from-slate-200 via-slate-100 to-slate-200 dark:from-slate-800 dark:via-slate-850 dark:to-slate-800 px-3 py-1.5 border-b border-[#c0c0c0] dark:border-slate-700 flex items-center justify-between">
              <span className="font-bold text-[12px] text-slate-800 dark:text-slate-100 tracking-wide">
                Select Cheque
              </span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  className="w-5 h-4 bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300 flex items-center justify-center rounded-[2px] border border-slate-300 dark:border-slate-600 text-[10px]"
                >
                  <Minus className="w-2.5 h-2.5" />
                </button>
                <button
                  type="button"
                  className="w-5 h-4 bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300 flex items-center justify-center rounded-[2px] border border-slate-300 dark:border-slate-600 text-[10px]"
                >
                  <Square className="w-2.5 h-2.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setIsLookupOpen(false)}
                  className="w-5 h-4 bg-slate-200 hover:bg-rose-500 hover:text-white dark:bg-slate-700 text-slate-600 dark:text-slate-300 flex items-center justify-center rounded-[2px] border border-slate-300 dark:border-slate-600 text-[10px]"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            </div>

            {/* LOOKUP SEARCH ROW: Find: [ input ] */}
            <div className="p-2.5 pb-1 flex items-center gap-2">
              <label className="text-[11.5px] font-medium text-slate-700 dark:text-slate-300">
                Find:
              </label>
              <div className="relative flex-1">
                <input
                  ref={lookupInputRef}
                  type="text"
                  value={lookupSearch}
                  onChange={(e) => setLookupSearch(e.target.value)}
                  className="w-full h-6 px-1.5 text-[12px] bg-white dark:bg-slate-900 border border-[#7f9db9] dark:border-slate-600 rounded-[2px] text-slate-900 dark:text-white focus:outline-hidden focus:border-blue-500"
                  placeholder="Search cheque #, payee, chequebook, or amount..."
                />
              </div>
            </div>

            {/* LOOKUP DATA TABLE */}
            <div className="flex-1 mx-2.5 my-1.5 border border-[#7f9db9] dark:border-slate-700 bg-white dark:bg-slate-900 overflow-y-auto">
              <table className="w-full text-left border-collapse text-[11.5px]">
                <thead className="sticky top-0 bg-[#e4e4e4] dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-b border-[#a0a0a0] dark:border-slate-700 font-medium z-10">
                  <tr>
                    <th className="py-1 px-2 border-r border-[#c0c0c0] dark:border-slate-700 font-medium">
                      Cheque #
                    </th>
                    <th className="py-1 px-2 border-r border-[#c0c0c0] dark:border-slate-700 font-medium">
                      Chequebook
                    </th>
                    <th className="py-1 px-2 border-r border-[#c0c0c0] dark:border-slate-700 font-medium">
                      Payee
                    </th>
                    <th className="py-1 px-2 text-right font-medium">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-850">
                  {filteredLookupChecks.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="py-6 text-center text-slate-400 italic text-[11px]">
                        No matching cheques found.
                      </td>
                    </tr>
                  ) : (
                    filteredLookupChecks.map((item) => {
                      const isHighlighted = (lookupHighlightedId || selectedCheckId) === item.id;
                      const bookName =
                        item.chequeBook?.bookNumber ||
                        (item.bankAccount ? `${item.bankAccount.bankName}` : "CBE Meri Branch 1000");

                      return (
                        <tr
                          key={item.id}
                          onClick={() => setLookupHighlightedId(item.id)}
                          onDoubleClick={() => handleConfirmSelect(item.id)}
                          className={`cursor-pointer transition-none select-none ${
                            isHighlighted
                              ? "bg-[#0078d7] text-white"
                              : "hover:bg-[#e5f1fb] dark:hover:bg-blue-950/40 text-slate-800 dark:text-slate-200"
                          }`}
                        >
                          <td className="py-1 px-2 font-mono font-bold whitespace-nowrap">
                            {item.checkNumber}
                          </td>
                          <td className="py-1 px-2 whitespace-nowrap truncate max-w-[130px]">
                            {bookName}
                          </td>
                          <td className="py-1 px-2 truncate max-w-[150px]">
                            {item.payeeName}
                          </td>
                          <td className="py-1 px-2 text-right font-mono font-medium whitespace-nowrap">
                            {Number(item.amount).toLocaleString("en-US", {
                              minimumFractionDigits: 2,
                              maximumFractionDigits: 2,
                            })}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {/* LOOKUP FOOTER */}
            <div className="p-2.5 pt-1 border-t border-[#c0c0c0] dark:border-slate-800 flex items-center justify-between">
              <label className="inline-flex items-center gap-1.5 cursor-pointer text-[11px] text-slate-600 dark:text-slate-400">
                <input
                  type="checkbox"
                  checked={showAllCheques}
                  onChange={(e) => setShowAllCheques(e.target.checked)}
                  className="rounded-[2px] text-blue-600 w-3.5 h-3.5 border-slate-400"
                />
                <span>Show all cheques</span>
              </label>

              <div className="flex items-center gap-2">
                {/* [ OK_ ] */}
                <button
                  type="button"
                  onClick={() => {
                    if (lookupHighlightedId) {
                      handleConfirmSelect(lookupHighlightedId);
                    }
                  }}
                  className="min-w-[65px] px-3 py-1 text-[11.5px] font-medium border border-[#7f9db9] dark:border-slate-600 bg-gradient-to-b from-slate-50 to-slate-200 dark:from-slate-700 dark:to-slate-800 hover:from-blue-50 hover:to-blue-200 active:from-slate-300 active:to-slate-400 text-slate-800 dark:text-slate-100 rounded-[2px] shadow-2xs cursor-pointer"
                >
                  <u>O</u>K_
                </button>

                {/* [ Cancel _ ] */}
                <button
                  type="button"
                  onClick={() => setIsLookupOpen(false)}
                  className="min-w-[65px] px-3 py-1 text-[11.5px] font-medium border border-[#7f9db9] dark:border-slate-600 bg-gradient-to-b from-slate-50 to-slate-200 dark:from-slate-700 dark:to-slate-800 hover:from-slate-100 hover:to-slate-300 active:from-slate-300 active:to-slate-400 text-slate-800 dark:text-slate-100 rounded-[2px] shadow-2xs cursor-pointer"
                >
                  Cancel _
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* REPRINT REQUEST MODAL (If needed) */}
      {isReprintModalOpen && currentCheck && (
        <RequestCheckReprintModal
          isOpen={isReprintModalOpen}
          onClose={() => setIsReprintModalOpen(false)}
          check={currentCheck}
          onSubmitted={() => {
            setIsReprintModalOpen(false);
            setSuccessNotice("Reprint authorization request submitted for Admin review.");
          }}
        />
      )}

      {/* ========================================================================= */}
      {/* DEDICATED PRINT CONTAINER: ALWAYS ACTIVE FOR PHYSICAL PRINTING */}
      {/* ========================================================================= */}
      {currentCheck && (
        <div
          className="hidden print:block print:fixed print:top-0 print:left-0 print-isolate-target print-leaf-container"
          style={{ margin: 0, padding: 0 }}
        >
          <CheckPrintLeaf
            check={{
              id: currentCheck.id,
              checkNumber: chqNumber || currentCheck.checkNumber,
              payeeName: printName || payeeName || currentCheck.payeeName,
              amount: Number(amount || currentCheck.amount || 0),
              checkDate: checkDate || currentCheck.checkDate,
              memo: currentCheck.memo,
              voucherRef: currentCheck.paymentVoucher?.voucherNo,
              bankName: currentCheck.bankAccount?.bankName,
              branchName: currentCheck.bankAccount?.branchName || "BOLE Branch",
              accountNumber: currentCheck.bankAccount?.accountNumber,
              signatories: currentCheck.bankAccount?.signatories,
              isAccountPayee: isAcPayeeOnly,
              isBearerStruck: isBearerCrossed,
            }}
            template={activeTemplate}
            showCheckBorder={false}
            isReprint={currentCheck.printCount > 0}
            printCount={currentCheck.printCount}
          />
        </div>
      )}
    </div>
  );
};

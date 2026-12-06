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
  Save,
  Download,
  ZoomIn,
  ZoomOut,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Mail,
  Palette,
  Move,
  FileText,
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
  const [isAcPayeeOnly, setIsAcPayeeOnly] = useState(false);
  const [isNonNegotiable, setIsNonNegotiable] = useState(false);
  const [isBearerCrossed, setIsBearerCrossed] = useState(false);
  const [branchName, setBranchName] = useState("");
  const [printBranchName, setPrintBranchName] = useState(false);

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

  // Axolon post-print confirmation modal state (Matches screenshot 100%)
  const [isValidationPromptOpen, setIsValidationPromptOpen] = useState(false);
  const [isCommittingPrint, setIsCommittingPrint] = useState(false);
  const [zoomLevel, setZoomLevel] = useState(100);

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
      setIsAcPayeeOnly(currentCheck.isAccountPayee ?? false);
      setIsBearerCrossed(currentCheck.isBearerStruck ?? false);
      setBranchName(currentCheck.bankAccount?.branchName || "");
      setPrintBranchName(false);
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

  // Handle Print Action: triggers physical leaf print, then opens Axolon validation modal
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

    setIsPrinting(false);

    // 2. Trigger browser native print for the leaf
    setTimeout(() => {
      window.print();
      // 3. Immediately prompt the Axolon validation modal after sending to printer!
      setTimeout(() => {
        setIsValidationPromptOpen(true);
      }, 350);
    }, 200);
  };

  // User clicked "Yes" in Axolon dialog - commit print status to database
  const handleConfirmPrintSuccess = async () => {
    if (!currentCheck) return;
    setIsCommittingPrint(true);
    try {
      const res = await executeCheckPrint(currentCheck.id, {
        templateId: selectedTemplateId,
      });

      setIsCommittingPrint(false);
      setIsValidationPromptOpen(false);

      if (res.success) {
        setSuccessNotice(`Cheque № ${currentCheck.checkNumber} printed successfully and marked as PRINTED.`);
        currentCheck.status = "PRINTED";
        currentCheck.printCount = (currentCheck.printCount || 0) + 1;
        currentCheck.isLockedForReprint = true;
        if (onPrinted) onPrinted();
      } else {
        setSecurityBlockReason(res.error || "Server blocked marking check as printed.");
      }
    } catch (e: any) {
      setIsCommittingPrint(false);
      setIsValidationPromptOpen(false);
      setSecurityBlockReason(e.message || "An unexpected error occurred while marking as printed.");
    }
  };

  // User clicked "No" in Axolon dialog - leave check in Issued status
  const handleCancelPrintMarking = () => {
    setIsValidationPromptOpen(false);
    setSuccessNotice(
      "Cheque was NOT marked as printed. Status remains ISSUED. You may adjust paper alignment or printer settings and print again."
    );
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

              {/* ROW 4: Date + Amount + Status (Matches Image 1) */}
              <div className="grid grid-cols-12 gap-2 items-center">
                <label className="col-span-2 text-right text-[11.5px] font-medium text-slate-700 dark:text-slate-300">
                  Date:
                </label>
                <div className="col-span-3">
                  <input
                    type="date"
                    value={checkDate}
                    onChange={(e) => setCheckDate(e.target.value)}
                    className="w-full h-6 px-1.5 text-[11px] bg-white dark:bg-slate-900 border border-[#7f9db9] dark:border-slate-600 rounded-[2px] text-slate-900 dark:text-white focus:outline-hidden focus:border-blue-500"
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
                    className="w-full h-6 px-1.5 text-[11.5px] font-mono font-bold text-right bg-slate-50 dark:bg-slate-900 border border-[#7f9db9] dark:border-slate-600 rounded-[2px] text-slate-900 dark:text-white"
                  />
                </div>

                <div className="col-span-2 flex items-center gap-1 text-[11px]">
                  <span className="text-slate-600 dark:text-slate-400">Status:</span>
                  <span
                    className={`font-semibold ${
                      currentCheck?.status === "PRINTED"
                        ? "text-emerald-700 dark:text-emerald-400 font-bold"
                        : "text-slate-800 dark:text-slate-200"
                    }`}
                  >
                    {currentCheck?.status === "PRINTED" ? "Printed" : "Issued"}
                  </span>
                </div>
              </div>

              {/* ROW 5: Template + [...] (Matches Image 1) */}
              <div className="grid grid-cols-12 gap-2 items-center">
                <label className="col-span-2 text-right text-[11.5px] font-medium text-slate-700 dark:text-slate-300">
                  Template:
                </label>
                <div className="col-span-10 flex items-center gap-1">
                  <select
                    value={selectedTemplateId}
                    onChange={(e) => setSelectedTemplateId(e.target.value)}
                    className="w-full h-6 px-1.5 text-[11.5px] font-mono bg-white dark:bg-slate-900 border border-[#7f9db9] dark:border-slate-600 rounded-[2px] text-slate-900 dark:text-white focus:outline-hidden focus:border-blue-500"
                  >
                    {templates.map((tpl) => {
                      const repxName = tpl.name?.includes("repx")
                        ? tpl.name
                        : `Print Templates\\Cheques\\${tpl.code === "TPL-CBE-STD-01" ? "CBE" : tpl.code || "CBE"}.repx`;
                      return (
                        <option key={tpl.id || tpl.code} value={tpl.id || tpl.code}>
                          {repxName}
                        </option>
                      );
                    })}
                  </select>
                  <button
                    type="button"
                    className="h-6 px-2 text-[11px] font-bold border border-[#7f9db9] dark:border-slate-600 bg-gradient-to-b from-slate-50 to-slate-200 dark:from-slate-700 dark:to-slate-800 rounded-[2px] shadow-2xs cursor-pointer shrink-0"
                    title="Template settings"
                  >
                    ...
                  </button>
                </div>
              </div>

              {/* ROW 6: Branch Name (Editable & Optional on Cheque) */}
              <div className="grid grid-cols-12 gap-2 items-center">
                <label className="col-span-2 text-right text-[11.5px] font-medium text-slate-700 dark:text-slate-300">
                  Branch Name:
                </label>
                <div className="col-span-5">
                  <input
                    type="text"
                    value={branchName}
                    onChange={(e) => setBranchName(e.target.value)}
                    placeholder="e.g. Meri Branch, Bole Branch"
                    className="w-full h-6 px-1.5 text-[12px] bg-white dark:bg-slate-900 border border-[#7f9db9] dark:border-slate-600 rounded-[2px] text-slate-900 dark:text-white focus:outline-hidden focus:border-blue-500 font-sans"
                  />
                </div>
                <div className="col-span-5 flex items-center gap-1.5">
                  <label className="inline-flex items-center gap-1.5 cursor-pointer text-[11px] font-medium text-slate-700 dark:text-slate-300">
                    <input
                      type="checkbox"
                      checked={printBranchName}
                      onChange={(e) => setPrintBranchName(e.target.checked)}
                      className="rounded-[2px] text-blue-600 w-3.5 h-3.5 border-slate-400"
                    />
                    <span>Print Branch on Cheque (Optional)</span>
                  </label>
                </div>
              </div>

              {/* ROW 7: Stamps Checkboxes (Matches Image 1) */}
              <div className="grid grid-cols-12 gap-2 items-center pt-1">
                <label className="col-span-2 text-right text-[11.5px] font-medium text-slate-700 dark:text-slate-300">
                  Stamps:
                </label>
                <div className="col-span-10 flex items-center gap-4 text-[11.5px]">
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
      {/* PRINT PREVIEW WINDOW (Matches Axolon Print Preview - Image 1 100%) */}
      {/* ========================================================================= */}
      {showPreview && currentCheck && (
        <div className="w-full max-w-[860px] bg-[#f0f0f0] dark:bg-slate-900 border border-[#718096] dark:border-slate-700 rounded-[5px] shadow-2xl flex flex-col text-[12px] text-slate-800 dark:text-slate-200 overflow-hidden animate-in fade-in duration-150 print:hidden mt-3">
          {/* PREVIEW TITLE BAR */}
          <div className="bg-gradient-to-r from-slate-200 via-slate-100 to-slate-200 dark:from-slate-800 dark:via-slate-850 dark:to-slate-800 px-3 py-1.5 border-b border-[#c0c0c0] dark:border-slate-700 flex items-center justify-between">
            <span className="font-bold text-[12px] text-slate-800 dark:text-slate-100 tracking-wide">
              Print Preview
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
                className="w-5 h-4 bg-slate-200 hover:bg-slate-300 dark:bg-slate-700 text-slate-600 dark:text-slate-300 flex items-center justify-center rounded-[2px] border border-slate-300 dark:border-slate-600 text-[10px]"
              >
                <Square className="w-2.5 h-2.5" />
              </button>
              <button
                type="button"
                onClick={() => setShowPreview(false)}
                className="w-5 h-4 bg-slate-200 hover:bg-rose-500 hover:text-white dark:bg-slate-700 text-slate-600 dark:text-slate-300 flex items-center justify-center rounded-[2px] border border-slate-300 dark:border-slate-600 text-[10px]"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          </div>

          {/* MENU BAR */}
          <div className="bg-[#f0f0f0] dark:bg-slate-850 px-2 py-0.5 border-b border-[#d0d0d0] dark:border-slate-700 flex items-center gap-4 text-[11px] text-slate-700 dark:text-slate-300">
            <span className="hover:bg-slate-200 dark:hover:bg-slate-700 px-1.5 py-0.5 rounded-xs cursor-pointer">File</span>
            <span className="hover:bg-slate-200 dark:hover:bg-slate-700 px-1.5 py-0.5 rounded-xs cursor-pointer">View</span>
            <span className="hover:bg-slate-200 dark:hover:bg-slate-700 px-1.5 py-0.5 rounded-xs cursor-pointer">Background</span>
          </div>

          {/* TOOLBAR */}
          <div className="bg-gradient-to-b from-[#fafafa] to-[#ededed] dark:from-slate-800 dark:to-slate-900 px-2 py-1 border-b border-[#c8c8c8] dark:border-slate-700 flex flex-wrap items-center gap-1 text-slate-600 dark:text-slate-300">
            <button
              type="button"
              onClick={handlePrintClick}
              className="p-1 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xs border border-transparent hover:border-slate-300 cursor-pointer"
              title="Print Cheque"
            >
              <Printer className="w-3.5 h-3.5 text-blue-600" />
            </button>
            <button
              type="button"
              className="p-1 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xs border border-transparent hover:border-slate-300 cursor-pointer"
              title="Save / Export"
            >
              <Save className="w-3.5 h-3.5 text-slate-700 dark:text-slate-300" />
            </button>
            <div className="h-4 w-[1px] bg-slate-300 dark:bg-slate-700 mx-0.5" />
            <button
              type="button"
              className="p-1 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xs border border-transparent hover:border-slate-300 cursor-pointer"
              title="Page Setup"
            >
              <Sliders className="w-3.5 h-3.5 text-slate-700 dark:text-slate-300" />
            </button>
            <button
              type="button"
              className="p-1 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xs border border-transparent hover:border-slate-300 cursor-pointer"
              title="Hand Tool (Pan)"
            >
              <Move className="w-3.5 h-3.5 text-slate-700 dark:text-slate-300" />
            </button>
            <button
              type="button"
              className="p-1 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xs border border-transparent hover:border-slate-300 cursor-pointer"
              title="Zoom In"
              onClick={() => setZoomLevel((z) => Math.min(150, z + 25))}
            >
              <ZoomIn className="w-3.5 h-3.5 text-slate-700 dark:text-slate-300" />
            </button>
            <button
              type="button"
              className="p-1 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xs border border-transparent hover:border-slate-300 cursor-pointer"
              title="Zoom Out"
              onClick={() => setZoomLevel((z) => Math.max(50, z - 25))}
            >
              <ZoomOut className="w-3.5 h-3.5 text-slate-700 dark:text-slate-300" />
            </button>
            <select
              value={zoomLevel}
              onChange={(e) => setZoomLevel(Number(e.target.value))}
              className="h-5 px-1 text-[11px] bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xs text-slate-800 dark:text-slate-200 cursor-pointer"
            >
              <option value={50}>50%</option>
              <option value={75}>75%</option>
              <option value={100}>100%</option>
              <option value={125}>125%</option>
              <option value={150}>150%</option>
            </select>
            <div className="h-4 w-[1px] bg-slate-300 dark:bg-slate-700 mx-0.5" />
            <button type="button" className="p-1 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xs" title="First Page">
              <ChevronsLeft className="w-3.5 h-3.5 text-slate-700 dark:text-slate-300" />
            </button>
            <button type="button" className="p-1 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xs" title="Previous Page">
              <ChevronLeft className="w-3.5 h-3.5 text-slate-700 dark:text-slate-300" />
            </button>
            <button type="button" className="p-1 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xs" title="Next Page">
              <ChevronRight className="w-3.5 h-3.5 text-slate-700 dark:text-slate-300" />
            </button>
            <button type="button" className="p-1 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xs" title="Last Page">
              <ChevronsRight className="w-3.5 h-3.5 text-slate-700 dark:text-slate-300" />
            </button>
            <div className="h-4 w-[1px] bg-slate-300 dark:bg-slate-700 mx-0.5" />
            <button type="button" className="p-1 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xs" title="Background Color">
              <Palette className="w-3.5 h-3.5 text-slate-700 dark:text-slate-300" />
            </button>
            <button type="button" className="p-1 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xs" title="Send by Email">
              <Mail className="w-3.5 h-3.5 text-slate-700 dark:text-slate-300" />
            </button>
            <button
              type="button"
              onClick={() => setShowPreview(false)}
              className="p-1 hover:bg-rose-100 hover:text-rose-600 rounded-xs ml-auto text-rose-500 cursor-pointer"
              title="Close Preview"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* CANVAS VIEWPORT */}
          <div
            className="p-8 bg-[#cccccc] dark:bg-slate-950 flex items-center justify-center overflow-auto shadow-inner"
            style={{ minHeight: "260px", maxHeight: "420px" }}
          >
            <div
              className="relative transition-transform duration-150 origin-center"
              style={{
                transform: `scale(${zoomLevel / 100})`,
              }}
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
                  branchName: branchName,
                  printBranchName: printBranchName && !!branchName.trim(),
                  accountNumber: currentCheck.bankAccount?.accountNumber,
                  signatories: currentCheck.bankAccount?.signatories,
                  isAccountPayee: isAcPayeeOnly,
                  isNonNegotiable: isNonNegotiable,
                  isBearerStruck: isBearerCrossed,
                }}
                template={activeTemplate}
                showCheckBorder={true}
                showMarginGuides={true}
                cleanLeafMode={
                  activeTemplate?.code === "CBE" ||
                  Boolean(activeTemplate?.name?.includes("CBE.repx"))
                }
                isReprint={currentCheck.printCount > 0}
                printCount={currentCheck.printCount}
              />
            </div>
          </div>
        </div>
      )}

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
              branchName: branchName,
              printBranchName: printBranchName && !!branchName.trim(),
              accountNumber: currentCheck.bankAccount?.accountNumber,
              signatories: currentCheck.bankAccount?.signatories,
              isAccountPayee: isAcPayeeOnly,
              isNonNegotiable: isNonNegotiable,
              isBearerStruck: isBearerCrossed,
            }}
            template={activeTemplate}
            showCheckBorder={false}
            showMarginGuides={false}
            cleanLeafMode={
              activeTemplate?.code === "CBE" ||
              Boolean(activeTemplate?.name?.includes("CBE.repx"))
            }
            isReprint={currentCheck.printCount > 0}
            printCount={currentCheck.printCount}
          />
        </div>
      )}
    </div>
  );
};

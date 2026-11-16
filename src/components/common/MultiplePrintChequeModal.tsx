"use client";

import React, { useState, useMemo } from "react";
import {
  Printer,
  Copy,
  CheckSquare,
  Square,
  Search,
  CheckCircle2,
  AlertTriangle,
  Lock,
  Eye,
  X,
  Minus,
  Sliders,
  Layers,
} from "lucide-react";
import { CheckPrintLeaf } from "@/components/common/CheckPrintLeaf";
import { executeBatchCheckPrint } from "@/app/finance/checks/actions";

export interface MultiplePrintChequeModalProps {
  isOpen: boolean;
  onClose: () => void;
  availableChecks: any[];
  templates: any[];
  bankAccounts: any[];
  chequeBooks?: any[];
  defaultTemplateId?: string;
  onPrinted?: () => void;
}

export const MultiplePrintChequeModal: React.FC<MultiplePrintChequeModalProps> = ({
  isOpen,
  onClose,
  availableChecks,
  templates,
  bankAccounts,
  chequeBooks = [],
  defaultTemplateId,
  onPrinted,
}) => {
  if (!isOpen) return null;

  // Filters
  const [bankAccountId, setBankAccountId] = useState("ALL");
  const [chequeBookId, setChequeBookId] = useState("ALL");
  const [templateId, setTemplateId] = useState(defaultTemplateId || templates[0]?.id || "");
  const [searchQuery, setSearchQuery] = useState("");

  // Stamps & Branch
  const [isAcPayeeOnly, setIsAcPayeeOnly] = useState(true);
  const [isNonNegotiable, setIsNonNegotiable] = useState(true);
  const [isBearerCrossed, setIsBearerCrossed] = useState(true);
  const [printBranchName, setPrintBranchName] = useState(false);
  const [customBranchName, setCustomBranchName] = useState("");

  // Selection
  const [selectedCheckIds, setSelectedCheckIds] = useState<string[]>([]);
  const [showPreview, setShowPreview] = useState(false);
  const [isPrinting, setIsPrinting] = useState(false);
  const [printSuccessMsg, setPrintSuccessMsg] = useState<string | null>(null);
  const [validationNotice, setValidationNotice] = useState<string | null>(null);

  // Axolon post-print validation modal state (Matches user screenshot Image 2 100%)
  const [isValidationPromptOpen, setIsValidationPromptOpen] = useState(false);
  const [isCommittingPrint, setIsCommittingPrint] = useState(false);

  // Eligible checks for batch print (Status ISSUED or AVAILABLE, printCount === 0)
  const eligibleChecks = useMemo(() => {
    return availableChecks.filter((c) => {
      const isReady = c.status === "ISSUED" && c.printCount === 0;
      const matchesBank = bankAccountId === "ALL" || c.bankAccountId === bankAccountId;
      const matchesBook = chequeBookId === "ALL" || c.chequeBookId === chequeBookId;
      const matchesSearch =
        !searchQuery ||
        c.checkNumber?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        c.payeeName?.toLowerCase().includes(searchQuery.toLowerCase());
      return isReady && matchesBank && matchesBook && matchesSearch;
    });
  }, [availableChecks, bankAccountId, chequeBookId, searchQuery]);

  // Selected check objects
  const selectedChecks = useMemo(() => {
    return availableChecks.filter((c) => selectedCheckIds.includes(c.id));
  }, [availableChecks, selectedCheckIds]);

  // Total amount of selected checks
  const totalSelectedAmount = useMemo(() => {
    return selectedChecks.reduce((sum, c) => sum + Number(c.amount || 0), 0);
  }, [selectedChecks]);

  // Active template
  const activeTemplate = useMemo(() => {
    return (
      templates.find((t) => t.id === templateId) ||
      templates.find((t) => t.isDefault) ||
      templates[0] || {
        checkWidthMm: 205,
        checkHeightMm: 85,
        fieldPositions: {},
      }
    );
  }, [templates, templateId]);

  // Toggle selection
  const toggleCheck = (id: string) => {
    setSelectedCheckIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  };

  const handleSelectAll = () => {
    if (selectedCheckIds.length === eligibleChecks.length) {
      setSelectedCheckIds([]);
    } else {
      setSelectedCheckIds(eligibleChecks.map((c) => c.id));
    }
  };

  // Batch Print Action: triggers physical leaves print, then opens Axolon validation modal
  const handleBatchPrint = () => {
    if (selectedCheckIds.length === 0) {
      alert("Please select at least one cheque to batch print.");
      return;
    }

    setPrintSuccessMsg(null);
    setValidationNotice(null);

    // 1. Trigger browser native print dialog for the physical leaves
    window.print();

    // 2. Open Axolon confirmation modal after sending to printer
    setTimeout(() => {
      setIsValidationPromptOpen(true);
    }, 400);
  };

  // User clicked "Yes" in Axolon dialog - commit batch print status to database
  const handleConfirmBatchSuccess = async () => {
    setIsCommittingPrint(true);
    try {
      const res = await executeBatchCheckPrint(selectedCheckIds, { templateId });
      setIsCommittingPrint(false);
      setIsValidationPromptOpen(false);

      if (res.success) {
        setPrintSuccessMsg(
          `Successfully executed batch print for ${res.printedCount} cheques and marked as PRINTED.`
        );
        setSelectedCheckIds([]);
        if (onPrinted) onPrinted();
      } else {
        alert(res.error || "Batch print confirmation failed on the server.");
      }
    } catch (e: any) {
      setIsCommittingPrint(false);
      setIsValidationPromptOpen(false);
      alert(e.message || "An unexpected error occurred while marking cheques as printed.");
    }
  };

  // User clicked "No" in Axolon dialog - leave checks in ISSUED status
  const handleCancelBatchMarking = () => {
    setIsValidationPromptOpen(false);
    setValidationNotice(
      "Cheques were NOT marked as printed. Status remains ISSUED. You may adjust paper alignment or printer tray and print again."
    );
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-3 font-sans select-none overflow-y-auto printable-modal print-isolate-target print:p-0 print:m-0 print:bg-transparent print:static">
      {/* ========================================================================= */}
      {/* MULTIPLE PRINT CHEQUE WINDOW (Desktop ERP Style) */}
      {/* ========================================================================= */}
      <div
        className="w-full max-w-[760px] bg-[#f0f0f0] dark:bg-slate-900 border border-[#718096] dark:border-slate-700 rounded-[5px] shadow-2xl flex flex-col text-[12px] text-slate-800 dark:text-slate-200 overflow-hidden print:hidden"
        style={{ minHeight: "440px" }}
      >
        {/* TITLE BAR */}
        <div className="bg-gradient-to-r from-slate-200 via-slate-100 to-slate-200 dark:from-slate-800 dark:via-slate-850 dark:to-slate-800 px-3 py-1.5 border-b border-[#c0c0c0] dark:border-slate-700 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Copy className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
            <span className="font-bold text-[12px] text-slate-800 dark:text-slate-100 tracking-wide">
              Multiple Print Cheque (የተከታታይ ቼኮች ህትመት)
            </span>
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              className="w-5 h-4 bg-slate-200 dark:bg-slate-700 text-slate-600 flex items-center justify-center rounded-[2px] border border-slate-300 text-[10px]"
            >
              <Minus className="w-2.5 h-2.5" />
            </button>
            <button
              type="button"
              className="w-5 h-4 bg-slate-200 dark:bg-slate-700 text-slate-600 flex items-center justify-center rounded-[2px] border border-slate-300 text-[10px]"
            >
              <Square className="w-2.5 h-2.5" />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="w-5 h-4 bg-slate-200 hover:bg-rose-500 hover:text-white dark:bg-slate-700 text-slate-600 flex items-center justify-center rounded-[2px] border border-slate-300 text-[10px] transition-colors"
            >
              <X className="w-3 h-3" />
            </button>
          </div>
        </div>

        {/* WINDOW BODY */}
        <div className="p-3.5 space-y-3">
          {/* FILTER GROUP */}
          <fieldset className="border border-[#c0c0c0] dark:border-slate-700 rounded-[3px] p-2.5 bg-white dark:bg-slate-850/60 shadow-2xs">
            <legend className="px-1.5 text-[11px] font-medium text-slate-600 dark:text-slate-300 ml-1">
              - Filter &amp; Batch Configuration
            </legend>

            <div className="grid grid-cols-12 gap-2.5 items-center mt-1">
              {/* Bank Account */}
              <div className="col-span-4">
                <label className="text-[11px] font-medium text-slate-600 dark:text-slate-300 block mb-0.5">
                  Bank Account:
                </label>
                <select
                  value={bankAccountId}
                  onChange={(e) => setBankAccountId(e.target.value)}
                  className="w-full h-6 px-1.5 text-[11px] bg-white dark:bg-slate-900 border border-[#7f9db9] dark:border-slate-600 rounded-[2px]"
                >
                  <option value="ALL">All Bank Accounts</option>
                  {bankAccounts.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.bankName} - {b.accountNumber}
                    </option>
                  ))}
                </select>
              </div>

              {/* Template */}
              <div className="col-span-5">
                <label className="text-[11px] font-medium text-slate-600 dark:text-slate-300 block mb-0.5">
                  Check Layout Template:
                </label>
                <select
                  value={templateId}
                  onChange={(e) => setTemplateId(e.target.value)}
                  className="w-full h-6 px-1.5 text-[11px] font-mono bg-white dark:bg-slate-900 border border-[#7f9db9] dark:border-slate-600 rounded-[2px]"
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
              </div>

              {/* Search */}
              <div className="col-span-3">
                <label className="text-[11px] font-medium text-slate-600 dark:text-slate-300 block mb-0.5">
                  Filter Cheques:
                </label>
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Find by # or payee..."
                  className="w-full h-6 px-1.5 text-[11px] bg-white dark:bg-slate-900 border border-[#7f9db9] dark:border-slate-600 rounded-[2px]"
                />
              </div>
            </div>

            {/* Stamps checkboxes */}
            <div className="flex items-center gap-4 mt-2 pt-1 border-t border-slate-100 dark:border-slate-800 text-[11px]">
              <span className="font-medium text-slate-600 dark:text-slate-300">Stamps:</span>
              <label className="inline-flex items-center gap-1 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isAcPayeeOnly}
                  onChange={(e) => setIsAcPayeeOnly(e.target.checked)}
                  className="rounded-[2px] text-blue-600 w-3.5 h-3.5"
                />
                <span>A/C PAYEE ONLY</span>
              </label>
              <label className="inline-flex items-center gap-1 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isNonNegotiable}
                  onChange={(e) => setIsNonNegotiable(e.target.checked)}
                  className="rounded-[2px] text-blue-600 w-3.5 h-3.5"
                />
                <span>NON NEGOTIABLE</span>
              </label>
              <label className="inline-flex items-center gap-1 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isBearerCrossed}
                  onChange={(e) => setIsBearerCrossed(e.target.checked)}
                  className="rounded-[2px] text-blue-600 w-3.5 h-3.5"
                />
                <span>Cross &quot;Or Bearer&quot;</span>
              </label>

              <span className="text-slate-300 dark:text-slate-700">|</span>

              <label className="inline-flex items-center gap-1 cursor-pointer">
                <input
                  type="checkbox"
                  checked={printBranchName}
                  onChange={(e) => setPrintBranchName(e.target.checked)}
                  className="rounded-[2px] text-blue-600 w-3.5 h-3.5"
                />
                <span>Print Branch (Optional)</span>
              </label>

              {printBranchName && (
                <input
                  type="text"
                  value={customBranchName}
                  onChange={(e) => setCustomBranchName(e.target.value)}
                  placeholder="Override branch name..."
                  className="h-5 px-1.5 text-[10.5px] border border-[#7f9db9] rounded-[2px] w-36 bg-white dark:bg-slate-900"
                />
              )}
            </div>
          </fieldset>

          {/* CHEQUE SELECTION TABLE */}
          <div className="border border-[#7f9db9] dark:border-slate-700 bg-white dark:bg-slate-900 rounded-[2px] overflow-hidden">
            <div className="bg-[#e4e4e4] dark:bg-slate-800 px-3 py-1 border-b border-[#a0a0a0] dark:border-slate-700 flex items-center justify-between text-[11px] font-medium text-slate-700 dark:text-slate-200">
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={eligibleChecks.length > 0 && selectedCheckIds.length === eligibleChecks.length}
                  onChange={handleSelectAll}
                  className="rounded-[2px] text-blue-600 w-3.5 h-3.5"
                />
                <span>Select All ({eligibleChecks.length} ready to print)</span>
              </div>
              <span className="font-mono text-blue-700 dark:text-blue-300 font-bold">
                {selectedCheckIds.length} Selected (Total: {totalSelectedAmount.toLocaleString("en-US", { minimumFractionDigits: 2 })} ETB)
              </span>
            </div>

            <div className="max-h-56 overflow-y-auto">
              <table className="w-full text-left border-collapse text-[11.5px]">
                <thead className="sticky top-0 bg-slate-100 dark:bg-slate-850 text-slate-600 dark:text-slate-300 border-b border-slate-200 text-[10.5px] uppercase">
                  <tr>
                    <th className="py-1 px-2.5 w-8 text-center"></th>
                    <th className="py-1 px-2 border-r border-slate-200 dark:border-slate-800">Cheque #</th>
                    <th className="py-1 px-2 border-r border-slate-200 dark:border-slate-800">Chequebook / Bank</th>
                    <th className="py-1 px-2 border-r border-slate-200 dark:border-slate-800">Payee</th>
                    <th className="py-1 px-2 border-r border-slate-200 dark:border-slate-800">Date</th>
                    <th className="py-1 px-2 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-850">
                  {eligibleChecks.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-6 text-center text-slate-400 italic text-[11px]">
                        No issued cheques waiting for print match the selected filters.
                      </td>
                    </tr>
                  ) : (
                    eligibleChecks.map((c) => {
                      const isSelected = selectedCheckIds.includes(c.id);
                      return (
                        <tr
                          key={c.id}
                          onClick={() => toggleCheck(c.id)}
                          className={`cursor-pointer transition-none select-none ${
                            isSelected
                              ? "bg-blue-50 dark:bg-blue-950/60 text-blue-900 dark:text-blue-100 font-medium"
                              : "hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-200"
                          }`}
                        >
                          <td className="py-1 px-2.5 text-center">
                            <input
                              type="checkbox"
                              checked={isSelected}
                              onChange={() => toggleCheck(c.id)}
                              onClick={(e) => e.stopPropagation()}
                              className="rounded-[2px] text-blue-600 w-3.5 h-3.5"
                            />
                          </td>
                          <td className="py-1 px-2 font-mono font-bold whitespace-nowrap">
                            {c.checkNumber}
                          </td>
                          <td className="py-1 px-2 truncate max-w-[140px] text-slate-500">
                            {c.chequeBook?.bookNumber || c.bankAccount?.bankName}
                          </td>
                          <td className="py-1 px-2 truncate max-w-[160px] font-bold">
                            {c.payeeName}
                          </td>
                          <td className="py-1 px-2 whitespace-nowrap font-mono text-slate-500">
                            {new Date(c.checkDate).toLocaleDateString("en-GB")}
                          </td>
                          <td className="py-1 px-2 text-right font-mono font-bold whitespace-nowrap">
                            {Number(c.amount).toLocaleString("en-US", { minimumFractionDigits: 2 })}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* SUCCESS MESSAGE */}
          {printSuccessMsg && (
            <div className="p-2.5 rounded-[3px] border border-emerald-300 bg-emerald-50 dark:bg-emerald-950/50 text-[11.5px] text-emerald-800 dark:text-emerald-200 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{printSuccessMsg}</span>
            </div>
          )}

          {/* VALIDATION NOTICE (WHEN USER CLICKS NO) */}
          {validationNotice && (
            <div className="p-2.5 rounded-[3px] border border-amber-300 bg-amber-50 dark:bg-amber-950/50 text-[11.5px] text-amber-800 dark:text-amber-200 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
              <span>{validationNotice}</span>
            </div>
          )}

          {/* PREVIEW OF MULTI-PAGE LEAVES */}
          {showPreview && selectedChecks.length > 0 && (
            <div className="p-3 bg-slate-200 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-[3px] max-h-64 overflow-y-auto space-y-3 shadow-inner">
              <div className="text-[11px] font-bold text-slate-600 dark:text-slate-400">
                Batch Print Leaf Previews ({selectedChecks.length} pages will print sequentially):
              </div>
              {selectedChecks.map((chk, idx) => (
                <div key={chk.id} className="bg-white dark:bg-slate-900 p-2 border border-slate-300 rounded-sm shadow-xs">
                  <div className="text-[10px] font-bold text-slate-500 mb-1">
                    Leaf {idx + 1} of {selectedChecks.length} &mdash; № {chk.checkNumber} ({chk.payeeName})
                  </div>
                  <div className="flex justify-center overflow-hidden">
                    <CheckPrintLeaf
                      check={{
                        checkNumber: chk.checkNumber,
                        payeeName: chk.payeeName,
                        amount: Number(chk.amount),
                        checkDate: chk.checkDate,
                        isAccountPayee: isAcPayeeOnly,
                        isBearerStruck: isBearerCrossed,
                      }}
                      template={activeTemplate}
                      showCheckBorder={true}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* ACTION BUTTONS */}
          <div className="flex items-center justify-between pt-1">
            <div className="flex items-center gap-2">
              {/* [ Batch Print_ ] */}
              <button
                type="button"
                onClick={handleBatchPrint}
                disabled={isPrinting || selectedCheckIds.length === 0}
                className="px-4 py-1.5 text-[12px] font-bold border border-[#7f9db9] dark:border-slate-600 bg-gradient-to-b from-blue-600 to-blue-700 hover:from-blue-500 hover:to-blue-600 active:from-blue-700 text-white rounded-[3px] shadow-2xs cursor-pointer flex items-center justify-center gap-1.5 disabled:opacity-50"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>
                  <u>B</u>atch Print ({selectedCheckIds.length})_
                </span>
              </button>

              {/* [ Preview All ] */}
              <button
                type="button"
                onClick={() => setShowPreview(!showPreview)}
                disabled={selectedCheckIds.length === 0}
                className={`px-4 py-1.5 text-[12px] font-medium border border-[#7f9db9] dark:border-slate-600 rounded-[3px] shadow-2xs cursor-pointer flex items-center justify-center gap-1.5 ${
                  showPreview
                    ? "bg-slate-700 text-white"
                    : "bg-gradient-to-b from-slate-50 to-slate-200 dark:from-slate-700 dark:to-slate-800 text-slate-800 dark:text-slate-100"
                }`}
              >
                <Eye className="w-3.5 h-3.5 opacity-80" />
                <span>Preview All</span>
              </button>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="px-4 py-1.5 text-[12px] font-medium border border-[#7f9db9] dark:border-slate-600 bg-gradient-to-b from-slate-50 to-slate-200 dark:from-slate-700 dark:to-slate-800 text-slate-800 dark:text-slate-100 rounded-[3px] shadow-2xs cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      </div>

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
                  onClick={handleCancelBatchMarking}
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
                {selectedCheckIds.length > 1
                  ? `Are your ${selectedCheckIds.length} cheques printed successfully and mark them as printed?`
                  : "Is your cheque printed successfully and mark it as printed?"}
              </p>
            </div>

            {/* BUTTONS BAR */}
            <div className="p-3 bg-[#f0f0f0] dark:bg-slate-900 border-t border-[#d8d8d8] dark:border-slate-800 flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={handleConfirmBatchSuccess}
                disabled={isCommittingPrint}
                className="min-w-[76px] px-4 py-1 text-[12px] font-medium border border-[#0055ea] dark:border-blue-500 bg-gradient-to-b from-white to-[#e5e5e5] dark:from-slate-700 dark:to-slate-800 hover:from-blue-50 hover:to-blue-100 active:from-[#d0d0d0] text-slate-900 dark:text-white rounded-[2px] shadow-2xs cursor-pointer focus:outline-hidden ring-1 ring-[#0055ea]/60"
                style={{ outline: "1px dotted #333", outlineOffset: "-3px" }}
              >
                {isCommittingPrint ? "Saving..." : "Yes"}
              </button>
              <button
                type="button"
                onClick={handleCancelBatchMarking}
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
      {/* DEDICATED BATCH PRINT CONTAINER: SEQUENTIAL LEAF PAGES FOR PHYSICAL PRINTING */}
      {/* ========================================================================= */}
      {selectedChecks.length > 0 && (
        <div
          className="hidden print:block print-isolate-target"
          style={{ margin: 0, padding: 0 }}
        >
          {selectedChecks.map((chk, idx) => (
            <div
              key={chk.id}
              className="check-print-leaf-page"
              style={{
                pageBreakAfter: idx < selectedChecks.length - 1 ? "always" : "auto",
                breakAfter: idx < selectedChecks.length - 1 ? "page" : "auto",
                margin: 0,
                padding: 0,
              }}
            >
              <CheckPrintLeaf
                check={{
                  id: chk.id,
                  checkNumber: chk.checkNumber,
                  payeeName: chk.payeeName,
                  amount: Number(chk.amount),
                  checkDate: chk.checkDate,
                  memo: chk.memo,
                  voucherRef: chk.paymentVoucher?.voucherNo,
                  bankName: chk.bankAccount?.bankName,
                  branchName: customBranchName || chk.bankAccount?.branchName || "",
                  printBranchName: printBranchName && !!(customBranchName || chk.bankAccount?.branchName)?.trim(),
                  accountNumber: chk.bankAccount?.accountNumber,
                  signatories: chk.bankAccount?.signatories,
                  isAccountPayee: isAcPayeeOnly,
                  isNonNegotiable: isNonNegotiable,
                  isBearerStruck: isBearerCrossed,
                }}
                template={activeTemplate}
                showCheckBorder={false}
                isReprint={chk.printCount > 0}
                printCount={chk.printCount}
              />
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

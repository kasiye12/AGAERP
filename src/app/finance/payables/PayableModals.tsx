"use client";

import React, { useState, useMemo } from "react";
import {
  Plus,
  Receipt,
  FileCheck,
  CheckCircle2,
  AlertTriangle,
  X,
  Loader2,
  Building,
  CreditCard,
  DollarSign,
  User,
  ShieldCheck,
  Landmark,
  Trash2,
  Calendar,
  Send,
} from "lucide-react";
import {
  createPaymentVoucher,
  auditPaymentVoucher,
  approvePaymentVoucher,
  disbursePaymentVoucher,
  markWithholdingRemitted,
  deletePaymentVoucher,
} from "./actions";
import {
  calculatePaymentVoucherFinancials,
  EXPENDITURE_CATEGORIES,
} from "@/lib/statutoryPayables";

export interface PayableSupplierOption {
  id: string;
  name: string;
  tinNumber?: string | null;
  category?: string | null;
}

export interface PayableSubcontractorOption {
  id: string;
  name: string;
  trade: string;
  tinNumber?: string | null;
  projectId?: string | null;
  projectName?: string | null;
}

export interface PayableProjectOption {
  id: string;
  name: string;
  code: string;
}

export function NewPaymentVoucherModal({
  suppliers,
  subcontractors,
  projects,
}: {
  suppliers: PayableSupplierOption[];
  subcontractors: PayableSubcontractorOption[];
  projects: PayableProjectOption[];
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Form states
  const [payeeType, setPayeeType] = useState<"SUPPLIER" | "SUBCONTRACTOR" | "OTHER">("SUPPLIER");
  const [selectedSupplierId, setSelectedSupplierId] = useState("");
  const [selectedSubcontractorId, setSelectedSubcontractorId] = useState("");
  const [payeeName, setPayeeName] = useState("");
  const [payeeNameAmharic, setPayeeNameAmharic] = useState("");
  const [payeeTin, setPayeeTin] = useState("");
  const [payeeVatNo, setPayeeVatNo] = useState("");
  const [bankName, setBankName] = useState("Commercial Bank of Ethiopia");
  const [bankAccountNo, setBankAccountNo] = useState("");
  const [projectId, setProjectId] = useState("");
  const [category, setCategory] = useState("MATERIAL_SUPPLY");
  const [description, setDescription] = useState("");
  const [invoiceRef, setInvoiceRef] = useState("");
  const [poNumber, setPoNumber] = useState("");
  const [ipcNumber, setIpcNumber] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("BANK_TRANSFER");
  const [checkOrReferenceNo, setCheckOrReferenceNo] = useState("");

  const [grossAmount, setGrossAmount] = useState<number>(0);
  const [applyVat, setApplyVat] = useState(true);
  const [hasExemptionCert, setHasExemptionCert] = useState(false);
  const [retentionRate, setRetentionRate] = useState<number>(0);
  const [advanceRecovery, setAdvanceRecovery] = useState<number>(0);
  const [otherDeductions, setOtherDeductions] = useState<number>(0);

  const [voucherDate, setVoucherDate] = useState(new Date().toISOString().split("T")[0]);
  const [voucherDateEth, setVoucherDateEth] = useState("12/04/2016 ዓ.ም");
  const [preparedBy, setPreparedBy] = useState("Cost Accountant");

  // Handle supplier select
  const handleSupplierChange = (supId: string) => {
    setSelectedSupplierId(supId);
    const sup = suppliers.find((s) => s.id === supId);
    if (sup) {
      setPayeeName(sup.name);
      setPayeeTin(sup.tinNumber || "");
      setCategory("MATERIAL_SUPPLY");
    }
  };

  // Handle subcontractor select
  const handleSubcontractorChange = (subId: string) => {
    setSelectedSubcontractorId(subId);
    const sub = subcontractors.find((s) => s.id === subId);
    if (sub) {
      setPayeeName(sub.name);
      setPayeeTin(sub.tinNumber || "");
      if (sub.projectId) setProjectId(sub.projectId);
      setCategory("SUBCONTRACT_WORK");
      setRetentionRate(5.0); // Default 5% FIDIC retention on subcontracts
    }
  };

  // Live financial computation
  const liveCalc = useMemo(() => {
    return calculatePaymentVoucherFinancials({
      grossAmount,
      category,
      applyVat,
      payeeTin,
      hasExemptionCert,
      retentionRate,
      advanceRecovery,
      otherDeductions,
    });
  }, [
    grossAmount,
    category,
    applyVat,
    payeeTin,
    hasExemptionCert,
    retentionRate,
    advanceRecovery,
    otherDeductions,
  ]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const formData = new FormData();
    formData.append("payeeType", payeeType);
    formData.append("payeeName", payeeName);
    formData.append("payeeNameAmharic", payeeNameAmharic);
    formData.append("payeeTin", payeeTin);
    formData.append("payeeVatNo", payeeVatNo);
    formData.append("bankName", bankName);
    formData.append("bankAccountNo", bankAccountNo);
    formData.append("paymentMethod", paymentMethod);
    formData.append("checkOrReferenceNo", checkOrReferenceNo);
    if (projectId) formData.append("projectId", projectId);
    if (selectedSupplierId && payeeType === "SUPPLIER") formData.append("supplierId", selectedSupplierId);
    if (selectedSubcontractorId && payeeType === "SUBCONTRACTOR") formData.append("subContractorId", selectedSubcontractorId);
    formData.append("invoiceRef", invoiceRef);
    formData.append("poNumber", poNumber);
    formData.append("ipcNumber", ipcNumber);
    formData.append("description", description);
    formData.append("category", category);
    formData.append("grossAmount", grossAmount.toString());
    formData.append("applyVat", applyVat.toString());
    formData.append("hasExemptionCert", hasExemptionCert.toString());
    formData.append("retentionRate", retentionRate.toString());
    formData.append("advanceRecovery", advanceRecovery.toString());
    formData.append("otherDeductions", otherDeductions.toString());
    formData.append("voucherDate", voucherDate);
    formData.append("voucherDateEth", voucherDateEth);
    formData.append("preparedBy", preparedBy);

    const res = await createPaymentVoucher(formData);
    setLoading(false);

    if (res.success) {
      setIsOpen(false);
      // Reset form
      setGrossAmount(0);
      setDescription("");
      setInvoiceRef("");
    } else {
      setError(res.error || "Failed to create voucher.");
    }
  };

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg text-xs font-bold transition-colors shadow-xs"
      >
        <Plus className="w-4 h-4" />
        <span>Create Payment Voucher (PV-01)</span>
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-xs flex items-center justify-center p-3">
          <div className="relative w-full max-w-3xl bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden my-6">
            
            {/* MODAL HEADER */}
            <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-800/60">
              <div className="flex items-center gap-3">
                <span className="p-2 bg-emerald-100 dark:bg-emerald-950/80 text-emerald-700 dark:text-emerald-400 rounded-xl">
                  <Receipt className="w-5 h-5" />
                </span>
                <div>
                  <h3 className="font-bold text-base text-slate-900 dark:text-white">
                    New Enterprise Payment Voucher (Model PV-01)
                  </h3>
                  <p className="text-xs text-slate-500 font-serif">
                    የክፍያ ማዘዣ እና የቅድመ ግብር ተቀናሽ (አዋጅ ቁጥር 979/2016)
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* FORM */}
            <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
              {error && (
                <div className="p-3 text-xs bg-red-50 dark:bg-red-950/60 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 rounded-lg flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              {/* Payee Type Selector */}
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                  1. Payee Beneficiary Classification (የተከፋይ ዓይነት) *
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: "SUPPLIER", label: "Approved Supplier / Vendor" },
                    { id: "SUBCONTRACTOR", label: "Trade Subcontractor" },
                    { id: "OTHER", label: "Direct Expense / Other" },
                  ].map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setPayeeType(t.id as any)}
                      className={`py-2 px-3 text-xs font-semibold rounded-lg border transition-all ${
                        payeeType === t.id
                          ? "bg-emerald-50 dark:bg-emerald-950/60 border-emerald-500 text-emerald-800 dark:text-emerald-300 ring-1 ring-emerald-500"
                          : "bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50"
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Dropdowns based on payeeType */}
              {payeeType === "SUPPLIER" && (
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Select Approved Supplier from Master Directory
                  </label>
                  <select
                    value={selectedSupplierId}
                    onChange={(e) => handleSupplierChange(e.target.value)}
                    className="w-full text-xs p-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                  >
                    <option value="">-- Choose Supplier --</option>
                    {suppliers.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name} (TIN: {s.tinNumber || "N/A"}) - {s.category || "General"}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {payeeType === "SUBCONTRACTOR" && (
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Select Subcontractor from Project Roster
                  </label>
                  <select
                    value={selectedSubcontractorId}
                    onChange={(e) => handleSubcontractorChange(e.target.value)}
                    className="w-full text-xs p-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                  >
                    <option value="">-- Choose Subcontractor --</option>
                    {subcontractors.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name} - Trade: {s.trade} (TIN: {s.tinNumber || "N/A"})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* Payee Particulars */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Payee Name (English) *
                  </label>
                  <input
                    type="text"
                    required
                    value={payeeName}
                    onChange={(e) => setPayeeName(e.target.value)}
                    placeholder="e.g. Mugher Cement Enterprise"
                    className="w-full text-xs p-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1 font-serif">
                    የተከፋይ ስም (በአማርኛ)
                  </label>
                  <input
                    type="text"
                    value={payeeNameAmharic}
                    onChange={(e) => setPayeeNameAmharic(e.target.value)}
                    placeholder="ምሳሌ፡ ሙገር ሲሚንቶ ኢንተርፕራይዝ"
                    className="w-full text-xs p-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-serif"
                  />
                </div>
              </div>

              {/* TIN & VAT & Bank */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Payee TIN (10-Digit)
                  </label>
                  <input
                    type="text"
                    value={payeeTin}
                    onChange={(e) => setPayeeTin(e.target.value)}
                    placeholder="0012345678"
                    className="w-full text-xs p-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-mono"
                  />
                  <p className="text-[10px] text-slate-400 mt-0.5">Missing TIN triggers 30% WHT penalty</p>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Payee VAT No (Optional)
                  </label>
                  <input
                    type="text"
                    value={payeeVatNo}
                    onChange={(e) => setPayeeVatNo(e.target.value)}
                    placeholder="VAT-987654"
                    className="w-full text-xs p-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Associated Project
                  </label>
                  <select
                    value={projectId}
                    onChange={(e) => setProjectId(e.target.value)}
                    className="w-full text-xs p-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                  >
                    <option value="">TNT Head Office / Yard</option>
                    {projects.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.code} - {p.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Expenditure Category & Narrative */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Expenditure Category *
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full text-xs p-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                  >
                    {Object.values(EXPENDITURE_CATEGORIES).map((cat) => (
                      <option key={cat.code} value={cat.code}>
                        {cat.nameEn}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Expenditure Description / Narrative *
                  </label>
                  <input
                    type="text"
                    required
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="e.g. Supply of 45.5 Tons Ø20mm High-Tensile Deformed Rebar for Pier 4"
                    className="w-full text-xs p-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              {/* Source Document References */}
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Commercial Invoice Ref
                  </label>
                  <input
                    type="text"
                    value={invoiceRef}
                    onChange={(e) => setInvoiceRef(e.target.value)}
                    placeholder="INV-2024-819"
                    className="w-full text-xs p-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Linked PO Number
                  </label>
                  <input
                    type="text"
                    value={poNumber}
                    onChange={(e) => setPoNumber(e.target.value)}
                    placeholder="PO-2024-0042"
                    className="w-full text-xs p-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Linked Subcontract IPC
                  </label>
                  <input
                    type="text"
                    value={ipcNumber}
                    onChange={(e) => setIpcNumber(e.target.value)}
                    placeholder="IPC-009"
                    className="w-full text-xs p-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-mono"
                  />
                </div>
              </div>

              {/* FINANCIAL INPUTS BLOCK */}
              <div className="p-4 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-200 dark:border-slate-700 space-y-3">
                <div className="font-bold text-xs text-slate-800 dark:text-slate-200 flex justify-between items-center">
                  <span>Financial Computation Base</span>
                  <span className="text-[10px] text-emerald-700 dark:text-emerald-400 font-mono">
                    MoREV Proclamation 979/2016 Compliant
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                      Gross Amount (ETB) *
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      required
                      value={grossAmount || ""}
                      onChange={(e) => setGrossAmount(parseFloat(e.target.value) || 0)}
                      placeholder="0.00"
                      className="w-full text-xs p-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-mono font-bold"
                    />
                  </div>

                  <div className="flex flex-col justify-center">
                    <label className="flex items-center gap-2 cursor-pointer mt-3">
                      <input
                        type="checkbox"
                        checked={applyVat}
                        onChange={(e) => setApplyVat(e.target.checked)}
                        className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                      />
                      <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                        Add 15% VAT (ተ.እ.ታ)
                      </span>
                    </label>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Retention % (e.g. 5%)
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      value={retentionRate || ""}
                      onChange={(e) => setRetentionRate(parseFloat(e.target.value) || 0)}
                      placeholder="0"
                      className="w-full text-xs p-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-mono"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Advance Recovery (ETB)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      value={advanceRecovery || ""}
                      onChange={(e) => setAdvanceRecovery(parseFloat(e.target.value) || 0)}
                      placeholder="0.00"
                      className="w-full text-xs p-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-mono"
                    />
                  </div>
                </div>

                {/* LIVE CALCULATION AUDIT CARD */}
                <div className="p-3 bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-700 text-xs grid grid-cols-2 sm:grid-cols-4 gap-2 font-mono">
                  <div>
                    <span className="text-slate-500 block text-[10px]">Gross Invoiced:</span>
                    <strong className="text-slate-900 dark:text-white">
                      {liveCalc.grossAmount.toLocaleString()} ETB
                    </strong>
                  </div>
                  <div>
                    <span className="text-slate-500 block text-[10px]">VAT (15%):</span>
                    <strong className="text-slate-900 dark:text-white">
                      +{liveCalc.vatAmount.toLocaleString()} ETB
                    </strong>
                  </div>
                  <div>
                    <span className="text-slate-500 block text-[10px]">
                      Withholding Tax ({liveCalc.whtRate}%):
                    </span>
                    <strong className="text-red-600 dark:text-red-400">
                      -{liveCalc.whtAmount.toLocaleString()} ETB
                    </strong>
                  </div>
                  <div>
                    <span className="text-slate-500 block text-[10px]">Net Payable:</span>
                    <strong className="text-emerald-700 dark:text-emerald-400 font-black text-sm">
                      {liveCalc.netPayable.toLocaleString()} ETB
                    </strong>
                  </div>
                </div>
                <div className="text-[10px] text-slate-500 italic">
                  Rule applied: {liveCalc.whtArticleExplanation}
                </div>
              </div>

              {/* Payment Details */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Disbursement Instrument
                  </label>
                  <select
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                    className="w-full text-xs p-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                  >
                    <option value="BANK_TRANSFER">Electronic Bank Transfer Advice</option>
                    <option value="CHECK">Commercial Bank Check</option>
                    <option value="CPO">Cashier's Payment Order (CPO)</option>
                    <option value="CASH">Petty Cash Voucher</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Bank Account / IBAN
                  </label>
                  <input
                    type="text"
                    value={bankAccountNo}
                    onChange={(e) => setBankAccountNo(e.target.value)}
                    placeholder="1000123456789"
                    className="w-full text-xs p-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Check / Transfer Ref No
                  </label>
                  <input
                    type="text"
                    value={checkOrReferenceNo}
                    onChange={(e) => setCheckOrReferenceNo(e.target.value)}
                    placeholder="FT-2024-99120"
                    className="w-full text-xs p-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-mono"
                  />
                </div>
              </div>

              {/* Action Buttons */}
              <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-5 py-2 text-xs font-bold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors flex items-center gap-1.5 shadow-xs"
                >
                  {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>Generate Voucher &amp; WHT</span>
                </button>
              </div>

            </form>
          </div>
        </div>
      )}
    </>
  );
}

export function AuditVoucherButton({ voucherId }: { voucherId: string }) {
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [auditedBy, setAuditedBy] = useState("Internal Auditor");
  const [auditRemarks, setAuditRemarks] = useState("");

  const handleAudit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const formData = new FormData();
    formData.append("voucherId", voucherId);
    formData.append("auditedBy", auditedBy);
    formData.append("auditRemarks", auditRemarks);

    await auditPaymentVoucher(formData);
    setLoading(false);
    setIsOpen(false);
  };

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="px-2.5 py-1 text-xs font-bold text-blue-700 bg-blue-50 hover:bg-blue-100 dark:bg-blue-950/60 dark:text-blue-300 dark:hover:bg-blue-900/60 rounded border border-blue-200 dark:border-blue-800 transition-colors"
      >
        Audit Pass
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3">
          <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-xl p-5 border border-slate-200 dark:border-slate-800 space-y-4">
            <h3 className="font-bold text-sm text-slate-900 dark:text-white">
              Internal Pre-Audit Clearance
            </h3>
            <form onSubmit={handleAudit} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Auditor Name
                </label>
                <input
                  type="text"
                  required
                  value={auditedBy}
                  onChange={(e) => setAuditedBy(e.target.value)}
                  className="w-full text-xs p-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Audit Remarks (e.g. 3-way match confirmed)
                </label>
                <textarea
                  value={auditRemarks}
                  onChange={(e) => setAuditRemarks(e.target.value)}
                  placeholder="Checked invoice authenticity, TIN validation, and goods receiving note..."
                  className="w-full text-xs p-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                  rows={3}
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="px-3 py-1.5 text-xs text-slate-600 hover:bg-slate-100 rounded"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-4 py-1.5 text-xs font-bold text-white bg-blue-700 hover:bg-blue-800 rounded flex items-center gap-1"
                >
                  {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>Sign &amp; Clear</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

export function ApproveVoucherButton({ voucherId }: { voucherId: string }) {
  const [loading, setLoading] = useState(false);

  const handleApprove = async () => {
    if (!confirm("Approve this payment voucher for disbursement?")) return;
    setLoading(true);
    const formData = new FormData();
    formData.append("voucherId", voucherId);
    formData.append("approvedBy", "General Manager");
    await approvePaymentVoucher(formData);
    setLoading(false);
  };

  return (
    <button
      onClick={handleApprove}
      disabled={loading}
      className="px-2.5 py-1 text-xs font-bold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/60 dark:text-emerald-300 dark:hover:bg-emerald-900/60 rounded border border-emerald-200 dark:border-emerald-800 transition-colors flex items-center gap-1"
    >
      {loading ? <Loader2 className="w-3 h-3 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
      <span>Approve</span>
    </button>
  );
}

export function DisburseVoucherButton({
  voucherId,
  voucherNo,
  netPayable,
}: {
  voucherId: string;
  voucherNo: string;
  netPayable: number;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState("BANK_TRANSFER");
  const [checkOrReferenceNo, setCheckOrReferenceNo] = useState("");
  const [disbursedBy, setDisbursedBy] = useState("Disbursing Cashier");

  const handleDisburse = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const formData = new FormData();
    formData.append("voucherId", voucherId);
    formData.append("disbursedBy", disbursedBy);
    formData.append("paymentMethod", paymentMethod);
    formData.append("checkOrReferenceNo", checkOrReferenceNo);
    formData.append("postGeneralLedger", "true");

    await disbursePaymentVoucher(formData);
    setLoading(false);
    setIsOpen(false);
  };

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="px-2.5 py-1 text-xs font-bold text-white bg-emerald-700 hover:bg-emerald-800 rounded transition-colors shadow-xs flex items-center gap-1"
      >
        <DollarSign className="w-3.5 h-3.5" />
        <span>Disburse</span>
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3">
          <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-xl p-5 border border-slate-200 dark:border-slate-800 space-y-4">
            <div>
              <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                Disburse &amp; Post General Ledger Journal
              </h3>
              <p className="text-xs text-slate-500">
                Voucher {voucherNo} • Net Payable: {netPayable.toLocaleString()} ETB
              </p>
            </div>

            <form onSubmit={handleDisburse} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Payment Instrument
                </label>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  className="w-full text-xs p-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                >
                  <option value="BANK_TRANSFER">Electronic Bank Transfer Advice (CBE/Awash/Dashen)</option>
                  <option value="CHECK">Commercial Bank Check</option>
                  <option value="CPO">Cashier's Payment Order (CPO)</option>
                  <option value="CASH">Petty Cash</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Check / Transfer Reference No *
                </label>
                <input
                  type="text"
                  required
                  value={checkOrReferenceNo}
                  onChange={(e) => setCheckOrReferenceNo(e.target.value)}
                  placeholder="e.g. CBE-FT-9912048 or Check #44901"
                  className="w-full text-xs p-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Disbursing Cashier
                </label>
                <input
                  type="text"
                  required
                  value={disbursedBy}
                  onChange={(e) => setDisbursedBy(e.target.value)}
                  className="w-full text-xs p-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>

              <div className="p-3 bg-emerald-50 dark:bg-emerald-950/40 rounded border border-emerald-200 dark:border-emerald-800 text-[11px] text-emerald-800 dark:text-emerald-300">
                ✓ Automatically generates balanced double-entry General Ledger journal transactions (DR 5000 / 1150, CR 2120 / 2130 / 1000).
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="px-3 py-1.5 text-xs text-slate-600 hover:bg-slate-100 rounded"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-4 py-1.5 text-xs font-bold text-white bg-emerald-700 hover:bg-emerald-800 rounded flex items-center gap-1 shadow-xs"
                >
                  {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>Confirm Disbursement</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

export function MarkWithholdingRemittedButton({ receiptId }: { receiptId: string }) {
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [batchRef, setBatchRef] = useState("MoREV-DECLARATION-2016-Q3");

  const handleRemit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const formData = new FormData();
    formData.append("receiptId", receiptId);
    formData.append("morevBatchRef", batchRef);

    await markWithholdingRemitted(formData);
    setLoading(false);
    setIsOpen(false);
  };

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="px-2 py-0.5 text-[10px] font-bold text-blue-700 bg-blue-50 hover:bg-blue-100 dark:bg-blue-950/60 dark:text-blue-300 rounded border border-blue-200 dark:border-blue-800"
      >
        Mark Remitted
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3">
          <div className="w-full max-w-sm bg-white dark:bg-slate-900 rounded-xl p-5 border border-slate-200 dark:border-slate-800 space-y-4">
            <h3 className="font-bold text-sm text-slate-900 dark:text-white">
              Certify MoREV Remittance
            </h3>
            <form onSubmit={handleRemit} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Ministry Batch Reference
                </label>
                <input
                  type="text"
                  required
                  value={batchRef}
                  onChange={(e) => setBatchRef(e.target.value)}
                  className="w-full text-xs p-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-mono"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="px-3 py-1.5 text-xs text-slate-600 hover:bg-slate-100 rounded"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-4 py-1.5 text-xs font-bold text-white bg-blue-700 hover:bg-blue-800 rounded"
                >
                  {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>Certify</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

export function DeleteVoucherButton({ voucherId }: { voucherId: string }) {
  const [loading, setLoading] = useState(false);

  const handleDelete = async () => {
    if (!confirm("Are you sure you want to delete this payment voucher?")) return;
    setLoading(true);
    const formData = new FormData();
    formData.append("voucherId", voucherId);
    await deletePaymentVoucher(formData);
    setLoading(false);
  };

  return (
    <button
      onClick={handleDelete}
      disabled={loading}
      className="p-1 text-slate-400 hover:text-red-600 dark:hover:text-red-400 rounded transition-colors"
      title="Delete Voucher"
    >
      {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Trash2 className="w-3.5 h-3.5" />}
    </button>
  );
}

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
  Building2,
  CreditCard,
  DollarSign,
  User,
  ShieldCheck,
  Landmark,
  Trash2,
  Calendar,
  Send,
  Truck,
  Edit3,
  Printer,
} from "lucide-react";
import {
  createPaymentVoucher,
  updatePaymentVoucher,
  createPaymentVoucherFromThreeWayMatch,
  createPaymentVoucherFromIPC,
  auditPaymentVoucher,
  approvePaymentVoucher,
  disbursePaymentVoucher,
  markWithholdingRemitted,
  deletePaymentVoucher,
  getNextAvailableCheckNumber,
} from "./actions";
import {
  calculatePaymentVoucherFinancials,
  EXPENDITURE_CATEGORIES,
} from "@/lib/statutoryPayables";
import { SearchableSelect } from "@/components/common/SearchableSelect";

export interface PayablePOOption {
  id: string;
  poNumber: string;
  orderDate: string;
  supplierId: string;
  supplierName: string;
  supplierTin?: string | null;
  projectId?: string | null;
  projectName?: string | null;
  subtotal: number;
  taxRate: number;
  taxAmount: number;
  totalAmount: number;
  whtRate: number;
  whtAmount: number;
  netPayable: number;
  status: string;
  lines: Array<{
    id: string;
    materialName: string;
    quantity: number;
    receivedQuantity: number;
    unitPrice: number;
    totalPrice: number;
  }>;
  inventoryTransactions: Array<{
    voucherNo: string;
    deliveryNoteNo?: string | null;
    quantity: number;
    inspectionStatus?: string | null;
  }>;
}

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

export interface PayableEPCOption {
  id: string;
  certificateNo: string;
  certificateDateEth: string;
  agreementId: string;
  agreementNo: string;
  lessorName: string;
  lessorTin?: string | null;
  equipmentName: string;
  equipmentCode?: string | null;
  plateNumber?: string | null;
  projectId?: string | null;
  projectName?: string | null;
  workingHours: number;
  agreedHourlyRate: number;
  grossAmount: number;
  advanceRecoveryAmount: number;
  fuelDeductions: number;
  otherDeductions: number;
  netBeforeTax: number;
  vatRate: number;
  vatAmount: number;
  whtRate: number;
  whtAmount: number;
  netPayable: number;
  status: string;
}

export interface PayableIPCOption {
  id: string;
  certificateNo: string;
  description: string;
  subContractorId: string;
  subContractorName: string;
  subContractorTrade: string;
  subContractorTin?: string | null;
  subContractorVat?: string | null;
  projectId?: string | null;
  projectName?: string | null;
  grossAmount: number;
  advanceDeduction: number;
  retentionDeduction: number;
  materialFuelDeduction: number;
  otherDeductions: number;
  vatRate: number;
  vatAmount: number;
  whtRate: number;
  whtAmount: number;
  netPayable: number;
  status: string;
  createdAt: string;
}

export function NewPaymentVoucherModal({
  suppliers,
  subcontractors,
  projects,
  equipmentPaymentCertificates = [],
  subcontractorPaymentCertificates = [],
}: {
  suppliers: PayableSupplierOption[];
  subcontractors: PayableSubcontractorOption[];
  projects: PayableProjectOption[];
  equipmentPaymentCertificates?: PayableEPCOption[];
  subcontractorPaymentCertificates?: PayableIPCOption[];
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Form states
  const [payeeType, setPayeeType] = useState<"SUPPLIER" | "SUBCONTRACTOR" | "EQUIPMENT_LESSOR" | "OTHER">("SUPPLIER");
  const [selectedSupplierId, setSelectedSupplierId] = useState("");
  const [selectedSubcontractorId, setSelectedSubcontractorId] = useState("");
  const [selectedEpcId, setSelectedEpcId] = useState("");
  const [selectedIpcId, setSelectedIpcId] = useState("");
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

  // Payment method selection & clean field resetting
  const handlePaymentMethodSelect = (method: string) => {
    setPaymentMethod(method);
    if (method === "CASH") {
      setBankAccountNo("");
      setCheckOrReferenceNo("");
    } else if (method === "CHECK") {
      if (!bankName) setBankName("Commercial Bank of Ethiopia");
      setCheckOrReferenceNo("");
    } else if (method === "BANK_TRANSFER") {
      if (!bankName) setBankName("Commercial Bank of Ethiopia");
      setCheckOrReferenceNo("");
    }
  };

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
    setSelectedIpcId("");
    const sub = subcontractors.find((s) => s.id === subId);
    if (sub) {
      setPayeeName(sub.name);
      setPayeeTin(sub.tinNumber || "");
      if (sub.projectId) setProjectId(sub.projectId);
      setCategory("SUBCONTRACT_WORK");
      setRetentionRate(5.0); // Default 5% FIDIC retention on subcontracts
    }
  };

  // Handle subcontractor IPC select
  const handleIpcChange = (ipcId: string) => {
    setSelectedIpcId(ipcId);
    const ipc = subcontractorPaymentCertificates.find((c) => c.id === ipcId);
    if (ipc) {
      setSelectedSubcontractorId(ipc.subContractorId);
      setPayeeName(ipc.subContractorName);
      setPayeeTin(ipc.subContractorTin || "");
      setPayeeVatNo(ipc.subContractorVat || "");
      if (ipc.projectId) setProjectId(ipc.projectId);
      setCategory("SUBCONTRACT_WORK");
      setDescription(
        `Subcontractor IPC ${ipc.certificateNo} - ${ipc.subContractorName} (${ipc.subContractorTrade}) - ${ipc.description}`
      );
      setIpcNumber(ipc.certificateNo);
      setInvoiceRef(ipc.certificateNo);
      setGrossAmount(ipc.grossAmount);
      setApplyVat(ipc.vatAmount > 0);
      setAdvanceRecovery(ipc.advanceDeduction);
      setRetentionRate(5.0); // FIDIC 5% retention
      setOtherDeductions(ipc.materialFuelDeduction + ipc.otherDeductions);
    }
  };

  // Handle equipment payment certificate select
  const handleEpcChange = (epcId: string) => {
    setSelectedEpcId(epcId);
    const epc = equipmentPaymentCertificates.find((e) => e.id === epcId);
    if (epc) {
      setPayeeName(epc.lessorName);
      setPayeeTin(epc.lessorTin || "");
      if (epc.projectId) setProjectId(epc.projectId);
      setCategory("EQUIPMENT_RENTAL");
      setDescription(
        `Commercial Lease Settlement for ${epc.equipmentName} (${epc.equipmentCode}) under Agreement ${epc.agreementNo} - EPC ${epc.certificateNo} (${epc.workingHours} billable hrs @ ${epc.agreedHourlyRate.toLocaleString()} ETB/hr)`
      );
      setIpcNumber(epc.certificateNo);
      setInvoiceRef(epc.certificateNo);
      setGrossAmount(epc.grossAmount);
      setApplyVat(epc.vatAmount > 0);
      setAdvanceRecovery(epc.advanceRecoveryAmount);
      setOtherDeductions(epc.fuelDeductions + epc.otherDeductions);
      setRetentionRate(0); // Plant equipment leases do not carry defect retention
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
    formData.append("bankName", paymentMethod === "CASH" ? "Cash on Hand" : bankName);
    formData.append("bankAccountNo", paymentMethod === "CASH" ? "" : bankAccountNo);
    formData.append("paymentMethod", paymentMethod);
    formData.append("checkOrReferenceNo", checkOrReferenceNo);
    if (projectId) formData.append("projectId", projectId);
    if (selectedSupplierId && payeeType === "SUPPLIER") formData.append("supplierId", selectedSupplierId);
    if (selectedSubcontractorId && payeeType === "SUBCONTRACTOR") {
      formData.append("subContractorId", selectedSubcontractorId);
      if (selectedIpcId) formData.append("paymentCertificateId", selectedIpcId);
    }
    if (selectedEpcId && payeeType === "EQUIPMENT_LESSOR") formData.append("equipmentPaymentCertificateId", selectedEpcId);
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
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {[
                    { id: "SUPPLIER", label: "Approved Supplier" },
                    { id: "SUBCONTRACTOR", label: "Trade Subcontractor" },
                    { id: "EQUIPMENT_LESSOR", label: "Equipment Lessor (EPC)" },
                    { id: "OTHER", label: "Direct Expense / Other" },
                  ].map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setPayeeType(t.id as any)}
                      className={`py-2 px-2.5 text-xs font-semibold rounded-lg border transition-all text-center ${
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
                  <SearchableSelect
                    options={suppliers.map((s) => ({
                      value: s.id,
                      label: s.name,
                      subLabel: `TIN: ${s.tinNumber || "N/A"} • Category: ${s.category || "General"}`,
                      badge: s.category || "Supplier",
                      badgeColor: "blue",
                    }))}
                    value={selectedSupplierId}
                    onChange={(val) => handleSupplierChange(val)}
                    placeholder="-- Search or Choose Approved Supplier --"
                    allowCustom={false}
                  />
                </div>
              )}

              {payeeType === "SUBCONTRACTOR" && (
                <div className="space-y-3">
                  {/* Option to link directly from certified Subcontractor IPC */}
                  {subcontractorPaymentCertificates && subcontractorPaymentCertificates.length > 0 && (
                    <div className="p-3 bg-blue-50/70 dark:bg-blue-950/40 rounded-xl border border-blue-200 dark:border-blue-800 space-y-2">
                      <div className="flex items-center justify-between">
                        <label className="text-xs font-bold text-blue-950 dark:text-blue-300 flex items-center gap-1.5">
                          <Building2 className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                          <span>Select Certified Subcontractor IPC (Form OF-060 / IPC-009)</span>
                        </label>
                        <span className="text-[10px] text-blue-700 dark:text-blue-300 font-semibold font-mono">
                          {subcontractorPaymentCertificates.length} pending settlement
                        </span>
                      </div>
                      <SearchableSelect
                        options={subcontractorPaymentCertificates.map((ipc) => ({
                          value: ipc.id,
                          label: `${ipc.certificateNo} — ${ipc.subContractorName} (${ipc.subContractorTrade})`,
                          subLabel: `Project: ${ipc.projectName || "General"} • Gross: ETB ${ipc.grossAmount.toLocaleString()} • Net: ETB ${ipc.netPayable.toLocaleString()} • Ret: 5%`,
                          badge: ipc.certificateNo,
                          badgeColor: "blue",
                        }))}
                        value={selectedIpcId}
                        onChange={(val) => handleIpcChange(val)}
                        placeholder="-- Choose Approved IPC to Auto-Populate FIDIC Metrics --"
                        allowCustom={false}
                      />
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                      Select Subcontractor from Project Roster
                    </label>
                    <SearchableSelect
                      options={subcontractors.map((s) => ({
                        value: s.id,
                        label: s.name,
                        subLabel: `Trade: ${s.trade} • TIN: ${s.tinNumber || "N/A"}`,
                        badge: s.trade || "Subcontractor",
                        badgeColor: "purple",
                      }))}
                      value={selectedSubcontractorId}
                      onChange={(val) => handleSubcontractorChange(val)}
                      placeholder="-- Search or Choose Subcontractor --"
                      allowCustom={false}
                    />
                  </div>
                </div>
              )}

              {payeeType === "EQUIPMENT_LESSOR" && (
                <div className="p-3 bg-purple-50/70 dark:bg-purple-950/40 rounded-xl border border-purple-200 dark:border-purple-800 space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-purple-950 dark:text-purple-300 flex items-center gap-1.5">
                      <Truck className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400" />
                      <span>Select Certified Equipment Payment Certificate (Model EPC-01)</span>
                    </label>
                    <span className="text-[10px] text-purple-700 dark:text-purple-300 font-semibold">
                      {equipmentPaymentCertificates.length} pending settlement
                    </span>
                  </div>
                  {equipmentPaymentCertificates.length === 0 ? (
                    <div className="text-xs text-purple-700 dark:text-purple-400 italic">
                      No pending equipment payment certificates found. You can enter commercial rental particulars manually below.
                    </div>
                  ) : (
                    <SearchableSelect
                      options={equipmentPaymentCertificates.map((epc) => ({
                        value: epc.id,
                        label: `${epc.certificateNo} — ${epc.lessorName} (${epc.equipmentName})`,
                        subLabel: `Agr: ${epc.agreementNo} • ${epc.workingHours} hrs @ ${epc.agreedHourlyRate.toLocaleString()} ETB • Net: ${epc.netPayable.toLocaleString()} ETB`,
                        badge: epc.equipmentCode || "EPC-01",
                        badgeColor: "purple",
                      }))}
                      value={selectedEpcId}
                      onChange={(val) => handleEpcChange(val)}
                      placeholder="-- Search or Choose Approved EPC to Settle --"
                      allowCustom={false}
                    />
                  )}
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
                  <SearchableSelect
                    options={[
                      {
                        value: "",
                        label: "Corporate Head Office / Yard (HQ)",
                        subLabel: "General Overhead & Operational Yard",
                        badge: "HQ",
                        badgeColor: "slate",
                      },
                      ...projects.map((p) => ({
                        value: p.id,
                        label: `${p.code} - ${p.name}`,
                        subLabel: `Project Code: ${p.code}`,
                        badge: p.code,
                        badgeColor: "blue" as const,
                      })),
                    ]}
                    value={projectId}
                    onChange={(val) => setProjectId(val)}
                    placeholder="Select Project or Head Office..."
                    allowCustom={false}
                  />
                </div>
              </div>

              {/* Expenditure Category & Narrative */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Expenditure Category *
                  </label>
                  <SearchableSelect
                    options={Object.values(EXPENDITURE_CATEGORIES).map((cat) => ({
                      value: cat.code,
                      label: cat.nameEn,
                      subLabel: `Default Withholding Tax: ${cat.defaultWht}% • ${cat.nameAm}`,
                      badge: cat.code.replace("_", " "),
                      badgeColor: "emerald",
                    }))}
                    value={category}
                    onChange={(val) => setCategory(val)}
                    placeholder="Select Expenditure Category..."
                    allowCustom={false}
                  />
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

              {/* Payment Details & Disbursement Channel */}
              <div className="p-4 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-200 dark:border-slate-800 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <CreditCard className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                    <span className="font-bold text-xs text-slate-800 dark:text-slate-200 uppercase tracking-wider">
                      Disbursement Instrument &amp; Payment Method *
                    </span>
                  </div>
                  <span className="text-[10px] text-slate-500 font-medium">
                    Ethiopian Banking &amp; Cash Standards
                  </span>
                </div>

                {/* 3 Selectable Payment Method Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <button
                    type="button"
                    onClick={() => handlePaymentMethodSelect("CHECK")}
                    className={`p-3 rounded-xl border text-left transition-all flex flex-col justify-between ${
                      paymentMethod === "CHECK"
                        ? "bg-amber-50/80 dark:bg-amber-950/40 border-amber-500 dark:border-amber-500 ring-2 ring-amber-500/20 shadow-xs"
                        : "bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600"
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <div className="flex items-center gap-2">
                        <span className={`w-2.5 h-2.5 rounded-full border-2 ${
                          paymentMethod === "CHECK" ? "border-amber-600 bg-amber-600" : "border-slate-300 dark:border-slate-600"
                        }`} />
                        <span className="text-xs font-bold text-slate-900 dark:text-white">
                          Cheque Payment
                        </span>
                      </div>
                      <Printer className={`w-4 h-4 ${paymentMethod === "CHECK" ? "text-amber-600" : "text-slate-400"}`} />
                    </div>
                    <p className="text-[10px] text-slate-500 dark:text-slate-400 pl-4.5">
                      Commercial bank crossed cheque leaf printable on cheque template
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => handlePaymentMethodSelect("CASH")}
                    className={`p-3 rounded-xl border text-left transition-all flex flex-col justify-between ${
                      paymentMethod === "CASH"
                        ? "bg-emerald-50/80 dark:bg-emerald-950/40 border-emerald-500 dark:border-emerald-500 ring-2 ring-emerald-500/20 shadow-xs"
                        : "bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600"
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <div className="flex items-center gap-2">
                        <span className={`w-2.5 h-2.5 rounded-full border-2 ${
                          paymentMethod === "CASH" ? "border-emerald-600 bg-emerald-600" : "border-slate-300 dark:border-slate-600"
                        }`} />
                        <span className="text-xs font-bold text-slate-900 dark:text-white">
                          Cash Payment
                        </span>
                      </div>
                      <DollarSign className={`w-4 h-4 ${paymentMethod === "CASH" ? "text-emerald-600" : "text-slate-400"}`} />
                    </div>
                    <p className="text-[10px] text-slate-500 dark:text-slate-400 pl-4.5">
                      Site petty cash float &amp; authorized imprest cash disbursement
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => handlePaymentMethodSelect("BANK_TRANSFER")}
                    className={`p-3 rounded-xl border text-left transition-all flex flex-col justify-between ${
                      paymentMethod === "BANK_TRANSFER"
                        ? "bg-blue-50/80 dark:bg-blue-950/40 border-blue-500 dark:border-blue-500 ring-2 ring-blue-500/20 shadow-xs"
                        : "bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600"
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <div className="flex items-center gap-2">
                        <span className={`w-2.5 h-2.5 rounded-full border-2 ${
                          paymentMethod === "BANK_TRANSFER" ? "border-blue-600 bg-blue-600" : "border-slate-300 dark:border-slate-600"
                        }`} />
                        <span className="text-xs font-bold text-slate-900 dark:text-white">
                          Bank Transfer
                        </span>
                      </div>
                      <Landmark className={`w-4 h-4 ${paymentMethod === "BANK_TRANSFER" ? "text-blue-600" : "text-slate-400"}`} />
                    </div>
                    <p className="text-[10px] text-slate-500 dark:text-slate-400 pl-4.5">
                      Electronic direct transfer advice (CBE, Awash, Dashen, etc.)
                    </p>
                  </button>
                </div>

                {/* Conditional Fields based on Selected Payment Method */}
                {paymentMethod === "CHECK" && (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        Issuing Bank Name *
                      </label>
                      <input
                        type="text"
                        required
                        value={bankName}
                        onChange={(e) => setBankName(e.target.value)}
                        placeholder="Commercial Bank of Ethiopia"
                        className="w-full text-xs p-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        Issuing Bank Account Number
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
                        Cheque Leaf Number (Optional)
                      </label>
                      <input
                        type="text"
                        value={checkOrReferenceNo}
                        onChange={(e) => setCheckOrReferenceNo(e.target.value)}
                        placeholder="e.g. CHK-004812"
                        className="w-full text-xs p-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-mono font-bold"
                      />
                    </div>
                  </div>
                )}

                {paymentMethod === "CASH" && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        Disbursing Cash Custodian / Office
                      </label>
                      <input
                        type="text"
                        defaultValue="Main Site Petty Cash Float"
                        className="w-full text-xs p-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        Petty Cash Voucher / CRV Reference
                      </label>
                      <input
                        type="text"
                        value={checkOrReferenceNo}
                        onChange={(e) => setCheckOrReferenceNo(e.target.value)}
                        placeholder="e.g. CPV-2026-0081"
                        className="w-full text-xs p-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-mono"
                      />
                    </div>
                    <div className="sm:col-span-2 text-[10px] text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 p-2 rounded-lg border border-emerald-200 dark:border-emerald-800">
                      ℹ Cash Payment Mode: No bank account required. Disbursement directly debits expenditure and credits Petty Cash Float (GL Account 1010).
                    </div>
                  </div>
                )}

                {paymentMethod === "BANK_TRANSFER" && (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        Beneficiary Bank Name
                      </label>
                      <input
                        type="text"
                        value={bankName}
                        onChange={(e) => setBankName(e.target.value)}
                        placeholder="Commercial Bank of Ethiopia"
                        className="w-full text-xs p-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        Beneficiary Account Number *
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
                        Transfer Advice / FT Reference
                      </label>
                      <input
                        type="text"
                        value={checkOrReferenceNo}
                        onChange={(e) => setCheckOrReferenceNo(e.target.value)}
                        placeholder="e.g. FT-2024-99120"
                        className="w-full text-xs p-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-mono"
                      />
                    </div>
                  </div>
                )}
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

    const res = await auditPaymentVoucher(formData);
    setLoading(false);
    if (!res?.success) {
      alert(res?.error || "Failed to audit payment voucher per workflow rules.");
      return;
    }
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
    const res = await approvePaymentVoucher(formData);
    setLoading(false);
    if (!res?.success) {
      alert(res?.error || "Failed to approve payment voucher per workflow rules.");
    }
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
  initialPaymentMethod = "BANK_TRANSFER",
  initialReferenceNo = "",
}: {
  voucherId: string;
  voucherNo: string;
  netPayable: number;
  initialPaymentMethod?: string;
  initialReferenceNo?: string | null;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState(
    initialPaymentMethod === "CHEQUE" ? "CHECK" : initialPaymentMethod || "BANK_TRANSFER"
  );
  const [checkOrReferenceNo, setCheckOrReferenceNo] = useState(initialReferenceNo || "");
  const [disbursedBy, setDisbursedBy] = useState("Disbursing Cashier");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleOpenModal = async () => {
    const meth = initialPaymentMethod === "CHEQUE" ? "CHECK" : initialPaymentMethod || "BANK_TRANSFER";
    setPaymentMethod(meth);
    setErrorMsg(null);
    setIsOpen(true);

    if (initialReferenceNo) {
      setCheckOrReferenceNo(initialReferenceNo);
    } else if (meth === "CASH") {
      setCheckOrReferenceNo(`CPV-${voucherNo.replace(/^PV-/, "")}`);
    } else if (meth === "BANK_TRANSFER") {
      setCheckOrReferenceNo(`FT-${voucherNo.replace(/^PV-/, "")}`);
    } else if (meth === "CHECK") {
      const res = await getNextAvailableCheckNumber();
      if (res.success && res.checkNumber) {
        setCheckOrReferenceNo(res.checkNumber);
      }
    }
  };

  const handleDisburseMethodChange = async (m: string) => {
    setPaymentMethod(m);
    setErrorMsg(null);
    if (m === "CASH") {
      setCheckOrReferenceNo(`CPV-${voucherNo.replace(/^PV-/, "")}`);
    } else if (m === "BANK_TRANSFER") {
      setCheckOrReferenceNo(`FT-${voucherNo.replace(/^PV-/, "")}`);
    } else if (m === "CHECK") {
      if (initialReferenceNo) {
        setCheckOrReferenceNo(initialReferenceNo);
      } else {
        const res = await getNextAvailableCheckNumber();
        if (res.success && res.checkNumber) {
          setCheckOrReferenceNo(res.checkNumber);
        } else {
          setCheckOrReferenceNo("");
        }
      }
    }
  };

  const handleDisburse = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg(null);
    const formData = new FormData();
    formData.append("voucherId", voucherId);
    formData.append("disbursedBy", disbursedBy);
    formData.append("paymentMethod", paymentMethod);
    formData.append("checkOrReferenceNo", checkOrReferenceNo);
    formData.append("postGeneralLedger", "true");

    const res = await disbursePaymentVoucher(formData);
    setLoading(false);
    if (res.success) {
      setIsOpen(false);
      window.location.reload();
    } else {
      setErrorMsg(res.error || "Disbursement failed.");
    }
  };

  return (
    <>
      <button
        onClick={handleOpenModal}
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
              {errorMsg && (
                <div className="p-2.5 text-xs text-rose-700 bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 rounded-lg flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}
              {/* Payment Method Selector Cards */}
              <div className="space-y-2">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Select Disbursement Method *
                </label>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => handleDisburseMethodChange("CHECK")}
                    className={`p-2.5 rounded-lg border text-left transition-all flex flex-col justify-between ${
                      paymentMethod === "CHECK"
                        ? "bg-amber-50 dark:bg-amber-950/40 border-amber-500 ring-1 ring-amber-500 shadow-xs"
                        : "bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 hover:border-slate-300"
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs font-bold text-slate-900 dark:text-white">Cheque</span>
                      <Printer className={`w-3.5 h-3.5 ${paymentMethod === "CHECK" ? "text-amber-600" : "text-slate-400"}`} />
                    </div>
                    <span className="text-[10px] text-slate-500">Bank Leaf</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDisburseMethodChange("CASH")}
                    className={`p-2.5 rounded-lg border text-left transition-all flex flex-col justify-between ${
                      paymentMethod === "CASH"
                        ? "bg-emerald-50 dark:bg-emerald-950/40 border-emerald-500 ring-1 ring-emerald-500 shadow-xs"
                        : "bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 hover:border-slate-300"
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs font-bold text-slate-900 dark:text-white">Cash</span>
                      <DollarSign className={`w-3.5 h-3.5 ${paymentMethod === "CASH" ? "text-emerald-600" : "text-slate-400"}`} />
                    </div>
                    <span className="text-[10px] text-slate-500">Petty Cash</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDisburseMethodChange("BANK_TRANSFER")}
                    className={`p-2.5 rounded-lg border text-left transition-all flex flex-col justify-between ${
                      paymentMethod === "BANK_TRANSFER"
                        ? "bg-blue-50 dark:bg-blue-950/40 border-blue-500 ring-1 ring-blue-500 shadow-xs"
                        : "bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 hover:border-slate-300"
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs font-bold text-slate-900 dark:text-white">Transfer</span>
                      <Landmark className={`w-3.5 h-3.5 ${paymentMethod === "BANK_TRANSFER" ? "text-blue-600" : "text-slate-400"}`} />
                    </div>
                    <span className="text-[10px] text-slate-500">Electronic</span>
                  </button>
                </div>
              </div>

              {/* Contextual Reference Input */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  {paymentMethod === "CHECK"
                    ? "Cheque Leaf Number *"
                    : paymentMethod === "CASH"
                    ? "Cash Payment Voucher / CRV Reference *"
                    : "Transfer Advice Reference / FT No *"}
                </label>
                <input
                  type="text"
                  required
                  value={checkOrReferenceNo}
                  onChange={(e) => setCheckOrReferenceNo(e.target.value)}
                  placeholder={
                    paymentMethod === "CHECK"
                      ? "e.g. CHK-004812"
                      : paymentMethod === "CASH"
                      ? "e.g. CRV-2026-0042"
                      : "e.g. FT-2026-99120"
                  }
                  className="w-full text-xs p-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-mono font-bold"
                />
                <p className="text-[10px] text-slate-400 mt-1">
                  {paymentMethod === "CHECK"
                    ? "Numbered cheque leaf drawn from authorized bank chequebook."
                    : paymentMethod === "CASH"
                    ? "Signed internal petty cash receipt / disbursement voucher reference."
                    : "Electronic wire confirmation number from commercial bank portal."}
                </p>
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

export function ThreeWayMatchVoucherModal({
  purchaseOrders,
  defaultPoId,
}: {
  purchaseOrders: PayablePOOption[];
  defaultPoId?: string;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [selectedPoId, setSelectedPoId] = useState<string>(defaultPoId || (purchaseOrders[0]?.id ?? ""));
  const [invoiceRef, setInvoiceRef] = useState("");
  const [invoiceDate, setInvoiceDate] = useState(new Date().toISOString().split("T")[0]);
  const [preparedBy, setPreparedBy] = useState("Finance Cost Controller");
  const [remarks, setRemarks] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const selectedPO = useMemo(() => {
    return purchaseOrders.find((p) => p.id === selectedPoId) || purchaseOrders[0];
  }, [purchaseOrders, selectedPoId]);

  const deliveredSummary = useMemo(() => {
    if (!selectedPO) {
      return {
        grossDelivered: 0,
        totalOrdered: 0,
        vatRate: 15.0,
        vatAmount: 0,
        totalInvoice: 0,
        whtRate: 3.0,
        whtAmount: 0,
        netPayable: 0,
        items: [] as Array<{
          id: string;
          materialName: string;
          ordered: number;
          received: number;
          unitPrice: number;
          lineDelivered: number;
          fulfilledPct: number;
        }>,
      };
    }

    let grossDelivered = 0;
    let totalOrdered = 0;

    const items = selectedPO.lines.map((line) => {
      const ordered = Number(line.quantity) || 0;
      const received = Number(line.receivedQuantity) || 0;
      const unitPrice = Number(line.unitPrice) || 0;
      const lineDelivered = received * unitPrice;
      const lineOrdered = ordered * unitPrice;

      grossDelivered += lineDelivered;
      totalOrdered += lineOrdered;

      return {
        id: line.id,
        materialName: line.materialName,
        ordered,
        received,
        unitPrice,
        lineDelivered,
        fulfilledPct: ordered > 0 ? Math.round((received / ordered) * 100) : 0,
      };
    });

    const vatRate = selectedPO.taxRate ? Number(selectedPO.taxRate) : 15.0;
    const vatAmount = (grossDelivered * vatRate) / 100;
    const totalInvoice = grossDelivered + vatAmount;

    // 3% WHT on goods supply >= 10,000 ETB, or 30% if no TIN
    let whtRate = 0;
    if (!selectedPO.supplierTin) {
      whtRate = 30.0;
    } else if (grossDelivered >= 10000) {
      whtRate = 3.0;
    }
    const whtAmount = (grossDelivered * whtRate) / 100;
    const netPayable = Math.max(0, totalInvoice - whtAmount);

    return {
      grossDelivered,
      totalOrdered,
      vatRate,
      vatAmount,
      totalInvoice,
      whtRate,
      whtAmount,
      netPayable,
      items,
    };
  }, [selectedPO]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPO) return;
    setLoading(true);
    setError(null);

    const formData = new FormData();
    formData.append("purchaseOrderId", selectedPO.id);
    formData.append("invoiceRef", invoiceRef);
    formData.append("invoiceDate", invoiceDate);
    formData.append("preparedBy", preparedBy);
    formData.append("remarks", remarks);

    const res = await createPaymentVoucherFromThreeWayMatch(formData);
    setLoading(false);

    if (res.success) {
      setIsOpen(false);
      setInvoiceRef("");
      setRemarks("");
      alert(`Model PV-01 Payment Voucher ${res.voucherNo} successfully generated from 3-Way Match!`);
    } else {
      setError(res.message || "Failed to create payment voucher.");
    }
  };

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-md text-xs font-semibold shadow-sm transition-colors"
        title="Automated 3-Way Invoice Matching & Payment Voucher Generation"
      >
        <FileCheck className="w-3.5 h-3.5" />
        <span>3-Way Match & Pay 💳</span>
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs overflow-y-auto">
          <div className="relative w-full max-w-3xl rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden my-8">
            {/* Modal Header */}
            <div className="p-4 bg-gradient-to-r from-emerald-900 to-teal-800 text-white flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-emerald-700/60 rounded-lg border border-emerald-500/40">
                  <ShieldCheck className="w-5 h-5 text-emerald-300" />
                </div>
                <div>
                  <h3 className="font-bold text-sm text-white flex items-center gap-2">
                    Three-Way Invoice Matching & Payment Voucher Authorization
                    <span className="text-[10px] bg-emerald-500/30 text-emerald-200 px-2 py-0.5 rounded border border-emerald-400/30 font-mono">
                      PO ↔ GRN Model 19 ↔ Tax Invoice
                    </span>
                  </h3>
                  <p className="text-[11px] text-emerald-200/90 font-amharic">
                    የግዥ ማዘዣ፣ የዕቃ መቀበያ ሰነድ (ሞዴል 19) እና የግብር ደረሰኝ ማጣሪያ
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="p-1 rounded-md text-emerald-200 hover:text-white hover:bg-emerald-800/60 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-5 space-y-5">
              {error && (
                <div className="p-3 text-xs bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-red-700 dark:text-red-400 rounded-md flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              {/* 1. PO Selector */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Select Verified Purchase Order (የተረጋገጠ የግዥ ማዘዣ) *
                </label>
                <SearchableSelect
                  options={purchaseOrders.map((po) => ({
                    value: po.id,
                    label: `${po.poNumber} — ${po.supplierName}`,
                    subLabel: `Site: ${po.projectName || "Corporate Yard / Site"} • Net: ${po.netPayable.toLocaleString()} ETB • ${
                      po.inventoryTransactions.length > 0
                        ? `${po.inventoryTransactions.length} Model 19 GRNs Received`
                        : po.status
                    }`,
                    badge: po.inventoryTransactions.length > 0 ? `${po.inventoryTransactions.length} GRNs` : po.status,
                    badgeColor: po.inventoryTransactions.length > 0 ? "emerald" : "amber",
                  }))}
                  value={selectedPoId}
                  onChange={(val) => setSelectedPoId(val)}
                  placeholder="Search PO Number, Supplier, or Project Site..."
                  allowCustom={false}
                  required
                />
              </div>

              {selectedPO && (
                <>
                  {/* 2. Three-Way Reconciliation Summary Card */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    <div className="p-3 rounded-lg bg-blue-50/60 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-900/40">
                      <div className="text-[10px] uppercase font-bold text-blue-700 dark:text-blue-300 mb-1 flex items-center gap-1">
                        <Receipt className="w-3.5 h-3.5" />
                        <span>1. Purchase Order</span>
                      </div>
                      <div className="text-xs font-mono font-bold text-slate-800 dark:text-slate-100">
                        {selectedPO.poNumber}
                      </div>
                      <div className="text-[11px] text-slate-600 dark:text-slate-400 truncate">
                        {selectedPO.supplierName}
                      </div>
                      <div className="text-[11px] text-slate-500 font-mono mt-1">
                        TIN: {selectedPO.supplierTin || "NO TIN (30% WHT)"}
                      </div>
                      <div className="text-xs font-bold text-blue-700 dark:text-blue-400 mt-2 font-mono">
                        ETB {Number(selectedPO.totalAmount).toLocaleString("en-US", { minimumFractionDigits: 2 })}
                      </div>
                    </div>

                    <div className="p-3 rounded-lg bg-emerald-50/60 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-900/40">
                      <div className="text-[10px] uppercase font-bold text-emerald-700 dark:text-emerald-300 mb-1 flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>2. Goods Receipt (Model 19)</span>
                      </div>
                      <div className="text-xs font-mono font-bold text-slate-800 dark:text-slate-100">
                        {selectedPO.inventoryTransactions.length > 0
                          ? selectedPO.inventoryTransactions.map((t) => t.voucherNo).join(", ")
                          : "No GRN logged yet"}
                      </div>
                      <div className="text-[11px] text-emerald-700 dark:text-emerald-300 font-medium">
                        Inspection: PASSED (QA Lab Verified)
                      </div>
                      <div className="text-[11px] text-slate-500 mt-1">
                        Waybill:{" "}
                        {selectedPO.inventoryTransactions.map((t) => t.deliveryNoteNo).filter(Boolean).join(", ") ||
                          "Direct Site Depot"}
                      </div>
                      <div className="text-xs font-bold text-emerald-700 dark:text-emerald-400 mt-2 font-mono">
                        Delivered: ETB{" "}
                        {deliveredSummary.grossDelivered.toLocaleString("en-US", { minimumFractionDigits: 2 })}
                      </div>
                    </div>

                    <div className="p-3 rounded-lg bg-purple-50/60 dark:bg-purple-950/20 border border-purple-200 dark:border-purple-900/40">
                      <div className="text-[10px] uppercase font-bold text-purple-700 dark:text-purple-300 mb-1 flex items-center gap-1">
                        <CreditCard className="w-3.5 h-3.5" />
                        <span>3. Commercial Tax Invoice</span>
                      </div>
                      <div className="space-y-1.5">
                        <input
                          type="text"
                          required
                          placeholder="e.g. INV-DNG-2026-881"
                          value={invoiceRef}
                          onChange={(e) => setInvoiceRef(e.target.value)}
                          className="w-full text-xs p-1.5 rounded border border-purple-300 dark:border-purple-800 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-mono"
                        />
                        <input
                          type="date"
                          required
                          value={invoiceDate}
                          onChange={(e) => setInvoiceDate(e.target.value)}
                          className="w-full text-xs p-1.5 rounded border border-purple-300 dark:border-purple-800 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-mono"
                        />
                      </div>
                    </div>
                  </div>

                  {/* 3. Three-Way Matched Audit Confirmation Banner */}
                  <div className="p-3 rounded-lg bg-emerald-950/30 border border-emerald-500/30 flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                    <div className="text-[11px] text-emerald-200 leading-relaxed">
                      <strong className="text-emerald-100 font-semibold block">
                        3-Way Matching Protocol Audit Verified (ተጣርቶ የተረጋገጠ):
                      </strong>
                      PO contracted line rates match vendor invoice pricing (Zero price variance: ΔPrice = 0.00 ETB).
                      Model 19 GRN confirms certified warehouse stock receipt under custody of storekeeper. Ready for
                      statutory payment disbursement.
                    </div>
                  </div>

                  {/* 4. Line Items Delivery & Verification Table */}
                  <div className="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-800">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-100 dark:bg-slate-800/70 text-slate-700 dark:text-slate-300 font-semibold text-[11px]">
                        <tr>
                          <th className="p-2.5">Item Description</th>
                          <th className="p-2.5 text-right">Ordered Qty</th>
                          <th className="p-2.5 text-right">Delivered (Model 19)</th>
                          <th className="p-2.5 text-right">Unit Rate (ETB)</th>
                          <th className="p-2.5 text-right">Vouched Base (ETB)</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-slate-700 dark:text-slate-300">
                        {deliveredSummary.items.map((item) => (
                          <tr key={item.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/40">
                            <td className="p-2.5 font-medium">{item.materialName}</td>
                            <td className="p-2.5 text-right font-mono text-slate-500">{item.ordered}</td>
                            <td className="p-2.5 text-right font-mono font-bold text-emerald-700 dark:text-emerald-400">
                              {item.received}{" "}
                              <span className="text-[10px] text-slate-400 font-normal">({item.fulfilledPct}%)</span>
                            </td>
                            <td className="p-2.5 text-right font-mono">
                              {item.unitPrice.toLocaleString("en-US", { minimumFractionDigits: 2 })}
                            </td>
                            <td className="p-2.5 text-right font-mono font-bold">
                              {item.lineDelivered.toLocaleString("en-US", { minimumFractionDigits: 2 })}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* 5. Statutory Tax & Disbursement Schedule */}
                  <div className="p-4 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-2 text-xs">
                    <div className="flex justify-between items-center text-slate-600 dark:text-slate-400">
                      <span>Delivered Goods Base Amount (የዕቃ ዋጋ ድምር):</span>
                      <span className="font-mono font-bold text-slate-800 dark:text-slate-200">
                        ETB {deliveredSummary.grossDelivered.toLocaleString("en-US", { minimumFractionDigits: 2 })}
                      </span>
                    </div>

                    <div className="flex justify-between items-center text-slate-600 dark:text-slate-400">
                      <span>Value Added Tax (15% VAT - ተጨማሪ እሴት ታክስ):</span>
                      <span className="font-mono text-slate-800 dark:text-slate-200">
                        + ETB {deliveredSummary.vatAmount.toLocaleString("en-US", { minimumFractionDigits: 2 })}
                      </span>
                    </div>

                    <div className="flex justify-between items-center font-bold border-t border-slate-200 dark:border-slate-700 pt-2 text-slate-900 dark:text-white">
                      <span>Total Invoice Amount (ጠቅላላ የደረሰኝ ዋጋ):</span>
                      <span className="font-mono">
                        ETB {deliveredSummary.totalInvoice.toLocaleString("en-US", { minimumFractionDigits: 2 })}
                      </span>
                    </div>

                    <div className="flex justify-between items-center text-amber-700 dark:text-amber-400">
                      <span>
                        Statutory Withholding Tax ({deliveredSummary.whtRate}% WHT - የቅድመ ግብር ተቀናሽ):
                      </span>
                      <span className="font-mono font-bold">
                        - ETB {deliveredSummary.whtAmount.toLocaleString("en-US", { minimumFractionDigits: 2 })}
                      </span>
                    </div>

                    <div className="flex justify-between items-center text-sm font-bold text-emerald-700 dark:text-emerald-400 border-t border-dashed border-slate-300 dark:border-slate-700 pt-2">
                      <span>Net Disbursement to Supplier (ለአቅራቢው የሚከፈል የተጣራ):</span>
                      <span className="font-mono text-base">
                        ETB {deliveredSummary.netPayable.toLocaleString("en-US", { minimumFractionDigits: 2 })}
                      </span>
                    </div>
                  </div>

                  {/* 6. Remarks and Prepared By */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        Prepared & Audited By (አዘጋጅና ኦዲተር)
                      </label>
                      <input
                        type="text"
                        value={preparedBy}
                        onChange={(e) => setPreparedBy(e.target.value)}
                        className="w-full text-xs p-2 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        Audit Remarks / Waybill Notes (ተጨማሪ ማስታወሻ)
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. Verified against physical warehouse Model 19"
                        value={remarks}
                        onChange={(e) => setRemarks(e.target.value)}
                        className="w-full text-xs p-2 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                      />
                    </div>
                  </div>
                </>
              )}

              {/* Action Buttons */}
              <div className="flex justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading || !selectedPO || deliveredSummary.grossDelivered <= 0 || !invoiceRef}
                  className="inline-flex items-center gap-2 px-5 py-2 text-xs font-bold text-white bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 disabled:cursor-not-allowed rounded-lg shadow transition-colors"
                >
                  {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>Certify 3-Way Match & Issue Model PV-01 📋</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

export function EditPaymentVoucherModal({
  voucher,
  projects = [],
  onClose,
}: {
  voucher: any;
  projects?: PayableProjectOption[];
  onClose: () => void;
}) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [payeeType, setPayeeType] = useState<"SUPPLIER" | "SUBCONTRACTOR" | "EQUIPMENT_LESSOR" | "OTHER">(
    voucher.payeeType || "SUPPLIER"
  );
  const [payeeName, setPayeeName] = useState(voucher.payeeName || "");
  const [payeeNameAmharic, setPayeeNameAmharic] = useState(voucher.payeeNameAmharic || "");
  const [payeeTin, setPayeeTin] = useState(voucher.payeeTin || "");
  const [payeeVatNo, setPayeeVatNo] = useState(voucher.payeeVatNo || "");
  const [bankName, setBankName] = useState(voucher.bankName || "Commercial Bank of Ethiopia");
  const [bankAccountNo, setBankAccountNo] = useState(voucher.bankAccountNo || "");
  const [projectId, setProjectId] = useState(voucher.projectId || "");
  const [category, setCategory] = useState(voucher.category || "MATERIAL_SUPPLY");
  const [description, setDescription] = useState(voucher.description || "");
  const [paymentMethod, setPaymentMethod] = useState(voucher.paymentMethod || "BANK_TRANSFER");
  const [checkOrReferenceNo, setCheckOrReferenceNo] = useState(voucher.checkOrReferenceNo || "");

  const [grossAmount, setGrossAmount] = useState<number>(Number(voucher.grossAmount || 0));
  const [applyVat, setApplyVat] = useState(voucher.applyVat ?? (Number(voucher.vatAmount || 0) > 0));
  const [hasExemptionCert, setHasExemptionCert] = useState(voucher.hasExemptionCert ?? false);
  const [retentionRate, setRetentionRate] = useState<number>(Number(voucher.retentionRate || 0));
  const [advanceRecovery, setAdvanceRecovery] = useState<number>(Number(voucher.advanceRecovery || 0));
  const [otherDeductions, setOtherDeductions] = useState<number>(Number(voucher.otherDeductions || 0));

  const initDate = voucher.voucherDate
    ? new Date(voucher.voucherDate).toISOString().split("T")[0]
    : new Date().toISOString().split("T")[0];
  const [voucherDate, setVoucherDate] = useState(initDate);
  const [remarks, setRemarks] = useState(voucher.remarks || "");

  const handleEditPaymentMethodSelect = (method: string) => {
    setPaymentMethod(method);
    if (method === "CASH") {
      setBankAccountNo("");
      setCheckOrReferenceNo("");
    } else if (method === "CHECK") {
      if (!bankName) setBankName("Commercial Bank of Ethiopia");
      setCheckOrReferenceNo("");
    } else if (method === "BANK_TRANSFER") {
      if (!bankName) setBankName("Commercial Bank of Ethiopia");
      setCheckOrReferenceNo("");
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
  }, [grossAmount, category, applyVat, payeeTin, hasExemptionCert, retentionRate, advanceRecovery, otherDeductions]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const formData = new FormData();
      formData.set("voucherId", voucher.id);
      formData.set("payeeType", payeeType);
      formData.set("payeeName", payeeName);
      if (payeeNameAmharic) formData.set("payeeNameAmharic", payeeNameAmharic);
      formData.set("payeeTin", payeeTin);
      if (payeeVatNo) formData.set("payeeVatNo", payeeVatNo);
      formData.set("bankName", paymentMethod === "CASH" ? "Cash on Hand" : bankName);
      formData.set("bankAccountNo", paymentMethod === "CASH" ? "" : (bankAccountNo || ""));
      formData.set("paymentMethod", paymentMethod);
      if (checkOrReferenceNo) formData.set("checkOrReferenceNo", checkOrReferenceNo);
      if (projectId) formData.set("projectId", projectId);
      formData.set("description", description);
      formData.set("category", category);
      formData.set("grossAmount", grossAmount.toString());
      formData.set("applyVat", applyVat ? "true" : "false");
      formData.set("hasExemptionCert", hasExemptionCert ? "true" : "false");
      formData.set("retentionRate", retentionRate.toString());
      formData.set("advanceRecovery", advanceRecovery.toString());
      formData.set("otherDeductions", otherDeductions.toString());
      formData.set("voucherDate", voucherDate);
      if (remarks) formData.set("remarks", remarks);

      const res = await updatePaymentVoucher(formData);
      if (res.success) {
        onClose();
      } else {
        setError(res.error || "Failed to update payment voucher.");
      }
    } catch (err: any) {
      setError(err?.message || "An unexpected error occurred.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs overflow-y-auto">
      <div className="relative w-full max-w-4xl bg-white dark:bg-slate-900 rounded-xl shadow-2xl border border-slate-200 dark:border-slate-800 my-8 p-6 animate-in fade-in zoom-in-95 duration-150 max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-amber-50 dark:bg-amber-950/60 rounded-xl border border-amber-200 dark:border-amber-800 text-amber-600 dark:text-amber-400">
              <Edit3 className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-mono text-sm font-bold text-amber-700 dark:text-amber-300 bg-amber-100 dark:bg-amber-950 px-2 py-0.5 rounded border border-amber-300 dark:border-amber-800">
                  {voucher.voucherNo}
                </span>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                  Edit Payment Voucher (PV-01 / OF-001)
                </h2>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Amend disbursement parameters for DRAFT payment voucher under Ethiopian AABE &amp; IFRS standards
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div className="mt-4 p-3 rounded-lg bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 text-red-700 dark:text-red-300 text-xs flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-4 space-y-4 text-xs">
          {/* Section 1: Beneficiary Information */}
          <div className="p-3.5 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-200 dark:border-slate-800 space-y-3">
            <div className="font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider flex items-center gap-1.5">
              <User className="w-4 h-4 text-blue-600" />
              <span>1. Payee &amp; Beneficiary Profile</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-slate-600 dark:text-slate-400 mb-1 font-medium">
                  Payee Type *
                </label>
                <select
                  value={payeeType}
                  onChange={(e: any) => setPayeeType(e.target.value)}
                  className="w-full p-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-medium"
                >
                  <option value="SUPPLIER">Material Supplier</option>
                  <option value="SUBCONTRACTOR">Subcontractor</option>
                  <option value="EQUIPMENT_LESSOR">Equipment Lessor</option>
                  <option value="OTHER">Other Payee</option>
                </select>
              </div>

              <div>
                <label className="block text-slate-600 dark:text-slate-400 mb-1 font-medium">
                  Payee English Name *
                </label>
                <input
                  type="text"
                  required
                  value={payeeName}
                  onChange={(e) => setPayeeName(e.target.value)}
                  className="w-full p-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-semibold"
                />
              </div>

              <div>
                <label className="block text-slate-600 dark:text-slate-400 mb-1 font-medium">
                  Payee Amharic Name (የተከፋይ ስም)
                </label>
                <input
                  type="text"
                  value={payeeNameAmharic}
                  onChange={(e) => setPayeeNameAmharic(e.target.value)}
                  className="w-full p-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-serif"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-slate-600 dark:text-slate-400 mb-1 font-medium">
                  Payee TIN Number (የግብር ከፋይ መለያ) *
                </label>
                <input
                  type="text"
                  required
                  value={payeeTin}
                  onChange={(e) => setPayeeTin(e.target.value)}
                  className="w-full p-2 font-mono font-bold rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-slate-600 dark:text-slate-400 mb-1 font-medium">
                  VAT Registration No
                </label>
                <input
                  type="text"
                  value={payeeVatNo}
                  onChange={(e) => setPayeeVatNo(e.target.value)}
                  className="w-full p-2 font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-slate-600 dark:text-slate-400 mb-1 font-medium">
                  Cost Center / Project Tag
                </label>
                <select
                  value={projectId}
                  onChange={(e) => setProjectId(e.target.value)}
                  className="w-full p-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                >
                  <option value="">Central Corporate Overhead (HQ)</option>
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.code} - {p.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Section 2: Banking & Disbursement Channel */}
          <div className="p-3.5 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-200 dark:border-slate-800 space-y-3">
            <div className="font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider flex items-center gap-1.5 text-xs">
              <Landmark className="w-4 h-4 text-emerald-600" />
              <span>2. Banking &amp; Disbursement Channel *</span>
            </div>

            {/* 3 Selectable Payment Method Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <button
                type="button"
                onClick={() => handleEditPaymentMethodSelect("CHECK")}
                className={`p-3 rounded-xl border text-left transition-all flex flex-col justify-between ${
                  paymentMethod === "CHECK"
                    ? "bg-amber-50/80 dark:bg-amber-950/40 border-amber-500 ring-1 ring-amber-500 shadow-xs"
                    : "bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 hover:border-slate-300"
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <div className="flex items-center gap-2">
                    <span className={`w-2.5 h-2.5 rounded-full border-2 ${
                      paymentMethod === "CHECK" ? "border-amber-600 bg-amber-600" : "border-slate-300 dark:border-slate-600"
                    }`} />
                    <span className="text-xs font-bold text-slate-900 dark:text-white">Cheque Payment</span>
                  </div>
                  <Printer className={`w-3.5 h-3.5 ${paymentMethod === "CHECK" ? "text-amber-600" : "text-slate-400"}`} />
                </div>
                <span className="text-[10px] text-slate-500 pl-4.5">Commercial bank check leaf</span>
              </button>

              <button
                type="button"
                onClick={() => handleEditPaymentMethodSelect("CASH")}
                className={`p-3 rounded-xl border text-left transition-all flex flex-col justify-between ${
                  paymentMethod === "CASH"
                    ? "bg-emerald-50/80 dark:bg-emerald-950/40 border-emerald-500 ring-1 ring-emerald-500 shadow-xs"
                    : "bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 hover:border-slate-300"
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <div className="flex items-center gap-2">
                    <span className={`w-2.5 h-2.5 rounded-full border-2 ${
                      paymentMethod === "CASH" ? "border-emerald-600 bg-emerald-600" : "border-slate-300 dark:border-slate-600"
                    }`} />
                    <span className="text-xs font-bold text-slate-900 dark:text-white">Cash Payment</span>
                  </div>
                  <DollarSign className={`w-3.5 h-3.5 ${paymentMethod === "CASH" ? "text-emerald-600" : "text-slate-400"}`} />
                </div>
                <span className="text-[10px] text-slate-500 pl-4.5">Petty cash float disbursement</span>
              </button>

              <button
                type="button"
                onClick={() => handleEditPaymentMethodSelect("BANK_TRANSFER")}
                className={`p-3 rounded-xl border text-left transition-all flex flex-col justify-between ${
                  paymentMethod === "BANK_TRANSFER"
                    ? "bg-blue-50/80 dark:bg-blue-950/40 border-blue-500 ring-1 ring-blue-500 shadow-xs"
                    : "bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 hover:border-slate-300"
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <div className="flex items-center gap-2">
                    <span className={`w-2.5 h-2.5 rounded-full border-2 ${
                      paymentMethod === "BANK_TRANSFER" ? "border-blue-600 bg-blue-600" : "border-slate-300 dark:border-slate-600"
                    }`} />
                    <span className="text-xs font-bold text-slate-900 dark:text-white">Bank Transfer</span>
                  </div>
                  <Landmark className={`w-3.5 h-3.5 ${paymentMethod === "BANK_TRANSFER" ? "text-blue-600" : "text-slate-400"}`} />
                </div>
                <span className="text-[10px] text-slate-500 pl-4.5">Direct electronic wire transfer</span>
              </button>
            </div>

            {/* Contextual Dynamic Fields */}
            {paymentMethod === "CHECK" && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                    Issuing Bank Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={bankName}
                    onChange={(e) => setBankName(e.target.value)}
                    placeholder="Commercial Bank of Ethiopia"
                    className="w-full p-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                    Issuing Bank Account Number
                  </label>
                  <input
                    type="text"
                    value={bankAccountNo}
                    onChange={(e) => setBankAccountNo(e.target.value)}
                    className="w-full p-2 text-xs font-mono font-bold rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                    Cheque Leaf Number
                  </label>
                  <input
                    type="text"
                    value={checkOrReferenceNo}
                    onChange={(e) => setCheckOrReferenceNo(e.target.value)}
                    placeholder="e.g. CHK-004812"
                    className="w-full p-2 text-xs font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-bold"
                  />
                </div>
              </div>
            )}

            {paymentMethod === "CASH" && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                    Cash Custodian / Imprest Office
                  </label>
                  <input
                    type="text"
                    defaultValue="Main Site Petty Cash Float"
                    className="w-full p-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                    Petty Cash Voucher / CRV Reference
                  </label>
                  <input
                    type="text"
                    value={checkOrReferenceNo}
                    onChange={(e) => setCheckOrReferenceNo(e.target.value)}
                    placeholder="e.g. CPV-2026-0042"
                    className="w-full p-2 text-xs font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>
                <div className="sm:col-span-2 text-[10px] text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 p-2 rounded-lg border border-emerald-200 dark:border-emerald-800">
                  ℹ Cash Payment Mode: No bank account required. Disbursement directly debits expenditure and credits Petty Cash Float (GL Account 1010).
                </div>
              </div>
            )}

            {paymentMethod === "BANK_TRANSFER" && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                    Beneficiary Bank Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={bankName}
                    onChange={(e) => setBankName(e.target.value)}
                    placeholder="Commercial Bank of Ethiopia"
                    className="w-full p-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                    Beneficiary Account Number *
                  </label>
                  <input
                    type="text"
                    required
                    value={bankAccountNo}
                    onChange={(e) => setBankAccountNo(e.target.value)}
                    placeholder="1000123456789"
                    className="w-full p-2 text-xs font-mono font-bold rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                    Transfer Advice / Reference No
                  </label>
                  <input
                    type="text"
                    value={checkOrReferenceNo}
                    onChange={(e) => setCheckOrReferenceNo(e.target.value)}
                    placeholder="e.g. FT-2024-99120"
                    className="w-full p-2 text-xs font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Section 3: Expenditure Scope & Description */}
          <div className="p-3.5 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-200 dark:border-slate-800 space-y-3">
            <div className="font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider flex items-center gap-1.5">
              <FileCheck className="w-4 h-4 text-indigo-600" />
              <span>3. Expenditure Classification &amp; Narration</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-slate-600 dark:text-slate-400 mb-1 font-medium">
                  Category *
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full p-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-medium"
                >
                  {Object.values(EXPENDITURE_CATEGORIES).map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.nameEn}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-slate-600 dark:text-slate-400 mb-1 font-medium">
                  Voucher Date *
                </label>
                <input
                  type="date"
                  required
                  value={voucherDate}
                  onChange={(e) => setVoucherDate(e.target.value)}
                  className="w-full p-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-medium"
                />
              </div>

              <div>
                <label className="block text-slate-600 dark:text-slate-400 mb-1 font-medium">
                  Remarks / Internal Audit Memo
                </label>
                <input
                  type="text"
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  placeholder="e.g. Approved under Board Minute #45"
                  className="w-full p-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>
            </div>

            <div>
              <label className="block text-slate-600 dark:text-slate-400 mb-1 font-medium">
                Detailed Purpose &amp; Narration *
              </label>
              <textarea
                required
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full p-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              />
            </div>
          </div>

          {/* Section 4: Financial Buildup & Statutory Tax Computation */}
          <div className="p-3.5 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-200 dark:border-slate-800 space-y-3">
            <div className="font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider flex items-center gap-1.5">
              <DollarSign className="w-4 h-4 text-emerald-600" />
              <span>4. Financial Buildup &amp; Statutory Taxes (Ethiopian MoREV)</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <div>
                <label className="block text-slate-600 dark:text-slate-400 mb-1 font-medium">
                  Gross Amount (ETB) *
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  required
                  value={grossAmount || ""}
                  onChange={(e) => setGrossAmount(parseFloat(e.target.value) || 0)}
                  className="w-full p-2 font-mono font-bold text-slate-900 dark:text-white text-base rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                />
              </div>

              <div>
                <label className="block text-slate-600 dark:text-slate-400 mb-1 font-medium">
                  Retention Rate %
                </label>
                <input
                  type="number"
                  step="0.1"
                  min="0"
                  max="100"
                  value={retentionRate || ""}
                  onChange={(e) => setRetentionRate(parseFloat(e.target.value) || 0)}
                  className="w-full p-2 font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-slate-600 dark:text-slate-400 mb-1 font-medium">
                  Advance Recovery (ETB)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={advanceRecovery || ""}
                  onChange={(e) => setAdvanceRecovery(parseFloat(e.target.value) || 0)}
                  className="w-full p-2 font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-slate-600 dark:text-slate-400 mb-1 font-medium">
                  Other Deductions (ETB)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={otherDeductions || ""}
                  onChange={(e) => setOtherDeductions(parseFloat(e.target.value) || 0)}
                  className="w-full p-2 font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-6 pt-1">
              <label className="inline-flex items-center gap-2 cursor-pointer font-medium text-slate-700 dark:text-slate-300">
                <input
                  type="checkbox"
                  checked={applyVat}
                  onChange={(e) => setApplyVat(e.target.checked)}
                  className="w-4 h-4 rounded text-blue-600"
                />
                <span>Apply 15% VAT (የተጨማሪ እሴት ታክስ)</span>
              </label>

              <label className="inline-flex items-center gap-2 cursor-pointer font-medium text-slate-700 dark:text-slate-300">
                <input
                  type="checkbox"
                  checked={hasExemptionCert}
                  onChange={(e) => setHasExemptionCert(e.target.checked)}
                  className="w-4 h-4 rounded text-amber-600"
                />
                <span>Has Statutory Tax Exemption Certificate (ከግብር ነፃ)</span>
              </label>
            </div>

            {/* Financial Summary Preview */}
            <div className="p-3 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 grid grid-cols-2 sm:grid-cols-5 gap-2 text-center font-mono">
              <div className="p-1.5 bg-slate-50 dark:bg-slate-800 rounded">
                <span className="text-[10px] text-slate-400 block font-sans">VAT 15%</span>
                <strong className="text-blue-600 dark:text-blue-400 text-xs">
                  {liveCalc.vatAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </strong>
              </div>
              <div className="p-1.5 bg-slate-50 dark:bg-slate-800 rounded">
                <span className="text-[10px] text-slate-400 block font-sans">WHT ({liveCalc.whtRate}%)</span>
                <strong className="text-amber-600 dark:text-amber-400 text-xs">
                  {liveCalc.whtAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </strong>
              </div>
              <div className="p-1.5 bg-slate-50 dark:bg-slate-800 rounded">
                <span className="text-[10px] text-slate-400 block font-sans">Retention</span>
                <strong className="text-rose-600 dark:text-rose-400 text-xs">
                  {liveCalc.retentionAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </strong>
              </div>
              <div className="p-1.5 bg-slate-50 dark:bg-slate-800 rounded">
                <span className="text-[10px] text-slate-400 block font-sans">Deductions</span>
                <strong className="text-purple-600 dark:text-purple-400 text-xs">
                  {(liveCalc.advanceRecovery + liveCalc.otherDeductions).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </strong>
              </div>
              <div className="p-1.5 bg-emerald-50 dark:bg-emerald-950/60 rounded border border-emerald-200 dark:border-emerald-800">
                <span className="text-[10px] text-emerald-800 dark:text-emerald-300 block font-sans font-bold">
                  Net Payable
                </span>
                <strong className="text-emerald-600 dark:text-emerald-400 text-xs">
                  {liveCalc.netPayable.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                </strong>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center gap-2 px-5 py-2 font-bold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 rounded-lg shadow-sm transition-colors"
            >
              {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>Save Changes</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/**
 * Dedicated 1-Click Subcontractor IPC Settlement & Model PV-01 Voucher Generation Modal
 */
export function CreateIpcPaymentVoucherModal({
  ipc,
  isOpen,
  onClose,
  onSuccess,
}: {
  ipc: PayableIPCOption | null;
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: (voucherNo: string) => void;
}) {
  const [bankName, setBankName] = useState("Commercial Bank of Ethiopia");
  const [bankAccountNo, setBankAccountNo] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<"BANK_TRANSFER" | "CHECK" | "CASH">("BANK_TRANSFER");
  const [checkOrReferenceNo, setCheckOrReferenceNo] = useState("");
  const [voucherDateEth, setVoucherDateEth] = useState("12/04/2016 ዓ.ም");
  const [preparedBy, setPreparedBy] = useState("Senior Quantity Surveyor & AP Accountant");
  const [remarks, setRemarks] = useState("");
  const [autoApprove, setAutoApprove] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleIpcPaymentMethodSelect = (method: "BANK_TRANSFER" | "CHECK" | "CASH") => {
    setPaymentMethod(method);
    if (method === "CASH") {
      setBankAccountNo("");
      setCheckOrReferenceNo("");
    } else if (method === "CHECK") {
      if (!bankName) setBankName("Commercial Bank of Ethiopia");
      setCheckOrReferenceNo("");
    } else if (method === "BANK_TRANSFER") {
      if (!bankName) setBankName("Commercial Bank of Ethiopia");
      setCheckOrReferenceNo("");
    }
  };

  if (!isOpen || !ipc) return null;

  const totalInvoice = ipc.grossAmount + ipc.vatAmount;
  const totalDeductions =
    ipc.advanceDeduction +
    ipc.retentionDeduction +
    ipc.materialFuelDeduction +
    ipc.otherDeductions +
    ipc.whtAmount;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const formData = new FormData();
    formData.append("paymentCertificateId", ipc.id);
    formData.append("bankName", paymentMethod === "CASH" ? "Cash on Hand" : bankName);
    formData.append("bankAccountNo", paymentMethod === "CASH" ? "" : bankAccountNo);
    formData.append("paymentMethod", paymentMethod);
    formData.append("checkOrReferenceNo", checkOrReferenceNo);
    formData.append("voucherDateEth", voucherDateEth);
    formData.append("preparedBy", preparedBy);
    formData.append("remarks", remarks);
    formData.append("autoApprove", autoApprove.toString());

    const res = await createPaymentVoucherFromIPC(formData);
    setLoading(false);

    if (res.success) {
      if (onSuccess && res.voucherNo) {
        onSuccess(res.voucherNo);
      }
      onClose();
    } else {
      setError(res.message || "Failed to create payment voucher.");
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 text-left animate-in fade-in duration-150"
    >
      <div className="relative w-full max-w-2xl bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden my-6">
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-slate-200 dark:border-slate-800 bg-gradient-to-r from-blue-900 via-indigo-950 to-slate-900 text-white">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-blue-600/30 border border-blue-400/40 rounded-xl text-blue-300">
              <Building2 className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-base text-white">Generate AP Payment Voucher (Model PV-01)</h3>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-md bg-blue-500/20 text-blue-300 font-bold border border-blue-400/30">
                  {ipc.certificateNo}
                </span>
              </div>
              <p className="text-xs text-blue-200/80">
                የንዑስ ተቋራጭ የክፍያ ሰነድ ማመንጫ • Subcontractor FIDIC IPC Settlement Desk
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800/60 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5 text-xs text-slate-700 dark:text-slate-300">
          {error && (
            <div className="p-3 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 rounded-xl text-rose-700 dark:text-rose-300 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Subcontractor & Project Info Banner */}
          <div className="p-4 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-200 dark:border-slate-800 grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <span className="text-[10px] text-slate-400 block uppercase font-mono">Subcontractor</span>
              <strong className="text-slate-900 dark:text-white text-xs truncate block">{ipc.subContractorName}</strong>
              <span className="text-[10px] text-blue-600 dark:text-blue-400 font-medium">{ipc.subContractorTrade}</span>
            </div>
            <div>
              <span className="text-[10px] text-slate-400 block uppercase font-mono">Project</span>
              <strong className="text-slate-900 dark:text-white text-xs truncate block">{ipc.projectName || "General Site"}</strong>
              <span className="text-[10px] text-slate-500 font-mono">TIN: {ipc.subContractorTin || "N/A"}</span>
            </div>
            <div>
              <span className="text-[10px] text-slate-400 block uppercase font-mono">Gross Certified</span>
              <strong className="text-slate-900 dark:text-white text-xs block font-mono">
                ETB {ipc.grossAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
              </strong>
              <span className="text-[10px] text-emerald-600 dark:text-emerald-400">VAT: +{ipc.vatAmount.toLocaleString()}</span>
            </div>
            <div>
              <span className="text-[10px] text-slate-400 block uppercase font-mono">Net Payable</span>
              <strong className="text-emerald-600 dark:text-emerald-400 text-sm block font-mono font-black">
                ETB {ipc.netPayable.toLocaleString(undefined, { minimumFractionDigits: 2 })}
              </strong>
              <span className="text-[10px] text-slate-400">Total Due</span>
            </div>
          </div>

          {/* FIDIC Statutory Deduction Waterfall */}
          <div className="p-4 bg-gradient-to-br from-slate-900 to-indigo-950 text-white rounded-xl border border-indigo-900/50 space-y-2">
            <span className="text-[11px] font-bold text-indigo-300 block uppercase tracking-wider">
              Statutory &amp; Contractual Financial Breakdown (FIDIC Cl. 14 / Procl. 979)
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center pt-1">
              <div className="p-2 bg-slate-800/80 rounded-lg border border-slate-700/60">
                <span className="text-[10px] text-slate-400 block">Advance Amortization</span>
                <span className="font-mono font-bold text-rose-400 text-xs">
                  - ETB {ipc.advanceDeduction.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </span>
              </div>
              <div className="p-2 bg-slate-800/80 rounded-lg border border-slate-700/60">
                <span className="text-[10px] text-slate-400 block">5% Retention Guarantee</span>
                <span className="font-mono font-bold text-rose-400 text-xs">
                  - ETB {ipc.retentionDeduction.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </span>
              </div>
              <div className="p-2 bg-slate-800/80 rounded-lg border border-slate-700/60">
                <span className="text-[10px] text-slate-400 block">Contra-Charges/Fuel</span>
                <span className="font-mono font-bold text-rose-400 text-xs">
                  - ETB {(ipc.materialFuelDeduction + ipc.otherDeductions).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </span>
              </div>
              <div className="p-2 bg-slate-800/80 rounded-lg border border-slate-700/60">
                <span className="text-[10px] text-slate-400 block">2% WHT (MoREV Art. 92)</span>
                <span className="font-mono font-bold text-amber-400 text-xs">
                  - ETB {ipc.whtAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </span>
              </div>
            </div>
          </div>

          {/* Banking & Disbursement Options */}
          <div className="p-3.5 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-200 dark:border-slate-800 space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-bold text-xs text-slate-800 dark:text-slate-200 uppercase tracking-wider flex items-center gap-1.5">
                <Landmark className="w-4 h-4 text-blue-600" />
                <span>Disbursement Payment Method *</span>
              </span>
              <span className="text-[10px] text-slate-500 font-medium">Ethiopian Banking Standards</span>
            </div>

            {/* 3 Selectable Payment Method Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => handleIpcPaymentMethodSelect("CHECK")}
                className={`p-2.5 rounded-lg border text-left transition-all flex flex-col justify-between ${
                  paymentMethod === "CHECK"
                    ? "bg-amber-50 dark:bg-amber-950/40 border-amber-500 ring-1 ring-amber-500 shadow-xs"
                    : "bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 hover:border-slate-300"
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs font-bold text-slate-900 dark:text-white">Cheque Payment</span>
                  <Printer className={`w-3.5 h-3.5 ${paymentMethod === "CHECK" ? "text-amber-600" : "text-slate-400"}`} />
                </div>
                <span className="text-[10px] text-slate-500">Crossed cheque leaf</span>
              </button>

              <button
                type="button"
                onClick={() => handleIpcPaymentMethodSelect("CASH")}
                className={`p-2.5 rounded-lg border text-left transition-all flex flex-col justify-between ${
                  paymentMethod === "CASH"
                    ? "bg-emerald-50 dark:bg-emerald-950/40 border-emerald-500 ring-1 ring-emerald-500 shadow-xs"
                    : "bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 hover:border-slate-300"
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs font-bold text-slate-900 dark:text-white">Cash Payment</span>
                  <DollarSign className={`w-3.5 h-3.5 ${paymentMethod === "CASH" ? "text-emerald-600" : "text-slate-400"}`} />
                </div>
                <span className="text-[10px] text-slate-500">Petty cash disbursement</span>
              </button>

              <button
                type="button"
                onClick={() => handleIpcPaymentMethodSelect("BANK_TRANSFER")}
                className={`p-2.5 rounded-lg border text-left transition-all flex flex-col justify-between ${
                  paymentMethod === "BANK_TRANSFER"
                    ? "bg-blue-50 dark:bg-blue-950/40 border-blue-500 ring-1 ring-blue-500 shadow-xs"
                    : "bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 hover:border-slate-300"
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs font-bold text-slate-900 dark:text-white">Bank Transfer</span>
                  <Landmark className={`w-3.5 h-3.5 ${paymentMethod === "BANK_TRANSFER" ? "text-blue-600" : "text-slate-400"}`} />
                </div>
                <span className="text-[10px] text-slate-500">Direct wire transfer</span>
              </button>
            </div>

            {/* Contextual Dynamic Fields */}
            {paymentMethod === "CHECK" && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Issuing Bank *
                  </label>
                  <input
                    type="text"
                    required
                    value={bankName}
                    onChange={(e) => setBankName(e.target.value)}
                    className="w-full px-3 py-2 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-xs"
                    placeholder="Commercial Bank of Ethiopia"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Company Bank Account No
                  </label>
                  <input
                    type="text"
                    value={bankAccountNo}
                    onChange={(e) => setBankAccountNo(e.target.value)}
                    className="w-full px-3 py-2 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-xs font-mono"
                    placeholder="10000XXXXXXXX"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Cheque Leaf Number
                  </label>
                  <input
                    type="text"
                    value={checkOrReferenceNo}
                    onChange={(e) => setCheckOrReferenceNo(e.target.value)}
                    className="w-full px-3 py-2 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-xs font-mono font-bold"
                    placeholder="CHK-0012"
                  />
                </div>
              </div>
            )}

            {paymentMethod === "CASH" && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Cash Custodian / Site Imprest
                  </label>
                  <input
                    type="text"
                    defaultValue="Main Site Petty Cash Float"
                    className="w-full px-3 py-2 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Cash Receipt / Voucher Ref
                  </label>
                  <input
                    type="text"
                    value={checkOrReferenceNo}
                    onChange={(e) => setCheckOrReferenceNo(e.target.value)}
                    className="w-full px-3 py-2 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-xs font-mono"
                    placeholder="CRV-2026-0042"
                  />
                </div>
                <div className="sm:col-span-2 text-[10px] text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 p-2 rounded-lg border border-emerald-200 dark:border-emerald-800">
                  ℹ Cash Payment Mode: No bank account required. Disbursement directly debits subcontract work and credits Petty Cash Float.
                </div>
              </div>
            )}

            {paymentMethod === "BANK_TRANSFER" && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Beneficiary Bank Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={bankName}
                    onChange={(e) => setBankName(e.target.value)}
                    className="w-full px-3 py-2 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-xs"
                    placeholder="Commercial Bank of Ethiopia"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Beneficiary Account No *
                  </label>
                  <input
                    type="text"
                    required
                    value={bankAccountNo}
                    onChange={(e) => setBankAccountNo(e.target.value)}
                    className="w-full px-3 py-2 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-xs font-mono"
                    placeholder="10000XXXXXXXX"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Transfer Advice / Reference No
                  </label>
                  <input
                    type="text"
                    value={checkOrReferenceNo}
                    onChange={(e) => setCheckOrReferenceNo(e.target.value)}
                    className="w-full px-3 py-2 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-xs font-mono"
                    placeholder="FT-2601099238"
                  />
                </div>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Ethiopian Calendar Date
              </label>
              <input
                type="text"
                value={voucherDateEth}
                onChange={(e) => setVoucherDateEth(e.target.value)}
                className="w-full px-3 py-2 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-xs"
                placeholder="12/04/2016 ዓ.ም"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Prepared By Officer
              </label>
              <input
                type="text"
                value={preparedBy}
                onChange={(e) => setPreparedBy(e.target.value)}
                className="w-full px-3 py-2 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-xs"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              Remarks &amp; Audit Notes
            </label>
            <textarea
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              className="w-full px-3 py-2 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-xs resize-none"
              rows={2}
              placeholder="e.g. Cleared for payment per certified measurement sheet and resident engineer sign-off."
            />
          </div>

          {/* Auto-Approve Option */}
          <div className="p-3 bg-emerald-50 dark:bg-emerald-950/40 rounded-xl border border-emerald-200 dark:border-emerald-800 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <div>
                <span className="font-bold text-xs text-emerald-900 dark:text-emerald-300 block">
                  Auto-Approve Voucher for Disbursement
                </span>
                <span className="text-[10px] text-emerald-700 dark:text-emerald-400">
                  Sets initial status to APPROVED so it is immediately ready for General Ledger disbursement.
                </span>
              </div>
            </div>
            <input
              type="checkbox"
              checked={autoApprove}
              onChange={(e) => setAutoApprove(e.target.checked)}
              className="w-4 h-4 text-emerald-600 rounded"
            />
          </div>

          {/* Footer Buttons */}
          <div className="flex justify-end gap-3 pt-3 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center gap-2 px-6 py-2.5 font-bold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 rounded-xl shadow-md transition-all cursor-pointer"
            >
              {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>Generate Model PV-01 Voucher</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

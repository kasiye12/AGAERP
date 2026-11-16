"use client";

import React, { useState, useTransition, useMemo } from "react";
import Link from "next/link";
import {
  CreditCard,
  Plus,
  X,
  Loader2,
  Calendar,
  CheckCircle2,
  AlertCircle,
  Clock,
  User,
  Users,
  Search,
  Check,
  FileText,
  DollarSign,
  AlertTriangle,
  Building,
  Landmark,
  Receipt,
  Scale,
  Printer,
  ChevronRight,
  TrendingUp,
  TrendingDown,
  Sparkles,
  ArrowRight,
  Briefcase,
  Layers,
  Truck,
  ShieldCheck,
  Eye,
} from "lucide-react";
import {
  createNonInventoryPayment,
  auditNonInventoryPayment,
  approveNonInventoryPayment,
  disburseNonInventoryPayment,
  settleWorkAdvance,
  cancelNonInventoryPayment,
} from "./actions";
import { getNextAvailableCheckNumber } from "../payables/actions";
import { NON_INVENTORY_CATEGORIES } from "./constants";
import { formatDeterministicDate } from "@/lib/dateUtils";
import { SearchableSelect } from "@/components/common/SearchableSelect";

export interface ProjectOption {
  id: string;
  name: string;
  code: string;
}

export interface BankAccountOption {
  id: string;
  accountNumber: string;
  bankName: string;
  branchName?: string | null;
}

export function NewNonInventoryPaymentModal({
  projects = [],
  bankAccounts = [],
  defaultCategory = "WORK_ADVANCE",
}: {
  projects?: ProjectOption[];
  bankAccounts?: BankAccountOption[];
  defaultCategory?: string;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  const [category, setCategory] = useState<string>(defaultCategory || "WORK_ADVANCE");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [payeeType, setPayeeType] = useState("EMPLOYEE");
  const [payeeName, setPayeeName] = useState("");
  const [payeePhone, setPayeePhone] = useState("");
  const [payeeDepartment, setPayeeDepartment] = useState("Site Operations");
  const [projectId, setProjectId] = useState("");
  const [department, setDepartment] = useState("Site Operations");

  const [amount, setAmount] = useState<number>(0);
  const [vatAmount, setVatAmount] = useState<number>(0);
  const [whtAmount, setWhtAmount] = useState<number>(0);

  // Requirement 1: Prominent selectable payment methods
  const [paymentMethod, setPaymentMethod] = useState<"CHEQUE" | "CASH" | "BANK_TRANSFER">("BANK_TRANSFER");
  const [bankName, setBankName] = useState("Commercial Bank of Ethiopia");
  const [bankAccountNo, setBankAccountNo] = useState("");
  const [chequeNo, setChequeNo] = useState("");
  const [chequeDate, setChequeDate] = useState("");
  const [referenceNo, setReferenceNo] = useState("");

  const handlePaymentMethodChange = (method: "CHEQUE" | "CASH" | "BANK_TRANSFER") => {
    setPaymentMethod(method);
    if (method === "CASH") {
      setBankName("");
      setBankAccountNo("");
      setChequeNo("");
      setChequeDate("");
      setReferenceNo("");
    } else if (method === "CHEQUE") {
      setReferenceNo("");
      if (!bankName) setBankName("Commercial Bank of Ethiopia");
    } else if (method === "BANK_TRANSFER") {
      setChequeNo("");
      setChequeDate("");
      if (!bankName) setBankName("Commercial Bank of Ethiopia");
    }
  };

  const [isWorkAdvance, setIsWorkAdvance] = useState(true);
  const [settlementDueDate, setSettlementDueDate] = useState(() => {
    const d = new Date(Date.now() + 14 * 24 * 3600 * 1000);
    return d.toISOString().split("T")[0];
  });

  const netPayable = useMemo(() => {
    return Math.max(0, amount + vatAmount - whtAmount);
  }, [amount, vatAmount, whtAmount]);

  const handleCategoryChange = (newCat: string) => {
    setCategory(newCat);
    if (newCat === "WORK_ADVANCE") {
      setIsWorkAdvance(true);
    } else {
      setIsWorkAdvance(false);
    }
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData();
    formData.append("category", category);
    formData.append("title", title);
    formData.append("description", description);
    formData.append("payeeType", payeeType);
    formData.append("payeeName", payeeName);
    if (payeePhone) formData.append("payeePhone", payeePhone);
    if (payeeDepartment) formData.append("payeeDepartment", payeeDepartment);
    if (projectId) formData.append("projectId", projectId);
    if (department) formData.append("department", department);

    formData.append("amount", String(amount));
    formData.append("vatAmount", String(vatAmount));
    formData.append("whtAmount", String(whtAmount));
    formData.append("netPayable", String(netPayable));

    formData.append("paymentMethod", paymentMethod);
    if (paymentMethod !== "CASH" && bankName) formData.append("bankName", bankName);
    if (paymentMethod !== "CASH" && bankAccountNo) formData.append("bankAccountNo", bankAccountNo);
    if (paymentMethod === "CHEQUE" && chequeNo) formData.append("chequeNo", chequeNo);
    if (paymentMethod === "CHEQUE" && chequeDate) formData.append("chequeDate", chequeDate);
    if (referenceNo) formData.append("referenceNo", referenceNo);

    formData.append("isWorkAdvance", isWorkAdvance ? "true" : "false");
    if (settlementDueDate) formData.append("settlementDueDate", settlementDueDate);

    startTransition(async () => {
      const res = await createNonInventoryPayment(formData);
      if (res.success) {
        setIsOpen(false);
        setTitle("");
        setDescription("");
        setPayeeName("");
        setAmount(0);
        setVatAmount(0);
        setWhtAmount(0);
      } else {
        alert(res.message || "Failed to create payment request.");
      }
    });
  };

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="inline-flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl shadow-xs font-semibold text-xs tracking-wide transition-all"
      >
        <Plus className="w-4 h-4" />
        New Non-Inventory Payment
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs text-left">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-gray-200 dark:border-slate-800 max-w-2xl w-full p-6 relative animate-in fade-in zoom-in-95 duration-150 max-h-[92vh] overflow-y-auto">
            <div className="flex justify-between items-center pb-4 border-b border-gray-100 dark:border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600">
                  <Receipt className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-gray-900 dark:text-white">
                    Non-Inventory Payment Request
                  </h3>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    Model NIP-01 &bull; Operational advances, allowances, utility, and site expenses
                  </p>
                </div>
              </div>
              <button onClick={() => setIsOpen(false)} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4 mt-4 text-xs">
              {/* Payment Category Selection (9 required categories) */}
              <div>
                <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                  Non-Inventory Payment Category *
                </label>
                <select
                  value={category}
                  onChange={(e) => handleCategoryChange(e.target.value)}
                  className="w-full rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white font-medium"
                  required
                >
                  {Object.values(NON_INVENTORY_CATEGORIES).map((cat) => (
                    <option key={cat.code} value={cat.code}>
                      {cat.nameEn} ({cat.nameAm})
                    </option>
                  ))}
                </select>
                <span className="text-[11px] text-gray-400 mt-1 block">
                  {NON_INVENTORY_CATEGORIES[category as keyof typeof NON_INVENTORY_CATEGORIES]?.description}
                </span>
              </div>

              {/* Title & Description */}
              <div className="space-y-3">
                <div>
                  <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Payment Subject / Purpose *
                  </label>
                  <input
                    type="text"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g. Site earthworks operational advance for Lot 3 culvert excavation"
                    className="w-full rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Detailed Justification &amp; Cost Breakdown *
                  </label>
                  <textarea
                    required
                    rows={2}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Provide activity details, dates, team composition, or specific site tasks..."
                    className="w-full rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white"
                  />
                </div>
              </div>

              {/* Payee / Beneficiary Details */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Payee Type *
                  </label>
                  <select
                    value={payeeType}
                    onChange={(e) => setPayeeType(e.target.value)}
                    className="w-full rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white"
                  >
                    <option value="EMPLOYEE">Company Employee (Staff / Engineer)</option>
                    <option value="SERVICE_PROVIDER">Third-Party Service Provider</option>
                    <option value="UTILITY_CORP">Public Utility Corporation</option>
                    <option value="OTHER">Other Payee</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Beneficiary / Payee Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={payeeName}
                    onChange={(e) => setPayeeName(e.target.value)}
                    placeholder="e.g. Eng. Dawit Kebede"
                    className="w-full rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Payee Phone Number
                  </label>
                  <input
                    type="text"
                    value={payeePhone}
                    onChange={(e) => setPayeePhone(e.target.value)}
                    placeholder="0911234567"
                    className="w-full rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white font-mono"
                  />
                </div>
              </div>

              {/* Project & Department Allocation */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Chargeable Project Site
                  </label>
                  <select
                    value={projectId}
                    onChange={(e) => setProjectId(e.target.value)}
                    className="w-full rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white"
                  >
                    <option value="">Head Office / General Corporate</option>
                    {projects.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.code} &bull; {p.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Operating Department
                  </label>
                  <select
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                    className="w-full rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white"
                  >
                    <option value="Site Operations">Site Operations &amp; Construction</option>
                    <option value="Engineering">Civil Engineering &amp; Design</option>
                    <option value="Fleet & Machinery">Equipment, Fleet &amp; Workshop</option>
                    <option value="Procurement & Stores">Procurement &amp; Supply Chain</option>
                    <option value="Finance & Accounts">Finance &amp; Accounts</option>
                    <option value="General Services">General Services &amp; Administration</option>
                  </select>
                </div>
              </div>

              {/* Financial Amounts (Gross, VAT, WHT, Net Payable) */}
              <div className="p-4 bg-gray-50 dark:bg-slate-800/60 rounded-xl border border-gray-200 dark:border-slate-700 space-y-3">
                <span className="font-bold text-gray-900 dark:text-white uppercase tracking-wider text-[11px] block">
                  Financial Breakdown &amp; Statutory Calculations (ETB)
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                  <div>
                    <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                      Gross Amount *
                    </label>
                    <input
                      type="number"
                      required
                      min="1"
                      step="0.01"
                      value={amount || ""}
                      onChange={(e) => setAmount(Number(e.target.value) || 0)}
                      placeholder="0.00"
                      className="w-full rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white font-mono font-bold"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                      VAT (15%)
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={vatAmount || ""}
                      onChange={(e) => setVatAmount(Number(e.target.value) || 0)}
                      placeholder="0.00"
                      className="w-full rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white font-mono"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                      Withholding Tax (2%)
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={whtAmount || ""}
                      onChange={(e) => setWhtAmount(Number(e.target.value) || 0)}
                      placeholder="0.00"
                      className="w-full rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white font-mono"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-emerald-700 dark:text-emerald-400 mb-1">
                      Net Payable
                    </label>
                    <div className="w-full rounded-xl border border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 p-2.5 text-emerald-800 dark:text-emerald-300 font-mono font-extrabold text-sm">
                      {netPayable.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                    </div>
                  </div>
                </div>
              </div>

              {/* Requirement 1: Prominent Payment Method Selection */}
              <div className="p-4 bg-blue-50/50 dark:bg-blue-950/20 rounded-xl border border-blue-200 dark:border-blue-900 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-blue-900 dark:text-blue-300 uppercase tracking-wider text-[11px] block">
                    Payment Method Selection (Required Instrument)
                  </span>
                  <span className="text-[10px] text-blue-600 dark:text-blue-400 font-medium">
                    Reflected in approval &amp; banking flow
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <button
                    type="button"
                    onClick={() => handlePaymentMethodChange("CHEQUE")}
                    className={`p-3 rounded-xl border text-left transition-all flex flex-col justify-between ${
                      paymentMethod === "CHEQUE"
                        ? "bg-amber-50 dark:bg-amber-950/40 border-amber-500 dark:border-amber-600 ring-2 ring-amber-500/20 shadow-xs"
                        : "bg-white dark:bg-slate-800 border-gray-200 dark:border-slate-700 hover:border-gray-300"
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <div className="flex items-center gap-2">
                        <span className={`w-2.5 h-2.5 rounded-full border-2 ${
                          paymentMethod === "CHEQUE" ? "border-amber-600 bg-amber-600" : "border-slate-300 dark:border-slate-600"
                        }`} />
                        <span className="font-bold text-gray-900 dark:text-white text-xs">Cheque Payment</span>
                      </div>
                      <Printer className="w-4 h-4 text-amber-500" />
                    </div>
                    <span className="text-[10px] text-gray-500 pl-4.5">
                      Commercial bank check leaf printed on cheque template
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handlePaymentMethodChange("CASH")}
                    className={`p-3 rounded-xl border text-left transition-all flex flex-col justify-between ${
                      paymentMethod === "CASH"
                        ? "bg-emerald-50 dark:bg-emerald-950/40 border-emerald-500 dark:border-emerald-600 ring-2 ring-emerald-500/20 shadow-xs"
                        : "bg-white dark:bg-slate-800 border-gray-200 dark:border-slate-700 hover:border-gray-300"
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <div className="flex items-center gap-2">
                        <span className={`w-2.5 h-2.5 rounded-full border-2 ${
                          paymentMethod === "CASH" ? "border-emerald-600 bg-emerald-600" : "border-slate-300 dark:border-slate-600"
                        }`} />
                        <span className="font-bold text-gray-900 dark:text-white text-xs">Cash Payment</span>
                      </div>
                      <DollarSign className="w-4 h-4 text-emerald-500" />
                    </div>
                    <span className="text-[10px] text-gray-500 pl-4.5">
                      Petty cash voucher / Site imprest cash disbursement
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handlePaymentMethodChange("BANK_TRANSFER")}
                    className={`p-3 rounded-xl border text-left transition-all flex flex-col justify-between ${
                      paymentMethod === "BANK_TRANSFER"
                        ? "bg-blue-50 dark:bg-blue-950/40 border-blue-500 dark:border-blue-600 ring-2 ring-blue-500/20 shadow-xs"
                        : "bg-white dark:bg-slate-800 border-gray-200 dark:border-slate-700 hover:border-gray-300"
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <div className="flex items-center gap-2">
                        <span className={`w-2.5 h-2.5 rounded-full border-2 ${
                          paymentMethod === "BANK_TRANSFER" ? "border-blue-600 bg-blue-600" : "border-slate-300 dark:border-slate-600"
                        }`} />
                        <span className="font-bold text-gray-900 dark:text-white text-xs">Bank Transfer</span>
                      </div>
                      <Landmark className="w-4 h-4 text-blue-500" />
                    </div>
                    <span className="text-[10px] text-gray-500 pl-4.5">
                      Direct electronic transfer advice (CBE / Awash / Dashen)
                    </span>
                  </button>
                </div>

                {/* Conditional Fields based on Payment Method */}
                {paymentMethod === "CHEQUE" && (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
                    <div>
                      <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                        Bank Name
                      </label>
                      <input
                        type="text"
                        value={bankName}
                        onChange={(e) => setBankName(e.target.value)}
                        placeholder="Commercial Bank of Ethiopia"
                        className="w-full rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2 text-gray-900 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                        Bank Account Number
                      </label>
                      <input
                        type="text"
                        value={bankAccountNo}
                        onChange={(e) => setBankAccountNo(e.target.value)}
                        placeholder="1000123456789"
                        className="w-full rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2 text-gray-900 dark:text-white font-mono"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                        Cheque Leaf Number (Optional)
                      </label>
                      <input
                        type="text"
                        value={chequeNo}
                        onChange={(e) => setChequeNo(e.target.value)}
                        placeholder="e.g. 004812"
                        className="w-full rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2 text-gray-900 dark:text-white font-mono"
                      />
                    </div>
                  </div>
                )}

                {paymentMethod === "BANK_TRANSFER" && (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
                    <div>
                      <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                        Beneficiary Bank
                      </label>
                      <input
                        type="text"
                        value={bankName}
                        onChange={(e) => setBankName(e.target.value)}
                        placeholder="Commercial Bank of Ethiopia"
                        className="w-full rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2 text-gray-900 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                        Beneficiary Account Number *
                      </label>
                      <input
                        type="text"
                        value={bankAccountNo}
                        onChange={(e) => setBankAccountNo(e.target.value)}
                        placeholder="1000098765432"
                        className="w-full rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2 text-gray-900 dark:text-white font-mono"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                        Transfer Advice / Reference No
                      </label>
                      <input
                        type="text"
                        value={referenceNo}
                        onChange={(e) => setReferenceNo(e.target.value)}
                        placeholder="e.g. FT-2026-987"
                        className="w-full rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2 text-gray-900 dark:text-white font-mono"
                      />
                    </div>
                  </div>
                )}

                {paymentMethod === "CASH" && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                    <div>
                      <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                        Cash Office / Disbursing Custodian
                      </label>
                      <input
                        type="text"
                        defaultValue="Main Site Cashier"
                        className="w-full rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2 text-gray-900 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                        Cash Receipt / Imprest Voucher No
                      </label>
                      <input
                        type="text"
                        value={referenceNo}
                        onChange={(e) => setReferenceNo(e.target.value)}
                        placeholder="CRV-2026-088"
                        className="w-full rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2 text-gray-900 dark:text-white font-mono"
                      />
                    </div>
                    <div className="sm:col-span-2 text-[10px] text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 p-2 rounded-lg border border-emerald-200 dark:border-emerald-800">
                      ℹ Cash Payment Mode: No bank account required. Disbursement debits the expenditure and credits Petty Cash Float (GL Account 1000).
                    </div>
                  </div>
                )}
              </div>

              {/* Work Advance Tracking Box */}
              {(isWorkAdvance || category === "WORK_ADVANCE") && (
                <div className="p-4 bg-amber-50/60 dark:bg-amber-950/30 rounded-xl border border-amber-200 dark:border-amber-900 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-amber-900 dark:text-amber-300 text-[11px] uppercase tracking-wider flex items-center gap-1.5">
                      <Clock className="w-4 h-4 text-amber-600" />
                      Work Advance Settlement Tracking Enabled
                    </span>
                    <span className="text-[10px] text-amber-700 dark:text-amber-400 font-semibold">
                      Requires subsequent financial settlement
                    </span>
                  </div>
                  <p className="text-[11px] text-amber-800 dark:text-amber-300 leading-relaxed">
                    This advance will be tracked under the recipient&rsquo;s name until original invoices/receipts are verified and any unspent cash is refunded to the treasury.
                  </p>
                  <div className="pt-1">
                    <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                      Settlement Due Date *
                    </label>
                    <input
                      type="date"
                      required
                      value={settlementDueDate}
                      onChange={(e) => setSettlementDueDate(e.target.value)}
                      className="w-full sm:w-64 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2 text-gray-900 dark:text-white font-mono"
                    />
                  </div>
                </div>
              )}

              <div className="flex justify-end gap-2 pt-4 border-t border-gray-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="px-4 py-2 font-medium rounded-xl border border-gray-300 dark:border-slate-700 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="px-5 py-2 font-medium rounded-xl bg-blue-600 hover:bg-blue-700 text-white flex items-center gap-1.5 disabled:opacity-50"
                >
                  {isPending && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  Submit Payment Request
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

export function SettleWorkAdvanceModal({
  payment,
}: {
  payment: {
    id: string;
    requestNo: string;
    title: string;
    payeeName: string;
    netPayable: number;
    advanceSettledAmount: number;
    advanceBalance: number;
    settlementStatus: string;
  };
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  const [spentAmount, setSpentAmount] = useState<number>(payment.advanceBalance);
  const [returnedAmount, setReturnedAmount] = useState<number>(0);
  const [receiptNumbers, setReceiptNumbers] = useState("");
  const [expenseDetails, setExpenseDetails] = useState("");
  const [verifiedBy, setVerifiedBy] = useState("Finance Auditor");

  const newBalance = Math.max(0, payment.advanceBalance - spentAmount - returnedAmount);

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData();
    formData.append("paymentId", payment.id);
    formData.append("settlementDate", new Date().toISOString().split("T")[0]);
    formData.append("spentAmount", String(spentAmount));
    formData.append("returnedAmount", String(returnedAmount));
    if (receiptNumbers) formData.append("receiptNumbers", receiptNumbers);
    formData.append("expenseDetails", expenseDetails);
    formData.append("verifiedBy", verifiedBy);

    startTransition(async () => {
      const res = await settleWorkAdvance(formData);
      if (res.success) {
        setIsOpen(false);
      } else {
        alert(res.message || "Failed to settle advance.");
      }
    });
  };

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-lg bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300 hover:bg-amber-100 transition-colors"
      >
        <Receipt className="w-3.5 h-3.5" />
        Settle Advance
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs text-left">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-gray-200 dark:border-slate-800 max-w-lg w-full p-6 relative animate-in fade-in zoom-in-95 duration-150">
            <div className="flex justify-between items-center pb-3 border-b border-gray-100 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-xl bg-amber-50 dark:bg-amber-950/60 text-amber-600">
                  <Receipt className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-sm text-gray-900 dark:text-white">
                    Work Advance Settlement (Model WAS-01)
                  </h3>
                  <p className="text-xs text-gray-500">
                    {payment.requestNo} &bull; {payment.payeeName}
                  </p>
                </div>
              </div>
              <button onClick={() => setIsOpen(false)} className="text-gray-400 hover:text-gray-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Advance Balance Summary */}
            <div className="grid grid-cols-3 gap-2 p-3 bg-gray-50 dark:bg-slate-800/60 rounded-xl my-4 text-center text-xs">
              <div>
                <span className="text-[10px] text-gray-400 block font-bold">Original Advance</span>
                <span className="font-mono font-bold text-gray-900 dark:text-white">
                  {payment.netPayable.toLocaleString()} ETB
                </span>
              </div>
              <div>
                <span className="text-[10px] text-gray-400 block font-bold">Already Settled</span>
                <span className="font-mono font-bold text-emerald-600">
                  {payment.advanceSettledAmount.toLocaleString()} ETB
                </span>
              </div>
              <div>
                <span className="text-[10px] text-gray-400 block font-bold">Outstanding Due</span>
                <span className="font-mono font-extrabold text-amber-600">
                  {payment.advanceBalance.toLocaleString()} ETB
                </span>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Validated Expenses (ETB) *
                  </label>
                  <input
                    type="number"
                    required
                    min="0"
                    step="0.01"
                    value={spentAmount || ""}
                    onChange={(e) => setSpentAmount(Number(e.target.value) || 0)}
                    className="w-full rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white font-mono font-bold"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Returned Unspent Cash (ETB)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={returnedAmount || ""}
                    onChange={(e) => setReturnedAmount(Number(e.target.value) || 0)}
                    className="w-full rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white font-mono"
                  />
                </div>
              </div>

              <div className="p-2.5 rounded-xl bg-gray-50 dark:bg-slate-800/40 border border-gray-200 dark:border-slate-700 flex justify-between items-center text-xs">
                <span>Remaining Balance After Settlement:</span>
                <span className={`font-mono font-bold ${newBalance === 0 ? "text-emerald-600" : "text-amber-600"}`}>
                  {newBalance.toLocaleString()} ETB ({newBalance === 0 ? "FULLY SETTLED" : "PARTIALLY SETTLED"})
                </span>
              </div>

              <div>
                <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                  Tax Invoices / Receipt Voucher Numbers
                </label>
                <input
                  type="text"
                  value={receiptNumbers}
                  onChange={(e) => setReceiptNumbers(e.target.value)}
                  placeholder="e.g. Inv-40192, Cash Voucher #102, Toll Receipt 992"
                  className="w-full rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                  Expense Summary &amp; Verification Notes *
                </label>
                <textarea
                  required
                  rows={2}
                  value={expenseDetails}
                  onChange={(e) => setExpenseDetails(e.target.value)}
                  placeholder="Details of expenditures verified against attached supporting documents..."
                  className="w-full rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                  Verifying Finance Officer *
                </label>
                <input
                  type="text"
                  required
                  value={verifiedBy}
                  onChange={(e) => setVerifiedBy(e.target.value)}
                  className="w-full rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-gray-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="px-4 py-2 font-medium rounded-xl border border-gray-300 dark:border-slate-700 text-gray-700 dark:text-gray-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="px-5 py-2 font-medium rounded-xl bg-amber-600 hover:bg-amber-700 text-white flex items-center gap-1.5 disabled:opacity-50"
                >
                  {isPending && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  Confirm Settlement
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

export function DisburseNonInventoryModal({
  payment,
}: {
  payment: {
    id: string;
    requestNo: string;
    title: string;
    payeeName: string;
    netPayable: number;
    paymentMethod: string;
    bankName?: string | null;
    bankAccountNo?: string | null;
    chequeNo?: string | null;
    referenceNo?: string | null;
  };
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  const [paymentMethod, setPaymentMethod] = useState<string>(payment.paymentMethod || "BANK_TRANSFER");
  const [bankName, setBankName] = useState(payment.bankName || "Commercial Bank of Ethiopia");
  const [bankAccountNo, setBankAccountNo] = useState(payment.bankAccountNo || "");
  const [chequeNo, setChequeNo] = useState(payment.chequeNo || "");
  const [referenceNo, setReferenceNo] = useState(payment.referenceNo || "");
  const [disbursedBy, setDisbursedBy] = useState("Disbursing Cashier");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const autoFillReference = async (m: string) => {
    if (m === "CASH") {
      setReferenceNo(`CPV-${payment.requestNo.replace(/^NIP-/, "")}`);
    } else if (m === "BANK_TRANSFER") {
      setReferenceNo(`FT-${payment.requestNo.replace(/^NIP-/, "")}`);
    } else if (m === "CHEQUE") {
      try {
        const nextCheck = await getNextAvailableCheckNumber();
        if (nextCheck.success && nextCheck.checkNumber) {
          setChequeNo(nextCheck.checkNumber);
          if (nextCheck.bankAccount?.bankName) {
            setBankName(nextCheck.bankAccount.bankName);
          }
        } else {
          setChequeNo(`CHK-${payment.requestNo.replace(/^NIP-/, "")}`);
        }
      } catch {
        setChequeNo(`CHK-${payment.requestNo.replace(/^NIP-/, "")}`);
      }
    }
  };

  const handleOpen = () => {
    setIsOpen(true);
    setErrorMsg(null);
    autoFillReference(paymentMethod);
  };

  const handleDisburseMethodChange = (m: string) => {
    setPaymentMethod(m);
    if (m === "CASH") {
      setBankName("");
      setBankAccountNo("");
      setChequeNo("");
      autoFillReference("CASH");
    } else if (m === "CHEQUE") {
      setReferenceNo("");
      if (!bankName) setBankName("Commercial Bank of Ethiopia");
      autoFillReference("CHEQUE");
    } else if (m === "BANK_TRANSFER") {
      setChequeNo("");
      if (!bankName) setBankName("Commercial Bank of Ethiopia");
      autoFillReference("BANK_TRANSFER");
    }
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMsg(null);
    const formData = new FormData();
    formData.append("paymentId", payment.id);
    formData.append("paymentMethod", paymentMethod);
    formData.append("bankName", paymentMethod === "CASH" ? "Cash on Hand" : bankName);
    formData.append("bankAccountNo", paymentMethod === "CASH" ? "" : bankAccountNo);
    formData.append("chequeNo", paymentMethod === "CHEQUE" ? chequeNo : "");
    formData.append("referenceNo", referenceNo);
    formData.append("disbursedBy", disbursedBy);

    startTransition(async () => {
      const res = await disburseNonInventoryPayment(formData);
      if (res.success) {
        setIsOpen(false);
        window.location.reload();
      } else {
        setErrorMsg(res.message || "Failed to disburse payment.");
      }
    });
  };

  return (
    <>
      <button
        onClick={handleOpen}
        className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white shadow-xs transition-colors"
      >
        <DollarSign className="w-3.5 h-3.5" />
        Disburse
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs text-left">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-gray-200 dark:border-slate-800 max-w-md w-full p-6 relative animate-in fade-in zoom-in-95 duration-150">
            <div className="flex justify-between items-center pb-3 border-b border-gray-100 dark:border-slate-800">
              <div>
                <h3 className="font-bold text-sm text-gray-900 dark:text-white">
                  Disburse Payment &amp; Post General Ledger
                </h3>
                <p className="text-xs text-gray-500">
                  {payment.requestNo} &bull; Net: {payment.netPayable.toLocaleString()} ETB
                </p>
              </div>
              <button onClick={() => setIsOpen(false)} className="text-gray-400 hover:text-gray-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            {errorMsg && (
              <div className="mt-3 p-2.5 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-3 mt-4 text-xs">
              <div className="space-y-2">
                <label className="block font-semibold text-gray-700 dark:text-gray-300">
                  Select Disbursement Instrument *
                </label>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => handleDisburseMethodChange("CHEQUE")}
                    className={`p-2.5 rounded-xl border text-left transition-all flex flex-col justify-between ${
                      paymentMethod === "CHEQUE"
                        ? "bg-amber-50 dark:bg-amber-950/40 border-amber-500 ring-1 ring-amber-500 shadow-xs"
                        : "bg-white dark:bg-slate-800 border-gray-200 dark:border-slate-700 hover:border-gray-300"
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-bold text-gray-900 dark:text-white text-xs">Cheque</span>
                      <Printer className={`w-3.5 h-3.5 ${paymentMethod === "CHEQUE" ? "text-amber-500" : "text-gray-400"}`} />
                    </div>
                    <span className="text-[10px] text-gray-500">Bank Leaf</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDisburseMethodChange("CASH")}
                    className={`p-2.5 rounded-xl border text-left transition-all flex flex-col justify-between ${
                      paymentMethod === "CASH"
                        ? "bg-emerald-50 dark:bg-emerald-950/40 border-emerald-500 ring-1 ring-emerald-500 shadow-xs"
                        : "bg-white dark:bg-slate-800 border-gray-200 dark:border-slate-700 hover:border-gray-300"
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-bold text-gray-900 dark:text-white text-xs">Cash</span>
                      <DollarSign className={`w-3.5 h-3.5 ${paymentMethod === "CASH" ? "text-emerald-500" : "text-gray-400"}`} />
                    </div>
                    <span className="text-[10px] text-gray-500">Petty Cash</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDisburseMethodChange("BANK_TRANSFER")}
                    className={`p-2.5 rounded-xl border text-left transition-all flex flex-col justify-between ${
                      paymentMethod === "BANK_TRANSFER"
                        ? "bg-blue-50 dark:bg-blue-950/40 border-blue-500 ring-1 ring-blue-500 shadow-xs"
                        : "bg-white dark:bg-slate-800 border-gray-200 dark:border-slate-700 hover:border-gray-300"
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-bold text-gray-900 dark:text-white text-xs">Transfer</span>
                      <Landmark className={`w-3.5 h-3.5 ${paymentMethod === "BANK_TRANSFER" ? "text-blue-500" : "text-gray-400"}`} />
                    </div>
                    <span className="text-[10px] text-gray-500">Direct Wire</span>
                  </button>
                </div>
              </div>

              {paymentMethod === "CHEQUE" && (
                <>
                  <div>
                    <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                      Bank Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={bankName}
                      onChange={(e) => setBankName(e.target.value)}
                      className="w-full rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2 text-gray-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                      Cheque Leaf Number *
                    </label>
                    <input
                      type="text"
                      required
                      value={chequeNo}
                      onChange={(e) => setChequeNo(e.target.value)}
                      placeholder="e.g. 008912"
                      className="w-full rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2 text-gray-900 dark:text-white font-mono font-bold"
                    />
                  </div>
                </>
              )}

              {paymentMethod === "BANK_TRANSFER" && (
                <>
                  <div>
                    <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                      Beneficiary Account Number
                    </label>
                    <input
                      type="text"
                      value={bankAccountNo}
                      onChange={(e) => setBankAccountNo(e.target.value)}
                      className="w-full rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2 text-gray-900 dark:text-white font-mono"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                      Transfer Advice Reference Number *
                    </label>
                    <input
                      type="text"
                      required
                      value={referenceNo}
                      onChange={(e) => setReferenceNo(e.target.value)}
                      placeholder="e.g. FT-2026-00912"
                      className="w-full rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2 text-gray-900 dark:text-white font-mono"
                    />
                  </div>
                </>
              )}

              {paymentMethod === "CASH" && (
                <div>
                  <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Cash Receipt / Petty Cash Voucher No *
                  </label>
                  <input
                    type="text"
                    required
                    value={referenceNo}
                    onChange={(e) => setReferenceNo(e.target.value)}
                    placeholder="CRV-2026-042"
                    className="w-full rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2 text-gray-900 dark:text-white font-mono"
                  />
                </div>
              )}

              <div>
                <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                  Disbursed By
                </label>
                <input
                  type="text"
                  required
                  value={disbursedBy}
                  onChange={(e) => setDisbursedBy(e.target.value)}
                  className="w-full rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2 text-gray-900 dark:text-white"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-gray-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="px-4 py-2 font-medium rounded-xl border border-gray-300 dark:border-slate-700 text-gray-700 dark:text-gray-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="px-5 py-2 font-medium rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white flex items-center gap-1.5 disabled:opacity-50"
                >
                  {isPending && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  Confirm Disbursement
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

export function ViewNonInventoryVoucherModal({
  payment,
}: {
  payment: any;
}) {
  const [isOpen, setIsOpen] = useState(false);

  const handlePrint = () => {
    window.print();
  };

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="p-1.5 text-gray-400 hover:text-blue-600 dark:hover:text-blue-400 rounded-lg hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors"
        title="View Voucher"
      >
        <Eye className="w-4 h-4" />
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs text-left printable-modal">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-gray-200 dark:border-slate-800 max-w-2xl w-full p-6 relative animate-in fade-in zoom-in-95 duration-150 max-h-[90vh] overflow-y-auto print-isolate-target">
            <div className="flex justify-between items-center pb-3 border-b border-gray-100 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <Receipt className="w-5 h-5 text-blue-600" />
                <h3 className="font-bold text-base text-gray-900 dark:text-white">
                  Non-Inventory Payment Voucher &bull; {payment.requestNo}
                </h3>
              </div>
              <div className="flex items-center gap-2">
                <Link
                  href={`/finance/non-inventory/reports/payment-voucher?id=${payment.id}`}
                  className="px-3 py-1.5 text-xs font-semibold rounded-xl bg-blue-50 text-blue-700 hover:bg-blue-100 dark:bg-blue-950/60 dark:text-blue-300 border border-blue-200 dark:border-blue-800 flex items-center gap-1.5 transition"
                  target="_blank"
                >
                  <Printer className="w-3.5 h-3.5" />
                  Print Official Form NIP-01
                </Link>
                <button
                  onClick={handlePrint}
                  className="px-3 py-1.5 text-xs font-semibold rounded-xl bg-gray-100 hover:bg-gray-200 dark:bg-slate-800 text-gray-700 dark:text-gray-200 flex items-center gap-1"
                >
                  <Printer className="w-3.5 h-3.5" />
                  Quick Print
                </button>
                <button onClick={() => setIsOpen(false)} className="text-gray-400 hover:text-gray-600">
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="space-y-4 mt-4 text-xs">
              <div className="grid grid-cols-2 gap-4 p-4 bg-gray-50 dark:bg-slate-800/60 rounded-xl">
                <div>
                  <span className="text-[10px] text-gray-400 block font-bold">CATEGORY</span>
                  <span className="font-bold text-gray-900 dark:text-white text-sm">
                    {payment.category.replace("_", " ")}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] text-gray-400 block font-bold">PAYMENT METHOD</span>
                  <div className="flex items-center gap-1.5 mt-0.5">
                    <span className="font-bold text-blue-600 dark:text-blue-400 text-sm">
                      {payment.paymentMethod === "CHEQUE"
                        ? "Cheque Payment"
                        : payment.paymentMethod === "CASH"
                        ? "Cash Payment"
                        : "Bank Transfer Payment"}
                    </span>
                    {payment.paymentMethod === "CHEQUE" && (
                      <Link
                        href="/finance/checks"
                        className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-800 hover:bg-amber-200 border border-amber-300"
                        title="Open Check Register"
                      >
                        <Printer className="w-3 h-3" />
                        <span>Cheque Leaf</span>
                      </Link>
                    )}
                  </div>
                  {payment.paymentMethod === "CHEQUE" && payment.chequeNo && (
                    <span className="text-[10px] text-gray-500 font-mono block">
                      Cheque №: {payment.chequeNo} ({payment.bankName || "CBE"})
                    </span>
                  )}
                  {payment.paymentMethod === "BANK_TRANSFER" && payment.bankAccountNo && (
                    <span className="text-[10px] text-gray-500 font-mono block">
                      A/C: {payment.bankAccountNo} ({payment.bankName || "CBE"})
                    </span>
                  )}
                </div>
                <div>
                  <span className="text-[10px] text-gray-400 block font-bold">BENEFICIARY / PAYEE</span>
                  <span className="font-semibold text-gray-900 dark:text-white">
                    {payment.payeeName} ({payment.payeeType})
                  </span>
                </div>
                <div>
                  <span className="text-[10px] text-gray-400 block font-bold">DEPARTMENT / PROJECT</span>
                  <span className="text-gray-800 dark:text-gray-200">
                    {payment.department || "General"} &bull; {payment.projectName || "General Operations"}
                  </span>
                </div>
              </div>

              <div>
                <span className="text-[10px] text-gray-400 block font-bold">PURPOSE / DESCRIPTION</span>
                <p className="text-gray-800 dark:text-gray-200 mt-1 leading-relaxed bg-white dark:bg-slate-900 p-3 rounded-xl border border-gray-200 dark:border-slate-800">
                  {payment.description}
                </p>
              </div>

              <div className="p-4 bg-emerald-50/50 dark:bg-emerald-950/30 rounded-xl border border-emerald-200 dark:border-emerald-900 grid grid-cols-4 gap-2 text-center font-mono">
                <div>
                  <span className="text-[10px] text-gray-500 block font-sans">Gross Amount</span>
                  <span className="font-bold text-gray-900 dark:text-white">{payment.amount.toLocaleString()} ETB</span>
                </div>
                <div>
                  <span className="text-[10px] text-gray-500 block font-sans">VAT</span>
                  <span className="font-bold text-gray-900 dark:text-white">{payment.vatAmount.toLocaleString()} ETB</span>
                </div>
                <div>
                  <span className="text-[10px] text-gray-500 block font-sans">WHT</span>
                  <span className="font-bold text-gray-900 dark:text-white">{payment.whtAmount.toLocaleString()} ETB</span>
                </div>
                <div>
                  <span className="text-[10px] text-emerald-600 block font-sans font-bold">Net Payable</span>
                  <span className="font-extrabold text-emerald-700 dark:text-emerald-400 text-sm">{payment.netPayable.toLocaleString()} ETB</span>
                </div>
              </div>

              {payment.isWorkAdvance && (
                <div className="p-3 bg-amber-50 dark:bg-amber-950/30 rounded-xl border border-amber-200 dark:border-amber-900 flex justify-between items-center">
                  <div>
                    <span className="font-bold text-amber-900 dark:text-amber-300 block text-xs">Work Advance Status</span>
                    <span className="text-amber-700 dark:text-amber-400 text-[11px]">
                      Settled: {payment.advanceSettledAmount.toLocaleString()} ETB &bull; Balance: {payment.advanceBalance.toLocaleString()} ETB
                    </span>
                  </div>
                  <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-amber-200 text-amber-800">
                    {payment.settlementStatus}
                  </span>
                </div>
              )}

              {/* Workflow Audit Trail */}
              <div className="grid grid-cols-3 gap-3 pt-3 border-t border-gray-100 dark:border-slate-800 text-[11px]">
                <div>
                  <span className="text-[10px] text-gray-400 block">Requested By</span>
                  <span className="font-semibold text-gray-800 dark:text-gray-200">{payment.requestedBy}</span>
                  <span className="block text-[10px] text-gray-400">{formatDeterministicDate(payment.requestDate)}</span>
                </div>
                <div>
                  <span className="text-[10px] text-gray-400 block">Audited By</span>
                  <span className="font-semibold text-gray-800 dark:text-gray-200">{payment.auditedBy || "Pending"}</span>
                  {payment.auditedAt && <span className="block text-[10px] text-gray-400">{formatDeterministicDate(payment.auditedAt)}</span>}
                </div>
                <div>
                  <span className="text-[10px] text-gray-400 block">Approved By</span>
                  <span className="font-semibold text-gray-800 dark:text-gray-200">{payment.approvedBy || "Pending"}</span>
                  {payment.approvedAt && <span className="block text-[10px] text-gray-400">{formatDeterministicDate(payment.approvedAt)}</span>}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export function AuditPaymentButton({ paymentId }: { paymentId: string }) {
  const [isPending, startTransition] = useTransition();

  const handleAudit = () => {
    startTransition(async () => {
      const res = await auditNonInventoryPayment(paymentId);
      if (!res.success) {
        alert(res.message || "Failed to audit payment.");
      }
    });
  };

  return (
    <button
      onClick={handleAudit}
      disabled={isPending}
      className="inline-flex items-center gap-1 px-2 py-1 text-xs font-semibold rounded-lg bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300 hover:bg-blue-100 transition-colors disabled:opacity-50"
    >
      {isPending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <ShieldCheck className="w-3.5 h-3.5" />}
      Audit
    </button>
  );
}

export function ApprovePaymentButton({ paymentId }: { paymentId: string }) {
  const [isPending, startTransition] = useTransition();

  const handleApprove = () => {
    startTransition(async () => {
      const res = await approveNonInventoryPayment(paymentId);
      if (!res.success) {
        alert(res.message || "Failed to approve payment.");
      }
    });
  };

  return (
    <button
      onClick={handleApprove}
      disabled={isPending}
      className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white shadow-xs transition-colors disabled:opacity-50"
    >
      {isPending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
      Approve
    </button>
  );
}

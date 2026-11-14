"use client";

import React, { useState, useMemo } from "react";
import {
  X,
  Plus,
  AlertTriangle,
  Building2,
  Calculator,
  ShieldCheck,
  CheckCircle2,
  Calendar,
  FileText,
  DollarSign,
  Receipt,
  Layers,
  Scale,
  Award,
  Printer,
  CreditCard,
  Percent,
  TrendingUp,
  Wallet,
  ArrowRight,
  Edit3,
  Trash2,
} from "lucide-react";
import { CompanyLogo } from "@/components/common/CompanyLogo";
import { useCompanySettings } from "@/components/common/useCompanySettings";
import { formatDeterministicDate } from "@/lib/dateUtils";
import {
  createClientInvoice,
  updateClientInvoice,
  recordCashReceiptVoucher,
  deleteClientInvoice,
  deleteCashReceiptVoucher,
  updateInvoiceStatus,
} from "./actions";

export interface ContractOption {
  id: string;
  contractNo: string;
  title: string;
  clientName: string;
  clientTin: string | null;
  projectId: string | null;
  project?: {
    id: string;
    code: string;
    name: string;
  } | null;
}

export interface ProjectOption {
  id: string;
  code: string;
  name: string;
}

// -------------------------------------------------------------
// 1. NEW CLIENT BILLING INVOICE (MODEL CR-01) MODAL
// -------------------------------------------------------------
export function NewClientInvoiceModal({
  isOpen,
  onClose,
  contracts,
  projects,
}: {
  isOpen: boolean;
  onClose: () => void;
  contracts: ContractOption[];
  projects: ProjectOption[];
}) {
  const [selectedContractId, setSelectedContractId] = useState<string>(
    contracts[0]?.id || ""
  );
  const [billingPeriod, setBillingPeriod] = useState("Meskerem 2017 / Sep 2026");
  const [ipcNumber, setIpcNumber] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");

  const [grossValuation, setGrossValuation] = useState<number | "">(10000000);
  const [advanceAmortization, setAdvanceAmortization] = useState<number | "">(2000000);
  const [retentionWithheld, setRetentionWithheld] = useState<number | "">(500000);
  const [otherDeductions, setOtherDeductions] = useState<number | "">(0);

  const [dueDate, setDueDate] = useState("");
  const [clientCertRef, setClientCertRef] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const selectedContract = useMemo(() => {
    return contracts.find((c) => c.id === selectedContractId) || contracts[0];
  }, [contracts, selectedContractId]);

  React.useEffect(() => {
    if (selectedContract) {
      setTitle(`Interim Payment Application - ${selectedContract.title}`);
      setDescription(`Monthly interim valuation of completed site works certified by resident consultant for ${selectedContract.clientName}.`);
    }
  }, [selectedContract]);

  const grossNum = typeof grossValuation === "number" ? grossValuation : 0;
  const advNum = typeof advanceAmortization === "number" ? advanceAmortization : 0;
  const retNum = typeof retentionWithheld === "number" ? retentionWithheld : 0;
  const otherNum = typeof otherDeductions === "number" ? otherDeductions : 0;

  const vatAmount = Math.round(grossNum * 0.15 * 100) / 100;
  const whtAmount = Math.round(grossNum * 0.02 * 100) / 100;
  const totalInvoice = Math.round((grossNum - advNum - retNum - otherNum + vatAmount) * 100) / 100;
  const netDue = Math.round((totalInvoice - whtAmount) * 100) / 100;

  if (!isOpen) return null;

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setErrorMessage("");

    const formData = new FormData();
    formData.append("contractId", selectedContractId);
    formData.append("projectId", selectedContract?.projectId || (projects[0]?.id ?? ""));
    formData.append("billingPeriod", billingPeriod);
    if (ipcNumber) formData.append("ipcNumber", ipcNumber);
    formData.append("title", title);
    formData.append("description", description);
    formData.append("grossValuation", String(grossNum));
    formData.append("advanceAmortization", String(advNum));
    formData.append("retentionWithheld", String(retNum));
    formData.append("otherDeductions", String(otherNum));
    if (dueDate) formData.append("dueDate", dueDate);
    if (clientCertRef) formData.append("clientCertRef", clientCertRef);

    const res = await createClientInvoice(formData);
    setLoading(false);

    if (!res.success) {
      setErrorMessage(res.message);
    } else {
      onClose();
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs overflow-y-auto">
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl max-w-3xl w-full border border-slate-200 dark:border-slate-800 my-8 overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        <div className="flex items-center justify-between p-6 border-b border-slate-200 dark:border-slate-800 bg-linear-to-r from-blue-800 to-cyan-900 text-white">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-white/10 backdrop-blur-xs rounded-xl border border-white/20">
              <Receipt className="w-6 h-6 text-cyan-300" />
            </div>
            <div>
              <h2 className="text-xl font-bold tracking-tight">
                New Client Billing Invoice (Model CR-01)
              </h2>
              <p className="text-xs text-cyan-100 font-medium mt-0.5">
                Main Contract Payment Application • Proc. 285/2002 VAT & Proc. 979/2016 WHT
              </p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 text-white/80 hover:text-white rounded-lg hover:bg-white/10">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {errorMessage && (
            <div className="p-4 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 rounded-xl text-red-700 dark:text-red-400 text-sm flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1.5">
                Prime Contract & Employer *
              </label>
              <select
                value={selectedContractId}
                onChange={(e) => setSelectedContractId(e.target.value)}
                required
                className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-sm"
              >
                {contracts.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.contractNo} — {c.clientName} ({c.project?.name || "Project"})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1.5">
                Billing Period & IPC Ref
              </label>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  placeholder="e.g. Meskerem 2017"
                  value={billingPeriod}
                  onChange={(e) => setBillingPeriod(e.target.value)}
                  className="px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-xs"
                />
                <input
                  type="text"
                  placeholder="e.g. C-IPC-005"
                  value={ipcNumber}
                  onChange={(e) => setIpcNumber(e.target.value)}
                  className="px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-xs font-mono"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1.5">
              Invoice Title & Description *
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-sm mb-2"
            />
            <textarea
              rows={2}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-sm"
            />
          </div>

          {/* Numerical Valuation Inputs */}
          <div className="p-4 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-800 space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-slate-200 flex items-center gap-2">
              <Calculator className="w-4 h-4 text-cyan-600" /> Valuation & Client Contract Deductions
            </h3>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Gross Executed Work (ETB)
                </label>
                <input
                  type="number"
                  step="0.01"
                  required
                  value={grossValuation}
                  onChange={(e) => setGrossValuation(e.target.value === "" ? "" : parseFloat(e.target.value))}
                  className="w-full px-3 py-2 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-sm font-semibold"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Advance Amortization (20%)
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={advanceAmortization}
                  onChange={(e) => setAdvanceAmortization(e.target.value === "" ? "" : parseFloat(e.target.value))}
                  className="w-full px-3 py-2 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Client Retention (5%)
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={retentionWithheld}
                  onChange={(e) => setRetentionWithheld(e.target.value === "" ? "" : parseFloat(e.target.value))}
                  className="w-full px-3 py-2 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Other Adjustments (ETB)
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={otherDeductions}
                  onChange={(e) => setOtherDeductions(e.target.value === "" ? "" : parseFloat(e.target.value))}
                  className="w-full px-3 py-2 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-sm"
                />
              </div>
            </div>
          </div>

          {/* Dates & Reference */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Due Date
              </label>
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Client Certificate Approval Ref
              </label>
              <input
                type="text"
                placeholder="e.g. ERA/CORR/2026/042"
                value={clientCertRef}
                onChange={(e) => setClientCertRef(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-sm font-mono"
              />
            </div>
          </div>

          {/* Live Tax & Financial Preview Banner */}
          <div className="p-4 bg-cyan-50/80 dark:bg-cyan-950/30 rounded-xl border border-cyan-200 dark:border-cyan-900/60 space-y-2">
            <div className="flex items-center justify-between text-xs font-bold text-cyan-950 dark:text-cyan-200 uppercase tracking-wider pb-1 border-b border-cyan-200/60">
              <span>Financial Arithmetic & Tax Summary</span>
              <span className="text-[11px] text-cyan-700 font-normal">Model CR-01 Standards</span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-y-1 text-xs">
              <div>
                <span className="text-slate-500">Gross Valuation:</span>
                <p className="font-semibold text-slate-900 dark:text-white">ETB {grossNum.toLocaleString()}</p>
              </div>

              <div>
                <span className="text-slate-500">+ VAT (15%):</span>
                <p className="font-semibold text-blue-700 dark:text-blue-400">+ ETB {vatAmount.toLocaleString()}</p>
              </div>

              <div>
                <span className="text-slate-500">Total Billed:</span>
                <p className="font-semibold text-cyan-800 dark:text-cyan-300">ETB {totalInvoice.toLocaleString()}</p>
              </div>

              <div>
                <span className="text-slate-500">- Client WHT (2%):</span>
                <p className="font-semibold text-red-700 dark:text-red-400">- ETB {whtAmount.toLocaleString()}</p>
              </div>
            </div>

            <div className="pt-2 border-t border-cyan-200 dark:border-cyan-900/80 flex items-center justify-between">
              <div>
                <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                  Net Receivable from Client (Cash Settlement Expected):
                </span>
                <p className="text-[11px] text-slate-500">After 2% WHT credit slip deduction</p>
              </div>
              <span className="text-base font-extrabold text-cyan-800 dark:text-cyan-400">
                ETB {netDue.toLocaleString(undefined, { minimumFractionDigits: 2 })}
              </span>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="px-4 py-2.5 text-sm font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-6 py-2.5 bg-cyan-700 hover:bg-cyan-800 text-white font-semibold rounded-xl text-sm shadow flex items-center gap-2"
            >
              {loading ? (
                <span>Generating Invoice...</span>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Issue Client Invoice (CR-01)</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// -------------------------------------------------------------
// 2. RECORD CASH RECEIPT VOUCHER (MODEL RV-01) MODAL
// -------------------------------------------------------------
export function RecordCashReceiptModal({
  isOpen,
  onClose,
  invoices,
  contracts,
}: {
  isOpen: boolean;
  onClose: () => void;
  invoices: any[];
  contracts: ContractOption[];
}) {
  const [selectedInvoiceId, setSelectedInvoiceId] = useState<string>(
    invoices.filter((i) => Number(i.balanceDue) > 0)[0]?.id || ""
  );
  const [receivedFrom, setReceivedFrom] = useState("");
  const [amount, setAmount] = useState<number | "">(0);
  const [clientWhtDeducted, setClientWhtDeducted] = useState<number | "">(0);
  const [whtReceiptNo, setWhtReceiptNo] = useState("");

  const [paymentMethod, setPaymentMethod] = useState("BANK_TRANSFER");
  const [bankName, setBankName] = useState("Commercial Bank of Ethiopia (CBE)");
  const [bankBranch, setBankBranch] = useState("Addis Ababa Main Branch");
  const [accountNumber, setAccountNumber] = useState("1000018472910");
  const [transactionRef, setTransactionRef] = useState("");
  const [description, setDescription] = useState("");

  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const selectedInv = useMemo(() => {
    return invoices.find((i) => i.id === selectedInvoiceId) || invoices[0];
  }, [invoices, selectedInvoiceId]);

  React.useEffect(() => {
    if (selectedInv) {
      setReceivedFrom(selectedInv.clientName);
      const bal = Number(selectedInv.balanceDue || 0);
      setAmount(bal);
      setDescription(`Collection against Client Invoice ${selectedInv.invoiceNo} (${selectedInv.ipcNumber || "IPC"}) for ${selectedInv.clientName}.`);
    }
  }, [selectedInv]);

  const amtNum = typeof amount === "number" ? amount : 0;
  const whtNum = typeof clientWhtDeducted === "number" ? clientWhtDeducted : 0;
  const totalSettled = Math.round((amtNum + whtNum) * 100) / 100;

  if (!isOpen) return null;

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setErrorMessage("");

    const formData = new FormData();
    if (selectedInvoiceId) formData.append("clientInvoiceId", selectedInvoiceId);
    if (selectedInv?.contractId) formData.append("contractId", selectedInv.contractId);
    if (selectedInv?.projectId) formData.append("projectId", selectedInv.projectId);
    formData.append("receivedFrom", receivedFrom);
    formData.append("amount", String(amtNum));
    formData.append("clientWhtDeducted", String(whtNum));
    if (whtReceiptNo) formData.append("whtReceiptNo", whtReceiptNo);
    formData.append("paymentMethod", paymentMethod);
    formData.append("bankName", bankName);
    if (bankBranch) formData.append("bankBranch", bankBranch);
    if (accountNumber) formData.append("accountNumber", accountNumber);
    if (transactionRef) formData.append("transactionRef", transactionRef);
    formData.append("description", description);

    const res = await recordCashReceiptVoucher(formData);
    setLoading(false);

    if (!res.success) {
      setErrorMessage(res.message);
    } else {
      onClose();
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs overflow-y-auto">
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl max-w-2xl w-full border border-slate-200 dark:border-slate-800 my-8 overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        <div className="flex items-center justify-between p-6 border-b border-slate-200 dark:border-slate-800 bg-linear-to-r from-emerald-800 to-teal-900 text-white">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-white/10 backdrop-blur-xs rounded-xl border border-white/20">
              <DollarSign className="w-6 h-6 text-emerald-300" />
            </div>
            <div>
              <h2 className="text-xl font-bold tracking-tight">
                Record Cash Receipt Voucher (Model RV-01)
              </h2>
              <p className="text-xs text-emerald-100 font-medium mt-0.5">
                የገንዘብ መቀበያ ሰነድ • Bank Deposit, CPO or Electronic Transfer Collection
              </p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 text-white/80 hover:text-white rounded-lg hover:bg-white/10">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {errorMessage && (
            <div className="p-4 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 rounded-xl text-red-700 dark:text-red-400 text-sm flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1.5">
              Allocate Against Outstanding Invoice
            </label>
            <select
              value={selectedInvoiceId}
              onChange={(e) => setSelectedInvoiceId(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-sm"
            >
              <option value="">Direct Unallocated Contract Receipt</option>
              {invoices.map((inv) => (
                <option key={inv.id} value={inv.id}>
                  {inv.invoiceNo} — {inv.clientName} (Bal: ETB {Number(inv.balanceDue).toLocaleString()})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Payer / Client Name *
              </label>
              <input
                type="text"
                required
                value={receivedFrom}
                onChange={(e) => setReceivedFrom(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Bank / Cash Deposit Amount (ETB) *
              </label>
              <input
                type="number"
                step="0.01"
                required
                value={amount}
                onChange={(e) => setAmount(e.target.value === "" ? "" : parseFloat(e.target.value))}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-sm font-bold text-emerald-700"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Client 2% WHT Deducted (Credit Slip)
              </label>
              <input
                type="number"
                step="0.01"
                value={clientWhtDeducted}
                onChange={(e) => setClientWhtDeducted(e.target.value === "" ? "" : parseFloat(e.target.value))}
                placeholder="0.00"
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                WHT Credit Receipt Number
              </label>
              <input
                type="text"
                placeholder="e.g. WHT-ERA-2017-0099"
                value={whtReceiptNo}
                onChange={(e) => setWhtReceiptNo(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-sm font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Payment Channel
              </label>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
                className="w-full px-2.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-xs"
              >
                <option value="BANK_TRANSFER">Bank Transfer (RTGS)</option>
                <option value="CPO">Cashier Payment Order (CPO)</option>
                <option value="CHECK">Bank Check</option>
                <option value="CASH">Cash Deposit</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Target Bank
              </label>
              <select
                value={bankName}
                onChange={(e) => setBankName(e.target.value)}
                className="w-full px-2.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-xs"
              >
                <option value="Commercial Bank of Ethiopia (CBE)">CBE</option>
                <option value="Awash International Bank">Awash Bank</option>
                <option value="Dashen Bank">Dashen Bank</option>
                <option value="Hibret Bank">Hibret Bank</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Txn Ref / Check / CPO No
              </label>
              <input
                type="text"
                placeholder="Txn ID"
                value={transactionRef}
                onChange={(e) => setTransactionRef(e.target.value)}
                className="w-full px-2.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-xs font-mono"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Description / Memo *
            </label>
            <input
              type="text"
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-sm"
            />
          </div>

          <div className="p-3 bg-emerald-50 dark:bg-emerald-950/40 rounded-xl border border-emerald-200 dark:border-emerald-900 flex items-center justify-between text-xs">
            <span className="font-semibold text-emerald-900 dark:text-emerald-300">
              Total Invoice Credit to Settle:
            </span>
            <span className="text-base font-extrabold text-emerald-700 dark:text-emerald-400">
              ETB {totalSettled.toLocaleString(undefined, { minimumFractionDigits: 2 })}
            </span>
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="px-4 py-2 text-sm font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-xl text-sm shadow flex items-center gap-2"
            >
              {loading ? "Recording..." : "Record Receipt (RV-01)"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// -------------------------------------------------------------
// 3. OFFICIAL PRINTABLE MODEL CR-01 INVOICE MODAL
// -------------------------------------------------------------
export function OfficialInvoicePrintModal({
  isOpen,
  onClose,
  invoice,
}: {
  isOpen: boolean;
  onClose: () => void;
  invoice: any | null;
}) {
  const settings = useCompanySettings();
  if (!isOpen || !invoice) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/70 backdrop-blur-xs overflow-y-auto printable-modal print-isolate-target print:p-0 print:bg-white print:static">
      <div className="bg-white text-black rounded-2xl shadow-2xl max-w-4xl w-full border border-gray-300 my-4 sm:my-8 overflow-hidden print:shadow-none print:border-none print:m-0 print:max-w-none print:rounded-none">
        <div className="flex items-center justify-between p-4 bg-slate-900 text-white print:hidden">
          <div className="flex items-center gap-2">
            <Receipt className="w-5 h-5 text-cyan-400" />
            <span className="font-bold text-sm">
              Model CR-01 • {invoice.invoiceNo}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => window.print()}
              className="px-4 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 shadow"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print Invoice (CR-01)</span>
            </button>
            <button onClick={onClose} className="p-1.5 text-gray-300 hover:text-white rounded-lg hover:bg-white/10">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="p-8 sm:p-12 space-y-6 text-black bg-white print:p-2 print:space-y-3 print-receipt-sheet">
          {/* Header Box */}
          <div className="border-2 border-black flex">
            <div className="w-40 sm:w-48 border-r-2 border-black p-3 flex flex-col items-center justify-center text-center shrink-0">
              <CompanyLogo size={64} />
              <span className="text-[10px] text-gray-700 font-bold uppercase tracking-wider mt-1">
                General Contractor
              </span>
            </div>
            <div className="flex-1 p-3 flex flex-col items-center justify-center text-center">
              <div className="text-blue-800 font-bold text-sm sm:text-base">
                {settings.companyNameAm}
              </div>
              <div className="text-black font-extrabold text-base sm:text-lg uppercase tracking-wide mt-0.5">
                {settings.companyNameEn}
              </div>
              <div className="text-xs font-bold text-gray-800 mt-1 uppercase underline tracking-wider">
                Client Billing Invoice & Interim Certificate Application (Model CR-01)
              </div>
              <div className="text-[11px] text-gray-600 font-medium">
                የደንበኞች የክፍያ መጠየቂያ ደረሰኝ
              </div>
            </div>
            <div className="w-44 sm:w-52 border-l-2 border-black p-2.5 flex flex-col justify-center text-[11px] space-y-1 shrink-0 font-medium bg-gray-50/50">
              <div><strong>Form:</strong> MODEL CR-01</div>
              <div><strong>Invoice No:</strong> <span className="font-bold text-blue-700">{invoice.invoiceNo}</span></div>
              <div><strong>Date:</strong> {formatDeterministicDate(invoice.issueDate || new Date())}</div>
              <div><strong>Due Date:</strong> {formatDeterministicDate(invoice.dueDate || new Date())}</div>
              <div><strong>TIN:</strong> {settings.tinNumber} • <strong>VAT:</strong> {settings.vatNumber}</div>
            </div>
          </div>

          {/* Client & Contract Box */}
          <div className="border-2 border-black divide-y-2 divide-black text-xs">
            <div className="grid grid-cols-2 divide-x-2 divide-black">
              <div className="p-2.5">
                <span className="text-gray-600 block text-[10px] uppercase font-bold">Billed To (Employer):</span>
                <span className="font-bold text-sm text-black">{invoice.clientName}</span>
                <span className="text-gray-600 block text-[11px]">TIN: {invoice.clientTin || "Registered Client"} • Period: {invoice.billingPeriod}</span>
              </div>
              <div className="p-2.5">
                <span className="text-gray-600 block text-[10px] uppercase font-bold">Project Site & Contract:</span>
                <span className="font-bold text-sm text-black">{invoice.project?.name}</span>
                <span className="text-gray-600 block text-[11px]">Contract: {invoice.contract?.contractNo} • IPC Ref: {invoice.ipcNumber || "Interim Certificate"}</span>
              </div>
            </div>
            <div className="p-2.5">
              <span className="text-gray-600 block text-[10px] uppercase font-bold">Billing Scope:</span>
              <span className="font-semibold text-black">{invoice.title}</span>
              <p className="text-gray-700 mt-0.5 text-[11px]">{invoice.description}</p>
            </div>
          </div>

          {/* Line Items & Valuation Table */}
          <table className="w-full text-xs border-2 border-black divide-y divide-black">
            <thead className="bg-gray-100 font-bold uppercase text-[11px]">
              <tr className="divide-x divide-black">
                <th className="p-2 text-left w-12">No</th>
                <th className="p-2 text-left">Valuation & Billing Description</th>
                <th className="p-2 text-center w-28">Basis</th>
                <th className="p-2 text-right w-36">Amount (ETB)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black font-medium">
              <tr className="divide-x divide-black">
                <td className="p-2 text-center">1</td>
                <td className="p-2">Gross Certified Value of Executed Construction Works</td>
                <td className="p-2 text-center">Measurement</td>
                <td className="p-2 text-right font-bold">{Number(invoice.grossValuation).toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
              </tr>
              <tr className="divide-x divide-black">
                <td className="p-2 text-center">2</td>
                <td className="p-2">Less: Mobilization Advance Recovery Amortization</td>
                <td className="p-2 text-center font-mono">20.0%</td>
                <td className="p-2 text-right text-amber-800">({Number(invoice.advanceAmortization).toLocaleString(undefined, { minimumFractionDigits: 2 })})</td>
              </tr>
              <tr className="divide-x divide-black">
                <td className="p-2 text-center">3</td>
                <td className="p-2">Less: Contractual Retention Guarantee Withheld by Employer</td>
                <td className="p-2 text-center font-mono">5.0%</td>
                <td className="p-2 text-right text-purple-800">({Number(invoice.retentionWithheld).toLocaleString(undefined, { minimumFractionDigits: 2 })})</td>
              </tr>
              <tr className="divide-x divide-black bg-gray-50 font-bold">
                <td className="p-2 text-center">4</td>
                <td className="p-2 uppercase">Net Valuation Base Before VAT</td>
                <td className="p-2 text-center font-mono">SUBTOTAL</td>
                <td className="p-2 text-right">{Math.max(0, Number(invoice.grossValuation) - Number(invoice.advanceAmortization) - Number(invoice.retentionWithheld)).toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
              </tr>
              <tr className="divide-x divide-black">
                <td className="p-2 text-center">5</td>
                <td className="p-2">Add: Value Added Tax (VAT 15% Proc. 285/2002)</td>
                <td className="p-2 text-center font-mono">15.0%</td>
                <td className="p-2 text-right font-semibold text-blue-800">+{Number(invoice.vatAmount).toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
              </tr>
              <tr className="divide-x divide-black bg-gray-100 font-bold">
                <td className="p-2 text-center">6</td>
                <td className="p-2 uppercase">Total Tax Invoice Amount</td>
                <td className="p-2 text-center font-mono">INVOICE</td>
                <td className="p-2 text-right font-extrabold">{Number(invoice.totalInvoiceAmount).toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
              </tr>
              <tr className="divide-x divide-black">
                <td className="p-2 text-center">7</td>
                <td className="p-2">Less: Withholding Tax Deducted by Employer (MoREV Proc. 979/2016 Art. 92)</td>
                <td className="p-2 text-center font-mono">2.0%</td>
                <td className="p-2 text-right text-red-800 font-semibold">({Number(invoice.whtAmount).toLocaleString(undefined, { minimumFractionDigits: 2 })})</td>
              </tr>
              <tr className="divide-x divide-black bg-cyan-50 border-t-2 border-black font-extrabold text-sm">
                <td className="p-2.5 text-center font-extrabold">8</td>
                <td className="p-2.5 uppercase text-cyan-950 font-extrabold">
                  Net Cash Amount Due & Receivable from Employer
                </td>
                <td className="p-2.5 text-center font-mono text-cyan-900 font-bold">NET DUE</td>
                <td className="p-2.5 text-right font-extrabold text-cyan-800 text-base">
                  ETB {Number(invoice.netAmountBilled).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </td>
              </tr>
            </tbody>
          </table>

          {/* Payment Terms & Sign-offs */}
          <div className="grid grid-cols-3 border-2 border-black divide-x-2 divide-black text-center text-xs">
            <div className="p-2.5 min-h-[90px] flex flex-col justify-between">
              <span className="font-bold text-[10px] uppercase text-gray-700">Prepared By</span>
              <span className="font-serif italic text-xs">{invoice.preparedBy || "Senior Billing QS"}</span>
              <span className="text-[10px] text-gray-500 border-t pt-1">Commercial Dept</span>
            </div>
            <div className="p-2.5 min-h-[90px] flex flex-col justify-between">
              <span className="font-bold text-[10px] uppercase text-gray-700">Audited By</span>
              <span className="font-serif italic text-xs">Internal Audit Manager</span>
              <span className="text-[10px] text-gray-500 border-t pt-1">Finance & Audit</span>
            </div>
            <div className="p-2.5 min-h-[90px] flex flex-col justify-between">
              <span className="font-bold text-[10px] uppercase text-gray-700">Approved By</span>
              <span className="font-serif italic text-xs">{invoice.approvedBy || "Finance Director"}</span>
              <span className="text-[10px] text-gray-500 border-t pt-1">Finance & Commercial Director</span>
            </div>
          </div>

          {/* Statutory Verification & Platform Notice */}
          <div className="pt-2 border-t border-slate-200 text-center text-[10px] text-slate-500">
            Powered by AGA ERP • Specialized Construction ERP • Compliant with FDRE Electronic Transactions Proclamation No. 1205/2020
          </div>
        </div>
      </div>
    </div>
  );
}

// -------------------------------------------------------------
// 4. OFFICIAL PRINTABLE MODEL RV-01 CASH RECEIPT MODAL
// -------------------------------------------------------------
export function OfficialCashReceiptPrintModal({
  isOpen,
  onClose,
  receipt,
}: {
  isOpen: boolean;
  onClose: () => void;
  receipt: any | null;
}) {
  const settings = useCompanySettings();
  if (!isOpen || !receipt) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/70 backdrop-blur-xs overflow-y-auto printable-modal print-isolate-target print:p-0 print:bg-white print:static">
      <div className="bg-white text-black rounded-2xl shadow-2xl max-w-3xl w-full border border-gray-300 my-4 sm:my-8 overflow-hidden print:shadow-none print:border-none print:m-0 print:max-w-none print:rounded-none">
        <div className="flex items-center justify-between p-4 bg-slate-900 text-white print:hidden">
          <div className="flex items-center gap-2">
            <DollarSign className="w-5 h-5 text-emerald-400" />
            <span className="font-bold text-sm">
              Model RV-01 • {receipt.receiptNo}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => window.print()}
              className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 shadow"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print Receipt (RV-01)</span>
            </button>
            <button onClick={onClose} className="p-1.5 text-gray-300 hover:text-white rounded-lg hover:bg-white/10">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="p-8 sm:p-10 space-y-5 text-black bg-white print:p-2 print:space-y-3 print-receipt-sheet">
          <div className="border-2 border-black flex">
            <div className="w-36 border-r-2 border-black p-3 flex flex-col items-center justify-center text-center shrink-0">
              <CompanyLogo size={56} />
              <span className="text-[10px] text-gray-700 font-bold uppercase tracking-wider mt-1">
                General Contractor
              </span>
            </div>
            <div className="flex-1 p-3 flex flex-col items-center justify-center text-center">
              <div className="text-blue-800 font-bold text-sm">
                {settings.companyNameAm}
              </div>
              <div className="text-black font-extrabold text-base uppercase tracking-wide mt-0.5">
                {settings.companyNameEn}
              </div>
              <div className="text-xs font-bold text-gray-800 mt-1 uppercase underline tracking-wider">
                Official Cash Receipt Voucher (Model RV-01)
              </div>
              <div className="text-[11px] text-gray-600 font-medium">
                የገንዘብ መቀበያ ሰነድ
              </div>
            </div>
            <div className="w-44 border-l-2 border-black p-2.5 flex flex-col justify-center text-[11px] space-y-1 shrink-0 font-medium bg-gray-50/50">
              <div><strong>Form:</strong> MODEL RV-01</div>
              <div><strong>Receipt No:</strong> <span className="font-bold text-emerald-700">{receipt.receiptNo}</span></div>
              <div><strong>Date:</strong> {formatDeterministicDate(receipt.receiptDate || new Date())}</div>
              <div><strong>Eth. Date:</strong> {receipt.receiptDateEth || "2017 ዓ.ም"}</div>
            </div>
          </div>

          <div className="border-2 border-black divide-y-2 divide-black text-xs">
            <div className="grid grid-cols-2 divide-x-2 divide-black p-2.5">
              <div>
                <span className="text-gray-600 block text-[10px] uppercase font-bold">Received From:</span>
                <span className="font-bold text-sm text-black">{receipt.receivedFrom}</span>
              </div>
              <div className="pl-2.5">
                <span className="text-gray-600 block text-[10px] uppercase font-bold">Channel & Target Bank:</span>
                <span className="font-bold text-sm text-black">{receipt.bankName}</span>
                <span className="text-gray-600 block text-[11px]">{receipt.paymentMethod} • Ref: {receipt.transactionRef || "N/A"}</span>
              </div>
            </div>

            <div className="p-2.5">
              <span className="text-gray-600 block text-[10px] uppercase font-bold">Description / Purpose:</span>
              <span className="text-black font-medium">{receipt.description}</span>
            </div>

            <div className="p-3 bg-gray-50 flex items-center justify-between font-bold text-sm">
              <span>Amount Received in Bank / Cash:</span>
              <span className="text-emerald-800 text-base font-extrabold">
                ETB {Number(receipt.amount).toLocaleString(undefined, { minimumFractionDigits: 2 })}
              </span>
            </div>

            {Number(receipt.clientWhtDeducted) > 0 && (
              <div className="p-2.5 flex items-center justify-between text-xs text-gray-700 bg-gray-100">
                <span>Client Withholding Tax Deducted (Credit Slip {receipt.whtReceiptNo || "MoREV"}):</span>
                <span className="font-semibold">+ ETB {Number(receipt.clientWhtDeducted).toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
              </div>
            )}
          </div>

          <div className="grid grid-cols-3 border-2 border-black divide-x-2 divide-black text-center text-xs">
            <div className="p-2 min-h-[80px] flex flex-col justify-between">
              <span className="font-bold text-[10px] uppercase text-gray-700">Cashier / Receiver</span>
              <span className="font-serif italic text-xs">{receipt.cashier || "Main Cashier"}</span>
              <span className="text-[10px] text-gray-500 border-t pt-1">Treasury</span>
            </div>
            <div className="p-2 min-h-[80px] flex flex-col justify-between">
              <span className="font-bold text-[10px] uppercase text-gray-700">Internal Audit</span>
              <span className="font-serif italic text-xs">Verified</span>
              <span className="text-[10px] text-gray-500 border-t pt-1">Audit</span>
            </div>
            <div className="p-2 min-h-[80px] flex flex-col justify-between">
              <span className="font-bold text-[10px] uppercase text-gray-700">Finance Director</span>
              <span className="font-serif italic text-xs">Approved</span>
              <span className="text-[10px] text-gray-500 border-t pt-1">Approval</span>
            </div>
          </div>

          {/* Statutory Verification & Platform Notice */}
          <div className="pt-2 border-t border-slate-200 text-center text-[10px] text-slate-500">
            Powered by AGA ERP • Specialized Construction ERP • Compliant with FDRE Electronic Transactions Proclamation No. 1205/2020
          </div>
        </div>
      </div>
    </div>
  );
}

// -------------------------------------------------------------
// 5. DELETE MODALS
// -------------------------------------------------------------
export function DeleteInvoiceModal({
  isOpen,
  onClose,
  invoice,
}: {
  isOpen: boolean;
  onClose: () => void;
  invoice: any | null;
}) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  if (!isOpen || !invoice) return null;

  async function handleDelete() {
    setLoading(true);
    setError("");
    const res = await deleteClientInvoice(invoice.id);
    setLoading(false);

    if (!res.success) {
      setError(res.message);
    } else {
      onClose();
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl max-w-md w-full border border-slate-200 dark:border-slate-800 p-6 space-y-4">
        <div className="flex items-center gap-3 text-red-600">
          <div className="p-3 bg-red-100 dark:bg-red-950/60 rounded-xl">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">Delete Client Invoice</h3>
            <p className="text-xs text-slate-500">{invoice.invoiceNo}</p>
          </div>
        </div>

        {error && (
          <p className="text-xs text-red-600 bg-red-50 dark:bg-red-950 p-2.5 rounded-lg border border-red-200 dark:border-red-900">
            {error}
          </p>
        )}

        <p className="text-sm text-slate-600 dark:text-slate-400">
          Are you sure you want to delete invoice <strong className="text-slate-900 dark:text-white">{invoice.invoiceNo}</strong>?
          This can only be deleted if no cash receipts have been recorded against it.
        </p>

        <div className="flex items-center justify-end gap-3 pt-3">
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="px-4 py-2 text-sm font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleDelete}
            disabled={loading}
            className="px-5 py-2 bg-red-600 hover:bg-red-700 text-white text-sm font-semibold rounded-xl shadow transition-colors"
          >
            {loading ? "Deleting..." : "Confirm Delete"}
          </button>
        </div>
      </div>
    </div>
  );
}

export function EditClientInvoiceModal({
  isOpen,
  onClose,
  invoice,
}: {
  isOpen: boolean;
  onClose: () => void;
  invoice: any | null;
}) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [title, setTitle] = useState(invoice?.title || "");
  const [description, setDescription] = useState(invoice?.description || "");
  const [billingPeriod, setBillingPeriod] = useState(invoice?.billingPeriod || "");
  const [ipcNumber, setIpcNumber] = useState(invoice?.ipcNumber || "");
  const [dueDate, setDueDate] = useState(
    invoice?.dueDate ? new Date(invoice.dueDate).toISOString().split("T")[0] : ""
  );

  const [grossValuation, setGrossValuation] = useState<number>(Number(invoice?.grossValuation || 0));
  const [advanceAmortization, setAdvanceAmortization] = useState<number>(Number(invoice?.advanceAmortization || 0));
  const [retentionWithheld, setRetentionWithheld] = useState<number>(Number(invoice?.retentionWithheld || 0));
  const [otherDeductions, setOtherDeductions] = useState<number>(Number(invoice?.otherDeductions || 0));

  // Reset fields when invoice prop updates
  React.useEffect(() => {
    if (invoice) {
      setTitle(invoice.title || "");
      setDescription(invoice.description || "");
      setBillingPeriod(invoice.billingPeriod || "");
      setIpcNumber(invoice.ipcNumber || "");
      setDueDate(invoice.dueDate ? new Date(invoice.dueDate).toISOString().split("T")[0] : "");
      setGrossValuation(Number(invoice.grossValuation || 0));
      setAdvanceAmortization(Number(invoice.advanceAmortization || 0));
      setRetentionWithheld(Number(invoice.retentionWithheld || 0));
      setOtherDeductions(Number(invoice.otherDeductions || 0));
    }
  }, [invoice]);

  if (!isOpen || !invoice) return null;

  const hasReceipts = invoice.receipts && invoice.receipts.length > 0;

  // Live calculation if editable
  const vatAmount = Math.round(grossValuation * 0.15 * 100) / 100;
  const whtAmount = Math.round(grossValuation * 0.02 * 100) / 100;
  const totalInvoice = Math.round((grossValuation - advanceAmortization - retentionWithheld - otherDeductions + vatAmount) * 100) / 100;
  const netBilled = Math.round((totalInvoice - whtAmount) * 100) / 100;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");

    const formData = new FormData();
    formData.set("title", title);
    formData.set("description", description);
    formData.set("billingPeriod", billingPeriod);
    if (ipcNumber) formData.set("ipcNumber", ipcNumber);
    if (dueDate) formData.set("dueDate", dueDate);

    if (!hasReceipts) {
      formData.set("grossValuation", grossValuation.toString());
      formData.set("advanceAmortization", advanceAmortization.toString());
      formData.set("retentionWithheld", retentionWithheld.toString());
      formData.set("otherDeductions", otherDeductions.toString());
    }

    const res = await updateClientInvoice(invoice.id, formData);
    setLoading(false);

    if (!res.success) {
      setError(res.message);
    } else {
      onClose();
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs overflow-y-auto">
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl max-w-2xl w-full border border-slate-200 dark:border-slate-800 p-6 space-y-4 my-8 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-amber-50 dark:bg-amber-950/60 rounded-xl border border-amber-200 dark:border-amber-800 text-amber-600 dark:text-amber-400">
              <Edit3 className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-mono text-sm font-bold text-amber-700 dark:text-amber-300 bg-amber-100 dark:bg-amber-950 px-2 py-0.5 rounded border border-amber-300 dark:border-amber-800">
                  {invoice.invoiceNo}
                </span>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Edit Client Invoice
                </h3>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Client: {invoice.clientName}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div className="p-3 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 text-red-700 dark:text-red-300 text-xs rounded-xl flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <div>
            <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1">
              Invoice Title / Subject *
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-medium"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1">
                Billing Period *
              </label>
              <input
                type="text"
                required
                value={billingPeriod}
                onChange={(e) => setBillingPeriod(e.target.value)}
                placeholder="e.g. Meskerem 2017 / Sep 2026"
                className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1">
                Linked IPC Number
              </label>
              <input
                type="text"
                value={ipcNumber}
                onChange={(e) => setIpcNumber(e.target.value)}
                placeholder="e.g. CLIENT-IPC-004"
                className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-mono"
              />
            </div>

            <div>
              <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1">
                Due Date
              </label>
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-mono"
              />
            </div>
          </div>

          <div>
            <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1">
              Description / Scope of Executed Works *
            </label>
            <textarea
              required
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
            />
          </div>

          {!hasReceipts ? (
            <div className="p-3.5 bg-slate-50 dark:bg-slate-850 rounded-xl border border-slate-200 dark:border-slate-800 space-y-3">
              <span className="font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider block">
                Financial Buildup (Uncollected Invoice)
              </span>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <div>
                  <label className="block text-[11px] text-slate-500 mb-0.5">Gross Work Value</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={grossValuation || ""}
                    onChange={(e) => setGrossValuation(parseFloat(e.target.value) || 0)}
                    className="w-full p-2 rounded-lg font-mono font-bold border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-[11px] text-slate-500 mb-0.5">Advance Amortization</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={advanceAmortization || ""}
                    onChange={(e) => setAdvanceAmortization(parseFloat(e.target.value) || 0)}
                    className="w-full p-2 rounded-lg font-mono border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-[11px] text-slate-500 mb-0.5">5% Retention</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={retentionWithheld || ""}
                    onChange={(e) => setRetentionWithheld(parseFloat(e.target.value) || 0)}
                    className="w-full p-2 rounded-lg font-mono border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-[11px] text-slate-500 mb-0.5">Other Deductions</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={otherDeductions || ""}
                    onChange={(e) => setOtherDeductions(parseFloat(e.target.value) || 0)}
                    className="w-full p-2 rounded-lg font-mono border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              {/* Financial Calculation Bar */}
              <div className="p-2.5 bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-800 flex items-center justify-between font-mono text-[11px]">
                <div>
                  <span className="text-slate-400">VAT (15%): </span>
                  <strong className="text-blue-600">{vatAmount.toLocaleString()}</strong>
                </div>
                <div>
                  <span className="text-slate-400">WHT (2%): </span>
                  <strong className="text-amber-600">{whtAmount.toLocaleString()}</strong>
                </div>
                <div>
                  <span className="text-slate-400">Net Receivable: </span>
                  <strong className="text-emerald-600 font-bold">{netBilled.toLocaleString()} ETB</strong>
                </div>
              </div>
            </div>
          ) : (
            <div className="p-3 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 rounded-xl text-xs text-amber-800 dark:text-amber-300">
              <strong>Notice:</strong> Financial amounts cannot be altered because {invoice.receipts.length} cash collection receipts have already been registered against this invoice.
            </div>
          )}

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl shadow transition-colors"
            >
              {loading ? "Saving..." : "Update Invoice"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function DeleteReceiptModal({
  isOpen,
  onClose,
  receipt,
}: {
  isOpen: boolean;
  onClose: () => void;
  receipt: any | null;
}) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  if (!isOpen || !receipt) return null;

  async function handleDelete() {
    setLoading(true);
    setError("");
    const res = await deleteCashReceiptVoucher(receipt.id);
    setLoading(false);

    if (!res.success) {
      setError(res.message);
    } else {
      onClose();
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl max-w-md w-full border border-slate-200 dark:border-slate-800 p-6 space-y-4">
        <div className="flex items-center gap-3 text-red-600">
          <div className="p-3 bg-red-100 dark:bg-red-950/60 rounded-xl">
            <Trash2 className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">Delete Cash Receipt Voucher</h3>
            <p className="text-xs text-slate-500 font-mono">{receipt.receiptNo}</p>
          </div>
        </div>

        {error && (
          <p className="text-xs text-red-600 bg-red-50 dark:bg-red-950 p-2.5 rounded-lg border border-red-200 dark:border-red-900">
            {error}
          </p>
        )}

        <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700 space-y-1.5 text-xs font-mono">
          <div className="flex justify-between">
            <span className="text-slate-500">Payer:</span>
            <strong className="text-slate-900 dark:text-white font-sans">{receipt.receivedFrom}</strong>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">Deposit Amount:</span>
            <strong className="text-emerald-600">ETB {Number(receipt.amount).toLocaleString(undefined, { minimumFractionDigits: 2 })}</strong>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">Total Settled:</span>
            <strong className="text-slate-900 dark:text-white">ETB {Number(receipt.totalCreditSettled).toLocaleString(undefined, { minimumFractionDigits: 2 })}</strong>
          </div>
        </div>

        <div className="p-3 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800 rounded-xl text-xs text-red-800 dark:text-red-300 leading-relaxed">
          <div className="font-bold flex items-center gap-1.5 mb-1">
            <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
            General Ledger Reversal Notice
          </div>
          Deleting this cash receipt voucher will automatically decrement the bank account balance (1000) and restore the Accounts Receivable (1200) balance on the linked client invoice.
        </div>

        <div className="flex items-center justify-end gap-3 pt-3">
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleDelete}
            disabled={loading}
            className="px-5 py-2 bg-red-600 hover:bg-red-700 text-white text-xs font-bold rounded-xl shadow transition-colors"
          >
            {loading ? "Reversing..." : "Confirm Reverse & Delete"}
          </button>
        </div>
      </div>
    </div>
  );
}

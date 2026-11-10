"use client";

import React, { useState, useMemo, useEffect } from "react";
import Link from "next/link";
import {
  FileCheck,
  Calculator,
  ShieldCheck,
  AlertCircle,
  Coins,
  Receipt,
  Building,
  CheckCircle2,
  ArrowRight,
  TrendingUp,
  Plus,
  Trash2,
  Layers,
  History,
  Info,
} from "lucide-react";
import { createCertificate, CertificateItemPayload } from "./actions";
import { useCompanySettings } from "@/components/common/useCompanySettings";

export interface SubcontractorOption {
  id: string;
  name: string;
  trade: string;
  agreementNo: string | null;
  tinNumber: string | null;
  vatNumber: string | null;
  contractSum: number | null;
  advancePayment: number;
  advanceRecoveryRate: number;
  recoveredAdvance: number;
  retentionRate: number;
  cumulativeRetention: number;
  contactPerson: string | null;
  contactPhone: string | null;
  paymentCertificatesCount: number;
}

export interface BoqItemOption {
  id: string;
  itemNumber: string;
  description: string;
  unit: string;
  quantity: number;
  unitRate: number;
  revenueAmount: number;
  categoryCode?: string | null;
  categoryName?: string | null;
}

export interface PriorPaymentMap {
  [subContractorId: string]: {
    byBoqId: Record<string, { qty: number; amount: number }>;
    byItemNum: Record<string, { qty: number; amount: number }>;
    byDesc: Record<string, { qty: number; amount: number }>;
    count: number;
    lastCertNo?: string;
  };
}

export interface CertificateLineItem {
  id: string;
  boqItemId?: string | null;
  itemNumber: string;
  description: string;
  unit: string;
  rate: number;
  contractQty: number;
  contractAmount: number;
  previousQty: number;
  previousAmount: number;
  currentQty: number;
  currentAmount: number;
  todateQty: number;
  todateAmount: number;
  remark: string;
}

interface Props {
  projectId: string;
  projectCode: string;
  projectName: string;
  subContractors: SubcontractorOption[];
  boqItems?: BoqItemOption[];
  priorPayments?: PriorPaymentMap;
  initialSubContractorId?: string;
  defaultCertNo: string;
}

export default function NewCertificateForm({
  projectId,
  projectCode,
  projectName,
  subContractors,
  boqItems = [],
  priorPayments = {},
  initialSubContractorId,
  defaultCertNo,
}: Props) {
  const settings = useCompanySettings();
  const [selectedSubId, setSelectedSubId] = useState(
    initialSubContractorId || (subContractors[0]?.id ?? "")
  );
  const [certNo, setCertNo] = useState(defaultCertNo);
  const [materialFuelDeduction, setMaterialFuelDeduction] = useState<number | "">(0);
  const [otherDeductions, setOtherDeductions] = useState<number | "">(0);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const selectedSub = useMemo(() => {
    return subContractors.find((s) => s.id === selectedSubId) || null;
  }, [subContractors, selectedSubId]);

  const priorInfo = useMemo(() => {
    return priorPayments[selectedSubId] || {
      byBoqId: {},
      byItemNum: {},
      byDesc: {},
      count: 0,
      lastCertNo: undefined,
    };
  }, [priorPayments, selectedSubId]);

  const paymentSummaryNo = useMemo(() => {
    const nextSeq = (priorInfo.count || 0) + 1;
    return String(nextSeq).padStart(2, "0");
  }, [priorInfo]);

  // Build line items from BOQ items + Prior payments lookup
  const initialLineItems = useMemo<CertificateLineItem[]>(() => {
    if (boqItems.length > 0) {
      return boqItems.map((boq, index) => {
        const prior =
          priorInfo.byBoqId[boq.id] ||
          priorInfo.byItemNum[boq.itemNumber] ||
          priorInfo.byDesc[boq.description.trim().toLowerCase()] || {
            qty: 0,
            amount: 0,
          };

        const contractQty = boq.quantity;
        const rate = boq.unitRate;
        const contractAmount = Math.round(contractQty * rate * 100) / 100;
        const previousQty = prior.qty;
        const previousAmount =
          prior.amount > 0 ? prior.amount : Math.round(previousQty * rate * 100) / 100;
        const currentQty = 0;
        const currentAmount = 0;
        const todateQty = previousQty;
        const todateAmount = previousAmount;
        const pct =
          contractQty > 0
            ? ((todateQty / contractQty) * 100).toFixed(1) + "% Paid"
            : "-";

        return {
          id: `boq-${boq.id}-${index}`,
          boqItemId: boq.id,
          itemNumber: boq.itemNumber || String(index + 1),
          description: boq.description,
          unit: boq.unit,
          rate,
          contractQty,
          contractAmount,
          previousQty,
          previousAmount,
          currentQty,
          currentAmount,
          todateQty,
          todateAmount,
          remark: pct,
        };
      });
    }

    // Default template item if no BOQ items present
    return [
      {
        id: "item-default-1",
        itemNumber: "1",
        description: "General Subcontract Construction Works",
        unit: "LS",
        rate: 100000,
        contractQty: 1,
        contractAmount: 100000,
        previousQty: 0,
        previousAmount: 0,
        currentQty: 1,
        currentAmount: 100000,
        todateQty: 1,
        todateAmount: 100000,
        remark: "100.0% Paid",
      },
    ];
  }, [boqItems, priorInfo]);

  const [tableItems, setTableItems] = useState<CertificateLineItem[]>(initialLineItems);

  // Sync table items whenever subcontractor changes so prior payments recalculate
  useEffect(() => {
    setTableItems(initialLineItems);
  }, [initialLineItems]);

  // Handle current quantity change on a line item
  const handleCurrentQtyChange = (id: string, newQtyVal: number) => {
    const qty = Math.max(0, Number(newQtyVal) || 0);

    setTableItems((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;

        const currentAmount = Math.round(qty * item.rate * 100) / 100;
        const todateQty = Math.round((item.previousQty + qty) * 10000) / 10000;
        const todateAmount = Math.round((item.previousAmount + currentAmount) * 100) / 100;
        const pct =
          item.contractQty > 0
            ? ((todateQty / item.contractQty) * 100).toFixed(1) + "% Paid"
            : "-";

        return {
          ...item,
          currentQty: qty,
          currentAmount,
          todateQty,
          todateAmount,
          remark: pct,
        };
      })
    );
  };

  // Add remaining item from project BOQ
  const handleAddBoqItem = (boqId: string) => {
    const boq = boqItems.find((b) => b.id === boqId);
    if (!boq) return;

    const prior =
      priorInfo.byBoqId[boq.id] ||
      priorInfo.byItemNum[boq.itemNumber] ||
      priorInfo.byDesc[boq.description.trim().toLowerCase()] || {
        qty: 0,
        amount: 0,
      };

    const contractQty = boq.quantity;
    const rate = boq.unitRate;
    const contractAmount = Math.round(contractQty * rate * 100) / 100;
    const previousQty = prior.qty;
    const previousAmount =
      prior.amount > 0 ? prior.amount : Math.round(previousQty * rate * 100) / 100;

    const newItem: CertificateLineItem = {
      id: `boq-${boq.id}-${Date.now()}`,
      boqItemId: boq.id,
      itemNumber: boq.itemNumber || String(tableItems.length + 1),
      description: boq.description,
      unit: boq.unit,
      rate,
      contractQty,
      contractAmount,
      previousQty,
      previousAmount,
      currentQty: 0,
      currentAmount: 0,
      todateQty: previousQty,
      todateAmount: previousAmount,
      remark: contractQty > 0 ? ((previousQty / contractQty) * 100).toFixed(1) + "% Paid" : "-",
    };

    setTableItems((prev) => [...prev, newItem]);
  };

  // Add custom line item
  const handleAddCustomRow = () => {
    const newItem: CertificateLineItem = {
      id: `custom-${Date.now()}`,
      itemNumber: String(tableItems.length + 1),
      description: "Additional Site Work / Variation",
      unit: "m2",
      rate: 100,
      contractQty: 100,
      contractAmount: 10000,
      previousQty: 0,
      previousAmount: 0,
      currentQty: 0,
      currentAmount: 0,
      todateQty: 0,
      todateAmount: 0,
      remark: "0.0% Paid",
    };
    setTableItems((prev) => [...prev, newItem]);
  };

  const handleRemoveRow = (id: string) => {
    if (tableItems.length <= 1) {
      alert("Certificate must have at least one line item.");
      return;
    }
    setTableItems((prev) => prev.filter((it) => it.id !== id));
  };

  // Aggregated Totals
  const totalContractAmount = useMemo(
    () => tableItems.reduce((acc, it) => acc + it.contractAmount, 0),
    [tableItems]
  );
  const totalPreviousAmount = useMemo(
    () => tableItems.reduce((acc, it) => acc + it.previousAmount, 0),
    [tableItems]
  );
  const totalCurrentAmount = useMemo(
    () => tableItems.reduce((acc, it) => acc + it.currentAmount, 0),
    [tableItems]
  );
  const totalTodateAmount = useMemo(
    () => tableItems.reduce((acc, it) => acc + it.todateAmount, 0),
    [tableItems]
  );

  // Financial Deductions
  const grossValuation = totalCurrentAmount;
  const numMatDeduction = typeof materialFuelDeduction === "number" ? materialFuelDeduction : 0;
  const numOtherDeduction = typeof otherDeductions === "number" ? otherDeductions : 0;

  // Advance Payment Amortization
  const totalAdvance = selectedSub ? selectedSub.advancePayment : 0;
  const recoveredSoFar = selectedSub ? selectedSub.recoveredAdvance : 0;
  const remainingAdvance = Math.max(0, totalAdvance - recoveredSoFar);
  const recoveryRate = selectedSub ? selectedSub.advanceRecoveryRate : 20;

  const advanceDeduction = Math.min(
    Math.round(grossValuation * (recoveryRate / 100) * 100) / 100,
    remainingAdvance
  );

  // 5% FIDIC Retention Guarantee
  const retentionRate = selectedSub ? selectedSub.retentionRate : 5;
  const retentionDeduction = Math.round(grossValuation * (retentionRate / 100) * 100) / 100;

  // Statutory Ethiopian Taxes
  const vatRate = 15.0; // Proc. 285/2002
  const vatAmount = Math.round(grossValuation * 0.15 * 100) / 100;
  const totalGrossWithVat = grossValuation + vatAmount;

  const whtRate = 3.0; // Proc. 979/2016 Art. 92
  const whtAmount = Math.round(grossValuation * 0.03 * 100) / 100;

  const totalDeductions =
    advanceDeduction +
    retentionDeduction +
    numMatDeduction +
    numOtherDeduction +
    whtAmount;

  const netPayable = Math.max(0, Math.round((totalGrossWithVat - totalDeductions) * 100) / 100);

  const formatETB = (val: number) =>
    new Intl.NumberFormat("en-ET", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(val);

  // Prepare JSON payload for server action
  const itemsJsonPayload: CertificateItemPayload[] = tableItems.map((it) => ({
    boqItemId: it.boqItemId || null,
    itemNumber: it.itemNumber,
    description: it.description,
    unit: it.unit,
    rate: it.rate,
    contractQty: it.contractQty,
    contractAmount: it.contractAmount,
    previousQty: it.previousQty,
    previousAmount: it.previousAmount,
    currentQty: it.currentQty,
    currentAmount: it.currentAmount,
    todateQty: it.todateQty,
    todateAmount: it.todateAmount,
    remark: it.remark,
  }));

  const availableBoqItemsToAdd = boqItems.filter(
    (b) => !tableItems.some((it) => it.boqItemId === b.id)
  );

  return (
    <form
      action={createCertificate.bind(null, projectId)}
      onSubmit={() => setIsSubmitting(true)}
      className="space-y-6"
    >
      {/* Hidden inputs passed to server action */}
      <input type="hidden" name="itemsJson" value={JSON.stringify(itemsJsonPayload)} />
      <input
        type="hidden"
        name="description"
        value={tableItems[0]?.description || "Subcontract Payment Certificate"}
      />
      <input type="hidden" name="unit" value={tableItems[0]?.unit || "LS"} />
      <input type="hidden" name="rate" value={String(tableItems[0]?.rate || 0)} />

      {/* 1. Header Information & Subcontractor Selector Card */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-gray-200 dark:border-slate-800 p-6 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1.5">
              Select Subcontractor (ተቋራጭ ምረጥ) *
            </label>
            <select
              name="subContractorId"
              value={selectedSubId}
              onChange={(e) => setSelectedSubId(e.target.value)}
              required
              className="w-full rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-sm text-gray-900 dark:text-white focus:border-blue-500 focus:ring-2 focus:ring-blue-500 font-medium"
            >
              <option value="">Select Subcontractor...</option>
              {subContractors.map((sc) => (
                <option key={sc.id} value={sc.id}>
                  {sc.name} ({sc.trade}) {sc.agreementNo ? `• ${sc.agreementNo}` : ""}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1.5">
              Certificate Document No (የሰነድ ቁጥር) *
            </label>
            <input
              type="text"
              name="certificateNo"
              value={certNo}
              onChange={(e) => setCertNo(e.target.value)}
              required
              placeholder="e.g. IPC-006"
              className="w-full rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-sm font-mono text-gray-900 dark:text-white focus:border-blue-500 focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1.5">
              Summary of Payment Sequence (የክፍያ ቁጥር)
            </label>
            <div className="flex items-center px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-sm font-semibold text-slate-800 dark:text-slate-200">
              <span className="text-slate-500 mr-2">Payment No:</span>
              <span className="font-mono text-blue-600 dark:text-blue-400">
                {paymentSummaryNo}
              </span>
              <span className="ml-auto text-[11px] text-slate-400 font-normal">
                ({priorInfo.count} prior payment{priorInfo.count === 1 ? "" : "s"})
              </span>
            </div>
          </div>
        </div>

        {/* Audit Status Alert */}
        <div className="flex items-center gap-2.5 p-3 rounded-xl bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800/60 text-xs text-blue-900 dark:text-blue-200">
          <History className="w-4 h-4 text-blue-600 shrink-0" />
          <span>
            {priorInfo.count > 0 ? (
              <span>
                <strong>Prior Payments Verified:</strong> Found {priorInfo.count} previous
                certificate(s) for this subcontractor (Last:{" "}
                <span className="font-mono font-semibold">{priorInfo.lastCertNo}</span>).
                Cumulative executed quantities have been automatically retrieved into the
                &quot;Previous Executed&quot; column.
              </span>
            ) : (
              <span>
                <strong>First Payment Certificate (No. 01):</strong> No prior certificates found
                for this subcontractor. Previous executed quantities start at 0.00.
              </span>
            )}
          </span>
        </div>
      </div>

      {/* 2. SUBCONTRACT PAYMENT SUMMARY TABLE (Matching user's IPC-006 format) */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-gray-200 dark:border-slate-800 overflow-hidden">
        {/* Table Header Bar */}
        <div className="p-4 sm:p-5 border-b border-gray-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50/70 dark:bg-slate-900/70">
          <div>
            <div className="text-[11px] font-semibold text-blue-600 uppercase tracking-wider">
              {settings.companyNameAm} &bull; {settings.companyNameEn}
            </div>
            <h2 className="text-base font-bold text-gray-900 dark:text-white uppercase tracking-wide flex items-center gap-2 mt-0.5">
              <span>SUBCONTRACT PAYMENT SUMMARY</span>
              <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-blue-100 text-blue-800 dark:bg-blue-900/60 dark:text-blue-200">
                NO. {paymentSummaryNo}
              </span>
            </h2>
            <div className="text-xs text-slate-500 mt-0.5">
              Project: <span className="font-medium text-slate-800 dark:text-slate-200">{projectName}</span> &bull; Subcontractor:{" "}
              <span className="font-medium text-slate-800 dark:text-slate-200">{selectedSub?.name || "N/A"}</span>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {availableBoqItemsToAdd.length > 0 && (
              <select
                onChange={(e) => {
                  if (e.target.value) {
                    handleAddBoqItem(e.target.value);
                    e.target.value = "";
                  }
                }}
                defaultValue=""
                className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-300 focus:outline-none"
              >
                <option value="" disabled>
                  + Add Item from BOQ ({availableBoqItemsToAdd.length} available)...
                </option>
                {availableBoqItemsToAdd.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.itemNumber} - {b.description.slice(0, 45)}...
                  </option>
                ))}
              </select>
            )}

            <button
              type="button"
              onClick={handleAddCustomRow}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-300 transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5 text-blue-600" />
              <span>Add Custom Row</span>
            </button>
          </div>
        </div>

        {/* The 9-Column Multi-Item Table matching screenshot */}
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              {/* Row 1 Header */}
              <tr className="bg-[#1e3a8a] text-white">
                <th rowSpan={2} className="p-2.5 text-center font-bold border-r border-blue-800 w-12">
                  Item
                </th>
                <th rowSpan={2} className="p-2.5 font-bold border-r border-blue-800 min-w-[240px]">
                  Description
                </th>
                <th rowSpan={2} className="p-2.5 text-center font-bold border-r border-blue-800 w-16">
                  Unit
                </th>
                <th rowSpan={2} className="p-2.5 text-right font-bold border-r border-blue-800 w-24">
                  Rate (ETB)
                </th>
                <th colSpan={2} className="p-2 text-center font-bold border-r border-blue-800 border-b border-blue-800 bg-[#1e40af]">
                  Contract
                </th>
                <th colSpan={2} className="p-2 text-center font-bold border-r border-blue-800 border-b border-blue-800 bg-[#1e40af]">
                  Previous Executed
                </th>
                <th colSpan={2} className="p-2 text-center font-bold border-r border-blue-800 border-b border-blue-800 bg-[#2563eb]">
                  Current Executed
                </th>
                <th colSpan={2} className="p-2 text-center font-bold border-r border-blue-800 border-b border-blue-800 bg-[#1e40af]">
                  Todate Executed
                </th>
                <th rowSpan={2} className="p-2.5 text-center font-bold border-r border-blue-800 w-24">
                  Remark
                </th>
                <th rowSpan={2} className="p-2.5 text-center font-bold w-10">
                  &times;
                </th>
              </tr>
              {/* Row 2 Sub-headers */}
              <tr className="bg-[#172554] text-white text-[11px]">
                <th className="p-2 text-right border-r border-blue-900 font-semibold w-20">Quantity</th>
                <th className="p-2 text-right border-r border-blue-900 font-semibold w-28">Amount (Birr)</th>
                <th className="p-2 text-right border-r border-blue-900 font-semibold w-20">Quantity</th>
                <th className="p-2 text-right border-r border-blue-900 font-semibold w-28">Amount (Birr)</th>
                <th className="p-2 text-right border-r border-blue-900 font-semibold w-24 bg-blue-900/60">Quantity *</th>
                <th className="p-2 text-right border-r border-blue-900 font-semibold w-28 bg-blue-900/60">Amount (Birr)</th>
                <th className="p-2 text-right border-r border-blue-900 font-semibold w-20">Quantity</th>
                <th className="p-2 text-right border-r border-blue-900 font-semibold w-28">Amount (Birr)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 dark:divide-slate-800 text-gray-800 dark:text-slate-200">
              {tableItems.map((item, index) => (
                <tr
                  key={item.id}
                  className={`hover:bg-blue-50/40 dark:hover:bg-slate-800/40 transition-colors ${
                    index % 2 === 1 ? "bg-slate-50/50 dark:bg-slate-900/30" : ""
                  }`}
                >
                  {/* Item Number */}
                  <td className="p-2 text-center font-mono font-semibold border-r border-gray-200 dark:border-slate-800">
                    {item.itemNumber}
                  </td>

                  {/* Description */}
                  <td className="p-2 border-r border-gray-200 dark:border-slate-800">
                    <div className="font-medium text-gray-900 dark:text-white leading-snug">
                      {item.description}
                    </div>
                    {item.boqItemId && (
                      <span className="inline-block mt-0.5 text-[10px] text-blue-600 dark:text-blue-400 font-mono">
                        BOQ Ref: #{item.itemNumber}
                      </span>
                    )}
                  </td>

                  {/* Unit */}
                  <td className="p-2 text-center border-r border-gray-200 dark:border-slate-800 font-mono text-[11px]">
                    {item.unit}
                  </td>

                  {/* Rate */}
                  <td className="p-2 text-right font-mono border-r border-gray-200 dark:border-slate-800 font-medium">
                    {formatETB(item.rate)}
                  </td>

                  {/* Contract Quantity & Amount */}
                  <td className="p-2 text-right font-mono border-r border-gray-200 dark:border-slate-800 text-slate-600 dark:text-slate-400">
                    {formatETB(item.contractQty)}
                  </td>
                  <td className="p-2 text-right font-mono border-r border-gray-200 dark:border-slate-800 text-slate-600 dark:text-slate-400">
                    {formatETB(item.contractAmount)}
                  </td>

                  {/* Previous Executed Quantity & Amount */}
                  <td className="p-2 text-right font-mono border-r border-gray-200 dark:border-slate-800 text-slate-500">
                    {formatETB(item.previousQty)}
                  </td>
                  <td className="p-2 text-right font-mono border-r border-gray-200 dark:border-slate-800 text-slate-500">
                    {formatETB(item.previousAmount)}
                  </td>

                  {/* Current Executed Quantity (EDITABLE INPUT) */}
                  <td className="p-1.5 border-r border-gray-200 dark:border-slate-800 bg-blue-50/50 dark:bg-blue-950/20">
                    <input
                      type="number"
                      step="any"
                      min="0"
                      value={item.currentQty || ""}
                      onChange={(e) => handleCurrentQtyChange(item.id, parseFloat(e.target.value) || 0)}
                      placeholder="0.00"
                      className="w-full px-2 py-1.5 text-right font-mono font-bold text-blue-700 dark:text-blue-300 rounded border border-blue-300 dark:border-blue-700 bg-white dark:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500 text-xs"
                    />
                  </td>

                  {/* Current Executed Amount */}
                  <td className="p-2 text-right font-mono font-bold text-blue-900 dark:text-blue-200 border-r border-gray-200 dark:border-slate-800 bg-blue-50/50 dark:bg-blue-950/20">
                    {formatETB(item.currentAmount)}
                  </td>

                  {/* Todate Executed Quantity & Amount */}
                  <td className="p-2 text-right font-mono border-r border-gray-200 dark:border-slate-800 font-semibold text-slate-900 dark:text-white">
                    {formatETB(item.todateQty)}
                  </td>
                  <td className="p-2 text-right font-mono border-r border-gray-200 dark:border-slate-800 font-semibold text-slate-900 dark:text-white">
                    {formatETB(item.todateAmount)}
                  </td>

                  {/* Remark (% Paid) */}
                  <td className="p-2 text-center border-r border-gray-200 dark:border-slate-800 font-medium text-[11px] text-slate-700 dark:text-slate-300">
                    {item.remark}
                  </td>

                  {/* Remove Button */}
                  <td className="p-2 text-center">
                    <button
                      type="button"
                      onClick={() => handleRemoveRow(item.id)}
                      className="text-slate-400 hover:text-red-600 transition-colors p-1"
                      title="Remove row"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>

            {/* Total Row matching screenshot */}
            <tfoot>
              <tr className="bg-slate-100 dark:bg-slate-800/80 font-bold border-t-2 border-slate-300 dark:border-slate-700">
                <td colSpan={4} className="p-3 text-right font-bold tracking-wider uppercase text-slate-800 dark:text-slate-200 border-r border-slate-300 dark:border-slate-700 pr-4">
                  Total Amount...........
                </td>
                <td className="p-3 text-right font-mono border-r border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-400">
                  {/* Blank or total qty */}
                </td>
                <td className="p-3 text-right font-mono border-r border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white font-bold">
                  {formatETB(totalContractAmount)}
                </td>
                <td className="p-3 text-right font-mono border-r border-slate-300 dark:border-slate-700"></td>
                <td className="p-3 text-right font-mono border-r border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-400 font-bold">
                  {formatETB(totalPreviousAmount)}
                </td>
                <td className="p-3 text-right font-mono border-r border-slate-300 dark:border-slate-700 bg-blue-100/40 dark:bg-blue-950/40"></td>
                <td className="p-3 text-right font-mono border-r border-slate-300 dark:border-slate-700 text-blue-700 dark:text-blue-300 font-bold bg-blue-100/40 dark:bg-blue-950/40">
                  {formatETB(totalCurrentAmount)}
                </td>
                <td className="p-3 text-right font-mono border-r border-slate-300 dark:border-slate-700"></td>
                <td className="p-3 text-right font-mono border-r border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white font-bold">
                  {formatETB(totalTodateAmount)}
                </td>
                <td colSpan={2} className="p-3"></td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      {/* 3. Deductions & Statutory Valuation Breakdown Card */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-gray-200 dark:border-slate-800 p-6 space-y-4">
          <h3 className="text-sm font-bold text-gray-900 dark:text-white flex items-center gap-2 border-b border-gray-100 dark:border-slate-800 pb-3">
            <Coins className="w-4 h-4 text-emerald-600" />
            <span>Site Contra-Charges & Deductions (ተቀናሾች)</span>
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                Fuel & Material Contra-Charge (ETB)
              </label>
              <input
                type="number"
                name="materialFuelDeduction"
                step="any"
                min="0"
                value={materialFuelDeduction}
                onChange={(e) =>
                  setMaterialFuelDeduction(e.target.value === "" ? "" : parseFloat(e.target.value))
                }
                placeholder="0.00"
                className="w-full rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-xs font-mono text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
              />
              <p className="text-[10px] text-gray-400 mt-1">Direct store issue or diesel pump deductions</p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                Other Penalties / Delay Damages (ETB)
              </label>
              <input
                type="number"
                name="otherDeductions"
                step="any"
                min="0"
                value={otherDeductions}
                onChange={(e) =>
                  setOtherDeductions(e.target.value === "" ? "" : parseFloat(e.target.value))
                }
                placeholder="0.00"
                className="w-full rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-xs font-mono text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
              />
              <p className="text-[10px] text-gray-400 mt-1">Safety penalties or liquidated damages</p>
            </div>
          </div>

          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700 text-xs space-y-1.5">
            <div className="flex justify-between text-slate-600 dark:text-slate-400">
              <span>Advance Payment Given:</span>
              <span className="font-mono">{formatETB(totalAdvance)} ETB</span>
            </div>
            <div className="flex justify-between text-slate-600 dark:text-slate-400">
              <span>Previously Recovered Advance:</span>
              <span className="font-mono">{formatETB(recoveredSoFar)} ETB</span>
            </div>
            <div className="flex justify-between font-semibold text-slate-800 dark:text-slate-200 border-t border-slate-200 dark:border-slate-700 pt-1">
              <span>Remaining Unamortized Advance:</span>
              <span className="font-mono text-blue-600 dark:text-blue-400">{formatETB(remainingAdvance)} ETB</span>
            </div>
          </div>
        </div>

        {/* Right Financial Certificate Valuation Summary */}
        <div className="lg:col-span-6 bg-linear-to-br from-slate-900 to-blue-950 text-white rounded-2xl p-6 shadow-xl space-y-4 flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-bold uppercase tracking-wider text-blue-200 flex items-center justify-between border-b border-blue-900/60 pb-3">
              <span className="flex items-center gap-2">
                <Receipt className="w-4 h-4 text-blue-400" />
                <span>Payment Valuation & Tax Voucher</span>
              </span>
              <span className="text-[11px] font-mono text-blue-300">Model PV-01</span>
            </h3>

            <div className="mt-3 space-y-2 text-xs">
              <div className="flex justify-between py-1 border-b border-white/10">
                <span className="text-slate-300">Gross Executed Work (Current Period):</span>
                <span className="font-mono font-bold text-white">{formatETB(grossValuation)} ETB</span>
              </div>

              <div className="flex justify-between py-1 border-b border-white/10 text-emerald-300">
                <span>+ 15% VAT (Proc. 285/2002):</span>
                <span className="font-mono font-semibold">+{formatETB(vatAmount)} ETB</span>
              </div>

              <div className="flex justify-between py-1 border-b border-white/10 font-semibold text-blue-100">
                <span>Total Executed with 15% VAT:</span>
                <span className="font-mono font-bold">{formatETB(totalGrossWithVat)} ETB</span>
              </div>

              <div className="flex justify-between py-1 border-b border-white/10 text-rose-300">
                <span>- Advance Recovery ({recoveryRate}%):</span>
                <span className="font-mono">-{formatETB(advanceDeduction)} ETB</span>
              </div>

              <div className="flex justify-between py-1 border-b border-white/10 text-rose-300">
                <span>- 5% FIDIC Retention Guarantee:</span>
                <span className="font-mono">-{formatETB(retentionDeduction)} ETB</span>
              </div>

              <div className="flex justify-between py-1 border-b border-white/10 text-rose-300">
                <span>- 3% WHT (Proc. 979/2016):</span>
                <span className="font-mono">-{formatETB(whtAmount)} ETB</span>
              </div>

              {(numMatDeduction > 0 || numOtherDeduction > 0) && (
                <div className="flex justify-between py-1 border-b border-white/10 text-rose-300">
                  <span>- Contra-Charges & Penalties:</span>
                  <span className="font-mono">-{formatETB(numMatDeduction + numOtherDeduction)} ETB</span>
                </div>
              )}

              <div className="pt-2 flex justify-between items-baseline">
                <div>
                  <span className="text-xs text-blue-200 block">Net Sum Due to Subcontractor:</span>
                  <span className="text-[10px] text-slate-400">የተጣራ የሚከፈል ሂሳብ</span>
                </div>
                <div className="text-right">
                  <div className="text-2xl font-bold font-mono text-emerald-400">
                    {formatETB(netPayable)} <span className="text-xs">ETB</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={isSubmitting || tableItems.length === 0}
            className="w-full mt-4 flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-blue-600 hover:bg-blue-500 font-bold text-sm text-white shadow-lg shadow-blue-900/50 transition-all disabled:opacity-50 cursor-pointer"
          >
            <CheckCircle2 className="w-5 h-5" />
            <span>
              {isSubmitting
                ? "Certifying & Generating Voucher..."
                : "Approve & Issue Payment Certificate (Model IPC-01)"}
            </span>
          </button>
        </div>
      </div>
    </form>
  );
}

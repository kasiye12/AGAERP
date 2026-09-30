"use client";

import React, { useState, useMemo } from "react";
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
} from "lucide-react";
import { createCertificate } from "./actions";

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

interface Props {
  projectId: string;
  projectCode: string;
  projectName: string;
  subContractors: SubcontractorOption[];
  initialSubContractorId?: string;
  defaultCertNo: string;
}

export default function NewCertificateForm({
  projectId,
  projectCode,
  projectName,
  subContractors,
  initialSubContractorId,
  defaultCertNo,
}: Props) {
  const [selectedSubId, setSelectedSubId] = useState(
    initialSubContractorId || (subContractors[0]?.id ?? "")
  );
  const [certNo, setCertNo] = useState(defaultCertNo);
  const [description, setDescription] = useState("");
  const [unit, setUnit] = useState("M3");
  const [rate, setRate] = useState<number | "">(1250);
  const [previousQty, setPreviousQty] = useState<number | "">(0);
  const [currentQty, setCurrentQty] = useState<number | "">(100);
  const [materialFuelDeduction, setMaterialFuelDeduction] = useState<number | "">(0);
  const [otherDeductions, setOtherDeductions] = useState<number | "">(0);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const selectedSub = useMemo(() => {
    return subContractors.find((s) => s.id === selectedSubId) || null;
  }, [subContractors, selectedSubId]);

  // Financial Computations
  const numRate = typeof rate === "number" ? rate : 0;
  const numCurrentQty = typeof currentQty === "number" ? currentQty : 0;
  const numMatDeduction = typeof materialFuelDeduction === "number" ? materialFuelDeduction : 0;
  const numOtherDeduction = typeof otherDeductions === "number" ? otherDeductions : 0;

  // Gross executed valuation
  const grossValuation = Math.round(numCurrentQty * numRate * 100) / 100;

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

  const whtRate = 2.0; // Proc. 979/2016 Art. 92
  const whtAmount = Math.round(grossValuation * 0.02 * 100) / 100;

  // Total deductions
  const totalDeductions =
    advanceDeduction +
    retentionDeduction +
    numMatDeduction +
    numOtherDeduction +
    whtAmount;

  const netPayable = Math.max(0, Math.round((totalGrossWithVat - totalDeductions) * 100) / 100);

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    setIsSubmitting(true);
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Form Fields */}
        <div className="lg:col-span-2 bg-white dark:bg-slate-900 rounded-2xl shadow-xl border border-gray-200 dark:border-slate-800 p-6 sm:p-8 space-y-6">
          <form
            action={createCertificate.bind(null, projectId)}
            onSubmit={handleSubmit}
            className="space-y-5"
          >
            {/* Subcontractor selection */}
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

            {/* Selected Subcontractor Agreement Telemetry Pill */}
            {selectedSub && (
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-xs space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-700 pb-2">
                  <span className="font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                    <Building className="w-3.5 h-3.5 text-blue-600" />
                    {selectedSub.name}
                  </span>
                  <span className="font-mono text-[11px] px-2 py-0.5 rounded bg-blue-100 dark:bg-blue-950 text-blue-800 dark:text-blue-300 font-bold">
                    Ref: {selectedSub.agreementNo || "STANDARD-FIDIC"}
                  </span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
                  <div>
                    <span className="text-gray-500 block">Contract Sum</span>
                    <span className="font-bold font-mono text-gray-900 dark:text-white">
                      {selectedSub.contractSum
                        ? `ETB ${selectedSub.contractSum.toLocaleString()}`
                        : "Open"}
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-500 block">Advance Disbursed</span>
                    <span className="font-bold font-mono text-amber-600 dark:text-amber-400">
                      ETB {selectedSub.advancePayment.toLocaleString()}
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-500 block">Remaining Advance</span>
                    <span className="font-bold font-mono text-purple-600 dark:text-purple-400">
                      ETB {remainingAdvance.toLocaleString()}
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-500 block">Retention Held (5%)</span>
                    <span className="font-bold font-mono text-emerald-600 dark:text-emerald-400">
                      ETB {selectedSub.cumulativeRetention.toLocaleString()}
                    </span>
                  </div>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1.5">
                  Certificate Number (የክፍያ ሰነድ ቁጥር) *
                </label>
                <input
                  type="text"
                  name="certificateNo"
                  value={certNo}
                  onChange={(e) => setCertNo(e.target.value)}
                  required
                  placeholder="e.g. IPC-001"
                  className="w-full rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-sm font-mono font-bold text-gray-900 dark:text-white focus:border-blue-500 focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1.5">
                  Unit of Measurement (የመለኪያ አሃድ) *
                </label>
                <input
                  type="text"
                  name="unit"
                  value={unit}
                  onChange={(e) => setUnit(e.target.value)}
                  required
                  placeholder="e.g. M3, M2, TON, LS, HRS"
                  className="w-full rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-sm text-gray-900 dark:text-white focus:border-blue-500 focus:ring-2 focus:ring-blue-500 uppercase"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1.5">
                Work / BoQ Item Description (የተከናወነው ሥራ ዝርዝር) *
              </label>
              <textarea
                name="description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                required
                rows={2}
                placeholder="e.g. Sub-structure reinforced concrete casting (C-25) for footings and columns as per approved BoQ Item 2.1"
                className="w-full rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-sm text-gray-900 dark:text-white focus:border-blue-500 focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1.5">
                  Contract Rate (ETB) *
                </label>
                <input
                  type="number"
                  step="0.01"
                  name="rate"
                  value={rate}
                  onChange={(e) => setRate(e.target.value === "" ? "" : parseFloat(e.target.value))}
                  required
                  placeholder="e.g. 1450.00"
                  className="w-full rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-sm font-mono font-bold text-gray-900 dark:text-white focus:border-blue-500 focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1.5">
                  Previous Qty Certified
                </label>
                <input
                  type="number"
                  step="0.01"
                  name="previousQty"
                  value={previousQty}
                  onChange={(e) => setPreviousQty(e.target.value === "" ? "" : parseFloat(e.target.value))}
                  className="w-full rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-sm font-mono text-gray-900 dark:text-white focus:border-blue-500 focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1.5">
                  Current Qty Claimed *
                </label>
                <input
                  type="number"
                  step="0.01"
                  name="currentQty"
                  value={currentQty}
                  onChange={(e) => setCurrentQty(e.target.value === "" ? "" : parseFloat(e.target.value))}
                  required
                  placeholder="e.g. 120"
                  className="w-full rounded-xl border border-blue-500 dark:border-blue-400 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-sm font-mono font-bold text-blue-700 dark:text-blue-300 focus:border-blue-600 focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>

            {/* Additional Contra-charge Deductions */}
            <div className="p-4 rounded-xl bg-gray-50 dark:bg-slate-800/40 border border-gray-200 dark:border-slate-700/80 space-y-3">
              <h4 className="text-xs font-bold text-gray-700 dark:text-gray-300 uppercase tracking-wider flex items-center gap-1.5">
                <Coins className="w-3.5 h-3.5 text-amber-500" />
                Site Contra-Charges &amp; Deductions (የሳይት ተቀናሾች)
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] font-semibold text-gray-600 dark:text-gray-400 mb-1">
                    Supplied Cement, Rebar &amp; Fuel (ETB)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    name="materialFuelDeduction"
                    value={materialFuelDeduction}
                    onChange={(e) =>
                      setMaterialFuelDeduction(e.target.value === "" ? "" : parseFloat(e.target.value))
                    }
                    placeholder="0.00"
                    className="w-full rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-xs font-mono text-gray-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-gray-600 dark:text-gray-400 mb-1">
                    Site Penalties / Liquidated Damages (ETB)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    name="otherDeductions"
                    value={otherDeductions}
                    onChange={(e) =>
                      setOtherDeductions(e.target.value === "" ? "" : parseFloat(e.target.value))
                    }
                    placeholder="0.00"
                    className="w-full rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-xs font-mono text-gray-900 dark:text-white"
                  />
                </div>
              </div>
            </div>

            {/* Action Bar */}
            <div className="pt-4 border-t border-gray-100 dark:border-slate-800 flex items-center justify-end gap-3">
              <Link
                href={`/projects/${projectId}/subcontractors`}
                className="px-4 py-2.5 rounded-xl border border-gray-300 dark:border-slate-700 text-sm font-semibold text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-slate-800 transition-colors"
              >
                Cancel
              </Link>
              <button
                type="submit"
                disabled={isSubmitting || !selectedSubId || !certNo || numCurrentQty <= 0}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-sm font-bold shadow-md hover:shadow-lg transition-all cursor-pointer"
              >
                <FileCheck className="w-4 h-4" />
                <span>
                  {isSubmitting ? "Generating..." : "Generate IPC & Settle to AP (ሰነድ አጽድቅ)"}
                </span>
              </button>
            </div>
          </form>
        </div>

        {/* Right Column: Live Statutory Calculation Matrix & Audit Telemetry */}
        <div className="space-y-4">
          <div className="bg-gradient-to-br from-slate-900 to-blue-950 text-white rounded-2xl p-6 shadow-xl border border-slate-800 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-700/60 pb-3">
              <div className="flex items-center gap-2">
                <Calculator className="w-5 h-5 text-blue-400" />
                <h3 className="font-bold text-sm">IPC Valuation Matrix</h3>
              </div>
              <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-blue-500/20 text-blue-300 border border-blue-500/30 font-bold">
                Model IPC-01
              </span>
            </div>

            {/* Calculations Breakdown */}
            <div className="space-y-2.5 text-xs">
              <div className="flex justify-between items-center text-slate-300">
                <span>Gross Executed Valuation:</span>
                <span className="font-mono font-bold text-white text-sm">
                  ETB {grossValuation.toLocaleString("en-US", { minimumFractionDigits: 2 })}
                </span>
              </div>

              <div className="flex justify-between items-center text-slate-300">
                <span className="flex items-center gap-1">
                  <span>+ 15% VAT (Proc. 285/2002):</span>
                </span>
                <span className="font-mono text-emerald-400 font-semibold">
                  +ETB {vatAmount.toLocaleString("en-US", { minimumFractionDigits: 2 })}
                </span>
              </div>

              <div className="flex justify-between items-center text-blue-200 border-t border-slate-800 pt-2 font-semibold">
                <span>Total Gross with VAT:</span>
                <span className="font-mono">
                  ETB {totalGrossWithVat.toLocaleString("en-US", { minimumFractionDigits: 2 })}
                </span>
              </div>

              <div className="pt-2 border-t border-slate-800 space-y-2">
                <span className="text-[10px] uppercase tracking-wider text-slate-400 font-bold block">
                  Contractual &amp; Statutory Deductions
                </span>

                <div className="flex justify-between items-center text-slate-300">
                  <span>Advance Amortization ({recoveryRate}%):</span>
                  <span className="font-mono text-amber-400 font-semibold">
                    -ETB {advanceDeduction.toLocaleString("en-US", { minimumFractionDigits: 2 })}
                  </span>
                </div>

                <div className="flex justify-between items-center text-slate-300">
                  <span>FIDIC Retention Guarantee ({retentionRate}%):</span>
                  <span className="font-mono text-amber-400 font-semibold">
                    -ETB {retentionDeduction.toLocaleString("en-US", { minimumFractionDigits: 2 })}
                  </span>
                </div>

                <div className="flex justify-between items-center text-slate-300">
                  <span>Withholding Tax (2% Proc. 979):</span>
                  <span className="font-mono text-red-400 font-semibold">
                    -ETB {whtAmount.toLocaleString("en-US", { minimumFractionDigits: 2 })}
                  </span>
                </div>

                {numMatDeduction > 0 && (
                  <div className="flex justify-between items-center text-slate-300">
                    <span>Supplied Cement/Rebar/Fuel:</span>
                    <span className="font-mono text-amber-400">
                      -ETB {numMatDeduction.toLocaleString("en-US", { minimumFractionDigits: 2 })}
                    </span>
                  </div>
                )}

                {numOtherDeduction > 0 && (
                  <div className="flex justify-between items-center text-slate-300">
                    <span>Penalties / Contra-charges:</span>
                    <span className="font-mono text-amber-400">
                      -ETB {numOtherDeduction.toLocaleString("en-US", { minimumFractionDigits: 2 })}
                    </span>
                  </div>
                )}
              </div>

              {/* Net Payable Final Badge */}
              <div className="pt-3 border-t-2 border-slate-700/80">
                <div className="p-3.5 rounded-xl bg-emerald-950/70 border border-emerald-500/40 text-center space-y-1">
                  <span className="text-[10px] uppercase font-bold text-emerald-300 tracking-wider">
                    Net Amount Payable to Subcontractor
                  </span>
                  <div className="text-xl font-black font-mono text-emerald-400">
                    ETB {netPayable.toLocaleString("en-US", { minimumFractionDigits: 2 })}
                  </div>
                  <span className="text-[10px] text-emerald-200/80 block">
                    (የተጣራ የሚከፈል ሂሳብ)
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* ERP Integration Notice */}
          <div className="p-4 rounded-xl bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-900/60 text-xs space-y-2">
            <div className="flex items-center gap-1.5 font-bold text-blue-900 dark:text-blue-200">
              <ShieldCheck className="w-4 h-4 text-blue-600" />
              <span>Automatic AP Voucher Generation</span>
            </div>
            <p className="text-blue-800 dark:text-blue-300 text-[11px] leading-relaxed">
              Upon approval, this IPC automatically amortizes the Subcontractor Advance pool and generates a linked{" "}
              <strong>Model PV-01 Payment Voucher</strong> in Accounts Payable, tagged to {selectedSub?.name || "the subcontractor"} with 2% Withholding Tax deduction.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

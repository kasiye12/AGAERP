"use client";

import React, { useState } from "react";
import {
  X,
  Printer,
  ShieldCheck,
  AlertTriangle,
  Clock,
  DollarSign,
  FileText,
  Building2,
  Calendar,
  CheckCircle2,
  Sparkles,
  ArrowRight,
  Gavel,
  Scale,
  Award,
  Layers,
  HardHat,
  Trash2,
  Package,
} from "lucide-react";
import { CompanyLogo } from "@/components/common/CompanyLogo";
import { DocumentSecuritySeal } from "@/components/common/DocumentSecuritySeal";
import { formatDeterministicDate } from "@/lib/dateUtils";
import {
  createDisposalRecord,
  updateDisposalStatus,
  deleteDisposalRecord,
} from "./actions";

export interface StoreOption {
  id: string;
  name: string;
  location?: string | null;
}

export interface ProjectOption {
  id: string;
  code: string;
  name: string;
}

export function OfficialDisposalPrintModal({
  record,
  onClose,
}: {
  record: any;
  onClose: () => void;
}) {
  const handlePrint = () => {
    window.print();
  };

  const bookValFormatted = Number(record.bookValue || 0).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

  const reserveFormatted = Number(record.reservePrice || 0).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

  const realizedFormatted = Number(record.realizedSalePrice || 0).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

  const gainLossFormatted = Number(record.netDisposalProfitLoss || 0).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/80 backdrop-blur-xs overflow-y-auto print:p-0 print:bg-white">
      <div className="relative w-full max-w-4xl bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 p-6 sm:p-8 my-8 print:border-none print:shadow-none print:m-0 print:p-6 print:text-black">
        {/* Modal Controls (Hidden in Print) */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-slate-800 print:hidden">
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300">
              Form Model MD-01 • Condemnation Board
            </span>
            <span className="text-xs text-slate-500 font-mono font-bold">
              {record.disposalNo}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="inline-flex items-center px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-blue-600 text-white hover:bg-blue-700 transition-colors shadow-xs"
            >
              <Printer className="w-3.5 h-3.5 mr-1.5" />
              Print / Save PDF
            </button>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Printable Official Sheet Document */}
        <div className="mt-4 print:mt-0 font-sans text-slate-900 dark:text-slate-100 print:text-black">
          {/* 3-Column Standard TNT ISO Bounded Header */}
          <div className="border-2 border-slate-900 dark:border-slate-700 print:border-black grid grid-cols-12 text-center items-center">
            <div className="col-span-3 p-3 flex flex-col items-center justify-center border-r-2 border-slate-900 dark:border-slate-700 print:border-black">
              <CompanyLogo size={64} />
              <span className="text-[10px] font-bold tracking-wider uppercase mt-1 text-slate-600 dark:text-slate-400 print:text-black">
                TNT Construction
              </span>
            </div>

            <div className="col-span-6 p-3 border-r-2 border-slate-900 dark:border-slate-700 print:border-black">
              <h1 className="text-base font-black uppercase tracking-tight text-slate-900 dark:text-white print:text-black">
                TNT Construction & Trading
              </h1>
              <h2 className="text-xs font-bold text-slate-700 dark:text-slate-300 print:text-black">
                ቲኤንቲ ኮንስትራክሽን እና ትሬዲንግ
              </h2>
              <div className="mt-1 py-0.5 px-2 bg-slate-100 dark:bg-slate-800 print:bg-slate-100 inline-block rounded font-mono font-black text-xs uppercase tracking-wider text-slate-900 dark:text-white print:text-black">
                CONDEMNATION & DISPOSAL CERTIFICATE (MD-01) • የብልሽትና የተወገዱ እቃዎች ሰነድ
              </div>
              <p className="text-[10px] text-slate-500 print:text-black mt-0.5">
                PPPA Property Disposal Directive & IFRS IAS 16 Asset De-recognition
              </p>
            </div>

            <div className="col-span-3 p-3 text-left text-[11px] font-mono space-y-1">
              <div>
                <span className="font-bold">Doc No:</span> {record.docRef || "OF/TNT/MAT/035"}
              </div>
              <div>
                <span className="font-bold">Form Code:</span> {record.formCode || "MODEL MD-01"}
              </div>
              <div>
                <span className="font-bold">Issue No:</span> {record.issueNo || "01 • 2026"}
              </div>
              <div>
                <span className="font-bold">Page:</span> 1 of 1
              </div>
            </div>
          </div>

          {/* Metadata Block */}
          <div className="border-x-2 border-b-2 border-slate-900 dark:border-slate-700 print:border-black p-4 bg-slate-50 dark:bg-slate-800/40 print:bg-slate-50">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div>
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
                  Disposal Certificate No
                </span>
                <span className="font-mono font-bold text-blue-700 dark:text-blue-300 print:text-black">
                  {record.disposalNo}
                </span>
              </div>
              <div>
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
                  Item Category (MM-MD-002)
                </span>
                <span className="font-bold">
                  {record.itemCategory.replace(/_/g, " ")}
                </span>
              </div>
              <div>
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
                  Survey Date
                </span>
                <span>{formatDeterministicDate(record.disposalDate)}</span>
              </div>
              <div>
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
                  Disposal Status
                </span>
                <span className="px-2 py-0.5 rounded font-bold text-[10px] bg-emerald-100 text-emerald-800 print:bg-transparent print:p-0">
                  {record.boardApprovalStatus}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs mt-3 pt-3 border-t border-slate-200 dark:border-slate-700 print:border-slate-300">
              <div>
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
                  Depot / Site Location
                </span>
                <span className="font-semibold">
                  {record.store?.name || record.project?.name || "Central Depot Yard"}
                </span>
              </div>
              <div>
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
                  Quantity & UOM
                </span>
                <span className="font-mono font-bold">
                  {Number(record.quantity)} {record.uom}
                </span>
              </div>
              <div>
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
                  Serial / Asset Plate No
                </span>
                <span className="font-mono">{record.serialOrPlateNo || "N/A - Bulk Lot"}</span>
              </div>
              <div>
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
                  Disposal Method
                </span>
                <span className="font-bold text-amber-700 dark:text-amber-400 print:text-black">
                  {record.disposalMethod.replace(/_/g, " ")}
                </span>
              </div>
            </div>
          </div>

          {/* Item Description & Technical Condemnation Findings */}
          <div className="border-x-2 border-b-2 border-slate-900 dark:border-slate-700 print:border-black p-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 print:text-black mb-1">
              1. Item Description & Technical Survey Findings
            </h3>
            <p className="font-bold text-sm text-slate-900 dark:text-white print:text-black mb-2">
              {record.itemName}
            </p>
            <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/60 print:bg-white text-xs leading-relaxed text-slate-800 dark:text-slate-200 print:text-black border border-slate-200 dark:border-slate-700 print:border-slate-400">
              <span className="font-bold text-slate-900 dark:text-white block mb-1">
                Technical Condition / Justification ({record.conditionReason.replace(/_/g, " ")}):
              </span>
              {record.committeeRecommendation}
            </div>
          </div>

          {/* Financial Valuation & Realization Accounting Schedule */}
          <div className="border-x-2 border-b-2 border-slate-900 dark:border-slate-700 print:border-black p-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 print:text-black mb-2">
              2. Financial Valuation, Auction Proceeds & Profit/Loss Schedule (IFRS IAS 16)
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-800">
                <span className="text-[10px] font-bold text-slate-500 block uppercase">Net Book Value (NBV)</span>
                <span className="font-mono font-bold text-sm text-slate-900 dark:text-white">
                  ETB {bookValFormatted}
                </span>
              </div>
              <div className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-800">
                <span className="text-[10px] font-bold text-slate-500 block uppercase">Auction Reserve Price</span>
                <span className="font-mono font-bold text-sm text-slate-700 dark:text-slate-300">
                  ETB {reserveFormatted}
                </span>
              </div>
              <div className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-emerald-50/50 dark:bg-emerald-950/20">
                <span className="text-[10px] font-bold text-slate-500 block uppercase">Realized Auction Sale</span>
                <span className="font-mono font-bold text-sm text-emerald-700 dark:text-emerald-300">
                  ETB {realizedFormatted}
                </span>
              </div>
              <div className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-blue-50/50 dark:bg-blue-950/20">
                <span className="text-[10px] font-bold text-slate-500 block uppercase">Net Gain / Loss on Disposal</span>
                <span
                  className={`font-mono font-bold text-sm ${
                    Number(record.netDisposalProfitLoss || 0) >= 0 ? "text-emerald-600" : "text-rose-600"
                  }`}
                >
                  ETB {gainLossFormatted}
                </span>
              </div>
            </div>

            {record.buyerName && (
              <div className="mt-3 p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs flex justify-between items-center">
                <div>
                  <span className="text-[10px] font-bold text-slate-500 uppercase block">Successful Auction Buyer</span>
                  <span className="font-bold text-slate-900 dark:text-white">{record.buyerName}</span>
                </div>
                <div>
                  <span className="text-[10px] font-bold text-slate-500 uppercase block">Buyer TIN / Tax Reg</span>
                  <span className="font-mono text-slate-700 dark:text-slate-300">{record.buyerTin || "N/A"}</span>
                </div>
              </div>
            )}
          </div>

          {/* Quadripartite Disposal Board Sign-Off */}
          <div className="border-x-2 border-b-2 border-slate-900 dark:border-slate-700 print:border-black p-4 bg-slate-50 dark:bg-slate-800/40 print:bg-white">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 print:text-black mb-3">
              3. Quadripartite Condemnation & Disposal Board Verification Matrix
            </h3>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
              <div className="border border-slate-200 dark:border-slate-700 p-2.5 rounded bg-white dark:bg-slate-900">
                <span className="text-[10px] font-bold text-slate-500 block uppercase">Committee Chairperson</span>
                <span className="font-bold text-xs mt-1 block">
                  {record.committeeChairperson}
                </span>
                <div className="h-10 border-b border-dashed border-slate-400 my-2"></div>
                <span className="text-[9px] text-slate-400">Signature & Board Review</span>
              </div>

              <div className="border border-slate-200 dark:border-slate-700 p-2.5 rounded bg-white dark:bg-slate-900">
                <span className="text-[10px] font-bold text-slate-500 block uppercase">Chief Technical Inspector</span>
                <span className="font-bold text-xs mt-1 block">
                  {record.technicalInspector}
                </span>
                <div className="h-10 border-b border-dashed border-slate-400 my-2"></div>
                <span className="text-[9px] text-slate-400">Technical Physical Survey</span>
              </div>

              <div className="border border-slate-200 dark:border-slate-700 p-2.5 rounded bg-white dark:bg-slate-900">
                <span className="text-[10px] font-bold text-slate-500 block uppercase">Finance & Accounting</span>
                <span className="font-bold text-xs mt-1 block">
                  {record.financeRepresentative}
                </span>
                <div className="h-10 border-b border-dashed border-slate-400 my-2"></div>
                <span className="text-[9px] text-slate-400">Book Value Verification</span>
              </div>

              <div className="border border-slate-200 dark:border-slate-700 p-2.5 rounded bg-white dark:bg-slate-900">
                <span className="text-[10px] font-bold text-slate-500 block uppercase">Internal Audit Witness</span>
                <span className="font-bold text-xs mt-1 block">
                  {record.internalAuditWitness}
                </span>
                <div className="h-10 border-b border-dashed border-slate-400 my-2"></div>
                <span className="text-[9px] text-slate-400">OFAG Compliance Witness</span>
              </div>
            </div>

            {/* Cryptographic Verification Seal */}
            <div className="mt-4 pt-3 border-t border-slate-200 dark:border-slate-700 flex flex-col sm:flex-row items-center justify-between gap-3">
              <DocumentSecuritySeal
                documentRef={record.disposalNo}
                documentType="MODEL MD-01 (OF/TNT/MAT/035)"
                securityHash={record.securityHash}
                issueDate={record.disposalDate}
              />
              <div className="text-[10px] text-slate-500 text-right font-mono">
                Official Document Security Verification • /verify?ref={record.disposalNo}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function NewDisposalModal({
  stores,
  projects,
  onClose,
}: {
  stores: StoreOption[];
  projects: ProjectOption[];
  onClose: () => void;
}) {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);

    const formData = new FormData(e.currentTarget);
    const result = await createDisposalRecord(formData);

    if (result.success) {
      onClose();
    } else {
      setError(result.error || "Failed to submit condemnation survey");
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/80 backdrop-blur-xs overflow-y-auto">
      <div className="relative w-full max-w-2xl bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 p-6 sm:p-8 my-8">
        <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-slate-800">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Log Material / Asset Condemnation Survey (Form Model MD-01)
            </h2>
            <p className="text-xs text-slate-500">
              OF/TNT/MAT/035 • Sub-Module MD • Fulfills SRS MM-MD-001 through MM-MD-012
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div className="mt-4 p-3 rounded-lg bg-rose-50 text-rose-700 text-xs border border-rose-200">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Item Category (MM-MD-002) *
              </label>
              <select
                name="itemCategory"
                className="w-full text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500"
              >
                <option value="CONSUMABLE_MATERIAL">Consumable Material / Scrap Plywood / Steel</option>
                <option value="FIXED_ASSET">Fixed Asset / Furniture / Office Equipment</option>
                <option value="HEAVY_MACHINERY">Heavy Construction Machinery & Plant</option>
                <option value="FLEET_VEHICLE">Fleet Logistics Vehicle / Tipper Truck</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Storage Depot / Warehouse
              </label>
              <select
                name="storeId"
                className="w-full text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500"
              >
                <option value="">-- Central Yard / Default --</option>
                {stores.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.location || "Yard"})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              Item Name & Asset Description *
            </label>
            <input
              type="text"
              name="itemName"
              required
              placeholder="e.g. CAT 320D Excavator Heavy Rock Bucket or Scrap Plywood Bundles"
              className="w-full text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Quantity *
              </label>
              <input
                type="number"
                step="0.01"
                name="quantity"
                required
                placeholder="100.0"
                className="w-full text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Unit of Measure (UOM)
              </label>
              <input
                type="text"
                name="uom"
                defaultValue="pcs"
                className="w-full text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Serial / Plate No (if any)
              </label>
              <input
                type="text"
                name="serialOrPlateNo"
                placeholder="e.g. PLATE-TNT-3104"
                className="w-full text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Current Net Book Value (ETB) *
              </label>
              <input
                type="number"
                step="0.01"
                name="bookValue"
                required
                placeholder="150000.00"
                className="w-full text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Auction Reserve Price (ETB)
              </label>
              <input
                type="number"
                step="0.01"
                name="reservePrice"
                placeholder="100000.00"
                className="w-full text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Condition Reason *
              </label>
              <select
                name="conditionReason"
                className="w-full text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500"
              >
                <option value="OBSOLETE_SURPLUS">Obsolete / Surplus Stock</option>
                <option value="DAMAGED_BEYOND_REPAIR">Damaged Beyond Economic Repair</option>
                <option value="UNECONOMICAL_OPERATION">Uneconomical Operating Cost</option>
                <option value="FAILED_INSPECTION">Failed Statutory Technical Inspection</option>
                <option value="SCRAP_OFFCUTS">Scrap Metal / Timber Offcuts</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Recommended Disposal Method (MM-MD-012) *
              </label>
              <select
                name="disposalMethod"
                className="w-full text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500"
              >
                <option value="PUBLIC_AUCTION_SALE">Public Auction Sale (ጨረታ)</option>
                <option value="PROJECT_TRANSFER">Inter-Project / Depot Transfer (ዝውውር)</option>
                <option value="DISCARD_SCRAP_DESTRUCTION">Scrap / Controlled Destruction (ማስወገድ)</option>
                <option value="DONATION">Charitable Donation</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              Disposal Committee Recommendation & Survey Notes *
            </label>
            <textarea
              name="committeeRecommendation"
              required
              rows={3}
              placeholder="Technical survey findings, defects observed, salvage potential, and disposal committee justification..."
              className="w-full text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500"
            ></textarea>
          </div>

          <div className="flex justify-end gap-2 pt-4 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 text-xs font-semibold rounded-lg bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50"
            >
              {submitting ? "Registering..." : "Submit Condemnation Survey (MD-01)"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function UpdateDisposalStatusModal({
  record,
  onClose,
}: {
  record: any;
  onClose: () => void;
}) {
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSubmitting(true);
    const formData = new FormData(e.currentTarget);
    const status = formData.get("boardApprovalStatus") as string;
    const salePrice = Number(formData.get("realizedSalePrice") || 0);
    const buyerName = formData.get("buyerName") as string;
    const buyerTin = formData.get("buyerTin") as string;

    const result = await updateDisposalStatus(record.id, status, salePrice, buyerName, buyerTin);
    if (result.success) {
      onClose();
    } else {
      alert(result.error);
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/80 backdrop-blur-xs">
      <div className="w-full max-w-sm bg-white dark:bg-slate-900 rounded-2xl shadow-xl border border-slate-200 dark:border-slate-800 p-6">
        <div className="flex justify-between items-center pb-3 border-b border-slate-200 dark:border-slate-800">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">Review Disposal Board Status</h3>
          <button onClick={onClose}><X className="w-4 h-4" /></button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3">
          <div>
            <label className="block text-xs font-bold mb-1">Board Approval Status</label>
            <select
              name="boardApprovalStatus"
              defaultValue={record.boardApprovalStatus}
              className="w-full text-xs rounded border p-2 bg-transparent"
            >
              <option value="SURVEY_DRAFT">SURVEY_DRAFT</option>
              <option value="COMMITTEE_RECOMMENDED">COMMITTEE_RECOMMENDED</option>
              <option value="DIRECTOR_APPROVED">DIRECTOR_APPROVED</option>
              <option value="EXECUTED_ARCHIVED">EXECUTED_ARCHIVED (Write off stock/asset)</option>
              <option value="REJECTED">REJECTED</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold mb-1">Realized Sale Price (ETB)</label>
            <input
              type="number"
              step="0.01"
              name="realizedSalePrice"
              defaultValue={Number(record.realizedSalePrice || 0)}
              className="w-full text-xs rounded border p-2 bg-transparent"
            />
          </div>

          <div>
            <label className="block text-xs font-bold mb-1">Buyer Name (if sold)</label>
            <input
              type="text"
              name="buyerName"
              defaultValue={record.buyerName || ""}
              placeholder="e.g. Akaki Metal Works"
              className="w-full text-xs rounded border p-2 bg-transparent"
            />
          </div>

          <div>
            <label className="block text-xs font-bold mb-1">Buyer TIN</label>
            <input
              type="text"
              name="buyerTin"
              defaultValue={record.buyerTin || ""}
              placeholder="e.g. 0019283741"
              className="w-full text-xs rounded border p-2 bg-transparent"
            />
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t">
            <button type="button" onClick={onClose} className="px-3 py-1.5 text-xs rounded bg-slate-100">
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-3 py-1.5 text-xs rounded bg-blue-600 text-white font-bold"
            >
              {submitting ? "Updating..." : "Update Board Status"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

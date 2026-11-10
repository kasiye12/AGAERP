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
  Plus,
  Trash2,
  Calculator,
  UserCheck,
  Edit,
} from "lucide-react";
import { CompanyLogo } from "@/components/common/CompanyLogo";
import { useCompanySettings } from "@/components/common/useCompanySettings";
import { DocumentSecuritySeal } from "@/components/common/DocumentSecuritySeal";
import { formatDeterministicDate } from "@/lib/dateUtils";
import {
  createSubcontractAgreement,
  updateSubcontractAgreement,
  updateSubcontractStatus,
  deleteSubcontractAgreement,
  addSubcontractRateItem,
  addSubcontractTakeOff,
  addSubcontractEvaluation,
} from "./actions";

export interface ProjectOption {
  id: string;
  code: string;
  name: string;
}

export interface SubcontractorOption {
  id: string;
  name: string;
  trade: string;
  tinNumber?: string | null;
}

export function OfficialSubcontractPrintModal({
  agreement,
  onClose,
}: {
  agreement: any;
  onClose: () => void;
  }) {
  const settings = useCompanySettings();
  const handlePrint = () => {
    window.print();
  };

  const sumFormatted = Number(agreement.contractSum || 0).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

  const apgFormatted = Number(agreement.advancePaymentSum || 0).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/80 backdrop-blur-xs overflow-y-auto print:p-0 print:bg-white">
      <div className="relative w-full max-w-4xl bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 p-6 sm:p-8 my-8 print:border-none print:shadow-none print:m-0 print:p-6 print:text-black">
        {/* Modal Controls (Hidden in Print) */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-slate-800 print:hidden">
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300">
              FIDIC Conditions of Subcontract (2011)
            </span>
            <span className="text-xs text-slate-500 font-mono font-bold">
              {agreement.agreementNo}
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
          {/* 3-Column Standard ISO Bounded Header */}
          <div className="border-2 border-slate-900 dark:border-slate-700 print:border-black grid grid-cols-12 text-center items-center">
            <div className="col-span-3 p-3 flex flex-col items-center justify-center border-r-2 border-slate-900 dark:border-slate-700 print:border-black">
              <CompanyLogo size={64} />
              <span className="text-[10px] font-bold tracking-wider uppercase mt-1 text-slate-600 dark:text-slate-400 print:text-black">
                Main Contractor
              </span>
            </div>

            <div className="col-span-6 p-3 border-r-2 border-slate-900 dark:border-slate-700 print:border-black">
              <h1 className="text-base font-black uppercase tracking-tight text-slate-900 dark:text-white print:text-black">
                {settings.companyNameEn}
              </h1>
              <h2 className="text-xs font-bold text-slate-700 dark:text-slate-300 print:text-black">
                {settings.companyNameAm}
              </h2>
              <div className="mt-1 py-0.5 px-2 bg-slate-100 dark:bg-slate-800 print:bg-slate-100 inline-block rounded font-mono font-black text-xs uppercase tracking-wider text-slate-900 dark:text-white print:text-black">
                SUBCONTRACT AGREEMENT (SUB-01) • የንዑስ ተቋራጭ ይፋዊ ውል
              </div>
              <p className="text-[10px] text-slate-500 print:text-black mt-0.5">
                FIDIC Conditions of Subcontract for Construction (2011 First Edition)
              </p>
            </div>

            <div className="col-span-3 p-3 text-left text-[11px] font-mono space-y-1">
              <div>
                <span className="font-bold">Doc No:</span> {agreement.docRef || "OF/AGA/CON/065"}
              </div>
              <div>
                <span className="font-bold">Form Code:</span> {agreement.formCode || "MODEL SUB-01"}
              </div>
              <div>
                <span className="font-bold">Issue No:</span> {agreement.issueNo || "01 • 2026"}
              </div>
              <div>
                <span className="font-bold">Page:</span> 1 of 1
              </div>
            </div>
          </div>

          {/* Subcontract Agreement Header Block */}
          <div className="border-x-2 border-b-2 border-slate-900 dark:border-slate-700 print:border-black p-4 bg-slate-50 dark:bg-slate-800/40 print:bg-slate-50">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div>
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
                  Agreement No
                </span>
                <span className="font-mono font-bold text-blue-700 dark:text-blue-300 print:text-black">
                  {agreement.agreementNo}
                </span>
              </div>
              <div>
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
                  Project Name / Site
                </span>
                <span className="font-bold">
                  {agreement.project?.name || "Main Site"} ({agreement.project?.code})
                </span>
              </div>
              <div>
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
                  Trade Partner
                </span>
                <span className="font-bold text-slate-900 dark:text-white print:text-black">
                  {agreement.subcontractor?.name}
                </span>
              </div>
              <div>
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
                  Partner TIN & VAT
                </span>
                <span className="font-mono">
                  {agreement.subcontractor?.tinNumber || "N/A"} • {agreement.subcontractor?.vatNumber || "VAT Reg"}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs mt-3 pt-3 border-t border-slate-200 dark:border-slate-700 print:border-slate-300">
              <div>
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
                  Agreement Date
                </span>
                <span>{formatDeterministicDate(agreement.agreementDate)}</span>
              </div>
              <div>
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
                  Completion Deadline
                </span>
                <span className="font-bold text-rose-600 dark:text-rose-400 print:text-black">
                  {formatDeterministicDate(agreement.completionDeadline)}
                </span>
              </div>
              <div>
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
                  Trade Category
                </span>
                <span className="font-semibold text-slate-800 dark:text-slate-200 print:text-black">
                  {agreement.tradeCategory.replace(/_/g, " ")}
                </span>
              </div>
              <div>
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
                  Status
                </span>
                <span className="px-2 py-0.5 rounded font-bold text-[10px] bg-emerald-100 text-emerald-800 print:bg-transparent print:p-0">
                  {agreement.status}
                </span>
              </div>
            </div>
          </div>

          {/* Scope of Works & General Provisions */}
          <div className="border-x-2 border-b-2 border-slate-900 dark:border-slate-700 print:border-black p-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 print:text-black mb-1">
              1. Title & Scope of Subcontract Works
            </h3>
            <p className="font-bold text-sm text-slate-900 dark:text-white print:text-black mb-2">
              {agreement.title}
            </p>
            <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/60 print:bg-white text-xs leading-relaxed text-slate-800 dark:text-slate-200 print:text-black border border-slate-200 dark:border-slate-700 print:border-slate-400">
              {agreement.scopeOfWork}
            </div>
            {agreement.locationChainage && (
              <p className="text-xs mt-2 text-slate-600 dark:text-slate-400 print:text-black">
                <span className="font-bold">Chainage / Site Coordinates:</span> {agreement.locationChainage}
              </p>
            )}
          </div>

          {/* Commercial & Statutory Terms Table */}
          <div className="border-x-2 border-b-2 border-slate-900 dark:border-slate-700 print:border-black p-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 print:text-black mb-2">
              2. Commercial Terms, Guarantees & Statutory Deductions
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
              <div className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-blue-50/50 dark:bg-blue-950/20">
                <span className="text-[10px] font-bold text-slate-500 block uppercase">Agreed Contract Sum</span>
                <span className="font-mono font-bold text-sm text-blue-700 dark:text-blue-300">
                  ETB {sumFormatted}
                </span>
              </div>
              <div className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-amber-50/50 dark:bg-amber-950/20">
                <span className="text-[10px] font-bold text-slate-500 block uppercase">
                  Advance Payment ({Number(agreement.advancePaymentPercent)}%)
                </span>
                <span className="font-mono font-bold text-sm text-amber-700 dark:text-amber-300">
                  ETB {apgFormatted}
                </span>
                {agreement.advanceGuaranteeRef && (
                  <span className="text-[10px] text-slate-500 block font-mono">Ref: {agreement.advanceGuaranteeRef}</span>
                )}
              </div>
              <div className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-emerald-50/50 dark:bg-emerald-950/20">
                <span className="text-[10px] font-bold text-slate-500 block uppercase">Retention Guarantee</span>
                <span className="font-mono font-bold text-sm text-emerald-700 dark:text-emerald-300">
                  {Number(agreement.retentionPercent)}% FIDIC Statutory
                </span>
                <span className="text-[10px] text-slate-500 block">50% at TOC, 50% at DLC</span>
              </div>
              <div className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-800">
                <span className="text-[10px] font-bold text-slate-500 block uppercase">Defects Notification Period (DNP)</span>
                <span className="font-bold text-xs">{agreement.defectsLiabilityMonths} Calendar Months</span>
              </div>
              <div className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-800">
                <span className="text-[10px] font-bold text-slate-500 block uppercase">Performance Bond</span>
                <span className="font-bold text-xs">{Number(agreement.performanceBondPercent)}% of Subcontract Sum</span>
              </div>
              <div className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-800">
                <span className="text-[10px] font-bold text-slate-500 block uppercase">Delay Damages (LD)</span>
                <span className="font-mono font-bold text-xs text-rose-600">
                  ETB {Number(agreement.liquidatedDamagesPerDay).toLocaleString()} / day
                </span>
              </div>
            </div>
          </div>

          {/* Schedule of Rates Items (PA-SQA-002) */}
          {agreement.rateSchedules && agreement.rateSchedules.length > 0 && (
            <div className="border-x-2 border-b-2 border-slate-900 dark:border-slate-700 print:border-black p-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 print:text-black mb-2">
                3. Subcontract Rate Schedule (PA-SQA-002 / Unit Rates in ETB)
              </h3>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border border-slate-300 dark:border-slate-700">
                  <thead>
                    <tr className="bg-slate-100 dark:bg-slate-800 print:bg-slate-200 text-slate-700 dark:text-slate-300 font-bold">
                      <th className="p-2 border border-slate-300 dark:border-slate-700">Item</th>
                      <th className="p-2 border border-slate-300 dark:border-slate-700">Description of Work</th>
                      <th className="p-2 border border-slate-300 dark:border-slate-700">Unit</th>
                      <th className="p-2 border border-slate-300 dark:border-slate-700 text-right">Unit Rate (ETB)</th>
                      <th className="p-2 border border-slate-300 dark:border-slate-700 text-right">Est. Quantity</th>
                      <th className="p-2 border border-slate-300 dark:border-slate-700 text-right">Total (ETB)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {agreement.rateSchedules.map((item: any, idx: number) => (
                      <tr key={idx} className="border-t border-slate-200 dark:border-slate-700">
                        <td className="p-2 font-mono font-bold border border-slate-300 dark:border-slate-700">{item.itemNo}</td>
                        <td className="p-2 border border-slate-300 dark:border-slate-700">{item.workDescription}</td>
                        <td className="p-2 font-mono border border-slate-300 dark:border-slate-700">{item.unit}</td>
                        <td className="p-2 font-mono text-right border border-slate-300 dark:border-slate-700">
                          {Number(item.unitRate).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </td>
                        <td className="p-2 font-mono text-right border border-slate-300 dark:border-slate-700">
                          {Number(item.estimatedQuantity).toLocaleString()}
                        </td>
                        <td className="p-2 font-mono font-bold text-right border border-slate-300 dark:border-slate-700">
                          {Number(item.totalAmount).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Quadripartite Sign-off Matrix */}
          <div className="border-x-2 border-b-2 border-slate-900 dark:border-slate-700 print:border-black p-4 bg-slate-50 dark:bg-slate-800/40 print:bg-white">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 print:text-black mb-3">
              4. Contract Execution & Statutory Signatories Matrix
            </h3>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
              <div className="border border-slate-200 dark:border-slate-700 p-2.5 rounded bg-white dark:bg-slate-900">
                <span className="text-[10px] font-bold text-slate-500 block uppercase">Subcontractor MD</span>
                <span className="font-bold text-xs mt-1 block">
                  {agreement.subcontractorDirectorSign || "Managing Director"}
                </span>
                <div className="h-10 border-b border-dashed border-slate-400 my-2"></div>
                <span className="text-[9px] text-slate-400">Signature & Company Seal</span>
              </div>

              <div className="border border-slate-200 dark:border-slate-700 p-2.5 rounded bg-white dark:bg-slate-900">
                <span className="text-[10px] font-bold text-slate-500 block uppercase">Commercial Director</span>
                <span className="font-bold text-xs mt-1 block">
                  {agreement.commercialDirectorSign || "Commercial Director"}
                </span>
                <div className="h-10 border-b border-dashed border-slate-400 my-2"></div>
                <span className="text-[9px] text-slate-400">Signature & Endorsement</span>
              </div>

              <div className="border border-slate-200 dark:border-slate-700 p-2.5 rounded bg-white dark:bg-slate-900">
                <span className="text-[10px] font-bold text-slate-500 block uppercase">Managing Director</span>
                <span className="font-bold text-xs mt-1 block">
                  {agreement.managingDirectorSign || "Managing Director"}
                </span>
                <div className="h-10 border-b border-dashed border-slate-400 my-2"></div>
                <span className="text-[9px] text-slate-400">Corporate Approval Seal</span>
              </div>

              <div className="border border-slate-200 dark:border-slate-700 p-2.5 rounded bg-white dark:bg-slate-900">
                <span className="text-[10px] font-bold text-slate-500 block uppercase">Supervising Engineer Witness</span>
                <span className="font-bold text-xs mt-1 block">
                  {agreement.residentEngineerWitness || "Resident Engineer Witness"}
                </span>
                <div className="h-10 border-b border-dashed border-slate-400 my-2"></div>
                <span className="text-[9px] text-slate-400">FIDIC Notice & Witness</span>
              </div>
            </div>

            {/* Cryptographic Verification Seal */}
            <div className="mt-4 pt-3 border-t border-slate-200 dark:border-slate-700 flex flex-col sm:flex-row items-center justify-between gap-3">
              <DocumentSecuritySeal
                documentRef={agreement.agreementNo}
                documentType="MODEL SUB-01 (OF/AGA/CON/065)"
                securityHash={agreement.securityHash}
                issueDate={agreement.agreementDate}
              />
              <div className="text-[10px] text-slate-500 text-right font-mono space-y-1">
                <div>Official Document Security Verification • /verify?ref={agreement.agreementNo}</div>
                <div className="flex items-center justify-end gap-2 font-sans">
                  <CompanyLogo size={14} className="rounded-full shadow-xs" />
                  <span>Powered by AGA ERP • Specialized Construction ERP</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function NewSubcontractAgreementModal({
  projects,
  subcontractors,
  onClose,
}: {
  projects: ProjectOption[];
  subcontractors: SubcontractorOption[];
  onClose: () => void;
}) {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);

    const formData = new FormData(e.currentTarget);
    const result = await createSubcontractAgreement(formData);

    if (result.success) {
      onClose();
    } else {
      setError(result.error || "Failed to create subcontract agreement");
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/80 backdrop-blur-xs overflow-y-auto">
      <div className="relative w-full max-w-2xl bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 p-6 sm:p-8 my-8">
        <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-slate-800">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Draft New Subcontract Agreement (Form Model SUB-01)
            </h2>
            <p className="text-xs text-slate-500">
              OF/AGA/CON/065 • FIDIC Conditions of Subcontract for Construction (2011)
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
                Project Site *
              </label>
              <select
                name="projectId"
                required
                className="w-full text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500"
              >
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.code})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Trade Partner / Subcontractor *
              </label>
              <select
                name="subContractorId"
                required
                className="w-full text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500"
              >
                {subcontractors.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.trade})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              Subcontract Agreement Title / Package *
            </label>
            <input
              type="text"
              name="title"
              required
              placeholder="e.g. Subcontract for Supply, Bending and Fixing of Deformed Rebar"
              className="w-full text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Trade Category
              </label>
              <select
                name="tradeCategory"
                className="w-full text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500"
              >
                <option value="REINFORCED_CONCRETE">Reinforced Concrete & Rebar</option>
                <option value="EARTHWORKS_EXCAVATION">Earthworks & Excavation</option>
                <option value="ASPHALT_SURFACING">Asphalt Surfacing & Roadworks</option>
                <option value="STRUCTURAL_STEEL">Structural Steelwork</option>
                <option value="ELECTRICAL_MEP">Electrical & MEP Services</option>
                <option value="FINISHING_MASONRY">Finishing & Masonry Works</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Agreed Contract Sum (ETB) *
              </label>
              <input
                type="number"
                name="contractSum"
                step="0.01"
                required
                placeholder="15000000.00"
                className="w-full text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Advance Payment (%)
              </label>
              <input
                type="number"
                name="advancePaymentPercent"
                step="0.1"
                defaultValue="15.0"
                className="w-full text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Agreement Date *
              </label>
              <input
                type="date"
                name="agreementDate"
                required
                defaultValue={new Date().toISOString().slice(0, 10)}
                className="w-full text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Completion Deadline *
              </label>
              <input
                type="date"
                name="completionDeadline"
                required
                className="w-full text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Retention Guarantee (%)
              </label>
              <input
                type="number"
                name="retentionPercent"
                step="0.1"
                defaultValue="5.0"
                className="w-full text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              Scope of Works Specification *
            </label>
            <textarea
              name="scopeOfWork"
              required
              rows={3}
              placeholder="Detailed description of works, specifications, drawings, testing criteria..."
              className="w-full text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500"
            ></textarea>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Chainage / Location
              </label>
              <input
                type="text"
                name="locationChainage"
                placeholder="e.g. Km 14+250 - Km 14+600"
                className="w-full text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Advance Payment Guarantee CPO Ref
              </label>
              <input
                type="text"
                name="advanceGuaranteeRef"
                placeholder="e.g. CBO-CPO-2026-9921"
                className="w-full text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500"
              />
            </div>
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
              {submitting ? "Signing & Sealing..." : "Execute Agreement (SUB-01)"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function AddRateScheduleModal({
  agreementId,
  onClose,
}: {
  agreementId: string;
  onClose: () => void;
}) {
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSubmitting(true);
    const formData = new FormData(e.currentTarget);
    formData.append("agreementId", agreementId);

    const result = await addSubcontractRateItem(formData);
    if (result.success) {
      onClose();
    } else {
      alert(result.error);
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/80 backdrop-blur-xs">
      <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-2xl shadow-xl border border-slate-200 dark:border-slate-800 p-6">
        <div className="flex justify-between items-center pb-3 border-b border-slate-200 dark:border-slate-800">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
            Add Rate Schedule Item (PA-SQA-002)
          </h3>
          <button onClick={onClose}><X className="w-4 h-4" /></button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3">
          <div>
            <label className="block text-xs font-bold mb-1">Item No (Sr. No) *</label>
            <input type="text" name="itemNo" required placeholder="e.g. 1.3" className="w-full text-xs rounded border p-2 bg-transparent" />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">Description of Work *</label>
            <input type="text" name="workDescription" required placeholder="Work item description" className="w-full text-xs rounded border p-2 bg-transparent" />
          </div>
          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="block text-xs font-bold mb-1">Unit *</label>
              <input type="text" name="unit" required placeholder="m3, ton, m2" className="w-full text-xs rounded border p-2 bg-transparent" />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">Unit Rate (ETB) *</label>
              <input type="number" step="0.01" name="unitRate" required placeholder="2500.00" className="w-full text-xs rounded border p-2 bg-transparent" />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">Quantity *</label>
              <input type="number" step="0.01" name="estimatedQuantity" required placeholder="100.0" className="w-full text-xs rounded border p-2 bg-transparent" />
            </div>
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">Remarks</label>
            <input type="text" name="remarks" placeholder="Technical standard / BBS reference" className="w-full text-xs rounded border p-2 bg-transparent" />
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t">
            <button type="button" onClick={onClose} className="px-3 py-1.5 text-xs rounded bg-slate-100">Cancel</button>
            <button type="submit" disabled={submitting} className="px-3 py-1.5 text-xs rounded bg-blue-600 text-white font-bold">
              {submitting ? "Saving..." : "Add Rate Item"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function AddTakeOffModal({
  agreementId,
  onClose,
}: {
  agreementId: string;
  onClose: () => void;
}) {
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSubmitting(true);
    const formData = new FormData(e.currentTarget);
    formData.append("agreementId", agreementId);

    const result = await addSubcontractTakeOff(formData);
    if (result.success) {
      onClose();
    } else {
      alert(result.error);
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/80 backdrop-blur-xs">
      <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-2xl shadow-xl border border-slate-200 dark:border-slate-800 p-6">
        <div className="flex justify-between items-center pb-3 border-b border-slate-200 dark:border-slate-800">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
            Record Measurement Take-Off (PA-SQA-006)
          </h3>
          <button onClick={onClose}><X className="w-4 h-4" /></button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3">
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-xs font-bold mb-1">Sheet No *</label>
              <input type="text" name="sheetNo" required placeholder="TK-003" className="w-full text-xs rounded border p-2 bg-transparent" />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">BOQ Item Ref</label>
              <input type="text" name="boqRef" placeholder="BOQ Cl. 3.02" className="w-full text-xs rounded border p-2 bg-transparent" />
            </div>
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">Measurement Description *</label>
            <input type="text" name="description" required placeholder="e.g. Footing Pad Excavation" className="w-full text-xs rounded border p-2 bg-transparent" />
          </div>
          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="block text-xs font-bold mb-1">Length (L) *</label>
              <input type="number" step="0.01" name="length" required placeholder="10.5" className="w-full text-xs rounded border p-2 bg-transparent" />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">Width (W) *</label>
              <input type="number" step="0.01" name="width" required placeholder="4.2" className="w-full text-xs rounded border p-2 bg-transparent" />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">Height (H) *</label>
              <input type="number" step="0.01" name="height" required placeholder="2.0" className="w-full text-xs rounded border p-2 bg-transparent" />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t">
            <button type="button" onClick={onClose} className="px-3 py-1.5 text-xs rounded bg-slate-100">Cancel</button>
            <button type="submit" disabled={submitting} className="px-3 py-1.5 text-xs rounded bg-blue-600 text-white font-bold">
              {submitting ? "Saving..." : "Record Take-Off"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function AddEvaluationModal({
  agreementId,
  onClose,
}: {
  agreementId: string;
  onClose: () => void;
}) {
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSubmitting(true);
    const formData = new FormData(e.currentTarget);
    formData.append("agreementId", agreementId);

    const result = await addSubcontractEvaluation(formData);
    if (result.success) {
      onClose();
    } else {
      alert(result.error);
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/80 backdrop-blur-xs">
      <div className="w-full max-w-lg bg-white dark:bg-slate-900 rounded-2xl shadow-xl border border-slate-200 dark:border-slate-800 p-6">
        <div className="flex justify-between items-center pb-3 border-b border-slate-200 dark:border-slate-800">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Subcontractor Performance Rating (PA-SQA-003 & 005)
            </h3>
            <p className="text-[11px] text-slate-500">6 Mandated Statutory Evaluation Criteria</p>
          </div>
          <button onClick={onClose}><X className="w-4 h-4" /></button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3">
          <div>
            <label className="block text-xs font-bold mb-1">Audit / Review Period *</label>
            <input type="text" name="evalPeriod" required placeholder="e.g. Q3 2026 Progress Review" className="w-full text-xs rounded border p-2 bg-transparent" />
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <div>
              <label className="block font-bold mb-1">1. Work Output (1-5)</label>
              <select name="outputRating" defaultValue="4" className="w-full rounded border p-1.5 bg-transparent">
                <option value="5">5 - Excellent Output</option>
                <option value="4">4 - Good Output</option>
                <option value="3">3 - Satisfactory</option>
                <option value="2">2 - Needs Improvement</option>
                <option value="1">1 - Unsatisfactory</option>
              </select>
            </div>
            <div>
              <label className="block font-bold mb-1">2. Quality of Work (1-5)</label>
              <select name="qualityRating" defaultValue="4" className="w-full rounded border p-1.5 bg-transparent">
                <option value="5">5 - Zero Defects</option>
                <option value="4">4 - Minor Punch Items</option>
                <option value="3">3 - Standard Compliance</option>
                <option value="2">2 - Rework Required</option>
                <option value="1">1 - Failed Testing</option>
              </select>
            </div>
            <div>
              <label className="block font-bold mb-1">3. Manpower Strength (1-5)</label>
              <select name="manpowerRating" defaultValue="4" className="w-full rounded border p-1.5 bg-transparent">
                <option value="5">5 - Full Mobilization</option>
                <option value="4">4 - Adequate Crew</option>
                <option value="3">3 - Minimum Threshold</option>
                <option value="2">2 - Understaffed</option>
                <option value="1">1 - Severe Shortage</option>
              </select>
            </div>
            <div>
              <label className="block font-bold mb-1">4. Honesty & Integrity (1-5)</label>
              <select name="honestyRating" defaultValue="5" className="w-full rounded border p-1.5 bg-transparent">
                <option value="5">5 - High Integrity</option>
                <option value="4">4 - Trustworthy</option>
                <option value="3">3 - Standard</option>
                <option value="2">2 - Disputed Quantities</option>
                <option value="1">1 - Unethical Claims</option>
              </select>
            </div>
            <div>
              <label className="block font-bold mb-1">5. Site Supervision (1-5)</label>
              <select name="supervisionRating" defaultValue="4" className="w-full rounded border p-1.5 bg-transparent">
                <option value="5">5 - Dedicated Engineer On-Site</option>
                <option value="4">4 - Regular Supervision</option>
                <option value="3">3 - Part-time Foreman</option>
                <option value="2">2 - Sporadic Visits</option>
                <option value="1">1 - Unsupervised Labor</option>
              </select>
            </div>
            <div>
              <label className="block font-bold mb-1">6. Tax Registration (VAT / TOT)</label>
              <select name="taxComplianceType" defaultValue="VAT_REGISTERED" className="w-full rounded border p-1.5 bg-transparent">
                <option value="VAT_REGISTERED">VAT Registered (15%)</option>
                <option value="TOT_2_PERCENT">TOT (2% Goods/Trade)</option>
                <option value="TOT_10_PERCENT">TOT (10% Services)</option>
                <option value="EXEMPT">Statutory Tax Exempt</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold mb-1">Remarks & Observations</label>
            <textarea name="remarks" rows={2} placeholder="Evaluation comments..." className="w-full text-xs rounded border p-2 bg-transparent"></textarea>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t">
            <button type="button" onClick={onClose} className="px-3 py-1.5 text-xs rounded bg-slate-100">Cancel</button>
            <button type="submit" disabled={submitting} className="px-3 py-1.5 text-xs rounded bg-emerald-600 text-white font-bold">
              {submitting ? "Submitting..." : "Submit Approved Evaluation"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function UpdateSubcontractStatusModal({
  agreement,
  onClose,
}: {
  agreement: any;
  onClose: () => void;
}) {
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSubmitting(true);
    const formData = new FormData(e.currentTarget);
    const status = formData.get("status") as string;
    const remarks = formData.get("remarks") as string;

    const result = await updateSubcontractStatus(agreement.id, status, remarks);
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
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">Update Agreement Status</h3>
          <button onClick={onClose}><X className="w-4 h-4" /></button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3">
          <div>
            <label className="block text-xs font-bold mb-1">New Status</label>
            <select name="status" defaultValue={agreement.status} className="w-full text-xs rounded border p-2 bg-transparent">
              <option value="DRAFT">DRAFT</option>
              <option value="COMMERCIAL_REVIEW">COMMERCIAL_REVIEW</option>
              <option value="APPROVED_ACTIVE">APPROVED_ACTIVE</option>
              <option value="SUSPENDED">SUSPENDED</option>
              <option value="CLOSED_COMPLETED">CLOSED_COMPLETED</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">Remarks</label>
            <input type="text" name="remarks" placeholder="Reason for status change" className="w-full text-xs rounded border p-2 bg-transparent" />
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t">
            <button type="button" onClick={onClose} className="px-3 py-1.5 text-xs rounded bg-slate-100">Cancel</button>
            <button type="submit" disabled={submitting} className="px-3 py-1.5 text-xs rounded bg-blue-600 text-white font-bold">
              {submitting ? "Updating..." : "Update Status"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ========================================================
// 7. DELETE SUBCONTRACT AGREEMENT MODAL
// ========================================================
export function DeleteSubcontractModal({
  agreement,
  isOpen,
  onClose,
}: {
  agreement: any;
  isOpen: boolean;
  onClose: () => void;
}) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen || !agreement) return null;

  async function handleDelete() {
    setLoading(true);
    setError(null);
    const res = await deleteSubcontractAgreement(agreement.id);
    setLoading(false);
    if (res.success) {
      onClose();
    } else {
      setError(res.error || "Failed to delete subcontract agreement.");
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl max-w-md w-full border border-slate-200 dark:border-slate-800 p-6 space-y-4">
        <div className="flex items-center gap-3 text-rose-600">
          <div className="p-3 bg-rose-50 dark:bg-rose-950/60 rounded-xl">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <div>
            <h3 className="font-bold text-slate-900 dark:text-white">Delete Subcontract Agreement</h3>
            <p className="text-xs text-slate-500 font-mono">{agreement.agreementNo}</p>
          </div>
        </div>

        <p className="text-xs text-slate-600 dark:text-slate-400">
          Are you sure you want to permanently delete subcontract agreement <strong className="text-slate-800 dark:text-slate-200">{agreement.agreementNo}</strong> ({agreement.title})? This will delete linked rate items and evaluations.
        </p>

        {error && (
          <div className="p-3 bg-red-50 text-red-600 rounded-xl text-xs font-semibold">
            {error}
          </div>
        )}

        <div className="flex justify-end gap-3 pt-2 border-t border-slate-200 dark:border-slate-800">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold rounded-xl text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleDelete}
            disabled={loading}
            className="px-4 py-2 text-xs font-bold rounded-xl bg-rose-600 hover:bg-rose-700 text-white shadow-md disabled:opacity-50"
          >
            {loading ? "Deleting..." : "Confirm Delete"}
          </button>
        </div>
      </div>
    </div>
  );
}

export function EditSubcontractModal({
  isOpen,
  agreement,
  onClose,
}: {
  isOpen: boolean;
  agreement: any;
  onClose: () => void;
}) {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen || !agreement) return null;

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);

    const formData = new FormData(e.currentTarget);
    formData.set("id", agreement.id);
    const result = await updateSubcontractAgreement(formData);

    if (result.success) {
      onClose();
    } else {
      setError(result.error || "Failed to update subcontract agreement");
      setSubmitting(false);
    }
  };

  const formatDateVal = (dateVal: any) => {
    if (!dateVal) return "";
    try {
      const d = new Date(dateVal);
      return !isNaN(d.getTime()) ? d.toISOString().slice(0, 10) : "";
    } catch {
      return "";
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/80 backdrop-blur-xs overflow-y-auto">
      <div className="relative w-full max-w-2xl bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 p-6 sm:p-8 my-8 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-slate-800">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Edit Subcontract Agreement
            </h2>
            <p className="text-xs text-slate-500 font-mono">
              {agreement.agreementNo} • {agreement.formCode || "MODEL SUB-01"}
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
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              Subcontract Agreement Title / Package *
            </label>
            <input
              type="text"
              name="title"
              required
              defaultValue={agreement.title}
              className="w-full text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Trade Category
              </label>
              <select
                name="tradeCategory"
                defaultValue={agreement.tradeCategory}
                className="w-full text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500"
              >
                <option value="REINFORCED_CONCRETE">Reinforced Concrete & Rebar</option>
                <option value="EARTHWORKS_EXCAVATION">Earthworks & Excavation</option>
                <option value="ASPHALT_SURFACING">Asphalt Surfacing & Roadworks</option>
                <option value="STRUCTURAL_STEEL">Structural Steelwork</option>
                <option value="ELECTRICAL_MEP">Electrical & MEP Services</option>
                <option value="FINISHING_MASONRY">Finishing & Masonry Works</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Agreed Contract Sum (ETB) *
              </label>
              <input
                type="number"
                name="contractSum"
                step="0.01"
                required
                defaultValue={Number(agreement.contractSum)}
                className="w-full text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Advance Payment (%)
              </label>
              <input
                type="number"
                name="advancePaymentPercent"
                step="0.1"
                defaultValue={Number(agreement.advancePaymentPercent || 15.0)}
                className="w-full text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Agreement Date *
              </label>
              <input
                type="date"
                name="agreementDate"
                required
                defaultValue={formatDateVal(agreement.agreementDate)}
                className="w-full text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Commencement Date
              </label>
              <input
                type="date"
                name="commencedDate"
                defaultValue={formatDateVal(agreement.commencedDate)}
                className="w-full text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Completion Deadline *
              </label>
              <input
                type="date"
                name="completionDeadline"
                required
                defaultValue={formatDateVal(agreement.completionDeadline)}
                className="w-full text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              Detailed Scope of Subcontract Works *
            </label>
            <textarea
              name="scopeOfWork"
              required
              rows={3}
              defaultValue={agreement.scopeOfWork}
              className="w-full text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Site Location / Station / Chainage
              </label>
              <input
                type="text"
                name="locationChainage"
                defaultValue={agreement.locationChainage || ""}
                placeholder="e.g. Km 12+400 to Km 18+200 Left Hand Side"
                className="w-full text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Dispute Resolution Mechanism
              </label>
              <select
                name="disputeResolutionMode"
                defaultValue={agreement.disputeResolutionMode}
                className="w-full text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500"
              >
                <option value="DAB_FIDIC_SUB">Dispute Adjudication Board (FIDIC Subcontract Cl. 20)</option>
                <option value="ARBITRATION_EIC">Ethiopian Chamber of Commerce Arbitration</option>
                <option value="AMICABLE_SETTLEMENT">Direct Managing Directors' Amicable Settlement</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Retention Guarantee (%)
              </label>
              <input
                type="number"
                name="retentionPercent"
                step="0.1"
                defaultValue={Number(agreement.retentionPercent || 5.0)}
                className="w-full text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Defects Liability (Months)
              </label>
              <input
                type="number"
                name="defectsLiabilityMonths"
                defaultValue={agreement.defectsLiabilityMonths || 12}
                className="w-full text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Delay Penalty per Day (ETB)
              </label>
              <input
                type="number"
                name="liquidatedDamagesPerDay"
                step="100"
                defaultValue={Number(agreement.liquidatedDamagesPerDay || 5000)}
                className="w-full text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold rounded-xl text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 text-xs font-bold rounded-xl bg-blue-600 hover:bg-blue-700 text-white shadow-md disabled:opacity-50 flex items-center gap-2"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>{submitting ? "Saving..." : "Save Changes"}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

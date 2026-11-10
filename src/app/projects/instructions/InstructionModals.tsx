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
  Edit,
  Eye,
  Trash2,
} from "lucide-react";
import { CompanyLogo } from "@/components/common/CompanyLogo";
import { useCompanySettings } from "@/components/common/useCompanySettings";
import { DocumentSecuritySeal } from "@/components/common/DocumentSecuritySeal";
import { formatDeterministicDate } from "@/lib/dateUtils";
import {
  createSiteInstruction,
  updateSiteInstruction,
  updateSiteInstructionStatus,
  deleteSiteInstruction,
} from "./actions";

export interface ProjectOption {
  id: string;
  code: string;
  name: string;
}

export function OfficialSiteInstructionPrintModal({
  instruction,
  onClose,
}: {
  instruction: any;
  onClose: () => void;
}) {
  const settings = useCompanySettings();
  const handlePrint = () => {
    window.print();
  };

  const costFormatted = Number(instruction.estimatedCostImpact || 0).toLocaleString("en-US", {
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
              ISO 9001:2015 Compliant
            </span>
            <span className="text-xs text-slate-500 font-mono font-bold">
              {instruction.instructionNo}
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
                ENGINEER'S SITE INSTRUCTION (SI) • የሳይት ትዕዛዝ ቅፅ
              </div>
              <p className="text-[10px] text-slate-500 print:text-black mt-0.5">
                FIDIC Conditions of Contract (1999 Red Book) Clause 3.3
              </p>
            </div>

            <div className="col-span-3 p-3 text-left text-[11px] font-mono space-y-1">
              <div>
                <span className="font-bold">Doc No:</span> {instruction.docRef || "OF/AGA/CON/048"}
              </div>
              <div>
                <span className="font-bold">Form Code:</span> {instruction.formCode || "MODEL SI-01"}
              </div>
              <div>
                <span className="font-bold">Issue No:</span> {instruction.issueNo || "01 • 2026"}
              </div>
              <div>
                <span className="font-bold">Date:</span> {formatDeterministicDate(instruction.issuanceDate)}
              </div>
            </div>
          </div>

          {/* Banner with Instruction Reference and Status */}
          <div className="mt-4 p-3 bg-slate-50 dark:bg-slate-800/60 print:bg-slate-100 border border-slate-200 dark:border-slate-700 print:border-black rounded-lg flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                Instruction Reference:
              </span>
              <span className="ml-2 font-mono font-black text-sm text-blue-700 dark:text-blue-300 print:text-black">
                {instruction.instructionNo}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 text-xs font-bold rounded-full uppercase bg-blue-100 text-blue-800 print:border print:border-black">
                Priority: {instruction.priority}
              </span>
              <span className="px-2 py-0.5 text-xs font-bold rounded-full uppercase bg-emerald-100 text-emerald-800 print:border print:border-black">
                Status: {instruction.status}
              </span>
            </div>
          </div>

          {/* Project & Contract Metadata Grid */}
          <div className="mt-3 border border-slate-200 dark:border-slate-700 print:border-black divide-y divide-slate-200 dark:divide-slate-700 print:divide-black text-xs">
            <div className="grid grid-cols-2 divide-x divide-slate-200 dark:divide-slate-700 print:divide-black">
              <div className="p-2.5">
                <span className="font-bold text-slate-500 uppercase text-[10px] block">Project:</span>
                <span className="font-semibold text-slate-900 dark:text-white print:text-black">
                  {instruction.project?.name || "Civil Works Construction Project"} ({instruction.project?.code})
                </span>
              </div>
              <div className="p-2.5">
                <span className="font-bold text-slate-500 uppercase text-[10px] block">Contract Ref:</span>
                <span className="font-semibold text-slate-900 dark:text-white print:text-black font-mono">
                  {instruction.contract?.contractNo || "CON-PRIME-2023"} • {instruction.contract?.title || "Main Civil Works Contract"}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 divide-x divide-slate-200 dark:divide-slate-700 print:divide-black">
              <div className="p-2.5">
                <span className="font-bold text-slate-500 uppercase text-[10px] block">Supervising Consultant:</span>
                <span className="font-semibold text-slate-900 dark:text-white print:text-black">
                  {instruction.supervisingFirm}
                </span>
              </div>
              <div className="p-2.5">
                <span className="font-bold text-slate-500 uppercase text-[10px] block">Main Contractor:</span>
                <span className="font-semibold text-slate-900 dark:text-white print:text-black">
                  Main Contractor (GC-1)
                </span>
              </div>
            </div>

            <div className="grid grid-cols-3 divide-x divide-slate-200 dark:divide-slate-700 print:divide-black">
              <div className="p-2.5">
                <span className="font-bold text-slate-500 uppercase text-[10px] block">Location / Chainage:</span>
                <span className="font-medium text-slate-900 dark:text-white print:text-black">
                  {instruction.locationChainage}
                </span>
              </div>
              <div className="p-2.5">
                <span className="font-bold text-slate-500 uppercase text-[10px] block">Structure Element:</span>
                <span className="font-medium text-slate-900 dark:text-white print:text-black">
                  {instruction.structureElement}
                </span>
              </div>
              <div className="p-2.5">
                <span className="font-bold text-slate-500 uppercase text-[10px] block">Instruction Type:</span>
                <span className="font-bold text-blue-600 dark:text-blue-400 print:text-black">
                  {instruction.instructionType.replace(/_/g, " ")}
                </span>
              </div>
            </div>

            {instruction.drawingReferences && (
              <div className="p-2.5">
                <span className="font-bold text-slate-500 uppercase text-[10px] block">Drawing & Specification References:</span>
                <span className="font-mono text-slate-800 dark:text-slate-200 print:text-black">
                  {instruction.drawingReferences}
                </span>
              </div>
            )}
          </div>

          {/* Statutory Oral Confirmation Notice (if applicable) */}
          {instruction.isOralConfirmation && (
            <div className="mt-3 p-3 bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800 print:border-black rounded-lg text-xs">
              <div className="flex items-center gap-2 font-bold text-amber-900 dark:text-amber-200 print:text-black">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                <span>FIDIC Clause 3.3 Oral Instruction Confirmation Notice</span>
              </div>
              <p className="mt-1 text-[11px] text-amber-800 dark:text-amber-300 print:text-black">
                This instruction originated orally on site and has been confirmed in writing by the Contractor pursuant to FIDIC Clause 3.3. Unless the Engineer issues a written rejection within two (2) working days, this confirmation constitutes the valid written instruction of the Engineer.
              </p>
            </div>
          )}

          {/* Scope of Instruction / Directive Details */}
          <div className="mt-4 border border-slate-200 dark:border-slate-700 print:border-black rounded-lg overflow-hidden">
            <div className="bg-slate-100 dark:bg-slate-800 print:bg-slate-100 px-3 py-2 border-b border-slate-200 dark:border-slate-700 print:border-black">
              <h3 className="font-bold text-xs uppercase tracking-wider text-slate-800 dark:text-slate-200 print:text-black">
                Directive Scope & Technical Instructions • የስራ ትዕዛዙ ዝርዝር
              </h3>
            </div>
            <div className="p-4 text-xs leading-relaxed font-serif whitespace-pre-wrap text-slate-800 dark:text-slate-200 print:text-black">
              <h4 className="font-bold text-sm mb-2 font-sans">{instruction.title}</h4>
              {instruction.instructionDetails}
            </div>
          </div>

          {/* Impact Assessment Schedule */}
          <div className="mt-4 border border-slate-200 dark:border-slate-700 print:border-black rounded-lg overflow-hidden">
            <div className="bg-slate-100 dark:bg-slate-800 print:bg-slate-100 px-3 py-2 border-b border-slate-200 dark:border-slate-700 print:border-black flex items-center justify-between">
              <h3 className="font-bold text-xs uppercase tracking-wider text-slate-800 dark:text-slate-200 print:text-black">
                Commercial, Cost & Time Impact Assessment (FIDIC Cl. 13 & 20.1)
              </h3>
              <span className="text-[10px] text-slate-500 font-bold uppercase">Contract Evaluation</span>
            </div>
            <div className="grid grid-cols-2 divide-x divide-slate-200 dark:divide-slate-700 print:divide-black text-xs">
              <div className="p-3 space-y-1.5">
                <div className="flex justify-between">
                  <span className="text-slate-500 font-medium">Cost Impact Assessment:</span>
                  <span className="font-bold text-slate-900 dark:text-white print:text-black uppercase">
                    {instruction.costImpactType.replace(/_/g, " ")}
                  </span>
                </div>
                <div className="flex justify-between pt-1 border-t border-slate-100 dark:border-slate-800">
                  <span className="text-slate-500 font-medium">Estimated Valuation (ETB):</span>
                  <span className="font-mono font-bold text-blue-700 dark:text-blue-300 print:text-black">
                    ETB {costFormatted}
                  </span>
                </div>
                {instruction.linkedVariationOrderRef && (
                  <div className="flex justify-between pt-1 text-[11px]">
                    <span className="text-slate-500">Linked Variation Order:</span>
                    <span className="font-mono font-bold text-purple-600 print:text-black">
                      {instruction.linkedVariationOrderRef}
                    </span>
                  </div>
                )}
              </div>

              <div className="p-3 space-y-1.5">
                <div className="flex justify-between">
                  <span className="text-slate-500 font-medium">Schedule Impact Assessment:</span>
                  <span className="font-bold text-slate-900 dark:text-white print:text-black uppercase">
                    {instruction.timeImpactType.replace(/_/g, " ")}
                  </span>
                </div>
                <div className="flex justify-between pt-1 border-t border-slate-100 dark:border-slate-800">
                  <span className="text-slate-500 font-medium">Estimated Critical Path Delay:</span>
                  <span className="font-mono font-bold text-amber-700 dark:text-amber-300 print:text-black">
                    {instruction.estimatedDelayDays || 0} Calendar Days
                  </span>
                </div>
                {instruction.linkedClaimRef && (
                  <div className="flex justify-between pt-1 text-[11px]">
                    <span className="text-slate-500">Linked Cl. 20.1 Claim Notice:</span>
                    <span className="font-mono font-bold text-rose-600 print:text-black">
                      {instruction.linkedClaimRef}
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Closeout / Acknowledgment Notes (if available) */}
          {(instruction.acknowledgmentRemarks || instruction.completionNotes) && (
            <div className="mt-3 p-3 bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700 print:border-black rounded-lg text-xs space-y-1.5">
              {instruction.acknowledgmentRemarks && (
                <div>
                  <span className="font-bold text-slate-600 dark:text-slate-400">Contractor Acknowledgment: </span>
                  <span className="text-slate-800 dark:text-slate-200 print:text-black">{instruction.acknowledgmentRemarks}</span>
                </div>
              )}
              {instruction.completionNotes && (
                <div>
                  <span className="font-bold text-emerald-600 dark:text-emerald-400">Completion & Inspection Notes: </span>
                  <span className="text-slate-800 dark:text-slate-200 print:text-black">{instruction.completionNotes}</span>
                </div>
              )}
            </div>
          )}

          {/* 4-Tier Standard Signatory Matrix */}
          <div className="mt-6 border-2 border-slate-900 dark:border-slate-700 print:border-black divide-y divide-slate-900 dark:divide-slate-700 print:divide-black text-[11px]">
            <div className="bg-slate-100 dark:bg-slate-800 print:bg-slate-100 p-2 font-bold uppercase tracking-wider text-center">
              Statutory Certification & Authorization Signatures • ይፋዊ ማረጋገጫና ፊርማዎች
            </div>
            <div className="grid grid-cols-4 divide-x divide-slate-900 dark:divide-slate-700 print:divide-black">
              {/* Box 1: Issuing Engineer */}
              <div className="p-3 flex flex-col justify-between h-36">
                <div>
                  <span className="font-bold block uppercase text-[10px] text-slate-500">1. Issued By Engineer</span>
                  <p className="font-semibold text-slate-900 dark:text-white print:text-black mt-1">
                    {instruction.issuingEngineer}
                  </p>
                  <p className="text-[10px] text-slate-500">Supervising Consultant</p>
                </div>
                <div className="pt-2 border-t border-slate-300 dark:border-slate-700 print:border-black">
                  <span className="text-[10px] text-slate-400 block">Signature & Date:</span>
                  <span className="font-serif italic font-bold">Signed • {formatDeterministicDate(instruction.issuanceDate)}</span>
                </div>
              </div>

              {/* Box 2: Contractor PM */}
              <div className="p-3 flex flex-col justify-between h-36">
                <div>
                  <span className="font-bold block uppercase text-[10px] text-slate-500">2. Received / Acknowledged</span>
                  <p className="font-semibold text-slate-900 dark:text-white print:text-black mt-1">
                    {instruction.contractorRepresentative}
                  </p>
                  <p className="text-[10px] text-slate-500">Site Project Manager</p>
                </div>
                <div className="pt-2 border-t border-slate-300 dark:border-slate-700 print:border-black">
                  <span className="text-[10px] text-slate-400 block">Signature & Date:</span>
                  <span className="font-serif italic font-bold">
                    {instruction.acknowledgedAt ? `Acknowledged • ${formatDeterministicDate(instruction.acknowledgedAt)}` : "Pending Acknowledgment"}
                  </span>
                </div>
              </div>

              {/* Box 3: QA/QC Inspector */}
              <div className="p-3 flex flex-col justify-between h-36">
                <div>
                  <span className="font-bold block uppercase text-[10px] text-slate-500">3. Technical / QA Verification</span>
                  <p className="font-semibold text-slate-900 dark:text-white print:text-black mt-1">
                    {instruction.qaQcInspector || "Lead QA/QC Manager"}
                  </p>
                  <p className="text-[10px] text-slate-500">Quality Compliance</p>
                </div>
                <div className="pt-2 border-t border-slate-300 dark:border-slate-700 print:border-black">
                  <span className="text-[10px] text-slate-400 block">Signature & Date:</span>
                  <span className="font-serif italic font-bold">Verified & Logged</span>
                </div>
              </div>

              {/* Box 4: Commercial QS */}
              <div className="p-3 flex flex-col justify-between h-36">
                <div>
                  <span className="font-bold block uppercase text-[10px] text-slate-500">4. Commercial Evaluation</span>
                  <p className="font-semibold text-slate-900 dark:text-white print:text-black mt-1">
                    {instruction.commercialQsReviewer || "Lead Commercial QS"}
                  </p>
                  <p className="text-[10px] text-slate-500">Quantity Surveying & Claims</p>
                </div>
                <div className="pt-2 border-t border-slate-300 dark:border-slate-700 print:border-black">
                  <span className="text-[10px] text-slate-400 block">Signature & Date:</span>
                  <span className="font-serif italic font-bold">Evaluated & Recorded</span>
                </div>
              </div>
            </div>
          </div>

          {/* Cryptographic Security Seal & Verification Footer */}
          <div className="mt-4 pt-3 border-t border-slate-200 dark:border-slate-800 print:border-black flex flex-col sm:flex-row items-center justify-between gap-3 text-[10px] text-slate-500 print:text-black">
            <div className="flex items-center gap-2">
              <DocumentSecuritySeal documentRef={instruction.instructionNo} />
              <div>
                <span className="font-bold block">Digital Cryptographic Seal • SHA-256</span>
                <span className="font-mono text-[9px] text-slate-400 print:text-black">
                  {instruction.securityHash || "VERIFIED-CANONICAL-RECORD"}
                </span>
              </div>
            </div>
            <div className="text-right font-mono space-y-1">
              <div>
                <span>Universal Verification: </span>
                <span className="font-bold text-blue-600 print:text-black">/verify?ref={instruction.instructionNo}</span>
              </div>
              <div className="flex items-center justify-end gap-2 font-sans text-slate-500">
                <CompanyLogo size={14} className="rounded-full shadow-xs" />
                <span>Powered by AGA ERP • Specialized Construction ERP</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function NewSiteInstructionModal({
  projects,
  onClose,
  onSuccess,
}: {
  projects: ProjectOption[];
  onClose: () => void;
  onSuccess: () => void;
}) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError(null);

    const formData = new FormData(e.currentTarget);
    const result = await createSiteInstruction(formData);

    if (result.success) {
      onSuccess();
    } else {
      setError(result.error || "Failed to create site instruction.");
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/80 backdrop-blur-xs overflow-y-auto">
      <div className="relative w-full max-w-2xl bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 p-6 my-8">
        <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600">
              <HardHat className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Issue Engineer's Site Instruction (SI-01)
              </h2>
              <p className="text-xs text-slate-500">
                FIDIC Clause 3.3 • Form Model SI-01 (OF/AGA/CON/048)
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div className="mt-4 p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900 text-xs text-rose-700 dark:text-rose-300">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-4 space-y-4 text-xs">
          {/* Project & Type */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                Project *
              </label>
              <select
                name="projectId"
                required
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500"
              >
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.code})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                Instruction Type *
              </label>
              <select
                name="instructionType"
                required
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500"
              >
                <option value="TECHNICAL_MODIFICATION">Technical Modification (የቴክኒክ ስራ ማሻሻያ)</option>
                <option value="WORK_SUSPENSION">Work Suspension (የስራ ማቆም ትዕዛዝ)</option>
                <option value="VARIATION_DIRECTIVE">Variation Directive (የስራ ለውጥ መመሪያ)</option>
                <option value="DEFECT_RECTIFICATION">Defect Rectification (የጉድለት ማረሚያ)</option>
                <option value="URGENT_SAFETY_HSE">Urgent Safety / HSE (አስቸኳይ የደህንነት ትዕዛዝ)</option>
                <option value="METHOD_STATEMENT_REVISION">Method Statement Revision (የአሰራር ዘዴ ለውጥ)</option>
              </select>
            </div>
          </div>

          {/* Title */}
          <div>
            <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">
              Instruction Title / Subject *
            </label>
            <input
              type="text"
              name="title"
              required
              placeholder="e.g. Modification of Pier P2 Scour Protection Apron & Rip-rap Substitution"
              className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {/* Location & Structure Element */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                Location / Chainage Station *
              </label>
              <input
                type="text"
                name="locationChainage"
                required
                placeholder="e.g. Km 14+320 - Km 14+380 / Pier P2"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                Structure Element / Work Item *
              </label>
              <input
                type="text"
                name="structureElement"
                required
                placeholder="e.g. Hydraulic Scour Protection & Basalt Gabion Apron"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          {/* Dates & Priority */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                Issuance Date *
              </label>
              <input
                type="date"
                name="issuanceDate"
                required
                defaultValue={new Date().toISOString().split("T")[0]}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                Compliance Target Date
              </label>
              <input
                type="date"
                name="complianceDeadline"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                Priority Level *
              </label>
              <select
                name="priority"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500"
              >
                <option value="NORMAL">Normal</option>
                <option value="HIGH">High</option>
                <option value="URGENT_IMMEDIATE">Urgent / Immediate</option>
              </select>
            </div>
          </div>

          {/* Oral confirmation checkbox */}
          <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700 flex items-center justify-between">
            <div>
              <span className="font-bold text-slate-900 dark:text-white block">
                Oral Instruction Origin (FIDIC Cl. 3.3)
              </span>
              <p className="text-[11px] text-slate-500">
                Check if instruction was given orally on site and confirmed in writing within 2 days.
              </p>
            </div>
            <input
              type="checkbox"
              name="isOralConfirmation"
              value="true"
              className="w-4 h-4 text-blue-600 rounded"
            />
          </div>

          {/* Details */}
          <div>
            <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">
              Detailed Scope & Instructions *
            </label>
            <textarea
              name="instructionDetails"
              required
              rows={4}
              placeholder="State the detailed directive, technical specification requirements, materials to be used, and required actions..."
              className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {/* Drawing references */}
          <div>
            <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">
              Referenced Drawings / Specifications
            </label>
            <input
              type="text"
              name="drawingReferences"
              placeholder="e.g. Standard Detail DWG-HYD-012 Rev C, Specification Cl. 2603"
              className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {/* Impact Estimates */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700">
            <div>
              <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                Cost Impact Type
              </label>
              <select
                name="costImpactType"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              >
                <option value="ASSESSMENT_PENDING">Assessment Pending</option>
                <option value="POTENTIAL_ADDITIONAL_COST">Potential Additional Cost</option>
                <option value="POTENTIAL_COST_SAVINGS">Potential Cost Savings</option>
                <option value="NO_COST_IMPACT">No Cost Impact</option>
              </select>
              <input
                type="number"
                name="estimatedCostImpact"
                step="0.01"
                placeholder="Estimated Amount (ETB)"
                defaultValue="0"
                className="w-full mt-2 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-mono"
              />
            </div>

            <div>
              <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                Time Impact Type
              </label>
              <select
                name="timeImpactType"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              >
                <option value="ASSESSMENT_PENDING">Assessment Pending</option>
                <option value="CRITICAL_PATH_DELAY">Critical Path Delay</option>
                <option value="TIME_SAVINGS">Time Savings</option>
                <option value="NO_TIME_IMPACT">No Time Impact</option>
              </select>
              <input
                type="number"
                name="estimatedDelayDays"
                placeholder="Delay (Days)"
                defaultValue="0"
                className="w-full mt-2 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-mono"
              />
            </div>
          </div>

          {/* Form Actions */}
          <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-4 py-2 text-xs font-semibold rounded-xl bg-blue-600 hover:bg-blue-700 text-white transition-colors disabled:opacity-50 shadow-xs"
            >
              {isSubmitting ? "Generating..." : "Issue Site Instruction"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function UpdateInstructionStatusModal({
  instruction,
  onClose,
  onSuccess,
}: {
  instruction: any;
  onClose: () => void;
  onSuccess: () => void;
}) {
  const [status, setStatus] = useState(instruction.status);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError(null);

    const formData = new FormData(e.currentTarget);
    const extra = {
      acknowledgmentRemarks: (formData.get("acknowledgmentRemarks") as string) || undefined,
      completionNotes: (formData.get("completionNotes") as string) || undefined,
      inspectedBy: (formData.get("inspectedBy") as string) || undefined,
      inspectedAt: (formData.get("inspectedAt") as string) || undefined,
      linkedVariationOrderRef: (formData.get("linkedVariationOrderRef") as string) || undefined,
      linkedClaimRef: (formData.get("linkedClaimRef") as string) || undefined,
    };

    const res = await updateSiteInstructionStatus(instruction.id, status, extra);
    if (res.success) {
      onSuccess();
    } else {
      setError(res.error || "Failed to update instruction status.");
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/80 backdrop-blur-xs overflow-y-auto">
      <div className="relative w-full max-w-lg bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 p-6 my-8">
        <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-slate-800">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Update Instruction Status
            </h2>
            <p className="text-xs text-slate-500 font-mono">
              {instruction.instructionNo} • {instruction.title}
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
          <div className="mt-4 p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900 text-xs text-rose-700 dark:text-rose-300">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-4 space-y-4 text-xs">
          <div>
            <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">
              New Lifecycle Status *
            </label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 font-semibold"
            >
              <option value="ISSUED">ISSUED (ትዕዛዝ ተሰጥቷል)</option>
              <option value="ACKNOWLEDGED">ACKNOWLEDGED (ተቀባይነት አግኝቷል)</option>
              <option value="IN_PROGRESS">IN_PROGRESS (በመሰራት ላይ)</option>
              <option value="COMPLETED_INSPECTED">COMPLETED_INSPECTED (ተጠናቆ የተመረመረ)</option>
              <option value="REFERRED_TO_VARIATION">REFERRED_TO_VARIATION (ወደ ስራ ለውጥ የተላለፈ)</option>
              <option value="REFERRED_TO_CLAIM">REFERRED_TO_CLAIM (ወደ ጥያቄ የተላለፈ)</option>
              <option value="DISPUTED_CANCELLED">DISPUTED_CANCELLED (የተሰረዘ/የተቃወመ)</option>
            </select>
          </div>

          <div>
            <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">
              Acknowledgment / Technical Response Remarks
            </label>
            <textarea
              name="acknowledgmentRemarks"
              rows={2}
              defaultValue={instruction.acknowledgmentRemarks || ""}
              placeholder="State acknowledgment details, resource allocation, or execution timeline..."
              className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
            />
          </div>

          <div>
            <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">
              Completion / Inspection Verification Notes
            </label>
            <textarea
              name="completionNotes"
              rows={2}
              defaultValue={instruction.completionNotes || ""}
              placeholder="Notes on inspection sign-off, test results, as-built records..."
              className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                Linked Variation Order Ref
              </label>
              <input
                type="text"
                name="linkedVariationOrderRef"
                defaultValue={instruction.linkedVariationOrderRef || ""}
                placeholder="e.g. VO-2026-003"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-mono"
              />
            </div>
            <div>
              <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                Linked Claim Notice Ref
              </label>
              <input
                type="text"
                name="linkedClaimRef"
                defaultValue={instruction.linkedClaimRef || ""}
                placeholder="e.g. CLM-2026-001"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-mono"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-4 py-2 text-xs font-semibold rounded-xl bg-blue-600 hover:bg-blue-700 text-white transition-colors disabled:opacity-50 shadow-xs"
            >
              {isSubmitting ? "Updating..." : "Update Status"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function DeleteInstructionModal({
  instruction,
  onClose,
  onSuccess,
}: {
  instruction: { id: string; no: string };
  onClose: () => void;
  onSuccess: () => void;
}) {
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleDelete = async () => {
    setIsDeleting(true);
    setError(null);
    const res = await deleteSiteInstruction(instruction.id);
    if (res.success) {
      onSuccess();
    } else {
      setError(res.error || "Failed to delete site instruction.");
      setIsDeleting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/80 backdrop-blur-xs">
      <div className="relative w-full max-w-md bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 p-6">
        <h3 className="text-base font-bold text-slate-900 dark:text-white">
          Delete Site Instruction?
        </h3>
        <p className="mt-2 text-xs text-slate-500">
          Are you sure you want to delete instruction <span className="font-mono font-bold">{instruction.no}</span>? This action is logged in the system audit stream and cannot be undone.
        </p>

        {error && (
          <div className="mt-3 p-2 rounded-lg bg-rose-50 text-rose-700 text-xs">
            {error}
          </div>
        )}

        <div className="mt-5 flex items-center justify-end gap-2">
          <button
            onClick={onClose}
            className="px-3.5 py-2 text-xs font-semibold rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300"
          >
            Cancel
          </button>
          <button
            onClick={handleDelete}
            disabled={isDeleting}
            className="px-3.5 py-2 text-xs font-semibold rounded-xl bg-rose-600 hover:bg-rose-700 text-white disabled:opacity-50"
          >
            {isDeleting ? "Deleting..." : "Confirm Delete"}
          </button>
        </div>
      </div>
    </div>
  );
}

export function EditSiteInstructionModal({
  instruction,
  projects,
  isOpen,
  onClose,
  onSuccess,
}: {
  instruction: any;
  projects: ProjectOption[];
  isOpen?: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (isOpen === false || !instruction) return null;

  const formatDateValue = (d?: string | Date | null) => {
    if (!d) return "";
    try {
      return new Date(d).toISOString().split("T")[0];
    } catch {
      return "";
    }
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError(null);

    const formData = new FormData(e.currentTarget);
    const result = await updateSiteInstruction(formData);

    if (result.success) {
      if (onSuccess) {
        onSuccess();
      } else {
        onClose();
      }
    } else {
      setError(result.error || "Failed to update site instruction.");
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/80 backdrop-blur-xs overflow-y-auto">
      <div className="relative w-full max-w-2xl bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 p-6 my-8">
        <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600">
              <Edit className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Edit Site Instruction ({instruction.instructionNo})
              </h2>
              <p className="text-xs text-slate-500">
                FIDIC Clause 3.3 • Form Model SI-01 (OF/AGA/CON/048)
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div className="mt-4 p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900 text-xs text-rose-700 dark:text-rose-300">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-4 space-y-4 text-xs">
          <input type="hidden" name="id" value={instruction.id} />

          {/* Project & Type */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                Project *
              </label>
              <select
                name="projectId"
                required
                defaultValue={instruction.projectId}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500"
              >
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.code})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                Instruction Type *
              </label>
              <select
                name="instructionType"
                required
                defaultValue={instruction.instructionType}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500"
              >
                <option value="TECHNICAL_MODIFICATION">Technical Modification (የቴክኒክ ስራ ማሻሻያ)</option>
                <option value="WORK_SUSPENSION">Work Suspension (የስራ ማቆም ትዕዛዝ)</option>
                <option value="VARIATION_DIRECTIVE">Variation Directive (የስራ ለውጥ መመሪያ)</option>
                <option value="DEFECT_RECTIFICATION">Defect Rectification (የጉድለት ማረሚያ)</option>
                <option value="URGENT_SAFETY_HSE">Urgent Safety / HSE (አስቸኳይ የደህንነት ትዕዛዝ)</option>
                <option value="METHOD_STATEMENT_REVISION">Method Statement Revision (የአሰራር ዘዴ ለውጥ)</option>
              </select>
            </div>
          </div>

          {/* Title */}
          <div>
            <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">
              Instruction Title / Subject *
            </label>
            <input
              type="text"
              name="title"
              required
              defaultValue={instruction.title}
              placeholder="e.g. Modification of Pier P2 Scour Protection Apron & Rip-rap Substitution"
              className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {/* Location & Structure Element */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                Location / Chainage Station *
              </label>
              <input
                type="text"
                name="locationChainage"
                required
                defaultValue={instruction.locationChainage}
                placeholder="e.g. Km 14+320 - Km 14+380 / Pier P2"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                Structure Element / Work Item *
              </label>
              <input
                type="text"
                name="structureElement"
                required
                defaultValue={instruction.structureElement}
                placeholder="e.g. Hydraulic Scour Protection & Basalt Gabion Apron"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          {/* Dates & Priority */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                Issuance Date *
              </label>
              <input
                type="date"
                name="issuanceDate"
                required
                defaultValue={formatDateValue(instruction.issuanceDate)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                Compliance Target Date
              </label>
              <input
                type="date"
                name="complianceDeadline"
                defaultValue={formatDateValue(instruction.complianceDeadline)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                Priority Level *
              </label>
              <select
                name="priority"
                defaultValue={instruction.priority}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500"
              >
                <option value="NORMAL">Normal</option>
                <option value="HIGH">High</option>
                <option value="URGENT_IMMEDIATE">Urgent / Immediate</option>
              </select>
            </div>
          </div>

          {/* Status & Oral Confirmation */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                Execution Status *
              </label>
              <select
                name="status"
                defaultValue={instruction.status}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500"
              >
                <option value="ISSUED">ISSUED (ትዕዛዝ ተሰጥቷል)</option>
                <option value="ACKNOWLEDGED">ACKNOWLEDGED (ተቀባይነት አግኝቷል)</option>
                <option value="IN_PROGRESS">IN_PROGRESS (በሂደት ላይ ያለ)</option>
                <option value="COMPLETED_INSPECTED">COMPLETED_INSPECTED (ተጠናቆ የተመረመረ)</option>
                <option value="DISPUTED_CANCELLED">DISPUTED_CANCELLED (ክርክር ያለበት/የተሰረዘ)</option>
              </select>
            </div>

            <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700 flex items-center justify-between">
              <div>
                <span className="font-bold text-slate-900 dark:text-white block">
                  Oral Instruction Origin
                </span>
                <p className="text-[11px] text-slate-500">
                  FIDIC Cl. 3.3 oral instruction confirmation.
                </p>
              </div>
              <input
                type="checkbox"
                name="isOralConfirmation"
                value="true"
                defaultChecked={Boolean(instruction.isOralConfirmation)}
                className="w-4 h-4 text-blue-600 rounded"
              />
            </div>
          </div>

          {/* Details */}
          <div>
            <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">
              Detailed Scope & Instructions *
            </label>
            <textarea
              name="instructionDetails"
              required
              rows={4}
              defaultValue={instruction.instructionDetails}
              placeholder="State the detailed directive, technical specification requirements, materials to be used, and required actions..."
              className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {/* Drawing references */}
          <div>
            <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">
              Referenced Drawings / Specifications
            </label>
            <input
              type="text"
              name="drawingReferences"
              defaultValue={instruction.drawingReferences || ""}
              placeholder="e.g. Standard Detail DWG-HYD-012 Rev C, Specification Cl. 2603"
              className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {/* Impact Estimates */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700">
            <div>
              <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                Cost Impact Type
              </label>
              <select
                name="costImpactType"
                defaultValue={instruction.costImpactType}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              >
                <option value="ASSESSMENT_PENDING">Assessment Pending</option>
                <option value="POTENTIAL_ADDITIONAL_COST">Potential Additional Cost</option>
                <option value="POTENTIAL_COST_SAVINGS">Potential Cost Savings</option>
                <option value="NO_COST_IMPACT">No Cost Impact</option>
              </select>
              <input
                type="number"
                name="estimatedCostImpact"
                step="0.01"
                placeholder="Estimated Amount (ETB)"
                defaultValue={String(Number(instruction.estimatedCostImpact || 0))}
                className="w-full mt-2 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-mono"
              />
            </div>

            <div>
              <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                Time Impact Type
              </label>
              <select
                name="timeImpactType"
                defaultValue={instruction.timeImpactType}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              >
                <option value="ASSESSMENT_PENDING">Assessment Pending</option>
                <option value="CRITICAL_PATH_DELAY">Critical Path Delay</option>
                <option value="TIME_SAVINGS">Time Savings</option>
                <option value="NO_TIME_IMPACT">No Time Impact</option>
              </select>
              <input
                type="number"
                name="estimatedDelayDays"
                placeholder="Delay (Days)"
                defaultValue={String(instruction.estimatedDelayDays || 0)}
                className="w-full mt-2 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-mono"
              />
            </div>
          </div>

          {/* Variation Order & Claim References */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                Linked Variation Order Ref
              </label>
              <input
                type="text"
                name="linkedVariationOrderRef"
                defaultValue={instruction.linkedVariationOrderRef || ""}
                placeholder="e.g. VO-2026-MOD-004"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-mono"
              />
            </div>
            <div>
              <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                Linked Claim / Dispute Ref
              </label>
              <input
                type="text"
                name="linkedClaimRef"
                defaultValue={instruction.linkedClaimRef || ""}
                placeholder="e.g. CLM-2026-003"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-mono"
              />
            </div>
          </div>

          {/* Form Actions */}
          <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-4 py-2 text-xs font-semibold rounded-xl bg-blue-600 hover:bg-blue-700 text-white transition-colors disabled:opacity-50 shadow-xs"
            >
              {isSubmitting ? "Saving..." : "Save Changes"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function ViewSiteInstructionModal({
  instruction,
  variant = "icon",
}: {
  instruction: any;
  variant?: "icon" | "button";
}) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      {variant === "icon" ? (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          title="View Official Site Instruction"
          className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 hover:text-slate-900 transition-colors"
        >
          <Eye className="w-3.5 h-3.5" />
        </button>
      ) : (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 transition"
        >
          <Eye className="w-3.5 h-3.5" />
          View
        </button>
      )}

      {isOpen && (
        <OfficialSiteInstructionPrintModal
          instruction={instruction}
          onClose={() => setIsOpen(false)}
        />
      )}
    </>
  );
}

export function DeleteSiteInstructionButton({
  instructionId,
  instructionNo,
  variant = "icon",
  onDeleted,
}: {
  instructionId: string;
  instructionNo: string;
  variant?: "icon" | "button";
  onDeleted?: () => void;
}) {
  const [isDeleting, setIsDeleting] = useState(false);

  const handleDelete = async () => {
    if (
      !confirm(
        `Are you sure you want to permanently delete site instruction ${instructionNo}? This action is recorded in the security audit stream.`
      )
    ) {
      return;
    }
    setIsDeleting(true);
    const res = await deleteSiteInstruction(instructionId);
    if (res.success) {
      if (onDeleted) {
        onDeleted();
      } else {
        window.location.reload();
      }
    } else {
      alert(res.error || "Failed to delete site instruction.");
      setIsDeleting(false);
    }
  };

  return variant === "icon" ? (
    <button
      type="button"
      onClick={handleDelete}
      disabled={isDeleting}
      title="Delete Instruction"
      className="p-1.5 rounded-lg bg-rose-50 dark:bg-rose-950/60 text-rose-600 hover:bg-rose-100 dark:hover:bg-rose-900 transition-colors disabled:opacity-50"
    >
      <Trash2 className="w-3.5 h-3.5" />
    </button>
  ) : (
    <button
      type="button"
      onClick={handleDelete}
      disabled={isDeleting}
      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-rose-50 text-rose-700 hover:bg-rose-100 transition disabled:opacity-50"
    >
      <Trash2 className="w-3.5 h-3.5" />
      {isDeleting ? "Deleting..." : "Delete"}
    </button>
  );
}


"use client";

import React, { useState, useTransition, useMemo } from "react";
import {
  X,
  Plus,
  AlertTriangle,
  Building2,
  ClipboardCheck,
  CheckCircle2,
  Calendar,
  FileText,
  Layers,
  Award,
  Printer,
  Clock,
  Trash2,
  ShieldCheck,
  Check,
  DollarSign,
  AlertCircle,
  MapPin,
  UserCheck,
  Wrench,
  Percent,
  Lock,
  Eye,
} from "lucide-react";
import { CompanyLogo } from "@/components/common/CompanyLogo";
import { useCompanySettings } from "@/components/common/useCompanySettings";
import { DocumentSecuritySeal } from "@/components/common/DocumentSecuritySeal";
import { formatDeterministicDate } from "@/lib/dateUtils";
import {
  createPerformanceCertificate,
  updatePerformanceCertificateStatus,
  deletePerformanceCertificate,
} from "./actions";

export interface ContractOption {
  id: string;
  contractNo: string;
  title: string;
  clientName: string;
  projectId: string | null;
  contractValue?: any;
  project?: {
    id: string;
    code: string;
    name: string;
  } | null;
  takingOverCertificates?: {
    id: string;
    certificateNo: string;
    substantialCompletionDate: any;
    dnpExpiryDate: any;
    totalCertifiedContractValue: any;
    retentionBalanceRemaining: any;
    retentionTotalWithheld: any;
  }[];
}

export interface PerformanceCertificateData {
  id: string;
  certificateNo: string;
  formCode: string;
  docRef: string;
  scopeOfWorks: string;
  takingOverCertNo: string | null;
  takingOverDate: Date | string | null;
  dnpExpiryDate: Date | string;
  performanceCertDate: Date | string;
  performanceCertDateEth: string | null;
  dnpCompletionCertified: boolean;
  outstandingWorksCompleted: boolean;

  finalContractSum: any;
  retention2nd50ReleaseSum: any;
  cumulativeRetentionReleased: any;
  performanceSecuritySum: any;
  performanceSecurityBank: string | null;
  performanceSecurityRef: string | null;
  performanceSecurityReleased: boolean;
  claimsDischargeConfirmed: boolean;

  status: string;
  engineerStatement: string | null;
  remedialWorksSummary: string | null;

  contractorRepresentative: string;
  supervisingConsultant: string;
  employerRepresentative: string;
  authorityRepresentative: string | null;

  securityHash: string | null;
  securityLevel: string;
  createdAt: Date | string;

  contractId: string;
  contract?: {
    contractNo: string;
    title: string;
    clientName: string;
  } | null;
  projectId: string | null;
  project?: {
    code: string;
    name: string;
  } | null;
}

// -------------------------------------------------------------
// 1. NEW PERFORMANCE CERTIFICATE MODAL (MODEL FPC-01 / FIDIC CL. 11.9)
// -------------------------------------------------------------
export function NewPerformanceCertificateModal({
  isOpen,
  onClose,
  contracts,
}: {
  isOpen: boolean;
  onClose: () => void;
  contracts: ContractOption[];
}) {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  // Form State
  const [contractId, setContractId] = useState(contracts[0]?.id || "");
  const selectedContract = useMemo(
    () => contracts.find((c) => c.id === contractId) || contracts[0],
    [contracts, contractId]
  );

  const matchedTOC = selectedContract?.takingOverCertificates?.[0];

  const [scopeOfWorks, setScopeOfWorks] = useState(
    "Awash River Bridge Main Span Substructure, Superstructure, Cross-Girders, and Dual 1.5km Asphalt Access Arteries"
  );
  const [takingOverCertNo, setTakingOverCertNo] = useState(matchedTOC?.certificateNo || "TOC-2026-0001");
  const [takingOverDate, setTakingOverDate] = useState(
    matchedTOC ? new Date(matchedTOC.substantialCompletionDate).toISOString().split("T")[0] : "2025-09-25"
  );
  const [dnpExpiryDate, setDnpExpiryDate] = useState(
    matchedTOC ? new Date(matchedTOC.dnpExpiryDate).toISOString().split("T")[0] : "2026-09-25"
  );
  const [performanceCertDate, setPerformanceCertDate] = useState(
    new Date().toISOString().split("T")[0]
  );
  const [performanceCertDateEth, setPerformanceCertDateEth] = useState("መስከረም 25, 2018 ዓ.ም");

  // Financial values
  const defaultFinalSum = Number(matchedTOC?.totalCertifiedContractValue || selectedContract?.contractValue || 184500000);
  const [finalContractSum, setFinalContractSum] = useState(defaultFinalSum);
  const [retention2nd50ReleaseSum, setRetention2nd50ReleaseSum] = useState(
    Number(matchedTOC?.retentionBalanceRemaining || defaultFinalSum * 0.025)
  );
  const [cumulativeRetentionReleased, setCumulativeRetentionReleased] = useState(
    Number(matchedTOC?.retentionTotalWithheld || defaultFinalSum * 0.05)
  );
  const [performanceSecuritySum, setPerformanceSecuritySum] = useState(
    defaultFinalSum * 0.1
  );
  const [performanceSecurityBank, setPerformanceSecurityBank] = useState("Commercial Bank of Ethiopia (CBE)");
  const [performanceSecurityRef, setPerformanceSecurityRef] = useState("PB-CBE-2023-88912");

  // Toggles
  const [dnpCompletionCertified, setDnpCompletionCertified] = useState(true);
  const [outstandingWorksCompleted, setOutstandingWorksCompleted] = useState(true);
  const [performanceSecurityReleased, setPerformanceSecurityReleased] = useState(true);
  const [claimsDischargeConfirmed, setClaimsDischargeConfirmed] = useState(true);

  // Statements
  const [engineerStatement, setEngineerStatement] = useState(
    "Pursuant to FIDIC Conditions of Contract for Construction (1999 Red Book) Clause 11.9, the Supervising Consultant hereby certifies that the Contractor has satisfactorily completed all construction, remedial works, and maintenance obligations under the Contract across the 365-day Defects Notification Period. The remaining 50% Retention Money is hereby approved for final disbursement, and the Performance Security is authorized for unconditional release."
  );
  const [remedialWorksSummary, setRemedialWorksSummary] = useState(
    "All cross-girder bearing seal replacements, expansion joint drainage flushing, and approach embankment stone pitching repairs identified during the DNP have been executed to standard and verified by the Engineer."
  );

  // Committee Representatives
  const [contractorRep, setContractorRep] = useState("Eng. Dawit Tadesse (Project Manager)");
  const [consultantRep, setConsultantRep] = useState("Eng. Fikru Haile (Chief Resident Engineer)");
  const [employerRep, setEmployerRep] = useState("Ato Getachew Molla (ERA / AACRA Director General)");
  const [authorityRep, setAuthorityRep] = useState("Eng. Mesfin Assefa (Regional Infrastructure Auditor)");

  // Handle contract selection change and auto-fill
  const handleContractChange = (newContractId: string) => {
    setContractId(newContractId);
    const c = contracts.find((item) => item.id === newContractId);
    if (c) {
      const toc = c.takingOverCertificates?.[0];
      const val = Number(toc?.totalCertifiedContractValue || c.contractValue || 100000000);
      setFinalContractSum(val);
      if (toc) {
        setTakingOverCertNo(toc.certificateNo);
        setTakingOverDate(new Date(toc.substantialCompletionDate).toISOString().split("T")[0]);
        setDnpExpiryDate(new Date(toc.dnpExpiryDate).toISOString().split("T")[0]);
        setRetention2nd50ReleaseSum(Number(toc.retentionBalanceRemaining));
        setCumulativeRetentionReleased(Number(toc.retentionTotalWithheld));
      } else {
        setRetention2nd50ReleaseSum(val * 0.025);
        setCumulativeRetentionReleased(val * 0.05);
      }
      setPerformanceSecuritySum(val * 0.1);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const formData = new FormData();
    formData.append("contractId", contractId);
    if (selectedContract?.projectId) {
      formData.append("projectId", selectedContract.projectId);
    }
    if (matchedTOC?.id) {
      formData.append("takingOverCertificateId", matchedTOC.id);
    }
    formData.append("scopeOfWorks", scopeOfWorks);
    formData.append("takingOverCertNo", takingOverCertNo);
    formData.append("takingOverDate", takingOverDate);
    formData.append("dnpExpiryDate", dnpExpiryDate);
    formData.append("performanceCertDate", performanceCertDate);
    formData.append("performanceCertDateEth", performanceCertDateEth);
    formData.append("dnpCompletionCertified", String(dnpCompletionCertified));
    formData.append("outstandingWorksCompleted", String(outstandingWorksCompleted));

    formData.append("finalContractSum", String(finalContractSum));
    formData.append("retention2nd50ReleaseSum", String(retention2nd50ReleaseSum));
    formData.append("cumulativeRetentionReleased", String(cumulativeRetentionReleased));
    formData.append("performanceSecuritySum", String(performanceSecuritySum));
    formData.append("performanceSecurityBank", performanceSecurityBank);
    formData.append("performanceSecurityRef", performanceSecurityRef);
    formData.append("performanceSecurityReleased", String(performanceSecurityReleased));
    formData.append("claimsDischargeConfirmed", String(claimsDischargeConfirmed));

    formData.append("status", "ISSUED_BY_ENGINEER");
    formData.append("engineerStatement", engineerStatement);
    formData.append("remedialWorksSummary", remedialWorksSummary);

    formData.append("contractorRepresentative", contractorRep);
    formData.append("supervisingConsultant", consultantRep);
    formData.append("employerRepresentative", employerRep);
    formData.append("authorityRepresentative", authorityRep);

    startTransition(async () => {
      const res = await createPerformanceCertificate(formData);
      if (res.success) {
        onClose();
      } else {
        setError(res.error || "Failed to create Performance Certificate.");
      }
    });
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm overflow-y-auto">
      <div className="relative w-full max-w-4xl bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-gray-200 dark:border-slate-800 my-8 overflow-hidden">
        {/* Header */}
        <div className="bg-gradient-to-r from-blue-900 via-indigo-900 to-slate-900 p-6 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-white/10 text-white">
              <Award className="w-6 h-6 text-emerald-400" />
            </div>
            <div>
              <span className="text-[11px] font-mono tracking-widest text-emerald-300 font-bold uppercase block">
                FIDIC CLAUSE 11.9 • FORM MODEL FPC-01 (OF/AGA/CON/071)
              </span>
              <h2 className="text-xl font-bold">Issue Final Performance Certificate</h2>
              <p className="text-xs text-blue-100/70 mt-0.5">
                Official completion of contract obligations, DNP warranty release, final 50% retention, and performance bond return.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg text-white/70 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div className="mx-6 mt-4 p-3.5 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 rounded-xl flex items-center gap-2 text-xs text-red-700 dark:text-red-300">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-6 max-h-[75vh] overflow-y-auto text-xs">
          {/* Section 1: Contract & Preceding Handover Reference */}
          <div className="bg-gray-50/70 dark:bg-slate-800/40 p-4 rounded-xl border border-gray-200/80 dark:border-slate-800 space-y-3">
            <div className="flex items-center gap-2 text-blue-700 dark:text-blue-400 font-bold uppercase tracking-wider text-[11px]">
              <Building2 className="w-4 h-4" />
              1. Prime Contract & Preceding Taking-Over Certificate (TOC)
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                  Prime Construction Contract *
                </label>
                <select
                  value={contractId}
                  onChange={(e) => handleContractChange(e.target.value)}
                  className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-gray-300 dark:border-slate-700 rounded-lg text-gray-900 dark:text-white"
                  required
                >
                  {contracts.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.contractNo} — {c.title} ({c.clientName})
                    </option>
                  ))}
                </select>
                {selectedContract?.project && (
                  <p className="mt-1 text-[11px] text-gray-500 font-mono">
                    Project: {selectedContract.project.code} • {selectedContract.project.name}
                  </p>
                )}
              </div>

              <div>
                <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                  Preceding Taking-Over Certificate No. (Cl. 10)
                </label>
                <input
                  type="text"
                  value={takingOverCertNo}
                  onChange={(e) => setTakingOverCertNo(e.target.value)}
                  placeholder="e.g. TOC-2026-0001"
                  className="w-full px-3 py-2 font-mono bg-white dark:bg-slate-900 border border-gray-300 dark:border-slate-700 rounded-lg text-gray-900 dark:text-white"
                />
                <p className="mt-1 text-[11px] text-gray-500">
                  Substantial Completion Date: <strong>{takingOverDate}</strong>
                </p>
              </div>
            </div>

            <div>
              <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                Scope of Works & Facilities Certified *
              </label>
              <textarea
                rows={2}
                value={scopeOfWorks}
                onChange={(e) => setScopeOfWorks(e.target.value)}
                className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-gray-300 dark:border-slate-700 rounded-lg text-gray-900 dark:text-white"
                required
              />
            </div>
          </div>

          {/* Section 2: DNP Expiry & Performance Certificate Dates */}
          <div className="bg-gray-50/70 dark:bg-slate-800/40 p-4 rounded-xl border border-gray-200/80 dark:border-slate-800 space-y-3">
            <div className="flex items-center gap-2 text-indigo-700 dark:text-indigo-400 font-bold uppercase tracking-wider text-[11px]">
              <Calendar className="w-4 h-4" />
              2. Defects Notification Period (DNP) Expiry & Issuance Dates
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                  DNP Warranty Expiry Date (Cl. 11.1) *
                </label>
                <input
                  type="date"
                  value={dnpExpiryDate}
                  onChange={(e) => setDnpExpiryDate(e.target.value)}
                  className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-gray-300 dark:border-slate-700 rounded-lg text-gray-900 dark:text-white font-mono"
                  required
                />
              </div>

              <div>
                <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                  Performance Certificate Date (Cl. 11.9) *
                </label>
                <input
                  type="date"
                  value={performanceCertDate}
                  onChange={(e) => setPerformanceCertDate(e.target.value)}
                  className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-gray-300 dark:border-slate-700 rounded-lg text-gray-900 dark:text-white font-mono"
                  required
                />
              </div>

              <div>
                <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                  Ethiopian Calendar Date (ዘመን አቆጣጠር)
                </label>
                <input
                  type="text"
                  value={performanceCertDateEth}
                  onChange={(e) => setPerformanceCertDateEth(e.target.value)}
                  className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-gray-300 dark:border-slate-700 rounded-lg text-gray-900 dark:text-white"
                />
              </div>
            </div>

            {/* Statutory Compliance Checkboxes */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-gray-200 dark:border-slate-700">
              <label className="flex items-center gap-2 cursor-pointer p-2 rounded-lg bg-emerald-50/60 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-800">
                <input
                  type="checkbox"
                  checked={dnpCompletionCertified}
                  onChange={(e) => setDnpCompletionCertified(e.target.checked)}
                  className="w-4 h-4 text-emerald-600 rounded"
                />
                <span className="font-semibold text-emerald-800 dark:text-emerald-300 text-[11px]">
                  DNP Warranty Completion Certified (FIDIC 11.9)
                </span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer p-2 rounded-lg bg-blue-50/60 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-800">
                <input
                  type="checkbox"
                  checked={outstandingWorksCompleted}
                  onChange={(e) => setOutstandingWorksCompleted(e.target.checked)}
                  className="w-4 h-4 text-blue-600 rounded"
                />
                <span className="font-semibold text-blue-800 dark:text-blue-300 text-[11px]">
                  All Punch List Snags Rectified to Standard
                </span>
              </label>
            </div>
          </div>

          {/* Section 3: Financial Settlement & Securities Return */}
          <div className="bg-gray-50/70 dark:bg-slate-800/40 p-4 rounded-xl border border-gray-200/80 dark:border-slate-800 space-y-3">
            <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-400 font-bold uppercase tracking-wider text-[11px]">
              <DollarSign className="w-4 h-4" />
              3. Final 50% Retention Release & Performance Security Return (FIDIC 14.9 & 4.2)
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                  Final Evaluated Contract Value (ETB) *
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={finalContractSum}
                  onChange={(e) => setFinalContractSum(parseFloat(e.target.value) || 0)}
                  className="w-full px-3 py-2 font-mono font-bold bg-white dark:bg-slate-900 border border-gray-300 dark:border-slate-700 rounded-lg text-gray-900 dark:text-white"
                  required
                />
              </div>

              <div>
                <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                  2nd (Final) 50% Retention Release (ETB) *
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={retention2nd50ReleaseSum}
                  onChange={(e) => setRetention2nd50ReleaseSum(parseFloat(e.target.value) || 0)}
                  className="w-full px-3 py-2 font-mono font-bold text-emerald-600 dark:text-emerald-400 bg-white dark:bg-slate-900 border border-gray-300 dark:border-slate-700 rounded-lg"
                  required
                />
              </div>

              <div>
                <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                  Total Cumulative Retention Disbursed (100%)
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={cumulativeRetentionReleased}
                  onChange={(e) => setCumulativeRetentionReleased(parseFloat(e.target.value) || 0)}
                  className="w-full px-3 py-2 font-mono bg-white dark:bg-slate-900 border border-gray-300 dark:border-slate-700 rounded-lg text-gray-900 dark:text-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
              <div>
                <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                  Performance Security Bond Sum (10% Face Value)
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={performanceSecuritySum}
                  onChange={(e) => setPerformanceSecuritySum(parseFloat(e.target.value) || 0)}
                  className="w-full px-3 py-2 font-mono font-semibold bg-white dark:bg-slate-900 border border-gray-300 dark:border-slate-700 rounded-lg text-gray-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                  Issuing Bank Name
                </label>
                <input
                  type="text"
                  value={performanceSecurityBank}
                  onChange={(e) => setPerformanceSecurityBank(e.target.value)}
                  className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-gray-300 dark:border-slate-700 rounded-lg text-gray-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                  Guarantee Bond Ref #
                </label>
                <input
                  type="text"
                  value={performanceSecurityRef}
                  onChange={(e) => setPerformanceSecurityRef(e.target.value)}
                  className="w-full px-3 py-2 font-mono bg-white dark:bg-slate-900 border border-gray-300 dark:border-slate-700 rounded-lg text-gray-900 dark:text-white"
                />
              </div>
            </div>

            {/* Financial Release Checkboxes */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-gray-200 dark:border-slate-700">
              <label className="flex items-center gap-2 cursor-pointer p-2 rounded-lg bg-emerald-50/60 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-800">
                <input
                  type="checkbox"
                  checked={performanceSecurityReleased}
                  onChange={(e) => setPerformanceSecurityReleased(e.target.checked)}
                  className="w-4 h-4 text-emerald-600 rounded"
                />
                <span className="font-semibold text-emerald-800 dark:text-emerald-300 text-[11px]">
                  Authorize Return of Performance Security Bond (FIDIC 4.2 / 21-Day Mandate)
                </span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer p-2 rounded-lg bg-indigo-50/60 dark:bg-indigo-950/20 border border-indigo-200 dark:border-indigo-800">
                <input
                  type="checkbox"
                  checked={claimsDischargeConfirmed}
                  onChange={(e) => setClaimsDischargeConfirmed(e.target.checked)}
                  className="w-4 h-4 text-indigo-600 rounded"
                />
                <span className="font-semibold text-indigo-800 dark:text-indigo-300 text-[11px]">
                  Mutual Discharge of Unnotified Contract Claims (FIDIC 14.12)
                </span>
              </label>
            </div>
          </div>

          {/* Section 4: Engineer's Certification Statements */}
          <div className="bg-gray-50/70 dark:bg-slate-800/40 p-4 rounded-xl border border-gray-200/80 dark:border-slate-800 space-y-3">
            <div className="flex items-center gap-2 text-purple-700 dark:text-purple-400 font-bold uppercase tracking-wider text-[11px]">
              <ClipboardCheck className="w-4 h-4" />
              4. Official Certification Statement & Remedial Summary
            </div>

            <div>
              <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                Engineer's Official Certification Statement (FIDIC Clause 11.9)
              </label>
              <textarea
                rows={3}
                value={engineerStatement}
                onChange={(e) => setEngineerStatement(e.target.value)}
                className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-gray-300 dark:border-slate-700 rounded-lg text-gray-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                Remedial Works & Snag Clearance Summary
              </label>
              <textarea
                rows={2}
                value={remedialWorksSummary}
                onChange={(e) => setRemedialWorksSummary(e.target.value)}
                className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-gray-300 dark:border-slate-700 rounded-lg text-gray-900 dark:text-white"
              />
            </div>
          </div>

          {/* Section 5: Quadripartite Final Inspection Committee */}
          <div className="bg-gray-50/70 dark:bg-slate-800/40 p-4 rounded-xl border border-gray-200/80 dark:border-slate-800 space-y-3">
            <div className="flex items-center gap-2 text-amber-700 dark:text-amber-400 font-bold uppercase tracking-wider text-[11px]">
              <UserCheck className="w-4 h-4" />
              5. Quadripartite Final Inspection Committee (የመጨረሻ ርክክብ ኮሚቴ)
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                  1. Contractor Representative (Main Contractor)
                </label>
                <input
                  type="text"
                  value={contractorRep}
                  onChange={(e) => setContractorRep(e.target.value)}
                  className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-gray-300 dark:border-slate-700 rounded-lg text-gray-900 dark:text-white"
                  required
                />
              </div>

              <div>
                <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                  2. Supervising Consultant Engineer
                </label>
                <input
                  type="text"
                  value={consultantRep}
                  onChange={(e) => setConsultantRep(e.target.value)}
                  className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-gray-300 dark:border-slate-700 rounded-lg text-gray-900 dark:text-white"
                  required
                />
              </div>

              <div>
                <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                  3. Employer Representative (ERA / AACRA)
                </label>
                <input
                  type="text"
                  value={employerRep}
                  onChange={(e) => setEmployerRep(e.target.value)}
                  className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-gray-300 dark:border-slate-700 rounded-lg text-gray-900 dark:text-white"
                  required
                />
              </div>

              <div>
                <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                  4. Regional / Authority Representative
                </label>
                <input
                  type="text"
                  value={authorityRep}
                  onChange={(e) => setAuthorityRep(e.target.value)}
                  className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-gray-300 dark:border-slate-700 rounded-lg text-gray-900 dark:text-white"
                />
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-gray-200 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-gray-300 dark:border-slate-700 text-gray-700 dark:text-gray-300 rounded-xl font-semibold hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isPending}
              className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold shadow-md transition-all disabled:opacity-50 flex items-center gap-2"
            >
              {isPending ? (
                <>
                  <Clock className="w-4 h-4 animate-spin" />
                  Issuing FPC Certificate...
                </>
              ) : (
                <>
                  <Award className="w-4 h-4" />
                  Issue Final Performance Certificate (FPC-01)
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
// 2. OFFICIAL PRINTABLE PERFORMANCE CERTIFICATE MODAL (MODEL FPC-01)
// -------------------------------------------------------------
export function OfficialPerformanceCertificatePrintModal({
  certificate,
  isOpen,
  onClose,
}: {
  certificate: PerformanceCertificateData | null;
  isOpen: boolean;
  onClose: () => void;
}) {
  const settings = useCompanySettings();
  if (!isOpen || !certificate) return null;

  const handlePrint = () => {
    window.print();
  };

  const finalSum = Number(certificate.finalContractSum || 0);
  const ret2ndSum = Number(certificate.retention2nd50ReleaseSum || 0);
  const cumRetSum = Number(certificate.cumulativeRetentionReleased || 0);
  const secSum = Number(certificate.performanceSecuritySum || 0);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/60 backdrop-blur-sm overflow-y-auto">
      <div className="relative w-full max-w-4xl bg-white text-slate-900 rounded-2xl shadow-2xl border border-gray-300 my-4 overflow-hidden flex flex-col max-h-[95vh]">
        {/* Modal Top Control Bar */}
        <div className="p-4 bg-slate-900 text-white flex items-center justify-between print:hidden">
          <div className="flex items-center gap-2">
            <Award className="w-5 h-5 text-emerald-400" />
            <span className="font-bold text-sm">
              Form Model FPC-01: Official Performance Certificate ({certificate.certificateNo})
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="px-3.5 py-1.5 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 shadow-sm transition-all"
            >
              <Printer className="w-4 h-4" />
              Print / Save PDF
            </button>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Printable Document Sheet Container */}
        <div className="p-8 sm:p-12 overflow-y-auto print:p-0 print:m-0 print:overflow-visible space-y-6 text-slate-900 text-xs leading-relaxed bg-white font-sans">
          {/* Institutional 3-Column Bounded Header */}
          <div className="border-b-2 border-slate-900 pb-5">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <CompanyLogo size={64} />
                <div>
                  <h1 className="text-lg font-black tracking-tight text-slate-900 uppercase">
                    {settings.companyNameEn}
                  </h1>
                  <h2 className="text-xs font-semibold text-slate-700">
                    {settings.companyNameAm}
                  </h2>
                  <p className="text-[10px] text-slate-500 font-mono mt-0.5">
                    ISO 9001:2015 Certified Contractor • {settings.grade}
                  </p>
                </div>
              </div>

              {/* Document Reference Box */}
              <div className="text-right border border-slate-900 p-2.5 rounded-lg text-[10px] font-mono space-y-0.5 min-w-[200px]">
                <div className="font-bold text-slate-900 text-xs">FORM MODEL FPC-01</div>
                <div>DOC REF: <strong>{certificate.docRef}</strong></div>
                <div>FIDIC CLAUSE: <strong>11.9 (RED BOOK)</strong></div>
                <div>CERTIFICATE NO: <strong className="text-blue-700">{certificate.certificateNo}</strong></div>
              </div>
            </div>
          </div>

          {/* Certificate Title Banner */}
          <div className="text-center py-3 bg-slate-50 border-y border-slate-300 rounded-lg">
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block font-mono">
              FINAL ACCEPTANCE & PERFORMANCE COMPLETION CERTIFICATE
            </span>
            <h3 className="text-base font-black text-slate-900 tracking-tight mt-0.5">
              የኮንትራት ማጠናቀቂያ እና የመጨረሻ ርክክብ ማረጋገጫ ሰነድ
            </h3>
            <p className="text-[11px] text-slate-600 mt-1 italic">
              Issued in terms of FIDIC Conditions of Contract for Construction (1999 Red Book) Clause 11.9
            </p>
          </div>

          {/* Project & Contract Specifications Grid */}
          <div className="grid grid-cols-2 gap-4 border border-slate-200 rounded-xl p-4 bg-slate-50/50">
            <div className="space-y-1.5">
              <div>
                <span className="text-slate-500 block text-[10px] uppercase font-bold">Employer / Client:</span>
                <span className="font-bold text-slate-900">{certificate.contract?.clientName || "Ethiopian Roads Administration"}</span>
              </div>
              <div>
                <span className="text-slate-500 block text-[10px] uppercase font-bold">Contract Title:</span>
                <span className="font-semibold text-slate-900">{certificate.contract?.title}</span>
              </div>
              <div>
                <span className="text-slate-500 block text-[10px] uppercase font-bold">Contract No / Project Code:</span>
                <span className="font-mono font-bold text-slate-800">{certificate.contract?.contractNo} • {certificate.project?.code || "SITE-01"}</span>
              </div>
              <div>
                <span className="text-slate-500 block text-[10px] uppercase font-bold">Contractor:</span>
                <span className="font-bold text-slate-900">Main Contractor</span>
              </div>
            </div>

            <div className="space-y-1.5 font-mono">
              <div>
                <span className="text-slate-500 block text-[10px] uppercase font-bold font-sans">Preceding Taking-Over Cert (TOC):</span>
                <span className="font-bold text-slate-900">{certificate.takingOverCertNo || "TOC-2026-0001"}</span>
              </div>
              <div>
                <span className="text-slate-500 block text-[10px] uppercase font-bold font-sans">Substantial Completion Date (Cl. 10):</span>
                <span className="text-slate-900">{certificate.takingOverDate ? formatDeterministicDate(certificate.takingOverDate) : "2025-09-25"}</span>
              </div>
              <div>
                <span className="text-slate-500 block text-[10px] uppercase font-bold font-sans">Defects Notification Expiry Date (Cl. 11.1):</span>
                <span className="text-slate-900 font-bold">{formatDeterministicDate(certificate.dnpExpiryDate)}</span>
              </div>
              <div>
                <span className="text-slate-500 block text-[10px] uppercase font-bold font-sans">Performance Certificate Issue Date:</span>
                <span className="text-blue-700 font-bold">{formatDeterministicDate(certificate.performanceCertDate)} {certificate.performanceCertDateEth ? `(${certificate.performanceCertDateEth})` : ""}</span>
              </div>
            </div>
          </div>

          {/* Scope of Works Certified */}
          <div className="border border-slate-200 rounded-xl p-4">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block mb-1">
              Scope of Completed Works & Handover Facilities:
            </span>
            <p className="font-medium text-slate-800 leading-relaxed">
              {certificate.scopeOfWorks}
            </p>
          </div>

          {/* FIDIC Clause 11.9 Certification Declaration Box */}
          <div className="p-4 bg-emerald-50/60 border border-emerald-300 rounded-xl space-y-2">
            <div className="flex items-center gap-2 text-emerald-900 font-bold text-[11px] uppercase tracking-wider">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              Supervising Consultant Engineer's Official Certification (FIDIC Clause 11.9)
            </div>
            <p className="text-emerald-950 font-medium leading-relaxed italic">
              "{certificate.engineerStatement || "Pursuant to FIDIC Conditions of Contract (1999 Red Book) Clause 11.9, the Supervising Consultant hereby certifies that the Contractor has satisfactorily completed all construction, remedial works, and maintenance obligations under the Contract across the 365-day Defects Notification Period to the Engineer's full satisfaction."}"
            </p>
            {certificate.remedialWorksSummary && (
              <p className="text-emerald-900 text-[11px] pt-1 border-t border-emerald-200/80">
                <strong>Remedial Verification:</strong> {certificate.remedialWorksSummary}
              </p>
            )}
          </div>

          {/* Financial Releases Schedule & Securities Return (FIDIC 14.9 & 4.2) */}
          <div className="border border-slate-200 rounded-xl overflow-hidden">
            <div className="bg-slate-100 px-4 py-2 border-b border-slate-200 font-bold uppercase text-[11px] text-slate-800 flex items-center justify-between">
              <span>Financial Settlement & Securities Liquidation Schedule</span>
              <span className="text-[10px] font-normal text-slate-500">FIDIC Red Book Clauses 14.9 & 4.2</span>
            </div>
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold uppercase text-[10px]">
                <tr>
                  <th className="py-2.5 px-4">Financial Clause & Description</th>
                  <th className="py-2.5 px-4 text-center">Governing Standard</th>
                  <th className="py-2.5 px-4 text-center">Status / Security Reference</th>
                  <th className="py-2.5 px-4 text-right">Certified Amount (ETB)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-mono">
                <tr>
                  <td className="py-2.5 px-4 font-sans font-medium text-slate-900">
                    Final Evaluated Prime Contract Sum
                  </td>
                  <td className="py-2.5 px-4 text-center font-sans text-[11px] text-slate-500">
                    FIDIC Sub-Clause 14.1
                  </td>
                  <td className="py-2.5 px-4 text-center font-sans text-[11px] text-slate-600">
                    Final Measured Valuation
                  </td>
                  <td className="py-2.5 px-4 text-right font-bold text-slate-900">
                    {finalSum.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </td>
                </tr>

                <tr className="bg-emerald-50/40">
                  <td className="py-2.5 px-4 font-sans font-bold text-emerald-900">
                    Release of 2nd (Final) 50% Retention Money Moiety
                  </td>
                  <td className="py-2.5 px-4 text-center font-sans text-[11px] text-emerald-700">
                    FIDIC Sub-Clause 14.9
                  </td>
                  <td className="py-2.5 px-4 text-center font-sans text-[11px] text-emerald-700 font-bold">
                    ✓ APPROVED FOR PAYMENT
                  </td>
                  <td className="py-2.5 px-4 text-right font-black text-emerald-700 text-sm">
                    {ret2ndSum.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </td>
                </tr>

                <tr>
                  <td className="py-2.5 px-4 font-sans font-medium text-slate-700">
                    Total Cumulative Retention Money Disbursed (100%)
                  </td>
                  <td className="py-2.5 px-4 text-center font-sans text-[11px] text-slate-500">
                    FIDIC Sub-Clause 14.9
                  </td>
                  <td className="py-2.5 px-4 text-center font-sans text-[11px] text-slate-600">
                    Tranche 1 (TOC) + Tranche 2 (FPC)
                  </td>
                  <td className="py-2.5 px-4 text-right text-slate-800">
                    {cumRetSum.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </td>
                </tr>

                <tr className="bg-indigo-50/40">
                  <td className="py-2.5 px-4 font-sans font-bold text-indigo-900">
                    Performance Security / Guarantee Bond Return
                  </td>
                  <td className="py-2.5 px-4 text-center font-sans text-[11px] text-indigo-700">
                    FIDIC Sub-Clause 4.2
                  </td>
                  <td className="py-2.5 px-4 text-center font-sans text-[11px] text-indigo-800">
                    {certificate.performanceSecurityBank} ({certificate.performanceSecurityRef || "BOND"})
                  </td>
                  <td className="py-2.5 px-4 text-right font-bold text-indigo-900">
                    {secSum.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Statutory 21-Day Mandate Notice */}
          <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 text-[11px] text-slate-600 leading-relaxed font-sans">
            <strong>FIDIC Clause 4.2 Statutory Return Mandate:</strong> The Employer shall return the Performance Security to the Contractor within 21 days after receiving a copy of the Performance Certificate. All unnotified claims are mutually discharged pursuant to Clause 14.12.
          </div>

          {/* Quadripartite Joint Handover Inspection Committee Sign-Off Matrix */}
          <div className="pt-2">
            <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-700 mb-3 text-center border-b border-slate-200 pb-1">
              Quadripartite Joint Handover Inspection Committee Endorsement (የመጨረሻ ርክክብ ኮሚቴ ፊርማ)
            </h4>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center text-[10px]">
              {/* Box 1: Contractor PM */}
              <div className="border border-slate-300 rounded-lg p-2.5 space-y-1.5 flex flex-col justify-between">
                <div>
                  <span className="font-bold text-slate-800 block uppercase">1. Contractor Representative</span>
                  <span className="text-slate-500 text-[9px] block">Main Contractor</span>
                </div>
                <div className="h-10 border-b border-dashed border-slate-300 flex items-center justify-center italic text-slate-400 font-serif">
                  Signed & Sealed
                </div>
                <div>
                  <span className="font-bold text-slate-900 block">{certificate.contractorRepresentative}</span>
                  <span className="text-slate-400 font-mono text-[9px]">Authorized Signatory</span>
                </div>
              </div>

              {/* Box 2: Consultant Engineer */}
              <div className="border border-slate-300 rounded-lg p-2.5 space-y-1.5 flex flex-col justify-between">
                <div>
                  <span className="font-bold text-slate-800 block uppercase">2. Supervising Consultant</span>
                  <span className="text-slate-500 text-[9px] block">Engineer under Cl. 1.1.2.6</span>
                </div>
                <div className="h-10 border-b border-dashed border-slate-300 flex items-center justify-center italic text-slate-400 font-serif">
                  Certified & Sealed
                </div>
                <div>
                  <span className="font-bold text-slate-900 block">{certificate.supervisingConsultant}</span>
                  <span className="text-slate-400 font-mono text-[9px]">Chief Resident Engineer</span>
                </div>
              </div>

              {/* Box 3: Employer Representative */}
              <div className="border border-slate-300 rounded-lg p-2.5 space-y-1.5 flex flex-col justify-between">
                <div>
                  <span className="font-bold text-slate-800 block uppercase">3. Employer / Client</span>
                  <span className="text-slate-500 text-[9px] block">Employer under Cl. 1.1.2.2</span>
                </div>
                <div className="h-10 border-b border-dashed border-slate-300 flex items-center justify-center italic text-slate-400 font-serif">
                  Accepted & Endorsed
                </div>
                <div>
                  <span className="font-bold text-slate-900 block">{certificate.employerRepresentative}</span>
                  <span className="text-slate-400 font-mono text-[9px]">Director General</span>
                </div>
              </div>

              {/* Box 4: Authority Representative */}
              <div className="border border-slate-300 rounded-lg p-2.5 space-y-1.5 flex flex-col justify-between">
                <div>
                  <span className="font-bold text-slate-800 block uppercase">4. Regional Authority</span>
                  <span className="text-slate-500 text-[9px] block">Public Infrastructure Auditor</span>
                </div>
                <div className="h-10 border-b border-dashed border-slate-300 flex items-center justify-center italic text-slate-400 font-serif">
                  Inspected & Concurred
                </div>
                <div>
                  <span className="font-bold text-slate-900 block">{certificate.authorityRepresentative || "Regional Inspector"}</span>
                  <span className="text-slate-400 font-mono text-[9px]">Infrastructure Auditor</span>
                </div>
              </div>
            </div>
          </div>

          {/* Cryptographic Verification Seal & Footer */}
          <div className="pt-4 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="text-[10px] text-slate-500 font-mono space-y-0.5">
              <div>TAMPER-EVIDENT CRYPTOGRAPHIC SEAL • SHA-256 VALIDATED</div>
              <div>HASH: <span className="font-bold text-slate-700">{certificate.securityHash?.slice(0, 32) || "SEC-VALID"}...</span></div>
              <div>VERIFICATION PORTAL: <strong>/verify?ref={certificate.certificateNo}</strong></div>
              <div className="flex items-center gap-2 pt-1 font-sans">
                <CompanyLogo size={14} className="rounded-full shadow-xs" />
                <span>Powered by AGA ERP • Specialized Construction ERP</span>
              </div>
            </div>

            <DocumentSecuritySeal
              documentRef={certificate.certificateNo}
              documentType="MODEL_FPC_01"
              issueDate={certificate.performanceCertDate}
              securityHash={certificate.securityHash}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

// -------------------------------------------------------------
// 3. UPDATE PERFORMANCE CERTIFICATE STATUS MODAL
// -------------------------------------------------------------
export function UpdatePerformanceStatusModal({
  certificate,
  isOpen,
  onClose,
}: {
  certificate: PerformanceCertificateData | null;
  isOpen: boolean;
  onClose: () => void;
}) {
  const [isPending, startTransition] = useTransition();
  const [status, setStatus] = useState(certificate?.status || "ISSUED_BY_ENGINEER");
  const [remarks, setRemarks] = useState("");
  const [error, setError] = useState<string | null>(null);

  if (!isOpen || !certificate) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    startTransition(async () => {
      const res = await updatePerformanceCertificateStatus(certificate.id, status, remarks);
      if (res.success) {
        onClose();
      } else {
        setError(res.error || "Failed to update status.");
      }
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
      <div className="relative w-full max-w-md bg-white dark:bg-slate-900 rounded-2xl shadow-xl border border-gray-200 dark:border-slate-800 p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Award className="w-5 h-5 text-blue-600" />
            <h3 className="text-base font-bold text-gray-900 dark:text-white">
              Update Certificate Workflow Status
            </h3>
          </div>
          <button onClick={onClose} className="p-1 rounded text-gray-400 hover:text-gray-600">
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div className="p-3 bg-red-50 dark:bg-red-950/50 border border-red-200 rounded-lg text-xs text-red-600">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <div>
            <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
              Certificate No
            </label>
            <input
              type="text"
              readOnly
              value={certificate.certificateNo}
              className="w-full px-3 py-2 bg-gray-100 dark:bg-slate-800 rounded-lg font-mono text-gray-700 dark:text-gray-300"
            />
          </div>

          <div>
            <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
              Workflow Status *
            </label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-gray-300 dark:border-slate-700 rounded-lg text-gray-900 dark:text-white"
            >
              <option value="APPLICATION_SUBMITTED">APPLICATION_SUBMITTED (Contractor Applied)</option>
              <option value="FINAL_INSPECTION_COMPLETED">FINAL_INSPECTION_COMPLETED (Committee Inspected)</option>
              <option value="ISSUED_BY_ENGINEER">ISSUED_BY_ENGINEER (Engineer Certified)</option>
              <option value="CLIENT_ENDORSED">CLIENT_ENDORSED (Employer Accepted)</option>
              <option value="SECURITIES_RETURNED">SECURITIES_RETURNED (Bonds Returned per Cl. 4.2)</option>
              <option value="FINAL_STATEMENT_PENDING">FINAL_STATEMENT_PENDING (Preparing Cl. 14.11)</option>
            </select>
          </div>

          <div>
            <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
              Endorsement Remarks / Audit Notes
            </label>
            <textarea
              rows={2}
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder="e.g. Performance bond returned to Commercial Director on..."
              className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-gray-300 dark:border-slate-700 rounded-lg text-gray-900 dark:text-white"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-gray-300 dark:border-slate-700 rounded-lg font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isPending}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-bold"
            >
              {isPending ? "Updating..." : "Save Status"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// -------------------------------------------------------------
// 4. DELETE PERFORMANCE CERTIFICATE MODAL
// -------------------------------------------------------------
export function DeletePerformanceCertificateModal({
  certificate,
  isOpen,
  onClose,
}: {
  certificate: PerformanceCertificateData | null;
  isOpen: boolean;
  onClose: () => void;
}) {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  if (!isOpen || !certificate) return null;

  const handleDelete = () => {
    setError(null);
    startTransition(async () => {
      const res = await deletePerformanceCertificate(certificate.id);
      if (res.success) {
        onClose();
      } else {
        setError(res.error || "Failed to delete certificate.");
      }
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
      <div className="relative w-full max-w-sm bg-white dark:bg-slate-900 rounded-2xl shadow-xl border border-gray-200 dark:border-slate-800 p-6 space-y-4">
        <div className="flex items-center gap-2 text-rose-600">
          <AlertTriangle className="w-5 h-5" />
          <h3 className="text-base font-bold">Delete Performance Certificate</h3>
        </div>

        {error && (
          <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-600">
            {error}
          </div>
        )}

        <p className="text-xs text-gray-600 dark:text-gray-400">
          Are you sure you want to delete certificate <strong>{certificate.certificateNo}</strong>?
          This action will be logged in the immutable audit ledger.
        </p>

        <div className="flex items-center justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 border border-gray-300 dark:border-slate-700 rounded-lg text-xs font-semibold"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleDelete}
            disabled={isPending}
            className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg text-xs font-bold"
          >
            {isPending ? "Deleting..." : "Confirm Delete"}
          </button>
        </div>
      </div>
    </div>
  );
}

// -------------------------------------------------------------
// 5. VIEW PERFORMANCE CERTIFICATE DOSSIER MODAL (MODEL FPC-01)
// -------------------------------------------------------------
export function ViewPerformanceCertificateModal({
  certificate,
  isOpen,
  onClose,
  onPrint,
}: {
  certificate: PerformanceCertificateData | null;
  isOpen: boolean;
  onClose: () => void;
  onPrint?: () => void;
}) {
  if (!isOpen || !certificate) return null;

  const finalSum = Number(certificate.finalContractSum || 0);
  const ret2nd = Number(certificate.retention2nd50ReleaseSum || 0);
  const retCum = Number(certificate.cumulativeRetentionReleased || 0);
  const bondSum = Number(certificate.performanceSecuritySum || 0);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/80 backdrop-blur-xs overflow-y-auto">
      <div className="relative w-full max-w-4xl bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden my-8">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-400">
              <Award className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                  Performance Certificate Dossier
                </h2>
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-300">
                  {certificate.formCode || "MODEL FPC-01"}
                </span>
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-blue-100 text-blue-800 dark:bg-blue-900/50 dark:text-blue-300">
                  {certificate.status}
                </span>
              </div>
              <p className="text-xs text-slate-500 font-mono mt-0.5">
                Ref: {certificate.certificateNo} • Doc Code: {certificate.docRef || "OF/AGA/CON/071"} • FIDIC Cl. 11.9
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6 max-h-[78vh] overflow-y-auto">
          {/* 4 Financial & Security KPI Cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700">
              <span className="text-[11px] font-medium text-slate-500">Final Certified Sum</span>
              <div className="text-base font-bold font-mono text-slate-900 dark:text-white mt-0.5">
                ETB {finalSum.toLocaleString(undefined, { minimumFractionDigits: 2 })}
              </div>
            </div>
            <div className="p-3.5 rounded-xl bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-800">
              <span className="text-[11px] font-medium text-emerald-700 dark:text-emerald-400">2nd 50% Retention Released</span>
              <div className="text-base font-bold font-mono text-emerald-700 dark:text-emerald-400 mt-0.5">
                ETB {ret2nd.toLocaleString(undefined, { minimumFractionDigits: 2 })}
              </div>
            </div>
            <div className="p-3.5 rounded-xl bg-blue-50/50 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-800">
              <span className="text-[11px] font-medium text-blue-700 dark:text-blue-400">Total Retention Released</span>
              <div className="text-base font-bold font-mono text-blue-700 dark:text-blue-400 mt-0.5">
                ETB {retCum.toLocaleString(undefined, { minimumFractionDigits: 2 })}
              </div>
            </div>
            <div className="p-3.5 rounded-xl bg-purple-50/50 dark:bg-purple-950/20 border border-purple-200 dark:border-purple-800">
              <span className="text-[11px] font-medium text-purple-700 dark:text-purple-400">Performance Bond Sum</span>
              <div className="text-base font-bold font-mono text-purple-700 dark:text-purple-400 mt-0.5">
                ETB {bondSum.toLocaleString(undefined, { minimumFractionDigits: 2 })}
              </div>
            </div>
          </div>

          {/* Contract & Scope Details */}
          <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/40 space-y-3">
            <h3 className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
              Contract & Scope of Works
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div>
                <span className="text-slate-500 block">Prime Contract:</span>
                <span className="font-semibold text-slate-900 dark:text-white">
                  {certificate.contract?.title || certificate.contract?.contractNo || "Prime Infrastructure Contract"}
                </span>
              </div>
              <div>
                <span className="text-slate-500 block">Employer / Client:</span>
                <span className="font-semibold text-slate-900 dark:text-white">
                  {certificate.contract?.clientName || "Ministry of Urban Development / AACRA"}
                </span>
              </div>
              <div className="md:col-span-2">
                <span className="text-slate-500 block">Scope of Works:</span>
                <p className="mt-1 text-slate-700 dark:text-slate-300 bg-slate-50 dark:bg-slate-800 p-2.5 rounded-lg border border-slate-200 dark:border-slate-700">
                  {certificate.scopeOfWorks}
                </p>
              </div>
            </div>
          </div>

          {/* Defects Notification Period (DNP) Compliance */}
          <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/40 space-y-3">
            <h3 className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
              Defects Notification Period (DNP) & Statutory Compliance
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
              <div>
                <span className="text-slate-500 block">Taking-Over Certificate:</span>
                <span className="font-semibold font-mono text-slate-900 dark:text-white">
                  {certificate.takingOverCertNo || "Direct Cl. 11.9 Certification"}
                </span>
              </div>
              <div>
                <span className="text-slate-500 block">Taking-Over Date:</span>
                <span className="font-semibold font-mono text-slate-900 dark:text-white">
                  {formatDeterministicDate(certificate.takingOverDate)}
                </span>
              </div>
              <div>
                <span className="text-slate-500 block">DNP Expiry Date:</span>
                <span className="font-semibold font-mono text-purple-700 dark:text-purple-400">
                  {formatDeterministicDate(certificate.dnpExpiryDate)}
                </span>
              </div>
              <div>
                <span className="text-slate-500 block">DNP Completion Certified:</span>
                <span className={`inline-flex items-center gap-1 font-semibold ${certificate.dnpCompletionCertified ? "text-emerald-700" : "text-amber-700"}`}>
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  {certificate.dnpCompletionCertified ? "Certified Complete" : "Pending"}
                </span>
              </div>
              <div>
                <span className="text-slate-500 block">Outstanding Works / Snags:</span>
                <span className={`inline-flex items-center gap-1 font-semibold ${certificate.outstandingWorksCompleted ? "text-emerald-700" : "text-amber-700"}`}>
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  {certificate.outstandingWorksCompleted ? "All Punch List Rectified" : "Pending Inspection"}
                </span>
              </div>
              <div>
                <span className="text-slate-500 block">Performance Certificate Date:</span>
                <span className="font-semibold font-mono text-slate-900 dark:text-white">
                  {formatDeterministicDate(certificate.performanceCertDate)}
                </span>
                {certificate.performanceCertDateEth && (
                  <span className="text-[11px] text-slate-400 block font-mono">
                    Eth: {certificate.performanceCertDateEth}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Performance Security (Bond) & Claims Discharge */}
          <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/40 space-y-3">
            <h3 className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
              Performance Bond & Claims Discharge (FIDIC Cl. 4.2 & 20)
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div>
                <span className="text-slate-500 block">Issuing Financial Institution:</span>
                <span className="font-semibold text-slate-900 dark:text-white">
                  {certificate.performanceSecurityBank || "Commercial Bank of Ethiopia (CBE)"}
                </span>
              </div>
              <div>
                <span className="text-slate-500 block">Security Guarantee Reference:</span>
                <span className="font-semibold font-mono text-slate-900 dark:text-white">
                  {certificate.performanceSecurityRef || "BG-FPC-DEFAULT"}
                </span>
              </div>
              <div>
                <span className="text-slate-500 block">Bond Return & Discharge:</span>
                <span className={`inline-flex items-center gap-1 font-semibold ${certificate.performanceSecurityReleased ? "text-emerald-700" : "text-amber-700"}`}>
                  <ShieldCheck className="w-3.5 h-3.5" />
                  {certificate.performanceSecurityReleased ? "Bond Discharged & Returned to Contractor (FIDIC 4.2)" : "Held by Employer / Pending Return"}
                </span>
              </div>
              <div>
                <span className="text-slate-500 block">Claims Discharge:</span>
                <span className={`inline-flex items-center gap-1 font-semibold ${certificate.claimsDischargeConfirmed ? "text-emerald-700" : "text-amber-700"}`}>
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  {certificate.claimsDischargeConfirmed ? "Confirmed (Full and Final Discharge under FIDIC Cl. 20)" : "Pending Final Settlement"}
                </span>
              </div>
            </div>
          </div>

          {/* Engineer's Certification Statement */}
          <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/40 space-y-3">
            <h3 className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
              Supervising Consultant Engineer Certification
            </h3>
            <div className="text-xs space-y-2">
              <p className="text-slate-700 dark:text-slate-300 bg-slate-50 dark:bg-slate-800 p-3 rounded-lg border border-slate-200 dark:border-slate-700 italic leading-relaxed">
                "{certificate.engineerStatement || "Pursuant to FIDIC Clause 11.9, the Engineer hereby certifies that the Contractor has completed all obligations to execute, complete, and remedy all defects in the Works in accordance with the Contract."}"
              </p>
              {certificate.remedialWorksSummary && (
                <div>
                  <span className="text-slate-500 font-semibold block text-[11px]">Remedial Works Summary:</span>
                  <p className="text-slate-600 dark:text-slate-400 text-xs mt-0.5">
                    {certificate.remedialWorksSummary}
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Joint Committee Representatives */}
          <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/40 space-y-3">
            <h3 className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
              Joint Handover Committee Signatures
            </h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
              <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                <span className="text-[10px] text-slate-400 uppercase block font-semibold">Contractor PM</span>
                <span className="font-medium text-slate-800 dark:text-slate-200 mt-1 block">
                  {certificate.contractorRepresentative || "Eng. Dawit Tadesse"}
                </span>
              </div>
              <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                <span className="text-[10px] text-slate-400 uppercase block font-semibold">Chief Resident Engineer</span>
                <span className="font-medium text-slate-800 dark:text-slate-200 mt-1 block">
                  {certificate.supervisingConsultant || "Eng. Fikru Haile"}
                </span>
              </div>
              <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                <span className="text-[10px] text-slate-400 uppercase block font-semibold">Employer Director</span>
                <span className="font-medium text-slate-800 dark:text-slate-200 mt-1 block">
                  {certificate.employerRepresentative || "Ato Getachew Molla"}
                </span>
              </div>
              <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                <span className="text-[10px] text-slate-400 uppercase block font-semibold">Authority Auditor</span>
                <span className="font-medium text-slate-800 dark:text-slate-200 mt-1 block">
                  {certificate.authorityRepresentative || "Eng. Mesfin Assefa"}
                </span>
              </div>
            </div>
          </div>

          {/* Cryptographic Document Security Seal */}
          {certificate.securityHash && (
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
              <DocumentSecuritySeal
                documentRef={certificate.certificateNo}
                documentType={certificate.formCode || "MODEL_FPC_01"}
                issueDate={certificate.performanceCertDate}
                securityHash={certificate.securityHash}
              />
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-6 py-4 bg-slate-50 dark:bg-slate-800/80 border-t border-slate-200 dark:border-slate-700">
          <div className="text-xs text-slate-500 font-mono">
            Audit ID: {certificate.id}
          </div>
          <div className="flex items-center gap-2">
            {onPrint && (
              <button
                type="button"
                onClick={onPrint}
                className="px-4 py-2 border border-slate-300 dark:border-slate-600 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-xl text-xs font-bold transition-colors flex items-center gap-1.5"
              >
                <Printer className="w-3.5 h-3.5" />
                Print FPC-01
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-xl text-xs font-bold transition-colors shadow-sm"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

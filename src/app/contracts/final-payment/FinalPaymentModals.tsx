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
  Scale,
  Percent,
  Lock,
  Eye,
} from "lucide-react";
import { CompanyLogo } from "@/components/common/CompanyLogo";
import { useCompanySettings } from "@/components/common/useCompanySettings";
import { DocumentSecuritySeal } from "@/components/common/DocumentSecuritySeal";
import { formatDeterministicDate } from "@/lib/dateUtils";
import {
  createFinalPaymentCertificate,
  updateFinalPaymentCertificateStatus,
  deleteFinalPaymentCertificate,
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
  }[];
  performanceCertificates?: {
    id: string;
    certificateNo: string;
    performanceCertDate: any;
    finalContractSum: any;
    retention2nd50ReleaseSum: any;
    performanceSecuritySum: any;
    status: string;
  }[];
}

export interface FinalPaymentCertificateData {
  id: string;
  certificateNo: string;
  formCode: string;
  docRef: string;
  statementRef: string | null;
  submissionDate: Date | string;
  certificationDate: Date | string;
  dateEth: string | null;

  takingOverCertNo: string | null;
  performanceCertNo: string | null;
  contractScope: string;

  originalContractSum: any;
  executedWorksValuation: any;
  approvedVariationsValuation: any;
  priceAdjustmentValuation: any;
  approvedClaimsValuation: any;
  finalGrossContractSum: any;

  totalRetentionWithheld: any;
  retentionReleasedAtTOC: any;
  retentionReleasedAtFPC: any;
  netRetentionDueInFinal: any;

  previousInterimPayments: any;
  advancePaymentRecovered: any;
  liquidatedDamagesDeduction: any;
  contraChargesDeduction: any;
  withholdingTaxDeduction: any;
  vatAmount: any;
  totalDeductionsCredits: any;

  finalBalanceDue: any;
  balancePayableTo: string;

  dischargeSigned: boolean;
  dischargeDate: Date | string | null;
  dischargeRef: string | null;

  status: string;
  engineerRemarks: string | null;
  commercialSummary: string | null;

  contractorRepresentative: string;
  supervisingConsultant: string;
  employerRepresentative: string;
  auditorRepresentative: string | null;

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
  performanceCertificateId: string | null;
  performanceCertificate?: {
    certificateNo: string;
    performanceCertDate: any;
  } | null;
}

// -------------------------------------------------------------
// 1. NEW FINAL PAYMENT CERTIFICATE MODAL (MODEL FPC-02 / FIDIC 14.13)
// -------------------------------------------------------------
export function NewFinalPaymentModal({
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
  const [selectedContractId, setSelectedContractId] = useState("");
  const [submissionDate, setSubmissionDate] = useState(
    new Date().toISOString().split("T")[0]
  );
  const [certificationDate, setCertificationDate] = useState(
    new Date().toISOString().split("T")[0]
  );
  const [statementRef, setStatementRef] = useState("DFS-2026-0001");
  const [contractScope, setContractScope] = useState("");
  const [takingOverCertNo, setTakingOverCertNo] = useState("");
  const [performanceCertNo, setPerformanceCertNo] = useState("");

  // Valuation Schedule
  const [originalContractSum, setOriginalContractSum] = useState<number>(0);
  const [executedWorksValuation, setExecutedWorksValuation] = useState<number>(0);
  const [approvedVariationsValuation, setApprovedVariationsValuation] = useState<number>(0);
  const [priceAdjustmentValuation, setPriceAdjustmentValuation] = useState<number>(0);
  const [approvedClaimsValuation, setApprovedClaimsValuation] = useState<number>(0);

  // Retention
  const [totalRetentionWithheld, setTotalRetentionWithheld] = useState<number>(0);
  const [retentionReleasedAtTOC, setRetentionReleasedAtTOC] = useState<number>(0);
  const [retentionReleasedAtFPC, setRetentionReleasedAtFPC] = useState<number>(0);
  const [netRetentionDueInFinal, setNetRetentionDueInFinal] = useState<number>(0);

  // Previous Disbursements
  const [previousInterimPayments, setPreviousInterimPayments] = useState<number>(0);
  const [advancePaymentRecovered, setAdvancePaymentRecovered] = useState<number>(0);
  const [liquidatedDamagesDeduction, setLiquidatedDamagesDeduction] = useState<number>(0);
  const [contraChargesDeduction, setContraChargesDeduction] = useState<number>(0);
  const [withholdingTaxDeduction, setWithholdingTaxDeduction] = useState<number>(0);
  const [vatAmount, setVatAmount] = useState<number>(0);

  // Discharge & Signatories
  const [dischargeSigned, setDischargeSigned] = useState(true);
  const [dischargeRef, setDischargeRef] = useState("DIS-AGA-2026-001");
  const [dischargeDate, setDischargeDate] = useState(
    new Date().toISOString().split("T")[0]
  );
  const [contractorRepresentative, setContractorRepresentative] = useState(
    "Eng. Dawit Tadesse (Senior Commercial Director)"
  );
  const [supervisingConsultant, setSupervisingConsultant] = useState(
    "Eng. Fikru Haile (Chief Resident Engineer)"
  );
  const [employerRepresentative, setEmployerRepresentative] = useState(
    "Ato Getachew Molla (ERA / AACRA Director General)"
  );
  const [auditorRepresentative, setAuditorRepresentative] = useState(
    "Eng. Mesfin Assefa (Ministry of Infrastructure Technical Auditor)"
  );
  const [engineerRemarks, setEngineerRemarks] = useState(
    "Certified in accordance with FIDIC Clause 14.13. All Works executed, defects remedied, and Contractor discharge verified."
  );

  // Selected Contract Pre-Fill
  const selectedContract = useMemo(
    () => contracts.find((c) => c.id === selectedContractId),
    [contracts, selectedContractId]
  );

  const selectedPerformanceCert = useMemo(() => {
    if (!selectedContract?.performanceCertificates?.length) return null;
    return selectedContract.performanceCertificates[0];
  }, [selectedContract]);

  const handleContractChange = (contractId: string) => {
    setSelectedContractId(contractId);
    const contract = contracts.find((c) => c.id === contractId);
    if (!contract) return;

    setContractScope(contract.title);
    const baseVal = Number(contract.contractValue || 0);
    setOriginalContractSum(baseVal);
    setExecutedWorksValuation(baseVal);

    if (contract.takingOverCertificates?.length) {
      setTakingOverCertNo(contract.takingOverCertificates[0].certificateNo);
    }

    if (contract.performanceCertificates?.length) {
      const fpc = contract.performanceCertificates[0];
      setPerformanceCertNo(fpc.certificateNo);
      const fpcSum = Number(fpc.finalContractSum || baseVal);
      setExecutedWorksValuation(fpcSum);
      const ret2 = Number(fpc.retention2nd50ReleaseSum || 0);
      setRetentionReleasedAtFPC(ret2);
      setRetentionReleasedAtTOC(ret2);
      setTotalRetentionWithheld(ret2 * 2);
    }
  };

  // Real-time Gross Calculation
  const finalGrossContractSum = useMemo(() => {
    return (
      Number(executedWorksValuation || 0) +
      Number(approvedVariationsValuation || 0) +
      Number(priceAdjustmentValuation || 0) +
      Number(approvedClaimsValuation || 0)
    );
  }, [
    executedWorksValuation,
    approvedVariationsValuation,
    priceAdjustmentValuation,
    approvedClaimsValuation,
  ]);

  // Real-time Deductions & Net Balance Due
  const totalDeductionsCredits = useMemo(() => {
    return (
      Number(previousInterimPayments || 0) +
      Number(liquidatedDamagesDeduction || 0) +
      Number(contraChargesDeduction || 0) +
      Number(withholdingTaxDeduction || 0)
    );
  }, [
    previousInterimPayments,
    liquidatedDamagesDeduction,
    contraChargesDeduction,
    withholdingTaxDeduction,
  ]);

  const finalBalanceDue = useMemo(() => {
    return finalGrossContractSum - totalDeductionsCredits;
  }, [finalGrossContractSum, totalDeductionsCredits]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedContractId) {
      setError("Please select a contract.");
      return;
    }
    setError(null);

    const formData = new FormData();
    formData.append("contractId", selectedContractId);
    if (selectedContract?.projectId) {
      formData.append("projectId", selectedContract.projectId);
    }
    if (selectedPerformanceCert?.id) {
      formData.append("performanceCertificateId", selectedPerformanceCert.id);
    }

    formData.append("contractScope", contractScope);
    formData.append("takingOverCertNo", takingOverCertNo);
    formData.append("performanceCertNo", performanceCertNo);
    formData.append("statementRef", statementRef);
    formData.append("submissionDate", submissionDate);
    formData.append("certificationDate", certificationDate);

    formData.append("originalContractSum", originalContractSum.toString());
    formData.append("executedWorksValuation", executedWorksValuation.toString());
    formData.append("approvedVariationsValuation", approvedVariationsValuation.toString());
    formData.append("priceAdjustmentValuation", priceAdjustmentValuation.toString());
    formData.append("approvedClaimsValuation", approvedClaimsValuation.toString());
    formData.append("finalGrossContractSum", finalGrossContractSum.toString());

    formData.append("totalRetentionWithheld", totalRetentionWithheld.toString());
    formData.append("retentionReleasedAtTOC", retentionReleasedAtTOC.toString());
    formData.append("retentionReleasedAtFPC", retentionReleasedAtFPC.toString());
    formData.append("netRetentionDueInFinal", netRetentionDueInFinal.toString());

    formData.append("previousInterimPayments", previousInterimPayments.toString());
    formData.append("advancePaymentRecovered", advancePaymentRecovered.toString());
    formData.append("liquidatedDamagesDeduction", liquidatedDamagesDeduction.toString());
    formData.append("contraChargesDeduction", contraChargesDeduction.toString());
    formData.append("withholdingTaxDeduction", withholdingTaxDeduction.toString());
    formData.append("vatAmount", vatAmount.toString());
    formData.append("totalDeductionsCredits", totalDeductionsCredits.toString());

    formData.append("finalBalanceDue", finalBalanceDue.toString());
    formData.append("balancePayableTo", finalBalanceDue >= 0 ? "CONTRACTOR" : "EMPLOYER");

    formData.append("dischargeSigned", dischargeSigned ? "true" : "false");
    formData.append("dischargeDate", dischargeDate);
    formData.append("dischargeRef", dischargeRef);

    formData.append("status", "ENGINEER_CERTIFIED");
    formData.append("engineerRemarks", engineerRemarks);

    formData.append("contractorRepresentative", contractorRepresentative);
    formData.append("supervisingConsultant", supervisingConsultant);
    formData.append("employerRepresentative", employerRepresentative);
    formData.append("auditorRepresentative", auditorRepresentative);

    startTransition(async () => {
      const res = await createFinalPaymentCertificate(formData);
      if (res.success) {
        onClose();
      } else {
        setError(res.error || "Failed to create Final Payment Certificate.");
      }
    });
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl w-full max-w-4xl shadow-2xl overflow-hidden my-auto animate-in fade-in zoom-in-95 duration-200">
        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-emerald-600 to-teal-500 text-white flex items-center justify-center shadow-md">
              <Scale className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                Issue Final Payment Certificate (Model FPC-02)
                <span className="text-[10px] uppercase font-mono px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800 font-bold">
                  FIDIC Cl. 14.13
                </span>
              </h2>
              <p className="text-xs text-slate-500 font-mono">
                OF/AGA/CON/072 • Draft Final Statement &amp; Contract Liquidation
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-6 max-h-[82vh] overflow-y-auto custom-scrollbar">
          {error && (
            <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Step 1: Prime Contract Selection */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
              <Building2 className="w-4 h-4 text-emerald-500" />
              <span>1. Prime Contract &amp; Precedent Certification</span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Prime Main Contract *
                </label>
                <select
                  value={selectedContractId}
                  onChange={(e) => handleContractChange(e.target.value)}
                  className="w-full text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-slate-900 dark:text-white focus:outline-emerald-500 font-medium"
                  required
                >
                  <option value="">-- Select Completed Contract --</option>
                  {contracts.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.contractNo} • {c.title} ({c.clientName})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Draft Final Statement Ref (Cl. 14.11) *
                </label>
                <input
                  type="text"
                  value={statementRef}
                  onChange={(e) => setStatementRef(e.target.value)}
                  className="w-full text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-slate-900 dark:text-white font-mono"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Taking-Over Cert No (TOC-01)
                </label>
                <input
                  type="text"
                  value={takingOverCertNo}
                  onChange={(e) => setTakingOverCertNo(e.target.value)}
                  placeholder="e.g. TOC-2026-0001"
                  className="w-full text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-slate-900 dark:text-white font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Performance Cert No (FPC-01)
                </label>
                <input
                  type="text"
                  value={performanceCertNo}
                  onChange={(e) => setPerformanceCertNo(e.target.value)}
                  placeholder="e.g. FPC-2026-0001"
                  className="w-full text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-slate-900 dark:text-white font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Draft Statement Submission Date (Cl. 14.11)
                </label>
                <input
                  type="date"
                  value={submissionDate}
                  onChange={(e) => setSubmissionDate(e.target.value)}
                  className="w-full text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-slate-900 dark:text-white"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Final Payment Certification Date (Cl. 14.13)
                </label>
                <input
                  type="date"
                  value={certificationDate}
                  onChange={(e) => setCertificationDate(e.target.value)}
                  className="w-full text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-slate-900 dark:text-white"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Certified Contract Scope of Works
              </label>
              <textarea
                value={contractScope}
                onChange={(e) => setContractScope(e.target.value)}
                rows={2}
                className="w-full text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-slate-900 dark:text-white"
                required
              />
            </div>
          </div>

          {/* Step 2: Valuation Schedule & Gross Contract Sum */}
          <div className="space-y-3 pt-4 border-t border-slate-100 dark:border-slate-800">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <DollarSign className="w-4 h-4 text-indigo-500" />
                <span>2. Cumulative Gross Valuation Breakdown (FIDIC Cl. 14.11)</span>
              </span>
              <span className="text-xs font-mono font-bold text-indigo-600 dark:text-indigo-400">
                Gross: {finalGrossContractSum.toLocaleString()} ETB
              </span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Original Contract Base Sum (ETB)
                </label>
                <input
                  type="number"
                  step="any"
                  value={originalContractSum}
                  onChange={(e) => setOriginalContractSum(parseFloat(e.target.value) || 0)}
                  className="w-full text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 font-mono font-bold"
                  required
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Cumulative Executed Works Valuation
                </label>
                <input
                  type="number"
                  step="any"
                  value={executedWorksValuation}
                  onChange={(e) => setExecutedWorksValuation(parseFloat(e.target.value) || 0)}
                  className="w-full text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 font-mono font-bold"
                  required
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Approved Variations Sum (Cl. 13.3)
                </label>
                <input
                  type="number"
                  step="any"
                  value={approvedVariationsValuation}
                  onChange={(e) => setApprovedVariationsValuation(parseFloat(e.target.value) || 0)}
                  className="w-full text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 font-mono"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Price Adjustment / Escalation Pn (Cl. 13.8)
                </label>
                <input
                  type="number"
                  step="any"
                  value={priceAdjustmentValuation}
                  onChange={(e) => setPriceAdjustmentValuation(parseFloat(e.target.value) || 0)}
                  className="w-full text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 font-mono"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Contractual Claims Awarded (Cl. 20.1)
                </label>
                <input
                  type="number"
                  step="any"
                  value={approvedClaimsValuation}
                  onChange={(e) => setApprovedClaimsValuation(parseFloat(e.target.value) || 0)}
                  className="w-full text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 font-mono"
                />
              </div>

              <div className="p-2.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800/80 flex flex-col justify-center">
                <span className="text-[10px] uppercase font-bold text-indigo-700 dark:text-indigo-300">
                  Total Final Gross Contract Value
                </span>
                <span className="text-sm font-black font-mono text-indigo-900 dark:text-indigo-100">
                  {finalGrossContractSum.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                </span>
              </div>
            </div>
          </div>

          {/* Step 3: Prior Interim Disbursements & Net Balance Due */}
          <div className="space-y-3 pt-4 border-t border-slate-100 dark:border-slate-800">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <Scale className="w-4 h-4 text-emerald-500" />
                <span>3. Credits to Employer &amp; Net Final Balance Due (Cl. 14.13)</span>
              </span>
              <span className={`text-xs font-mono font-black ${finalBalanceDue >= 0 ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400"}`}>
                Net Due: {finalBalanceDue.toLocaleString()} ETB ({finalBalanceDue >= 0 ? "To Contractor" : "Refund to Employer"})
              </span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Previous Interim Payments Certified (IPCs 1..N) *
                </label>
                <input
                  type="number"
                  step="any"
                  value={previousInterimPayments}
                  onChange={(e) => setPreviousInterimPayments(parseFloat(e.target.value) || 0)}
                  className="w-full text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 font-mono font-bold"
                  required
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  100% Advance Payment Recovered (ETB)
                </label>
                <input
                  type="number"
                  step="any"
                  value={advancePaymentRecovered}
                  onChange={(e) => setAdvancePaymentRecovered(parseFloat(e.target.value) || 0)}
                  className="w-full text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 font-mono"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Liquidated Damages Deducted (if any)
                </label>
                <input
                  type="number"
                  step="any"
                  value={liquidatedDamagesDeduction}
                  onChange={(e) => setLiquidatedDamagesDeduction(parseFloat(e.target.value) || 0)}
                  className="w-full text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 font-mono"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Withholding Tax (2% / 3%)
                </label>
                <input
                  type="number"
                  step="any"
                  value={withholdingTaxDeduction}
                  onChange={(e) => setWithholdingTaxDeduction(parseFloat(e.target.value) || 0)}
                  className="w-full text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 font-mono"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  15% VAT on Final Certified Works
                </label>
                <input
                  type="number"
                  step="any"
                  value={vatAmount}
                  onChange={(e) => setVatAmount(parseFloat(e.target.value) || 0)}
                  className="w-full text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 font-mono"
                />
              </div>

              <div className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/80 flex flex-col justify-center">
                <span className="text-[10px] uppercase font-bold text-emerald-700 dark:text-emerald-300">
                  Net Final Amount Finally Due &amp; Payable
                </span>
                <span className="text-sm font-black font-mono text-emerald-900 dark:text-emerald-100">
                  {finalBalanceDue.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                </span>
              </div>
            </div>
          </div>

          {/* Step 4: Statutory Written Discharge (FIDIC Cl. 14.12) */}
          <div className="space-y-3 pt-4 border-t border-slate-100 dark:border-slate-800">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-amber-500" />
              <span>4. Contractor Written Discharge (FIDIC Cl. 14.12 / የመጨረሻ ይቅርታ ማረጋገጫ)</span>
            </h3>

            <div className="p-4 rounded-2xl bg-amber-50/60 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 space-y-3">
              <label className="flex items-start gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={dischargeSigned}
                  onChange={(e) => setDischargeSigned(e.target.checked)}
                  className="mt-0.5 w-4 h-4 rounded text-amber-600 focus:ring-amber-500"
                />
                <div className="text-xs text-amber-900 dark:text-amber-200 leading-relaxed font-medium">
                  <strong>Statutory Discharge Clause Confirmed:</strong> Contractor formally certifies and confirms that the Final Statement constitutes full, final, and absolute settlement of all moneys, claims, compensations, and entitlements due under or in connection with the Contract (effective upon receipt of final certified payment).
                </div>
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Discharge Instrument Ref
                  </label>
                  <input
                    type="text"
                    value={dischargeRef}
                    onChange={(e) => setDischargeRef(e.target.value)}
                    className="w-full text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 font-mono"
                    required
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Discharge Execution Date
                  </label>
                  <input
                    type="date"
                    value={dischargeDate}
                    onChange={(e) => setDischargeDate(e.target.value)}
                    className="w-full text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2"
                    required
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Step 5: Quadripartite Committee Sign-Off Matrix */}
          <div className="space-y-3 pt-4 border-t border-slate-100 dark:border-slate-800">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
              <UserCheck className="w-4 h-4 text-emerald-500" />
              <span>5. Quadripartite Liquidation &amp; Settlement Committee</span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Contractor Senior Commercial Manager
                </label>
                <input
                  type="text"
                  value={contractorRepresentative}
                  onChange={(e) => setContractorRepresentative(e.target.value)}
                  className="w-full text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 font-medium"
                  required
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Supervising Consultant Chief Resident Engineer
                </label>
                <input
                  type="text"
                  value={supervisingConsultant}
                  onChange={(e) => setSupervisingConsultant(e.target.value)}
                  className="w-full text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 font-medium"
                  required
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Employer Director General (ERA / AACRA)
                </label>
                <input
                  type="text"
                  value={employerRepresentative}
                  onChange={(e) => setEmployerRepresentative(e.target.value)}
                  className="w-full text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 font-medium"
                  required
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Ministry / Regional Technical Auditor
                </label>
                <input
                  type="text"
                  value={auditorRepresentative}
                  onChange={(e) => setAuditorRepresentative(e.target.value)}
                  className="w-full text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 font-medium"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Engineer Certification Statement &amp; Remarks (Cl. 14.13)
              </label>
              <textarea
                value={engineerRemarks}
                onChange={(e) => setEngineerRemarks(e.target.value)}
                rows={2}
                className="w-full text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2"
              />
            </div>
          </div>

          {/* Modal Actions */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              disabled={isPending}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isPending}
              className="px-6 py-2.5 rounded-xl text-xs font-bold bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white shadow-lg shadow-emerald-600/30 flex items-center gap-2 transition-all disabled:opacity-50"
            >
              {isPending ? (
                <>
                  <Clock className="w-4 h-4 animate-spin" />
                  <span>Computing Settlement...</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Issue Final Payment Certificate</span>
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
// 2. OFFICIAL FINAL PAYMENT CERTIFICATE PRINT MODAL (MODEL FPC-02)
// -------------------------------------------------------------
export function OfficialFinalPaymentPrintModal({
  isOpen,
  onClose,
  certificate,
}: {
  isOpen: boolean;
  onClose: () => void;
  certificate: FinalPaymentCertificateData | null;
}) {
  const settings = useCompanySettings();
  if (!isOpen || !certificate) return null;

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-2 sm:p-4 overflow-y-auto">
      <div className="bg-white text-slate-900 rounded-3xl w-full max-w-4xl shadow-2xl overflow-hidden my-auto print:m-0 print:p-0 print:shadow-none print:w-full print:max-w-none">
        {/* Top Floating Controls (Hidden in Print) */}
        <div className="flex items-center justify-between px-6 py-3.5 bg-slate-900 text-white print:hidden">
          <div className="flex items-center gap-2">
            <Award className="w-4 h-4 text-emerald-400" />
            <span className="text-xs font-bold tracking-wide">
              Official Form Model FPC-02 • FIDIC Cl. 14.13 Final Payment Certificate
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="px-4 py-1.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 text-white text-xs font-bold hover:brightness-110 flex items-center gap-1.5 shadow-sm transition-all"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print / Save PDF</span>
            </button>
            <button
              onClick={onClose}
              className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Printable Official Sheet */}
        <div className="p-8 sm:p-12 space-y-6 text-slate-900 font-sans print:p-6 print:text-black">
          {/* Header Block */}
          <div className="flex items-start justify-between border-b-2 border-slate-900 pb-4">
            <div className="flex items-center gap-4">
              <CompanyLogo size={64} className="shrink-0" />
              <div>
                <h1 className="text-lg font-black tracking-tight text-slate-950 uppercase">
                  {settings.companyNameEn}
                </h1>
                <div className="text-[11px] font-bold text-slate-700">
                  {settings.companyNameAm}
                </div>
                <div className="text-[9px] text-slate-500 uppercase tracking-widest font-mono">
                  Contracts Commercial &amp; Engineering Administration Directorate
                </div>
              </div>
            </div>

            <div className="text-right space-y-0.5 text-xs font-mono">
              <div className="font-black text-slate-950 text-sm">FORM MODEL FPC-02</div>
              <div className="text-slate-600 font-bold">DOC REF: OF/AGA/CON/072</div>
              <div className="text-[10px] text-slate-500">FIDIC CLAUSE 14.11 &amp; 14.13</div>
              <div className="text-[10px] text-emerald-700 font-bold">FINAL PAYMENT CERTIFICATE</div>
            </div>
          </div>

          {/* Bilingual Title Banner */}
          <div className="text-center py-2.5 bg-slate-100 rounded-xl border border-slate-300">
            <h2 className="text-sm font-black tracking-wider uppercase text-slate-950">
              FINAL PAYMENT CERTIFICATE &amp; STATEMENT OF LIQUIDATION
            </h2>
            <div className="text-xs font-bold text-slate-800 font-serif">
              የኮንትራት የመጨረሻ ክፍያ እና የሂሳብ ማጠቃለያ ማረጋገጫ ሰነድ
            </div>
          </div>

          {/* Primary Meta Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs border border-slate-300 rounded-xl p-3 bg-slate-50/50">
            <div>
              <span className="text-[10px] uppercase font-bold text-slate-500 block">Certificate No</span>
              <span className="font-mono font-black text-slate-900 text-xs">{certificate.certificateNo}</span>
            </div>
            <div>
              <span className="text-[10px] uppercase font-bold text-slate-500 block">Certification Date</span>
              <span className="font-semibold text-slate-900">
                {formatDeterministicDate(certificate.certificationDate)}
              </span>
              {certificate.dateEth && (
                <span className="block text-[10px] text-slate-600 font-serif">({certificate.dateEth})</span>
              )}
            </div>
            <div>
              <span className="text-[10px] uppercase font-bold text-slate-500 block">Draft Statement Ref</span>
              <span className="font-mono font-bold text-slate-900">{certificate.statementRef || "DFS-2026-0001"}</span>
            </div>
            <div>
              <span className="text-[10px] uppercase font-bold text-slate-500 block">Preceding FPC-01</span>
              <span className="font-mono font-bold text-emerald-700">
                {certificate.performanceCertNo || "FPC-2026-0001"}
              </span>
            </div>
          </div>

          {/* Contract & Project Metadata */}
          <div className="border border-slate-300 rounded-xl p-4 space-y-2 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div>
                <span className="text-slate-500 font-semibold">Contract Number:</span>{" "}
                <span className="font-mono font-bold text-slate-900">
                  {certificate.contract?.contractNo || "MAIN-CON-01"}
                </span>
              </div>
              <div>
                <span className="text-slate-500 font-semibold">Employer / Client:</span>{" "}
                <span className="font-bold text-slate-900">
                  {certificate.contract?.clientName || "Ethiopian Roads Administration (ERA)"}
                </span>
              </div>
              <div>
                <span className="text-slate-500 font-semibold">Project Code &amp; Name:</span>{" "}
                <span className="font-bold text-slate-900">
                  {certificate.project?.code || "PRJ-01"} • {certificate.project?.name || "Main Project"}
                </span>
              </div>
              <div>
                <span className="text-slate-500 font-semibold">Contractor:</span>{" "}
                <span className="font-bold text-slate-900">Main Contractor</span>
              </div>
            </div>
            <div className="pt-2 border-t border-slate-200">
              <span className="text-slate-500 font-semibold">Certified Scope:</span>{" "}
              <span className="text-slate-800 font-medium">{certificate.contractScope}</span>
            </div>
          </div>

          {/* 3-Column Financial Liquidation Reconciliation Schedule */}
          <div className="border-2 border-slate-900 rounded-xl overflow-hidden">
            <div className="bg-slate-900 text-white px-4 py-2 text-xs font-bold uppercase tracking-wider flex items-center justify-between">
              <span>Financial Liquidation Schedule (FIDIC Cl. 14.11 &amp; 14.13)</span>
              <span className="text-[10px] font-mono font-normal">Currency: Ethiopian Birr (ETB)</span>
            </div>

            <table className="w-full text-xs divide-y divide-slate-200">
              <thead className="bg-slate-100 text-[10px] uppercase font-bold text-slate-700">
                <tr>
                  <th className="py-2 px-3 text-left w-10">Item</th>
                  <th className="py-2 px-3 text-left">Description of Valuation &amp; Statutory Reconciliation</th>
                  <th className="py-2 px-3 text-right w-44">Certified Amount (ETB)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-xs">
                {/* Section A: Gross Certified Valuation */}
                <tr className="bg-slate-50/80 font-bold">
                  <td className="py-1.5 px-3">A</td>
                  <td className="py-1.5 px-3" colSpan={2}>
                    GROSS CONTRACT VALUATION OF EXECUTED WORKS
                  </td>
                </tr>
                <tr>
                  <td className="py-1 px-3 text-slate-500">A.1</td>
                  <td className="py-1 px-3">Original Base Contract Sum</td>
                  <td className="py-1 px-3 text-right font-mono">
                    {Number(certificate.originalContractSum).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </td>
                </tr>
                <tr>
                  <td className="py-1 px-3 text-slate-500">A.2</td>
                  <td className="py-1 px-3">Cumulative Value of Executed Permanent Works (Final Measurements)</td>
                  <td className="py-1 px-3 text-right font-mono">
                    {Number(certificate.executedWorksValuation).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </td>
                </tr>
                <tr>
                  <td className="py-1 px-3 text-slate-500">A.3</td>
                  <td className="py-1 px-3">Net Approved Variation Orders (Cl. 13.3)</td>
                  <td className="py-1 px-3 text-right font-mono text-emerald-700">
                    +{Number(certificate.approvedVariationsValuation || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </td>
                </tr>
                <tr>
                  <td className="py-1 px-3 text-slate-500">A.4</td>
                  <td className="py-1 px-3">Cumulative Price Adjustment Multiplier Pn (Cl. 13.8 Escalation)</td>
                  <td className="py-1 px-3 text-right font-mono text-emerald-700">
                    +{Number(certificate.priceAdjustmentValuation || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </td>
                </tr>
                <tr>
                  <td className="py-1 px-3 text-slate-500">A.5</td>
                  <td className="py-1 px-3">Approved Contractual Claims &amp; EOT Compensation (Cl. 20.1)</td>
                  <td className="py-1 px-3 text-right font-mono text-emerald-700">
                    +{Number(certificate.approvedClaimsValuation || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </td>
                </tr>
                <tr className="bg-slate-100 font-bold">
                  <td className="py-2 px-3">A.6</td>
                  <td className="py-2 px-3">TOTAL FINAL GROSS CONTRACT SUM (A.2 + A.3 + A.4 + A.5)</td>
                  <td className="py-2 px-3 text-right font-mono text-slate-950 font-black">
                    {Number(certificate.finalGrossContractSum).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </td>
                </tr>

                {/* Section B: Retention Restitution */}
                <tr className="bg-slate-50/80 font-bold">
                  <td className="py-1.5 px-3">B</td>
                  <td className="py-1.5 px-3" colSpan={2}>
                    RETENTION MONEY RESTITUTION RECONCILIATION (FIDIC CL. 14.9)
                  </td>
                </tr>
                <tr>
                  <td className="py-1 px-3 text-slate-500">B.1</td>
                  <td className="py-1 px-3">1st 50% Retention Moiety Released at Substantial Completion (TOC-01)</td>
                  <td className="py-1 px-3 text-right font-mono text-slate-700">
                    {Number(certificate.retentionReleasedAtTOC || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </td>
                </tr>
                <tr>
                  <td className="py-1 px-3 text-slate-500">B.2</td>
                  <td className="py-1 px-3">2nd 50% Retention Moiety Released at Performance Certificate (FPC-01)</td>
                  <td className="py-1 px-3 text-right font-mono text-slate-700">
                    {Number(certificate.retentionReleasedAtFPC || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </td>
                </tr>
                <tr>
                  <td className="py-1 px-3 text-slate-500">B.3</td>
                  <td className="py-1 px-3 font-semibold text-emerald-800">Cumulative Retention Released to Date (100% Cleared)</td>
                  <td className="py-1 px-3 text-right font-mono font-bold text-emerald-800">
                    {(Number(certificate.retentionReleasedAtTOC || 0) + Number(certificate.retentionReleasedAtFPC || 0)).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </td>
                </tr>

                {/* Section C: Credits & Deductions */}
                <tr className="bg-slate-50/80 font-bold">
                  <td className="py-1.5 px-3">C</td>
                  <td className="py-1.5 px-3" colSpan={2}>
                    CREDITS TO EMPLOYER &amp; PREVIOUS INTERIM CERTIFICATES (FIDIC CL. 14.13(b))
                  </td>
                </tr>
                <tr>
                  <td className="py-1 px-3 text-slate-500">C.1</td>
                  <td className="py-1 px-3">Cumulative Interim Payment Certificates Disbursed (IPCs 1..N)</td>
                  <td className="py-1 px-3 text-right font-mono text-slate-900 font-semibold">
                    {Number(certificate.previousInterimPayments).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </td>
                </tr>
                <tr>
                  <td className="py-1 px-3 text-slate-500">C.2</td>
                  <td className="py-1 px-3">100% Advance Payment Reconciled &amp; Fully Recovered (Cl. 14.2)</td>
                  <td className="py-1 px-3 text-right font-mono text-slate-600">
                    {Number(certificate.advancePaymentRecovered || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </td>
                </tr>
                <tr>
                  <td className="py-1 px-3 text-slate-500">C.3</td>
                  <td className="py-1 px-3">Liquidated Damages / Delay Penalties Deducted</td>
                  <td className="py-1 px-3 text-right font-mono text-rose-700">
                    {Number(certificate.liquidatedDamagesDeduction || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </td>
                </tr>
                <tr>
                  <td className="py-1 px-3 text-slate-500">C.4</td>
                  <td className="py-1 px-3">Contra-charges &amp; Plant Debit Notes Deducted</td>
                  <td className="py-1 px-3 text-right font-mono text-rose-700">
                    {Number(certificate.contraChargesDeduction || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </td>
                </tr>
                <tr className="bg-slate-100 font-bold">
                  <td className="py-2 px-3">C.5</td>
                  <td className="py-2 px-3">TOTAL CREDITS &amp; PREVIOUS DISBURSEMENTS (C.1 + C.3 + C.4)</td>
                  <td className="py-2 px-3 text-right font-mono text-slate-950 font-black">
                    {Number(certificate.totalDeductionsCredits).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </td>
                </tr>

                {/* Section D: Net Final Balance Due */}
                <tr className="bg-emerald-50 font-black text-sm border-t-2 border-slate-950">
                  <td className="py-3 px-3 text-emerald-950">D</td>
                  <td className="py-3 px-3 text-emerald-950">
                    <div>NET BALANCE FINALLY DUE &amp; PAYABLE (A.6 - C.5)</div>
                    <div className="text-[10px] font-normal font-sans text-emerald-800">
                      Amount certified under FIDIC Clause 14.13 payable to {certificate.balancePayableTo}
                    </div>
                  </td>
                  <td className="py-3 px-3 text-right font-mono text-emerald-950 text-base">
                    {Number(certificate.finalBalanceDue).toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Statutory Written Discharge (FIDIC Cl. 14.12) */}
          <div className="p-4 rounded-xl bg-amber-50 border border-amber-300 space-y-1.5 text-xs text-amber-950">
            <div className="flex items-center gap-1.5 font-bold uppercase text-[10px] text-amber-800">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Contractor's Formal Written Discharge (FIDIC Clause 14.12 / የመጨረሻ ይቅርታ ማረጋገጫ)</span>
            </div>
            <p className="text-[11px] leading-relaxed italic">
              "The Contractor formally certifies that the gross amount of{" "}
              <strong>{Number(certificate.finalGrossContractSum).toLocaleString()} ETB</strong> and net balance of{" "}
              <strong>{Number(certificate.finalBalanceDue).toLocaleString()} ETB</strong> specified in this Final Statement represents full, final, and absolute settlement of all moneys and claims due under or in connection with the Contract. This discharge takes full legal effect upon receipt of the final balance due under this Certificate and the return of the Performance Security."
            </p>
            <div className="flex items-center justify-between text-[10px] pt-1 text-amber-900 font-mono">
              <span>Discharge Instrument Ref: <strong>{certificate.dischargeRef || "DIS-AGA-2026-001"}</strong></span>
              <span>Executed Date: <strong>{formatDeterministicDate(certificate.dischargeDate || certificate.certificationDate)}</strong></span>
            </div>
          </div>

          {/* Quadripartite Committee Sign-Off Matrix */}
          <div className="pt-2">
            <div className="text-[10px] uppercase font-bold text-slate-500 mb-2 tracking-wider">
              Quadripartite Settlement Committee Sign-Off Matrix (የመጨረሻ ሂሳብ ማጠቃለያ ኮሚቴ)
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-[11px] text-center">
              <div className="border border-slate-300 rounded-xl p-3 bg-slate-50/50 space-y-4 flex flex-col justify-between">
                <div>
                  <div className="font-bold text-slate-900">{certificate.contractorRepresentative}</div>
                  <div className="text-[9px] text-slate-500">Contractor Senior Commercial Manager</div>
                </div>
                <div className="pt-2 border-t border-slate-300 text-[9px] text-slate-400 font-mono">
                  Sign &amp; Company Seal
                </div>
              </div>

              <div className="border border-slate-300 rounded-xl p-3 bg-slate-50/50 space-y-4 flex flex-col justify-between">
                <div>
                  <div className="font-bold text-slate-900">{certificate.supervisingConsultant}</div>
                  <div className="text-[9px] text-slate-500">Chief Resident Engineer (Consultant)</div>
                </div>
                <div className="pt-2 border-t border-slate-300 text-[9px] text-slate-400 font-mono">
                  Sign &amp; Official Seal
                </div>
              </div>

              <div className="border border-slate-300 rounded-xl p-3 bg-slate-50/50 space-y-4 flex flex-col justify-between">
                <div>
                  <div className="font-bold text-slate-900">{certificate.employerRepresentative}</div>
                  <div className="text-[9px] text-slate-500">Employer Director General (ERA/AACRA)</div>
                </div>
                <div className="pt-2 border-t border-slate-300 text-[9px] text-slate-400 font-mono">
                  Sign &amp; Client Seal
                </div>
              </div>

              <div className="border border-slate-300 rounded-xl p-3 bg-slate-50/50 space-y-4 flex flex-col justify-between">
                <div>
                  <div className="font-bold text-slate-900">{certificate.auditorRepresentative || "Ministry Auditor"}</div>
                  <div className="text-[9px] text-slate-500">Technical Infrastructure Auditor</div>
                </div>
                <div className="pt-2 border-t border-slate-300 text-[9px] text-slate-400 font-mono">
                  Sign &amp; Audit Seal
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
              documentType="MODEL_FPC_02"
              issueDate={certificate.certificationDate}
              securityHash={certificate.securityHash}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

// -------------------------------------------------------------
// 3. UPDATE FINAL PAYMENT STATUS MODAL
// -------------------------------------------------------------
export function UpdateFinalPaymentStatusModal({
  isOpen,
  onClose,
  certificate,
}: {
  isOpen: boolean;
  onClose: () => void;
  certificate: FinalPaymentCertificateData | null;
}) {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState(certificate?.status || "ENGINEER_CERTIFIED");
  const [remarks, setRemarks] = useState("");

  if (!isOpen || !certificate) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    startTransition(async () => {
      const res = await updateFinalPaymentCertificateStatus(certificate.id, status, remarks);
      if (res.success) {
        onClose();
      } else {
        setError(res.error || "Failed to update status.");
      }
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl w-full max-w-md shadow-2xl p-6 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
            <span>Update Certificate Status</span>
          </h3>
          <button onClick={onClose} className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200">
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Certificate: <strong>{certificate.certificateNo}</strong>
            </label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-slate-900 dark:text-white"
            >
              <option value="DRAFT_STATEMENT_SUBMITTED">Draft Statement Submitted (Cl. 14.11)</option>
              <option value="UNDER_ENGINEER_REVIEW">Under Engineer Verification</option>
              <option value="DISCHARGE_EXECUTED">Discharge Executed (Cl. 14.12)</option>
              <option value="ENGINEER_CERTIFIED">Engineer Certified (Cl. 14.13)</option>
              <option value="EMPLOYER_APPROVED">Employer Approved for Final Payment</option>
              <option value="SETTLED_IN_GL">Settled in General Ledger (Contract Closed)</option>
            </select>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Remarks &amp; Audit Notes
            </label>
            <textarea
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              rows={3}
              placeholder="Record audit reasoning for this status transition..."
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={isPending}
              className="px-4 py-2 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isPending}
              className="px-5 py-2 rounded-xl bg-emerald-600 text-white font-bold hover:bg-emerald-500 shadow-md shadow-emerald-600/20 disabled:opacity-50"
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
// 4. DELETE FINAL PAYMENT CERTIFICATE MODAL
// -------------------------------------------------------------
export function DeleteFinalPaymentModal({
  isOpen,
  onClose,
  certificate,
}: {
  isOpen: boolean;
  onClose: () => void;
  certificate: FinalPaymentCertificateData | null;
}) {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  if (!isOpen || !certificate) return null;

  const handleDelete = () => {
    setError(null);
    startTransition(async () => {
      const res = await deleteFinalPaymentCertificate(certificate.id);
      if (res.success) {
        onClose();
      } else {
        setError(res.error || "Failed to delete certificate.");
      }
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl w-full max-w-md shadow-2xl p-6 space-y-4">
        <div className="flex items-center gap-3 text-rose-600">
          <div className="w-10 h-10 rounded-xl bg-rose-50 dark:bg-rose-950/60 flex items-center justify-center border border-rose-200 dark:border-rose-800">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">Delete Final Payment Certificate</h3>
            <p className="text-[11px] text-slate-500 font-mono">{certificate.certificateNo}</p>
          </div>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs">
            {error}
          </div>
        )}

        <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
          Are you sure you want to delete certificate <strong>{certificate.certificateNo}</strong> with net liquidation valuation of{" "}
          <strong>{Number(certificate.finalBalanceDue).toLocaleString()} ETB</strong>?
        </p>

        <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
          <button
            type="button"
            onClick={onClose}
            disabled={isPending}
            className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleDelete}
            disabled={isPending}
            className="px-5 py-2 rounded-xl text-xs font-bold bg-rose-600 text-white hover:bg-rose-500 shadow-md shadow-rose-600/20 disabled:opacity-50"
          >
            {isPending ? "Deleting..." : "Confirm Delete"}
          </button>
        </div>
      </div>
    </div>
  );
}

// -------------------------------------------------------------
// 5. VIEW FINAL PAYMENT CERTIFICATE DOSSIER MODAL (MODEL FPC-02)
// -------------------------------------------------------------
export function ViewFinalPaymentModal({
  certificate,
  isOpen,
  onClose,
  onPrint,
}: {
  certificate: FinalPaymentCertificateData | null;
  isOpen: boolean;
  onClose: () => void;
  onPrint?: () => void;
}) {
  if (!isOpen || !certificate) return null;

  const grossSum = Number(certificate.finalGrossContractSum || 0);
  const prevIpc = Number(certificate.previousInterimPayments || 0);
  const totalDeductions = Number(certificate.totalDeductionsCredits || 0);
  const balanceDue = Number(certificate.finalBalanceDue || 0);

  const execWorks = Number(certificate.executedWorksValuation || 0);
  const variations = Number(certificate.approvedVariationsValuation || 0);
  const priceAdj = Number(certificate.priceAdjustmentValuation || 0);
  const claims = Number(certificate.approvedClaimsValuation || 0);

  const retTotal = Number(certificate.totalRetentionWithheld || 0);
  const retToc = Number(certificate.retentionReleasedAtTOC || 0);
  const retFpc = Number(certificate.retentionReleasedAtFPC || 0);
  const advRec = Number(certificate.advancePaymentRecovered || 0);
  const ld = Number(certificate.liquidatedDamagesDeduction || 0);
  const contra = Number(certificate.contraChargesDeduction || 0);
  const vat = Number(certificate.vatAmount || 0);
  const wht = Number(certificate.withholdingTaxDeduction || 0);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/80 backdrop-blur-xs overflow-y-auto">
      <div className="relative w-full max-w-4xl bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden my-8">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-400">
              <Award className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                  Final Payment Certificate Dossier
                </h2>
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-blue-100 text-blue-800 dark:bg-blue-900/50 dark:text-blue-300">
                  {certificate.formCode || "MODEL FPC-02"}
                </span>
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-300">
                  {certificate.status}
                </span>
              </div>
              <p className="text-xs text-slate-500 font-mono mt-0.5">
                Ref: {certificate.certificateNo} • Doc Code: {certificate.docRef || "OF/AGA/CON/072"} • FIDIC Cl. 14.13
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
          {/* 4 Financial KPI Cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700">
              <span className="text-[11px] font-medium text-slate-500">Final Gross Contract Sum</span>
              <div className="text-base font-bold font-mono text-slate-900 dark:text-white mt-0.5">
                ETB {grossSum.toLocaleString(undefined, { minimumFractionDigits: 2 })}
              </div>
            </div>
            <div className="p-3.5 rounded-xl bg-amber-50/50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800">
              <span className="text-[11px] font-medium text-amber-700 dark:text-amber-400">Previous Interim IPCs</span>
              <div className="text-base font-bold font-mono text-amber-700 dark:text-amber-400 mt-0.5">
                ETB {prevIpc.toLocaleString(undefined, { minimumFractionDigits: 2 })}
              </div>
            </div>
            <div className="p-3.5 rounded-xl bg-purple-50/50 dark:bg-purple-950/20 border border-purple-200 dark:border-purple-800">
              <span className="text-[11px] font-medium text-purple-700 dark:text-purple-400">Total Deductions</span>
              <div className="text-base font-bold font-mono text-purple-700 dark:text-purple-400 mt-0.5">
                ETB {totalDeductions.toLocaleString(undefined, { minimumFractionDigits: 2 })}
              </div>
            </div>
            <div className="p-3.5 rounded-xl bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-800">
              <span className="text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
                Final Net Balance Due ({certificate.balancePayableTo === "EMPLOYER_TO_CONTRACTOR" ? "PAYABLE" : "RECOVERABLE"})
              </span>
              <div className="text-base font-bold font-mono text-emerald-700 dark:text-emerald-400 mt-0.5">
                ETB {balanceDue.toLocaleString(undefined, { minimumFractionDigits: 2 })}
              </div>
            </div>
          </div>

          {/* Contract & Scope Details */}
          <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/40 space-y-3">
            <h3 className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
              Contract & Statement Identification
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
                  {certificate.contract?.clientName || "Ministry / Regional Infrastructure Bureau"}
                </span>
              </div>
              <div>
                <span className="text-slate-500 block">Draft Final Statement Ref (Cl. 14.11):</span>
                <span className="font-semibold font-mono text-slate-900 dark:text-white">
                  {certificate.statementRef || "STATEMENT-FINAL-SETTLEMENT"}
                </span>
              </div>
              <div>
                <span className="text-slate-500 block">Preceding Certificates:</span>
                <span className="font-semibold font-mono text-slate-900 dark:text-white">
                  TOC: {certificate.takingOverCertNo || "—"} • FPC/DLC: {certificate.performanceCertNo || "—"}
                </span>
              </div>
              <div className="md:col-span-2">
                <span className="text-slate-500 block">Scope of Works:</span>
                <p className="mt-1 text-slate-700 dark:text-slate-300 bg-slate-50 dark:bg-slate-800 p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 leading-relaxed">
                  {certificate.contractScope}
                </p>
              </div>
            </div>
          </div>

          {/* Additive Valuation & Deductions Reconciliation */}
          <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/40 space-y-3">
            <h3 className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
              Final Account Reconciliation Recapitulation (FIDIC Cl. 14.11 & 14.13)
            </h3>
            <div className="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-700">
              <table className="w-full text-xs">
                <tbody className="divide-y divide-slate-200 dark:divide-slate-700 font-mono">
                  <tr className="bg-slate-50/50 dark:bg-slate-800/30">
                    <td className="py-2 px-3 text-slate-600 dark:text-slate-400 font-sans">1. Executed Works Final Measurement</td>
                    <td className="py-2 px-3 text-right font-semibold text-slate-900 dark:text-white">
                      ETB {execWorks.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-2 px-3 text-slate-600 dark:text-slate-400 font-sans">2. Approved Variations (Cl. 13.3)</td>
                    <td className="py-2 px-3 text-right font-semibold text-blue-600 dark:text-blue-400">
                      +ETB {variations.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-2 px-3 text-slate-600 dark:text-slate-400 font-sans">3. Price Adjustment / Escalation (Cl. 13.8)</td>
                    <td className="py-2 px-3 text-right font-semibold text-blue-600 dark:text-blue-400">
                      +ETB {priceAdj.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-2 px-3 text-slate-600 dark:text-slate-400 font-sans">4. Approved Claims Determination (Cl. 20.1)</td>
                    <td className="py-2 px-3 text-right font-semibold text-blue-600 dark:text-blue-400">
                      +ETB {claims.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </td>
                  </tr>
                  <tr className="bg-slate-100/70 dark:bg-slate-800/60 font-bold">
                    <td className="py-2 px-3 text-slate-800 dark:text-slate-200 font-sans">FINAL GROSS CONTRACT SUM (1 + 2 + 3 + 4)</td>
                    <td className="py-2 px-3 text-right text-slate-900 dark:text-white">
                      ETB {grossSum.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-2 px-3 text-slate-600 dark:text-slate-400 font-sans">5. Less: Cumulative Previous Interim Certificates (IPCs)</td>
                    <td className="py-2 px-3 text-right font-semibold text-red-600 dark:text-red-400">
                      -ETB {prevIpc.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-2 px-3 text-slate-600 dark:text-slate-400 font-sans">6. Add: Net Retention Due in Final (Total Withheld ETB {retTotal.toLocaleString()} - Released TOC ETB {retToc.toLocaleString()} - Released FPC ETB {retFpc.toLocaleString()})</td>
                    <td className="py-2 px-3 text-right font-semibold text-purple-600 dark:text-purple-400">
                      +ETB {Number(certificate.netRetentionDueInFinal || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-2 px-3 text-slate-600 dark:text-slate-400 font-sans">7. Less: Advance Mobilization Recovery</td>
                    <td className="py-2 px-3 text-right font-semibold text-red-600 dark:text-red-400">
                      -ETB {advRec.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-2 px-3 text-slate-600 dark:text-slate-400 font-sans">8. Less: Liquidated Damages / Penalties</td>
                    <td className="py-2 px-3 text-right font-semibold text-slate-600 dark:text-slate-400">
                      -ETB {ld.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-2 px-3 text-slate-600 dark:text-slate-400 font-sans">9. Less: Subcontractor / Material Contra-charges</td>
                    <td className="py-2 px-3 text-right font-semibold text-slate-600 dark:text-slate-400">
                      -ETB {contra.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-2 px-3 text-slate-600 dark:text-slate-400 font-sans">10. Statutory Taxes: VAT (+ETB {vat.toLocaleString()}) / WHT (-ETB {wht.toLocaleString()})</td>
                    <td className="py-2 px-3 text-right font-semibold text-slate-700 dark:text-slate-300">
                      ETB {(vat - wht).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </td>
                  </tr>
                  <tr className="bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-300 font-extrabold text-sm">
                    <td className="py-3 px-3 font-sans">FINAL BALANCE DUE ({certificate.balancePayableTo})</td>
                    <td className="py-3 px-3 text-right">
                      ETB {balanceDue.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* Deed of Discharge */}
          <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/40 space-y-3">
            <h3 className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
              FIDIC Clause 14.12 Written Discharge Status
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
              <div>
                <span className="text-slate-500 block">Discharge Deed Executed:</span>
                <span className={`inline-flex items-center gap-1 font-semibold ${certificate.dischargeSigned ? "text-emerald-700" : "text-amber-700"}`}>
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  {certificate.dischargeSigned ? "Executed & Sealed" : "Pending Signature"}
                </span>
              </div>
              <div>
                <span className="text-slate-500 block">Execution Date:</span>
                <span className="font-semibold font-mono text-slate-900 dark:text-white">
                  {formatDeterministicDate(certificate.dischargeDate)}
                </span>
              </div>
              <div>
                <span className="text-slate-500 block">Discharge Reference:</span>
                <span className="font-semibold font-mono text-slate-900 dark:text-white">
                  {certificate.dischargeRef || "DOD/AGA/FINAL-RELEASE"}
                </span>
              </div>
            </div>
          </div>

          {/* Joint Committee Representatives */}
          <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/40 space-y-3">
            <h3 className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
              Joint Commercial Endorsements
            </h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
              <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                <span className="text-[10px] text-slate-400 uppercase block font-semibold">Contractor PM</span>
                <span className="font-medium text-slate-800 dark:text-slate-200 mt-1 block">
                  {certificate.contractorRepresentative || "Eng. Dawit Tadesse"}
                </span>
              </div>
              <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                <span className="text-[10px] text-slate-400 uppercase block font-semibold">Supervising Consultant</span>
                <span className="font-medium text-slate-800 dark:text-slate-200 mt-1 block">
                  {certificate.supervisingConsultant || "Eng. Fikru Haile"}
                </span>
              </div>
              <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                <span className="text-[10px] text-slate-400 uppercase block font-semibold">Employer Representative</span>
                <span className="font-medium text-slate-800 dark:text-slate-200 mt-1 block">
                  {certificate.employerRepresentative || "Ato Getachew Molla"}
                </span>
              </div>
              <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                <span className="text-[10px] text-slate-400 uppercase block font-semibold">Auditor Representative</span>
                <span className="font-medium text-slate-800 dark:text-slate-200 mt-1 block">
                  {certificate.auditorRepresentative || "Audit General"}
                </span>
              </div>
            </div>
          </div>

          {/* Cryptographic Document Security Seal */}
          {certificate.securityHash && (
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
              <DocumentSecuritySeal
                documentRef={certificate.certificateNo}
                documentType={certificate.formCode || "MODEL_FPC_02"}
                issueDate={certificate.certificationDate}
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
                Print FPC-02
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

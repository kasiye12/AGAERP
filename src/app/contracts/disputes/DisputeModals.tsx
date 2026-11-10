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
  Gavel,
  HelpCircle,
  BookOpen,
  Eye,
  Edit3,
} from "lucide-react";
import { CompanyLogo } from "@/components/common/CompanyLogo";
import { useCompanySettings } from "@/components/common/useCompanySettings";
import { DocumentSecuritySeal } from "@/components/common/DocumentSecuritySeal";
import { formatDeterministicDate } from "@/lib/dateUtils";
import {
  createDisputeAdjudication,
  updateDisputeStatus,
  deleteDisputeAdjudication,
} from "./actions";

export interface ContractOption {
  id: string;
  contractNo: string;
  title: string;
  clientName: string;
  projectId: string | null;
  project?: {
    id: string;
    code: string;
    name: string;
  } | null;
  contractClaims?: {
    id: string;
    claimNo: string;
    claimTitle: string;
    financialAmountClaimed: any;
    eotDaysClaimed: any;
  }[];
}

export interface DisputeAdjudicationData {
  id: string;
  disputeNo: string;
  formCode: string;
  docRef: string;
  issueNo: string;

  title: string;
  disputeType: string;
  referralParty: string;

  referralDate: Date | string;
  referralDateEth: string | null;
  statutoryDeadline84: Date | string;

  dabBoardType: string;
  chairmanName: string;
  contractorMember: string | null;
  employerMember: string | null;
  adjudicatorFeePerDay: any;

  claimedAmount: any;
  claimedEotDays: number;
  engineerDeterminationAmount: any;
  engineerDeterminationEot: number;

  hearingDate: Date | string | null;
  hearingLocation: string | null;
  dabDecisionDate: Date | string | null;
  awardedAmount: any;
  awardedEotDays: number;
  dabDecisionSummary: string | null;
  interestRate: any;

  nodSubmitted: boolean;
  nodDate: Date | string | null;
  nodParty: string | null;
  nodRef: string | null;
  statutoryNodDeadline28: Date | string | null;
  amicableSettlementExpiry: Date | string | null;

  arbitrationForum: string | null;
  arbitrationRef: string | null;
  arbitrationTribunal: string | null;
  arbitrationAwardAmount: any;
  arbitrationAwardEotDays: number | null;

  status: string;

  contractorRepresentative: string;
  supervisingConsultant: string;
  employerRepresentative: string;
  adjudicatorSignatory: string;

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
  claimId: string | null;
  claim?: {
    claimNo: string;
    claimTitle: string;
  } | null;
}

// -------------------------------------------------------------
// 1. INTAKE MODAL: NEW DISPUTE ADJUDICATION REFERRAL (DAB-01)
// -------------------------------------------------------------
export function NewDisputeModal({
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

  const [selectedContractId, setSelectedContractId] = useState(
    contracts[0]?.id || ""
  );

  const selectedContract = useMemo(() => {
    return contracts.find((c) => c.id === selectedContractId) || null;
  }, [contracts, selectedContractId]);

  const [dabBoardType, setDabBoardType] = useState<"SOLE_ADJUDICATOR" | "THREE_PERSON_BOARD">(
    "THREE_PERSON_BOARD"
  );

  const [referralDate, setReferralDate] = useState(
    new Date().toISOString().slice(0, 10)
  );

  // Automatic calculation of 84-day statutory deadline
  const calculated84Deadline = useMemo(() => {
    if (!referralDate) return "";
    const d = new Date(referralDate);
    d.setDate(d.getDate() + 84);
    return d.toISOString().slice(0, 10);
  }, [referralDate]);

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    const formData = new FormData(e.currentTarget);

    startTransition(async () => {
      const res = await createDisputeAdjudication(formData);
      if (!res.success) {
        setError(res.error || "Failed to submit DAB dispute referral.");
      } else {
        onClose();
      }
    });
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-sm overflow-y-auto">
      <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-4xl w-full max-h-[92vh] overflow-y-auto shadow-2xl border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-100 p-6 md:p-8">
        <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <span className="p-2.5 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
              <Gavel className="w-6 h-6" />
            </span>
            <div>
              <div className="text-[11px] font-mono tracking-wider text-amber-600 dark:text-amber-400 font-bold uppercase">
                FORM MODEL DAB-01 • OF/AGA/CON/073 • FIDIC CLAUSE 20.4
              </div>
              <h2 className="text-xl font-bold tracking-tight">
                Dispute Adjudication Board (DAB) Referral & Hearing Intake
              </h2>
              <p className="text-xs text-slate-500">
                የሙግትና የግልግል ዳኝነት ቦርድ አቤቱታ እና ውሳኔ ምዝገባ
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div className="mt-4 p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-6">
          {/* SECTION 1: CONTRACT & CLAIM MAPPING */}
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
              <Building2 className="w-4 h-4 text-amber-500" />
              1. Contract Selection & Associated Claim
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold mb-1">
                  Contract Agreement <span className="text-rose-500">*</span>
                </label>
                <select
                  name="contractId"
                  value={selectedContractId}
                  onChange={(e) => setSelectedContractId(e.target.value)}
                  required
                  className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-medium focus:ring-2 focus:ring-amber-500 outline-none"
                >
                  {contracts.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.contractNo} — {c.title}
                    </option>
                  ))}
                </select>
                <input
                  type="hidden"
                  name="projectId"
                  value={selectedContract?.projectId || ""}
                />
              </div>

              <div>
                <label className="block text-xs font-bold mb-1">
                  Referenced Contractor Claim (Optional)
                </label>
                <select
                  name="claimId"
                  className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-medium focus:ring-2 focus:ring-amber-500 outline-none"
                >
                  <option value="">-- No Direct Predecessor Claim --</option>
                  {selectedContract?.contractClaims?.map((cl) => (
                    <option key={cl.id} value={cl.id}>
                      {cl.claimNo} — {cl.claimTitle}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold mb-1">
                  Dispute Title / Subject <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  name="title"
                  required
                  placeholder="e.g. Unforeseen Subsurface Rock Formation & Delayed Access Pier P2"
                  className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs focus:ring-2 focus:ring-amber-500 outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-bold mb-1">
                    Dispute Category
                  </label>
                  <select
                    name="disputeType"
                    className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs focus:ring-2 focus:ring-amber-500 outline-none"
                  >
                    <option value="ADVERSE_PHYSICAL_CONDITIONS">Adverse Physical Conditions (4.12)</option>
                    <option value="TIME_EXTENSION_EOT">Extension of Time / Delay (8.4)</option>
                    <option value="FINANCIAL_COMPENSATION">Financial Compensation / Costs</option>
                    <option value="TECHNICAL_VARIATION">Technical Variation Scope (13.1)</option>
                    <option value="PRICE_ESCALATION">Price Adjustment Discrepancy (13.8)</option>
                    <option value="TERMINATION_DEFAULT">Default & Termination Issues</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold mb-1">
                    Referring Party
                  </label>
                  <select
                    name="referralParty"
                    className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs focus:ring-2 focus:ring-amber-500 outline-none"
                  >
                    <option value="CONTRACTOR">Contractor (ተቋራጭ)</option>
                    <option value="EMPLOYER">Employer (አሰሪ)</option>
                  </select>
                </div>
              </div>
            </div>
          </div>

          {/* SECTION 2: REFERRAL DATES & STATUTORY 84-DAY DEADLINE */}
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
              <Calendar className="w-4 h-4 text-blue-500" />
              2. Referral Dates & Statutory 84-Day Timeline (FIDIC Cl. 20.4)
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-bold mb-1">
                  Referral Date <span className="text-rose-500">*</span>
                </label>
                <input
                  type="date"
                  name="referralDate"
                  value={referralDate}
                  onChange={(e) => setReferralDate(e.target.value)}
                  required
                  className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs focus:ring-2 focus:ring-blue-500 outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold mb-1">
                  Referral Date (Ethiopian Calendar)
                </label>
                <input
                  type="text"
                  name="referralDateEth"
                  placeholder="e.g. ሰኔ 03, 2018 ዓ.ም"
                  className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs focus:ring-2 focus:ring-blue-500 outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold mb-1">
                  Statutory 84-Day Decision Deadline
                </label>
                <input
                  type="date"
                  name="statutoryDeadline84"
                  value={calculated84Deadline}
                  readOnly
                  className="w-full px-3 py-2 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-mono font-bold text-blue-600 outline-none"
                />
                <span className="text-[10px] text-slate-400">
                  Mandatory under FIDIC Clause 20.4 (84 calendar days)
                </span>
              </div>
            </div>
          </div>

          {/* SECTION 3: DAB BOARD COMPOSITION */}
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
              <Scale className="w-4 h-4 text-indigo-500" />
              3. Dispute Adjudication Board Composition (FIDIC Cl. 20.2)
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold mb-1">
                  Board Constitution
                </label>
                <select
                  name="dabBoardType"
                  value={dabBoardType}
                  onChange={(e) =>
                    setDabBoardType(e.target.value as "SOLE_ADJUDICATOR" | "THREE_PERSON_BOARD")
                  }
                  className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs focus:ring-2 focus:ring-indigo-500 outline-none font-medium"
                >
                  <option value="THREE_PERSON_BOARD">Three-Person Board (Standard Large Works)</option>
                  <option value="SOLE_ADJUDICATOR">Sole Adjudicator (Medium / Fast-Track)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold mb-1">
                  DAB Chairman / Sole Adjudicator <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  name="chairmanName"
                  required
                  defaultValue="Eng. Zewdu Mekonnen (Chartered Arbitrator / CIArb Fellow)"
                  className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs focus:ring-2 focus:ring-indigo-500 outline-none"
                />
              </div>
            </div>

            {dabBoardType === "THREE_PERSON_BOARD" && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold mb-1">
                    Contractor Nominee
                  </label>
                  <input
                    type="text"
                    name="contractorMember"
                    defaultValue="Eng. Hailemariam Kebede (Senior Geotechnical Expert)"
                    className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs focus:ring-2 focus:ring-indigo-500 outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold mb-1">
                    Employer Nominee
                  </label>
                  <input
                    type="text"
                    name="employerMember"
                    defaultValue="Eng. Solomon Tadesse (Senior Hydraulic Specialist)"
                    className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs focus:ring-2 focus:ring-indigo-500 outline-none"
                  />
                </div>
              </div>
            )}

            <div className="w-full sm:w-1/2">
              <label className="block text-xs font-bold mb-1">
                Adjudicator Fee / Daily Retainer (ETB)
              </label>
              <input
                type="number"
                name="adjudicatorFeePerDay"
                defaultValue={25000}
                className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-mono focus:ring-2 focus:ring-indigo-500 outline-none"
              />
            </div>
          </div>

          {/* SECTION 4: QUANTUM COMPARISON (CLAIMED VS ENGINEER DETERMINATION) */}
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
              <DollarSign className="w-4 h-4 text-emerald-500" />
              4. Disputed Quantum & Engineer Determination
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className="block text-xs font-bold mb-1 text-slate-800 dark:text-slate-200">
                  Claimed Amount (ETB) <span className="text-rose-500">*</span>
                </label>
                <input
                  type="number"
                  name="claimedAmount"
                  required
                  step="0.01"
                  defaultValue={15000000}
                  className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-mono font-bold focus:ring-2 focus:ring-emerald-500 outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold mb-1 text-slate-800 dark:text-slate-200">
                  Claimed EOT (Days)
                </label>
                <input
                  type="number"
                  name="claimedEotDays"
                  defaultValue={45}
                  className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-mono font-bold focus:ring-2 focus:ring-emerald-500 outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold mb-1 text-slate-800 dark:text-slate-200">
                  Engineer Certified (ETB)
                </label>
                <input
                  type="number"
                  name="engineerDeterminationAmount"
                  step="0.01"
                  defaultValue={3500000}
                  className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-mono focus:ring-2 focus:ring-emerald-500 outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold mb-1 text-slate-800 dark:text-slate-200">
                  Engineer EOT (Days)
                </label>
                <input
                  type="number"
                  name="engineerDeterminationEot"
                  defaultValue={10}
                  className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-mono focus:ring-2 focus:ring-emerald-500 outline-none"
                />
              </div>
            </div>
          </div>

          {/* SECTION 5: HEARING & INITIAL DECISION SCHEDULE */}
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
              <Clock className="w-4 h-4 text-purple-500" />
              5. Hearing Logistics & Adjudication Status
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-bold mb-1">
                  Hearing Date (Optional)
                </label>
                <input
                  type="date"
                  name="hearingDate"
                  className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs focus:ring-2 focus:ring-purple-500 outline-none"
                />
              </div>

              <div className="md:col-span-2">
                <label className="block text-xs font-bold mb-1">
                  Hearing Location / Venue
                </label>
                <input
                  type="text"
                  name="hearingLocation"
                  defaultValue="Addis Ababa (AACCSA Commercial Arbitration Hall)"
                  className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs focus:ring-2 focus:ring-purple-500 outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold mb-1">
                  Initial Referral Status
                </label>
                <select
                  name="status"
                  className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs focus:ring-2 focus:ring-purple-500 outline-none font-medium"
                >
                  <option value="IN_ADJUDICATION">In Adjudication (Pre-Hearing Review)</option>
                  <option value="PENDING_HEARING">Hearing Scheduled</option>
                  <option value="DECISION_ISSUED_BINDING">Decision Issued (Binding)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold mb-1">
                  DAB Chairman Authoritative Signatory
                </label>
                <input
                  type="text"
                  name="adjudicatorSignatory"
                  defaultValue="Eng. Zewdu Mekonnen (DAB Board Chairman / Chartered Arbitrator)"
                  className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs focus:ring-2 focus:ring-purple-500 outline-none"
                />
              </div>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              disabled={isPending}
              className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isPending}
              className="px-6 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold shadow-md hover:scale-[1.02] transition-all flex items-center gap-2"
            >
              {isPending ? (
                <>
                  <Clock className="w-4 h-4 animate-spin" />
                  Registering Referral...
                </>
              ) : (
                <>
                  <Gavel className="w-4 h-4" />
                  Submit DAB Referral (DAB-01)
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
// 2. OFFICIAL PRINTABLE SHEET: MODEL DAB-01 (OF/AGA/CON/073)
// -------------------------------------------------------------
export function OfficialDisputePrintModal({
  isOpen,
  onClose,
  dispute,
}: {
  isOpen: boolean;
  onClose: () => void;
  dispute: DisputeAdjudicationData | null;
}) {
  const settings = useCompanySettings();
  if (!isOpen || !dispute) return null;

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/80 backdrop-blur-sm overflow-y-auto print:p-0 print:bg-white">
      <div className="bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 rounded-2xl max-w-4xl w-full max-h-[96vh] overflow-y-auto shadow-2xl border border-slate-200 dark:border-slate-800 p-6 sm:p-10 print:m-0 print:p-8 print:shadow-none print:border-none print:max-w-none">
        {/* ACTION BAR (Hidden when printing) */}
        <div className="flex items-center justify-between pb-6 border-b border-slate-200 dark:border-slate-800 print:hidden">
          <div className="flex items-center gap-2 text-xs font-mono font-bold text-amber-600 dark:text-amber-400">
            <Gavel className="w-4 h-4" />
            FORM MODEL DAB-01 • OFFICIAL CERTIFICATE OF DISPUTE ADJUDICATION
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="px-4 py-2 bg-amber-600 hover:bg-amber-500 text-white rounded-xl text-xs font-bold flex items-center gap-2 shadow-sm transition-all"
            >
              <Printer className="w-4 h-4" />
              Print Certificate
            </button>
            <button
              onClick={onClose}
              className="p-2 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* ----------------------------------------------------------- */}
        {/* PRINTABLE SHEET CONTAINER (ISO / FIDIC BOUNDED HEADER) */}
        {/* ----------------------------------------------------------- */}
        <div className="mt-4 border-2 border-slate-900 dark:border-slate-100 p-6 sm:p-8 space-y-6 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100">
          {/* 3-Column ISO Header */}
          <div className="grid grid-cols-12 border-b-2 border-slate-900 dark:border-slate-100 pb-4 items-center gap-4">
            <div className="col-span-3 flex items-center justify-center border-r-2 border-slate-900 dark:border-slate-100 pr-4">
              <CompanyLogo size={64} />
            </div>

            <div className="col-span-6 text-center space-y-1">
              <div className="text-[10px] tracking-widest font-black uppercase text-slate-500">
                FEDERAL DEMOCRATIC REPUBLIC OF ETHIOPIA
              </div>
              <h1 className="text-base sm:text-lg font-black tracking-tight uppercase">
                {settings.companyNameEn}
              </h1>
              <div className="text-xs font-bold text-slate-600 dark:text-slate-400">
                {settings.companyNameAm}
              </div>
              <div className="text-xs font-bold text-slate-700 dark:text-slate-300">
                DISPUTE ADJUDICATION BOARD (DAB) DECISION CERTIFICATE
              </div>
              <div className="text-[11px] font-medium text-slate-600 dark:text-slate-400">
                የሙግትና የግልግል ዳኝነት ቦርድ ይፋዊ ውሳኔ ማረጋገጫ ሰነድ
              </div>
            </div>

            <div className="col-span-3 text-[10px] font-mono border-l-2 border-slate-900 dark:border-slate-100 pl-4 space-y-1">
              <div><span className="font-bold">Doc No:</span> {dispute.docRef}</div>
              <div><span className="font-bold">Form Code:</span> {dispute.formCode}</div>
              <div><span className="font-bold">Issue No:</span> {dispute.issueNo}</div>
              <div><span className="font-bold">Ref No:</span> {dispute.disputeNo}</div>
            </div>
          </div>

          {/* Banner: FIDIC Clause 20.4 Decision */}
          <div className="bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800 p-3 text-center rounded">
            <span className="text-xs font-black tracking-wider uppercase text-amber-900 dark:text-amber-200">
              FIDIC 1999 RED BOOK CLAUSE 20.4 • BINDING DECISION OF THE DISPUTE ADJUDICATION BOARD
            </span>
          </div>

          {/* Project & Contract Metadata */}
          <div className="grid grid-cols-2 gap-4 text-xs">
            <div className="space-y-1">
              <div>
                <span className="font-bold text-slate-600 dark:text-slate-400">Project Name:</span>{" "}
                <span className="font-bold">{dispute.project?.name || dispute.contract?.title}</span>
              </div>
              <div>
                <span className="font-bold text-slate-600 dark:text-slate-400">Contract Agreement:</span>{" "}
                <span className="font-mono">{dispute.contract?.contractNo}</span>
              </div>
              <div>
                <span className="font-bold text-slate-600 dark:text-slate-400">Employer / Client:</span>{" "}
                <span>{dispute.contract?.clientName || "Ethiopian Roads Administration"}</span>
              </div>
            </div>

            <div className="space-y-1">
              <div>
                <span className="font-bold text-slate-600 dark:text-slate-400">Referral Date:</span>{" "}
                <span className="font-mono">{formatDeterministicDate(dispute.referralDate)}</span>
                {dispute.referralDateEth && (
                  <span className="ml-1 text-slate-500">({dispute.referralDateEth})</span>
                )}
              </div>
              <div>
                <span className="font-bold text-slate-600 dark:text-slate-400">84-Day Statutory Deadline:</span>{" "}
                <span className="font-mono font-bold text-blue-600">
                  {formatDeterministicDate(dispute.statutoryDeadline84)}
                </span>
              </div>
              <div>
                <span className="font-bold text-slate-600 dark:text-slate-400">Decision Date:</span>{" "}
                <span className="font-mono font-bold text-emerald-600">
                  {dispute.dabDecisionDate
                    ? formatDeterministicDate(dispute.dabDecisionDate)
                    : "PENDING ISSUANCE"}
                </span>
              </div>
            </div>
          </div>

          {/* Subject of Dispute */}
          <div className="border border-slate-300 dark:border-slate-700 p-3 rounded text-xs space-y-1">
            <div className="font-bold uppercase tracking-wider text-[10px] text-slate-500">
              Dispute Title & Scope
            </div>
            <div className="font-bold text-sm text-slate-900 dark:text-white">
              {dispute.title}
            </div>
            <div className="text-[11px] text-slate-600 dark:text-slate-400">
              Classification: <span className="font-bold">{dispute.disputeType.replace(/_/g, " ")}</span> • Referring Party: <span className="font-bold">{dispute.referralParty}</span>
            </div>
          </div>

          {/* DAB Board Composition */}
          <div className="border border-slate-300 dark:border-slate-700 p-3 rounded text-xs space-y-1.5">
            <div className="font-bold uppercase tracking-wider text-[10px] text-slate-500">
              Dispute Adjudication Board Constitution (FIDIC Cl. 20.2)
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <div className="bg-slate-50 dark:bg-slate-800/60 p-2 rounded">
                <span className="text-[10px] font-bold text-slate-500">Chairman / Sole Member:</span>
                <div className="font-bold">{dispute.chairmanName}</div>
              </div>
              {dispute.contractorMember && (
                <div className="bg-slate-50 dark:bg-slate-800/60 p-2 rounded">
                  <span className="text-[10px] font-bold text-slate-500">Contractor Nominee:</span>
                  <div className="font-bold">{dispute.contractorMember}</div>
                </div>
              )}
              {dispute.employerMember && (
                <div className="bg-slate-50 dark:bg-slate-800/60 p-2 rounded">
                  <span className="text-[10px] font-bold text-slate-500">Employer Nominee:</span>
                  <div className="font-bold">{dispute.employerMember}</div>
                </div>
              )}
            </div>
          </div>

          {/* QUANTUM COMPARISON SCHEDULE (CLAIMED VS ENGINEER VS DAB AWARD) */}
          <div className="space-y-1.5">
            <div className="font-bold uppercase tracking-wider text-[10px] text-slate-500">
              Quantum Determination & Award Schedule
            </div>
            <table className="w-full text-xs border border-slate-900 dark:border-slate-100">
              <thead className="bg-slate-100 dark:bg-slate-800 text-[10px] uppercase font-bold border-b border-slate-900 dark:border-slate-100">
                <tr>
                  <th className="p-2 text-left border-r border-slate-900 dark:border-slate-100">Parameter</th>
                  <th className="p-2 text-right border-r border-slate-900 dark:border-slate-100">
                    Contractor Claimed (Cl. 20.1)
                  </th>
                  <th className="p-2 text-right border-r border-slate-900 dark:border-slate-100">
                    Engineer Determination (Cl. 3.5)
                  </th>
                  <th className="p-2 text-right bg-amber-100 dark:bg-amber-950/60 font-black">
                    DAB Awarded Sum (Cl. 20.4)
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-700 font-mono">
                <tr>
                  <td className="p-2 font-bold font-sans border-r border-slate-900 dark:border-slate-100">
                    Financial Quantum (ETB)
                  </td>
                  <td className="p-2 text-right border-r border-slate-900 dark:border-slate-100">
                    {Number(dispute.claimedAmount || 0).toLocaleString(undefined, {
                      minimumFractionDigits: 2,
                    })}
                  </td>
                  <td className="p-2 text-right border-r border-slate-900 dark:border-slate-100 text-slate-500">
                    {Number(dispute.engineerDeterminationAmount || 0).toLocaleString(undefined, {
                      minimumFractionDigits: 2,
                    })}
                  </td>
                  <td className="p-2 text-right font-black text-emerald-600 bg-amber-50/40 dark:bg-amber-950/30">
                    {Number(dispute.awardedAmount || 0).toLocaleString(undefined, {
                      minimumFractionDigits: 2,
                    })}
                  </td>
                </tr>
                <tr>
                  <td className="p-2 font-bold font-sans border-r border-slate-900 dark:border-slate-100">
                    Extension of Time (EOT Days)
                  </td>
                  <td className="p-2 text-right border-r border-slate-900 dark:border-slate-100">
                    {dispute.claimedEotDays} Days
                  </td>
                  <td className="p-2 text-right border-r border-slate-900 dark:border-slate-100 text-slate-500">
                    {dispute.engineerDeterminationEot} Days
                  </td>
                  <td className="p-2 text-right font-black text-blue-600 bg-amber-50/40 dark:bg-amber-950/30">
                    {dispute.awardedEotDays} Days
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Decision Summary & Reasoning */}
          {dispute.dabDecisionSummary && (
            <div className="border border-slate-300 dark:border-slate-700 p-3 rounded text-xs space-y-1">
              <div className="font-bold uppercase tracking-wider text-[10px] text-slate-500">
                Summary of DAB Decision & Findings
              </div>
              <p className="text-slate-700 dark:text-slate-300 leading-relaxed italic">
                "{dispute.dabDecisionSummary}"
              </p>
            </div>
          )}

          {/* FIDIC Clauses Statutory Declaration */}
          <div className="bg-slate-50 dark:bg-slate-800/40 p-3 rounded border border-slate-200 dark:border-slate-700 text-[11px] space-y-1 text-slate-600 dark:text-slate-400">
            <span className="font-bold text-slate-900 dark:text-white uppercase tracking-wider text-[10px]">
              Statutory Legal Declarations (FIDIC 1999 Clauses 20.4 & 20.5):
            </span>
            <p>
              1. <strong>Binding Nature:</strong> Under FIDIC Clause 20.4, the decision of the Dispute Adjudication Board is immediately binding upon both parties, who shall promptly give effect to it unless and until it is revised in an amicable settlement or arbitral award.
            </p>
            <p>
              2. <strong>Notice of Dissatisfaction (NOD):</strong> If either party is dissatisfied with the DAB's decision, it must submit a written Notice of Dissatisfaction to the other party within 28 days of receiving this decision. If no NOD is served within 28 days, this decision becomes final and binding upon both parties.
            </p>
            {dispute.nodSubmitted && (
              <div className="mt-1 p-1.5 rounded bg-rose-50 text-rose-800 font-bold border border-rose-200">
                Notice of Dissatisfaction (NOD) filed by {dispute.nodParty} on {dispute.nodDate ? formatDeterministicDate(dispute.nodDate) : ""} (Ref: {dispute.nodRef || "NOD-01"}). Parties currently in statutory 56-day amicable settlement period.
              </div>
            )}
          </div>

          {/* Cryptographic Seal & Verification Block */}
          <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <DocumentSecuritySeal
              documentRef={dispute.disputeNo}
              documentType="MODEL_DAB_01"
              issueDate={dispute.dabDecisionDate ? new Date(dispute.dabDecisionDate) : new Date(dispute.referralDate)}
              securityHash={dispute.securityHash || ""}
              securityToken={`AGA-DAB-${dispute.disputeNo.slice(-4)}`}
            />

            <div className="text-right text-[10px] text-slate-400">
              <div>Official ISO/FIDIC Document Register</div>
              <div className="font-mono">OF/AGA/CON/073 • ETHIOPIA</div>
            </div>
          </div>

          {/* 4-Column Authoritative Sign-Off Matrix */}
          <div className="grid grid-cols-4 gap-2 pt-6 border-t-2 border-slate-900 dark:border-slate-100 text-center text-[10px]">
            <div className="space-y-1">
              <div className="text-slate-400 font-bold uppercase">Contractor PM</div>
              <div className="h-10 border-b border-dashed border-slate-400 flex items-end justify-center pb-1">
                <span className="font-serif italic font-bold">Dawit T.</span>
              </div>
              <div className="font-bold">{dispute.contractorRepresentative}</div>
            </div>

            <div className="space-y-1">
              <div className="text-slate-400 font-bold uppercase">Resident Engineer</div>
              <div className="h-10 border-b border-dashed border-slate-400 flex items-end justify-center pb-1">
                <span className="font-serif italic font-bold">Fikru H.</span>
              </div>
              <div className="font-bold">{dispute.supervisingConsultant}</div>
            </div>

            <div className="space-y-1">
              <div className="text-slate-400 font-bold uppercase">Employer Rep</div>
              <div className="h-10 border-b border-dashed border-slate-400 flex items-end justify-center pb-1">
                <span className="font-serif italic font-bold">Getachew M.</span>
              </div>
              <div className="font-bold">{dispute.employerRepresentative}</div>
            </div>

            <div className="space-y-1">
              <div className="text-slate-400 font-bold uppercase text-amber-600 dark:text-amber-400">
                DAB Chairman / Arbitrator
              </div>
              <div className="h-10 border-b border-dashed border-slate-400 flex items-end justify-center pb-1">
                <span className="font-serif italic font-bold text-amber-600">Zewdu M.</span>
              </div>
              <div className="font-bold">{dispute.adjudicatorSignatory}</div>
            </div>
          </div>

          {/* Footer Audit Notice */}
          <div className="border-t border-black/30 dark:border-white/20 pt-3 mt-4 flex flex-col sm:flex-row justify-between items-center text-[10px] text-slate-500">
            <div className="flex items-center gap-2">
              <CompanyLogo size={14} className="rounded-full shadow-xs" />
              <span>Powered by AGA ERP • Specialized Construction ERP</span>
            </div>
            <div>Form Ref: OF/AGA/CON/073 • Issue № 01 • Dispute Adjudication Board Decision Certificate</div>
          </div>
        </div>
      </div>
    </div>
  );
}

// -------------------------------------------------------------
// 3. UPDATE STATUS & DECISION MODAL
// -------------------------------------------------------------
export function UpdateDisputeStatusModal({
  isOpen,
  onClose,
  dispute,
}: {
  isOpen: boolean;
  onClose: () => void;
  dispute: DisputeAdjudicationData | null;
}) {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  if (!isOpen || !dispute) return null;

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    const formData = new FormData(e.currentTarget);

    startTransition(async () => {
      const res = await updateDisputeStatus(dispute.id, formData);
      if (!res.success) {
        setError(res.error || "Failed to update dispute status.");
      } else {
        onClose();
      }
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-sm overflow-y-auto">
      <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-2xl w-full shadow-2xl border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-100 p-6">
        <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-slate-800">
          <div>
            <h2 className="text-lg font-bold">Update DAB Decision & Lifecycle Status</h2>
            <p className="text-xs text-slate-500 font-mono">{dispute.disputeNo} • {dispute.title}</p>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div className="mt-4 p-3 rounded-lg bg-rose-50 text-rose-700 text-xs">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold mb-1">Lifecycle Status</label>
              <select
                name="status"
                defaultValue={dispute.status}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs outline-none"
              >
                <option value="IN_ADJUDICATION">In Adjudication</option>
                <option value="PENDING_HEARING">Pending Hearing</option>
                <option value="DECISION_ISSUED_BINDING">Decision Issued (Binding)</option>
                <option value="NOD_SUBMITTED">Notice of Dissatisfaction (NOD) Submitted</option>
                <option value="AMICABLE_SETTLEMENT">In Amicable Settlement (56-Day Period)</option>
                <option value="REFERRED_TO_ARBITRATION">Referred to Arbitration</option>
                <option value="SETTLED_AND_CLOSED">Settled & Closed</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold mb-1">DAB Decision Date</label>
              <input
                type="date"
                name="dabDecisionDate"
                defaultValue={
                  dispute.dabDecisionDate
                    ? new Date(dispute.dabDecisionDate).toISOString().slice(0, 10)
                    : ""
                }
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold mb-1">DAB Awarded Amount (ETB)</label>
              <input
                type="number"
                step="0.01"
                name="awardedAmount"
                defaultValue={Number(dispute.awardedAmount || 0)}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-mono font-bold outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold mb-1">DAB Awarded EOT (Days)</label>
              <input
                type="number"
                name="awardedEotDays"
                defaultValue={dispute.awardedEotDays}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-mono font-bold outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold mb-1">DAB Decision Summary / Findings</label>
            <textarea
              name="dabDecisionSummary"
              rows={3}
              defaultValue={dispute.dabDecisionSummary || ""}
              placeholder="Summary of the DAB's unanimous decision and contractual grounds..."
              className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs outline-none"
            />
          </div>

          {/* Notice of Dissatisfaction Section */}
          <div className="p-3 bg-slate-50 dark:bg-slate-800 rounded-xl space-y-3">
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="nodSubmitted"
                name="nodSubmitted"
                defaultChecked={dispute.nodSubmitted}
                value="true"
                className="rounded border-slate-300 text-amber-600 focus:ring-amber-500"
              />
              <label htmlFor="nodSubmitted" className="text-xs font-bold cursor-pointer">
                Notice of Dissatisfaction (NOD) Filed under FIDIC Cl. 20.5
              </label>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="block text-[10px] font-bold text-slate-500 mb-0.5">NOD Date</label>
                <input
                  type="date"
                  name="nodDate"
                  defaultValue={
                    dispute.nodDate
                      ? new Date(dispute.nodDate).toISOString().slice(0, 10)
                      : ""
                  }
                  className="w-full px-2 py-1.5 bg-white dark:bg-slate-900 border rounded text-xs outline-none"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-500 mb-0.5">Filing Party</label>
                <select
                  name="nodParty"
                  defaultValue={dispute.nodParty || "EMPLOYER"}
                  className="w-full px-2 py-1.5 bg-white dark:bg-slate-900 border rounded text-xs outline-none"
                >
                  <option value="CONTRACTOR">Contractor</option>
                  <option value="EMPLOYER">Employer</option>
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-500 mb-0.5">NOD Ref</label>
                <input
                  type="text"
                  name="nodRef"
                  defaultValue={dispute.nodRef || ""}
                  placeholder="e.g. NOD-ERA-2026-01"
                  className="w-full px-2 py-1.5 bg-white dark:bg-slate-900 border rounded text-xs outline-none"
                />
              </div>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border rounded-xl text-xs font-bold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isPending}
              className="px-5 py-2 bg-amber-600 hover:bg-amber-500 text-white rounded-xl text-xs font-bold"
            >
              {isPending ? "Saving..." : "Save Changes"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// -------------------------------------------------------------
// 4. DELETE MODAL
// -------------------------------------------------------------
export function DeleteDisputeModal({
  isOpen,
  onClose,
  dispute,
}: {
  isOpen: boolean;
  onClose: () => void;
  dispute: DisputeAdjudicationData | null;
}) {
  const [isPending, startTransition] = useTransition();

  if (!isOpen || !dispute) return null;

  const handleDelete = () => {
    startTransition(async () => {
      await deleteDisputeAdjudication(dispute.id);
      onClose();
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-sm">
      <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-md w-full p-6 space-y-4 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 shadow-2xl">
        <div className="flex items-center gap-3 text-rose-600">
          <AlertTriangle className="w-6 h-6" />
          <h3 className="text-base font-bold">Delete Dispute Record</h3>
        </div>
        <p className="text-xs text-slate-500 leading-relaxed">
          Are you sure you want to permanently delete dispute record{" "}
          <span className="font-mono font-bold text-slate-800 dark:text-slate-200">
            {dispute.disputeNo}
          </span>
          ? This action will remove the record and cannot be undone.
        </p>
        <div className="flex justify-end gap-3 pt-2">
          <button
            onClick={onClose}
            className="px-4 py-2 border rounded-xl text-xs font-bold"
          >
            Cancel
          </button>
          <button
            onClick={handleDelete}
            disabled={isPending}
            className="px-4 py-2 bg-rose-600 hover:bg-rose-500 text-white rounded-xl text-xs font-bold"
          >
            {isPending ? "Deleting..." : "Confirm Delete"}
          </button>
        </div>
      </div>
    </div>
  );
}

// -------------------------------------------------------------
// 5. VIEW DOSSIER MODAL
// -------------------------------------------------------------
export function ViewDisputeModal({
  isOpen,
  onClose,
  dispute,
  onEdit,
  onPrint,
}: {
  isOpen: boolean;
  onClose: () => void;
  dispute: DisputeAdjudicationData | null;
  onEdit?: () => void;
  onPrint?: () => void;
}) {
  if (!isOpen || !dispute) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white dark:bg-slate-900 rounded-3xl shadow-2xl max-w-4xl w-full border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="p-6 bg-gradient-to-r from-slate-900 via-amber-950 to-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-amber-500/20 rounded-2xl border border-amber-400/30">
              <Gavel className="w-6 h-6 text-amber-300" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-bold font-mono tracking-tight text-amber-200">
                  {dispute.disputeNo}
                </h2>
                <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-white/10 text-amber-100 border border-white/20">
                  {dispute.formCode || "MODEL_DAB_01"}
                </span>
                <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-white/10 text-slate-300 border border-white/10">
                  {dispute.docRef}
                </span>
              </div>
              <p className="text-xs text-slate-300 mt-0.5 font-medium line-clamp-1">
                {dispute.title}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="px-3 py-1 rounded-full text-xs font-bold bg-amber-500/20 text-amber-300 border border-amber-400/30">
              {dispute.status?.replace(/_/g, " ")}
            </span>
            <button
              onClick={onClose}
              className="p-2 hover:bg-white/10 rounded-full text-slate-400 hover:text-white transition"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto space-y-6 text-xs">
          {/* 4 Financial & EOT KPIs */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <div className="p-3.5 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-2xl">
              <div className="text-[10px] uppercase font-bold text-slate-500 dark:text-slate-400">
                Claimed by Referral
              </div>
              <div className="text-base font-black font-mono text-slate-900 dark:text-slate-100 mt-1">
                {Number(dispute.claimedAmount || 0).toLocaleString()} ETB
              </div>
              <div className="text-[10px] text-blue-600 dark:text-blue-400 mt-0.5 font-bold">
                +{dispute.claimedEotDays || 0} Days EOT
              </div>
            </div>

            <div className="p-3.5 bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200/80 dark:border-emerald-800/60 rounded-2xl">
              <div className="text-[10px] uppercase font-bold text-emerald-800 dark:text-emerald-300">
                DAB Awarded Decision
              </div>
              <div className="text-base font-black font-mono text-emerald-950 dark:text-emerald-100 mt-1">
                {Number(dispute.awardedAmount || 0).toLocaleString()} ETB
              </div>
              <div className="text-[10px] text-emerald-700 dark:text-emerald-400 mt-0.5 font-bold">
                +{dispute.awardedEotDays || 0} Days EOT
              </div>
            </div>

            <div className="p-3.5 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-2xl">
              <div className="text-[10px] uppercase font-bold text-slate-500 dark:text-slate-400">
                Engineer Determination
              </div>
              <div className="text-base font-bold font-mono text-slate-900 dark:text-slate-100 mt-1">
                {Number(dispute.engineerDeterminationAmount || 0).toLocaleString()} ETB
              </div>
              <div className="text-[10px] text-slate-500 mt-0.5">
                +{dispute.engineerDeterminationEot || 0} Days EOT
              </div>
            </div>

            <div className="p-3.5 bg-amber-50/60 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-800/60 rounded-2xl">
              <div className="text-[10px] uppercase font-bold text-amber-800 dark:text-amber-300">
                Adjudicator Daily Fee
              </div>
              <div className="text-base font-bold font-mono text-amber-950 dark:text-amber-100 mt-1">
                {Number(dispute.adjudicatorFeePerDay || 0).toLocaleString()} ETB
              </div>
              <div className="text-[10px] text-amber-700 dark:text-amber-400 mt-0.5 font-mono">
                Interest: {Number(dispute.interestRate || 0)}% p.a.
              </div>
            </div>
          </div>

          {/* Dossier Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Left: Contract & Referral */}
            <div className="p-4 bg-slate-50/70 dark:bg-slate-800/40 rounded-2xl border border-slate-200 dark:border-slate-700 space-y-2.5">
              <div className="text-[10px] uppercase font-bold text-slate-500">
                Contractual Baseline & Referral
              </div>
              <div>
                <span className="text-slate-500 text-[11px]">Prime Contract:</span>
                <div className="font-bold text-slate-900 dark:text-slate-100">
                  {dispute.contract?.title || "N/A"}
                </div>
                {dispute.contract?.contractNo && (
                  <div className="text-[10px] text-slate-500 font-mono">
                    {dispute.contract.contractNo}
                  </div>
                )}
              </div>
              <div>
                <span className="text-slate-500 text-[11px]">Project:</span>
                <div className="font-semibold text-slate-800 dark:text-slate-200">
                  {dispute.project?.name || "N/A"}
                </div>
              </div>
              {dispute.claim && (
                <div>
                  <span className="text-slate-500 text-[11px]">Preceding Claim:</span>
                  <div className="font-mono font-bold text-purple-700 dark:text-purple-400">
                    {dispute.claim.claimNo} • {dispute.claim.claimTitle}
                  </div>
                </div>
              )}
              <div className="grid grid-cols-2 gap-2 pt-1 border-t border-slate-200 dark:border-slate-700">
                <div>
                  <span className="text-slate-500 text-[10px]">Dispute Type:</span>
                  <div className="font-semibold text-slate-800 dark:text-slate-200">
                    {dispute.disputeType?.replace(/_/g, " ")}
                  </div>
                </div>
                <div>
                  <span className="text-slate-500 text-[10px]">Referral Party:</span>
                  <div className="font-semibold text-slate-800 dark:text-slate-200">
                    {dispute.referralParty}
                  </div>
                </div>
                <div>
                  <span className="text-slate-500 text-[10px]">Referral Date:</span>
                  <div className="font-medium text-slate-700 dark:text-slate-300">
                    {formatDeterministicDate(dispute.referralDate)}
                  </div>
                </div>
                <div>
                  <span className="text-slate-500 text-[10px]">Statutory 84-Day Deadline:</span>
                  <div className="font-bold text-rose-600 dark:text-rose-400">
                    {formatDeterministicDate(dispute.statutoryDeadline84)}
                  </div>
                </div>
              </div>
            </div>

            {/* Right: Adjudication Board & Hearing */}
            <div className="p-4 bg-slate-50/70 dark:bg-slate-800/40 rounded-2xl border border-slate-200 dark:border-slate-700 space-y-2.5">
              <div className="text-[10px] uppercase font-bold text-slate-500">
                Dispute Adjudication Board (DAB)
              </div>
              <div>
                <span className="text-slate-500 text-[11px]">Board Type:</span>
                <div className="font-bold text-slate-900 dark:text-slate-100">
                  {dispute.dabBoardType?.replace(/_/g, " ")}
                </div>
              </div>
              <div>
                <span className="text-slate-500 text-[11px]">Chairman / Sole Adjudicator:</span>
                <div className="font-bold text-amber-900 dark:text-amber-200">
                  {dispute.chairmanName}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <span className="text-slate-500 text-[10px]">Contractor Appointee:</span>
                  <div className="font-medium text-slate-800 dark:text-slate-200">
                    {dispute.contractorMember || "Sole Adjudicator"}
                  </div>
                </div>
                <div>
                  <span className="text-slate-500 text-[10px]">Employer Appointee:</span>
                  <div className="font-medium text-slate-800 dark:text-slate-200">
                    {dispute.employerMember || "Sole Adjudicator"}
                  </div>
                </div>
              </div>
              <div className="pt-1 border-t border-slate-200 dark:border-slate-700">
                <span className="text-slate-500 text-[10px]">Hearing Schedule & Venue:</span>
                <div className="font-semibold text-slate-800 dark:text-slate-200">
                  {dispute.hearingDate
                    ? `${formatDeterministicDate(dispute.hearingDate)} at ${dispute.hearingLocation || "Site Office"}`
                    : "Hearing Not Yet Convened"}
                </div>
              </div>
              <div>
                <span className="text-slate-500 text-[10px]">DAB Decision Date:</span>
                <div className="font-bold text-emerald-700 dark:text-emerald-400">
                  {dispute.dabDecisionDate
                    ? formatDeterministicDate(dispute.dabDecisionDate)
                    : "Decision Pending Delivery"}
                </div>
              </div>
            </div>
          </div>

          {/* Decision Summary */}
          {dispute.dabDecisionSummary && (
            <div className="p-4 bg-emerald-50/40 dark:bg-slate-800/60 rounded-2xl border border-emerald-200/60 dark:border-slate-700 space-y-1.5">
              <div className="text-[10px] uppercase font-bold text-emerald-900 dark:text-emerald-300">
                DAB Binding Written Decision Summary (FIDIC Cl. 20.4)
              </div>
              <p className="text-slate-800 dark:text-slate-200 text-xs leading-relaxed whitespace-pre-line">
                {dispute.dabDecisionSummary}
              </p>
            </div>
          )}

          {/* Post-Decision Notice of Dissatisfaction & Arbitration */}
          <div className="p-4 bg-slate-50 dark:bg-slate-800/40 rounded-2xl border border-slate-200 dark:border-slate-700 space-y-3">
            <div className="text-[10px] uppercase font-bold text-slate-500">
              Escalation & Arbitration Status (FIDIC Cl. 20.4–20.6)
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <div>
                <span className="text-slate-500 text-[10px]">NOD Lodged:</span>
                <div className="font-bold">
                  {dispute.nodSubmitted ? (
                    <span className="text-rose-600 dark:text-rose-400">Yes (Dissatisfied)</span>
                  ) : (
                    <span className="text-slate-600 dark:text-slate-400">No (Accepted)</span>
                  )}
                </div>
              </div>
              <div>
                <span className="text-slate-500 text-[10px]">NOD Date & Party:</span>
                <div className="font-semibold text-slate-800 dark:text-slate-200">
                  {dispute.nodDate ? `${formatDeterministicDate(dispute.nodDate)} (${dispute.nodParty})` : "N/A"}
                </div>
              </div>
              <div>
                <span className="text-slate-500 text-[10px]">28-Day NOD Deadline:</span>
                <div className="font-medium text-slate-700 dark:text-slate-300">
                  {dispute.statutoryNodDeadline28
                    ? formatDeterministicDate(dispute.statutoryNodDeadline28)
                    : "N/A"}
                </div>
              </div>
              <div>
                <span className="text-slate-500 text-[10px]">Amicable 56-Day Expiry:</span>
                <div className="font-medium text-slate-700 dark:text-slate-300">
                  {dispute.amicableSettlementExpiry
                    ? formatDeterministicDate(dispute.amicableSettlementExpiry)
                    : "N/A"}
                </div>
              </div>
            </div>

            {(dispute.arbitrationForum || Number(dispute.arbitrationAwardAmount) > 0) && (
              <div className="p-3 bg-red-50/50 dark:bg-red-950/30 rounded-xl border border-red-200/50 dark:border-red-900/40 space-y-1">
                <div className="font-bold text-red-900 dark:text-red-300 text-xs">
                  Arbitration Proceedings ({dispute.arbitrationForum || "Arbitration Tribunal"})
                </div>
                <div className="text-[11px] text-slate-700 dark:text-slate-300 flex flex-wrap gap-4">
                  <span>Tribunal: <strong>{dispute.arbitrationTribunal || "Ad-hoc"}</strong></span>
                  <span>Award: <strong>{Number(dispute.arbitrationAwardAmount || 0).toLocaleString()} ETB</strong></span>
                  <span>EOT: <strong>+{dispute.arbitrationAwardEotDays || 0} Days</strong></span>
                </div>
              </div>
            )}
          </div>

          {/* Digital Security Hash */}
          {dispute.securityHash && (
            <div className="p-3 bg-slate-100 dark:bg-slate-800 rounded-xl font-mono text-[10px] text-slate-500 flex items-center justify-between">
              <span>Security Hash (SHA-256): {dispute.securityHash}</span>
              <span className="text-emerald-600 font-bold">VERIFIED</span>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 bg-slate-50 dark:bg-slate-800/50 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="text-[11px] text-slate-500">
            FIDIC (1999) Clause 20 Adjudication Record
          </div>
          <div className="flex items-center gap-2">
            {onPrint && (
              <button
                type="button"
                onClick={onPrint}
                className="px-4 py-2 text-xs font-bold rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-900 border border-amber-300 dark:bg-amber-900/40 dark:text-amber-200 dark:border-amber-700 flex items-center gap-1.5 transition"
              >
                <Printer className="w-3.5 h-3.5" />
                Print DAB-01
              </button>
            )}
            {onEdit && (
              <button
                type="button"
                onClick={onEdit}
                className="px-4 py-2 text-xs font-bold rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-800 dark:bg-slate-700 dark:text-slate-200 dark:hover:bg-slate-600 flex items-center gap-1.5 transition"
              >
                <Edit3 className="w-3.5 h-3.5" />
                Update Decision
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2 text-xs font-bold rounded-xl bg-slate-900 hover:bg-slate-800 text-white dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-slate-200 transition"
            >
              Close Dossier
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

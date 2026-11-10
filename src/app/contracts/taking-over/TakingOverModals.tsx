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
  Eye,
} from "lucide-react";
import { CompanyLogo } from "@/components/common/CompanyLogo";
import { useCompanySettings } from "@/components/common/useCompanySettings";
import { DocumentSecuritySeal } from "@/components/common/DocumentSecuritySeal";
import { formatDeterministicDate } from "@/lib/dateUtils";
import {
  createTakingOverCertificate,
  updateTakingOverStatus,
  addSnagItem,
  resolveSnagItem,
  deleteSnagItem,
  deleteTakingOverCertificate,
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
}

export interface SnagItemData {
  id?: string;
  itemNo?: number;
  description: string;
  location: string;
  responsibleTrade: string;
  targetRectificationDate: string;
  status?: string;
  verifiedBy?: string | null;
  verifiedAt?: string | null;
  remarks?: string | null;
}

// -------------------------------------------------------------
// 1. NEW TAKING-OVER CERTIFICATE MODAL (MODEL TOC-01 / OF-070)
// -------------------------------------------------------------
export function NewTakingOverModal({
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
  const [takingOverScope, setTakingOverScope] = useState("WHOLE_WORKS");
  const [scopeDescription, setScopeDescription] = useState(
    "Main Bridge Substructure, Superstructure & Dual 1.5km Approach Roads"
  );
  const [sectionChainage, setSectionChainage] = useState("Km 0+000 - Km 14+750");
  const [completionDate, setCompletionDate] = useState(
    new Date().toISOString().split("T")[0]
  );
  const [completionDateEth, setCompletionDateEth] = useState("መስከረም 25, 2017 ዓ.ም");
  const [dnpDays, setDnpDays] = useState(365);

  // Financial values
  const [contractValue, setContractValue] = useState(145000000);
  const [retentionRate, setRetentionRate] = useState(5); // 5%
  const [retentionTotal, setRetentionTotal] = useState(7250000);
  const [retention50Release, setRetention50Release] = useState(3625000);

  // Joint Committee Representatives
  const [contractorRep, setContractorRep] = useState(
    "Eng. Dawit Tadesse (Project Manager)"
  );
  const [supervisingEng, setSupervisingEng] = useState(
    "Eng. Fikru Haile (Resident Engineer)"
  );
  const [employerRep, setEmployerRep] = useState(
    "Ato Getachew Molla (ERA / AACRA Director)"
  );
  const [authorityRep, setAuthorityRep] = useState(
    "Eng. Mesfin Assefa (Regional Infrastructure Bureau)"
  );
  const [handoverNotes, setHandoverNotes] = useState(
    "Substantial completion achieved in full accordance with technical specifications and ERA standards. Minor punch list items to be rectified within 21 calendar days."
  );

  // Initial Snag List Rows
  const [snags, setSnags] = useState<SnagItemData[]>([
    {
      description: "Touch up epoxy protective coating on cross-girder bearings and remove scaffolding brackets",
      location: "Pier P-02 / Chainage Km 14+300",
      responsibleTrade: "STRUCTURAL",
      targetRectificationDate: new Date(Date.now() + 14 * 86400000).toISOString().split("T")[0],
      remarks: "Scaffolding brackets to be ground flush before final coating",
    },
    {
      description: "Complete thermoplastic road markings and install roadside delineator posts",
      location: "Approach Ramp East (Km 14+500 - Km 14+750)",
      responsibleTrade: "ROAD_MARKING",
      targetRectificationDate: new Date(Date.now() + 10 * 86400000).toISOString().split("T")[0],
      remarks: "Apply retroreflective glass beads per ERA specifications",
    },
  ]);

  // Handle Contract Change
  const selectedContract = useMemo(() => {
    return contracts.find((c) => c.id === contractId) || contracts[0];
  }, [contracts, contractId]);

  // Recalculate retention when contract value changes
  const handleContractValueChange = (val: number) => {
    setContractValue(val);
    const retTot = Math.round(val * (retentionRate / 100));
    setRetentionTotal(retTot);
    setRetention50Release(Math.round(retTot / 2));
  };

  const handleAddSnag = () => {
    setSnags([
      ...snags,
      {
        description: "",
        location: "Site Chainage",
        responsibleTrade: "FINISHING",
        targetRectificationDate: new Date(Date.now() + 14 * 86400000).toISOString().split("T")[0],
        remarks: "",
      },
    ]);
  };

  const handleRemoveSnag = (index: number) => {
    setSnags(snags.filter((_, i) => i !== index));
  };

  const handleUpdateSnag = (index: number, field: keyof SnagItemData, value: string) => {
    const updated = [...snags];
    updated[index] = { ...updated[index], [field]: value };
    setSnags(updated);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const formData = new FormData();
    formData.append("contractId", contractId);
    if (selectedContract?.projectId) {
      formData.append("projectId", selectedContract.projectId);
    }
    formData.append("takingOverScope", takingOverScope);
    formData.append("scopeDescription", scopeDescription);
    formData.append("sectionChainage", sectionChainage);
    formData.append("substantialCompletionDate", completionDate);
    formData.append("completionDateEth", completionDateEth);
    formData.append("dnpDays", String(dnpDays));
    formData.append("totalCertifiedContractValue", String(contractValue));
    formData.append("retentionTotalWithheld", String(retentionTotal));
    formData.append("retention50ReleaseSum", String(retention50Release));
    formData.append("status", "COMMITTEE_INSPECTED");
    formData.append("contractorRepresentative", contractorRep);
    formData.append("supervisingConsultant", supervisingEng);
    formData.append("employerRepresentative", employerRep);
    formData.append("authorityRepresentative", authorityRep);
    formData.append("handoverNotes", handoverNotes);

    const validSnags = snags.filter((s) => s.description.trim().length > 0);

    startTransition(async () => {
      const res = await createTakingOverCertificate(
        formData,
        JSON.stringify(validSnags)
      );
      if (res.success) {
        onClose();
      } else {
        setError(res.error || "Failed to create Taking-Over Certificate");
      }
    });
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/80 backdrop-blur-xs overflow-y-auto">
      <div className="relative w-full max-w-4xl my-8 bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden">
        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 py-4 bg-gradient-to-r from-blue-900 via-indigo-900 to-slate-900 text-white">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-600/30 rounded-lg border border-blue-400/30">
              <Award className="w-5 h-5 text-amber-400" />
            </div>
            <div>
              <h2 className="text-base font-bold">
                Issue Taking-Over Certificate (Form Model TOC-01 / OF-070)
              </h2>
              <p className="text-xs text-blue-200 font-medium">
                FIDIC Cl. 10 / ERA Standard Specifications • Substantial Completion & 50% Retention Release
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 hover:bg-white/10 text-slate-300 hover:text-white rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div className="mx-6 mt-4 p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {/* Section 1: Contract & Scope Details */}
          <div className="space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-2">
              <Building2 className="w-3.5 h-3.5 text-blue-600" />
              1. Contract Identification & Taking-Over Scope
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Contract / Project
                </label>
                <select
                  value={contractId}
                  onChange={(e) => setContractId(e.target.value)}
                  className="w-full text-xs px-3 py-2 border border-slate-300 rounded-lg bg-white focus:outline-hidden focus:ring-2 focus:ring-blue-500 font-medium"
                >
                  {contracts.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.contractNo} — {c.title} ({c.clientName})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Taking-Over Scope Type
                </label>
                <select
                  value={takingOverScope}
                  onChange={(e) => setTakingOverScope(e.target.value)}
                  className="w-full text-xs px-3 py-2 border border-slate-300 rounded-lg bg-white focus:outline-hidden focus:ring-2 focus:ring-blue-500 font-medium"
                >
                  <option value="WHOLE_WORKS">Whole of the Works (FIDIC 10.1)</option>
                  <option value="SECTION_A">Section A (Km 0+000 - Km 14+750)</option>
                  <option value="SECTION_B">Section B (Superstructure & Decking)</option>
                  <option value="PARTIAL_FACILITY">Partial Handover / Facility Unit</option>
                </select>
              </div>

              <div className="md:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Scope Description of Substantially Completed Works
                </label>
                <input
                  type="text"
                  value={scopeDescription}
                  onChange={(e) => setScopeDescription(e.target.value)}
                  required
                  placeholder="e.g. Main Bridge Substructure, Superstructure & Dual 1.5km Approach Roads"
                  className="w-full text-xs px-3 py-2 border border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Chainage / Location Extent
                </label>
                <input
                  type="text"
                  value={sectionChainage}
                  onChange={(e) => setSectionChainage(e.target.value)}
                  placeholder="e.g. Km 0+000 - Km 14+750"
                  className="w-full text-xs px-3 py-2 border border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Completion Date (Gregorian)
                  </label>
                  <input
                    type="date"
                    value={completionDate}
                    onChange={(e) => setCompletionDate(e.target.value)}
                    required
                    className="w-full text-xs px-3 py-2 border border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-blue-500 font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Date (Ethiopian / ዓ.ም)
                  </label>
                  <input
                    type="text"
                    value={completionDateEth}
                    onChange={(e) => setCompletionDateEth(e.target.value)}
                    placeholder="መስከረም 25, 2017 ዓ.ም"
                    className="w-full text-xs px-3 py-2 border border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-blue-500 font-medium"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Section 2: Financial Valuation & Retention Moiety Release (FIDIC 14.9) */}
          <div className="space-y-4 pt-4 border-t border-slate-200">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-2">
              <DollarSign className="w-3.5 h-3.5 text-emerald-600" />
              2. Substantial Valuation & 50% Retention Moiety Release (Cl. 14.9)
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 bg-slate-50 p-4 rounded-xl border border-slate-200">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Works Certified Value (ETB)
                </label>
                <input
                  type="number"
                  step="any"
                  value={contractValue}
                  onChange={(e) => handleContractValueChange(Number(e.target.value))}
                  required
                  className="w-full text-xs px-3 py-2 border border-slate-300 rounded-lg font-mono font-bold text-slate-900 bg-white"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Accumulated Retention (ETB)
                </label>
                <input
                  type="number"
                  step="any"
                  value={retentionTotal}
                  onChange={(e) => setRetentionTotal(Number(e.target.value))}
                  required
                  className="w-full text-xs px-3 py-2 border border-slate-300 rounded-lg font-mono font-bold text-blue-800 bg-white"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-emerald-700 mb-1">
                  1st 50% Release (ETB)
                </label>
                <input
                  type="number"
                  step="any"
                  value={retention50Release}
                  onChange={(e) => setRetention50Release(Number(e.target.value))}
                  required
                  className="w-full text-xs px-3 py-2 border border-emerald-400 rounded-lg font-mono font-bold text-emerald-700 bg-emerald-50/50"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  2nd 50% Held for DNP (ETB)
                </label>
                <div className="w-full text-xs px-3 py-2 border border-slate-200 rounded-lg font-mono font-bold text-slate-600 bg-slate-100 flex items-center">
                  {(retentionTotal - retention50Release).toLocaleString()} ETB
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3 text-[11px] text-slate-500 bg-blue-50/70 p-3 rounded-lg border border-blue-200/60">
              <ShieldCheck className="w-4 h-4 text-blue-600 shrink-0" />
              <span>
                FIDIC Cl. 14.9 Rule: Upon issuance of the Taking-Over Certificate, the first half (50%) of the Retention Money shall be certified by the Engineer and paid to the Contractor. The second half remains retained until expiry of the 365-day Defects Notification Period.
              </span>
            </div>
          </div>

          {/* Section 3: Joint Inspection Committee Signatories */}
          <div className="space-y-4 pt-4 border-t border-slate-200">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-2">
              <UserCheck className="w-3.5 h-3.5 text-indigo-600" />
              3. Joint Handover Inspection Committee
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Contractor Project Manager
                </label>
                <input
                  type="text"
                  value={contractorRep}
                  onChange={(e) => setContractorRep(e.target.value)}
                  className="w-full text-xs px-3 py-2 border border-slate-300 rounded-lg font-medium"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Supervising Consultant (Resident Engineer)
                </label>
                <input
                  type="text"
                  value={supervisingEng}
                  onChange={(e) => setSupervisingEng(e.target.value)}
                  className="w-full text-xs px-3 py-2 border border-slate-300 rounded-lg font-medium"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Employer Representative (ERA / AACRA Director)
                </label>
                <input
                  type="text"
                  value={employerRep}
                  onChange={(e) => setEmployerRep(e.target.value)}
                  className="w-full text-xs px-3 py-2 border border-slate-300 rounded-lg font-medium"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Regional Infrastructure Authority Representative
                </label>
                <input
                  type="text"
                  value={authorityRep}
                  onChange={(e) => setAuthorityRep(e.target.value)}
                  className="w-full text-xs px-3 py-2 border border-slate-300 rounded-lg font-medium"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Joint Inspection Findings & Handover Endorsement Remarks
              </label>
              <textarea
                value={handoverNotes}
                onChange={(e) => setHandoverNotes(e.target.value)}
                rows={2}
                className="w-full text-xs px-3 py-2 border border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-blue-500 font-medium"
              />
            </div>
          </div>

          {/* Section 4: Initial Punch List / Snag Items */}
          <div className="space-y-4 pt-4 border-t border-slate-200">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-2">
                  <ClipboardCheck className="w-3.5 h-3.5 text-amber-600" />
                  4. Annexed Snagging & Punch List Register ({snags.length} Items)
                </h3>
                <p className="text-[11px] text-slate-500">
                  Minor outstanding works to be completed during the Defects Notification Period.
                </p>
              </div>
              <button
                type="button"
                onClick={handleAddSnag}
                className="px-3 py-1 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-300 rounded-lg text-xs font-bold flex items-center gap-1 shadow-2xs"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Snag Row</span>
              </button>
            </div>

            <div className="space-y-3">
              {snags.map((snag, idx) => (
                <div
                  key={idx}
                  className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-2 relative"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-blue-900 bg-blue-100 px-2 py-0.5 rounded-full">
                      Item #{idx + 1}
                    </span>
                    {snags.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveSnag(idx)}
                        className="text-red-500 hover:text-red-700 text-xs font-bold"
                      >
                        Remove
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                    <div className="md:col-span-2">
                      <input
                        type="text"
                        placeholder="Defect Description / Outstanding Item"
                        value={snag.description}
                        onChange={(e) =>
                          handleUpdateSnag(idx, "description", e.target.value)
                        }
                        className="w-full text-xs px-2.5 py-1.5 border border-slate-300 rounded-lg bg-white"
                      />
                    </div>
                    <div>
                      <input
                        type="text"
                        placeholder="Location / Chainage"
                        value={snag.location}
                        onChange={(e) =>
                          handleUpdateSnag(idx, "location", e.target.value)
                        }
                        className="w-full text-xs px-2.5 py-1.5 border border-slate-300 rounded-lg bg-white"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                    <div>
                      <select
                        value={snag.responsibleTrade}
                        onChange={(e) =>
                          handleUpdateSnag(idx, "responsibleTrade", e.target.value)
                        }
                        className="w-full text-xs px-2.5 py-1.5 border border-slate-300 rounded-lg bg-white"
                      >
                        <option value="STRUCTURAL">Structural Concrete & Steel</option>
                        <option value="DRAINAGE">Culverts & Drainage Works</option>
                        <option value="ROAD_MARKING">Road Markings & Signage</option>
                        <option value="ELECTRICAL">Lighting & Electrical</option>
                        <option value="FINISHING">Finishing & Landscaping</option>
                      </select>
                    </div>
                    <div>
                      <input
                        type="date"
                        value={snag.targetRectificationDate}
                        onChange={(e) =>
                          handleUpdateSnag(idx, "targetRectificationDate", e.target.value)
                        }
                        className="w-full text-xs px-2.5 py-1.5 border border-slate-300 rounded-lg bg-white font-mono"
                      />
                    </div>
                    <div>
                      <input
                        type="text"
                        placeholder="Remarks / Rectification Instruction"
                        value={snag.remarks || ""}
                        onChange={(e) =>
                          handleUpdateSnag(idx, "remarks", e.target.value)
                        }
                        className="w-full text-xs px-2.5 py-1.5 border border-slate-300 rounded-lg bg-white"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Modal Footer */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              disabled={isPending}
              className="px-4 py-2 border border-slate-300 hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-bold transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isPending}
              className="px-6 py-2 bg-gradient-to-r from-blue-700 to-indigo-700 hover:from-blue-600 hover:to-indigo-600 text-white rounded-xl text-xs font-bold shadow-md hover:shadow-lg transition-all flex items-center gap-2"
            >
              {isPending ? (
                <>
                  <Clock className="w-3.5 h-3.5 animate-spin" />
                  <span>Generating Certificate...</span>
                </>
              ) : (
                <>
                  <Award className="w-3.5 h-3.5" />
                  <span>Issue Model TOC-01 Certificate</span>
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
// 2. OFFICIAL PRINT MODAL (MODEL TOC-01 / OF/AGA/CON/070)
// -------------------------------------------------------------
export function OfficialTakingOverPrintModal({
  isOpen,
  onClose,
  certificate,
}: {
  isOpen: boolean;
  onClose: () => void;
  certificate: any;
}) {
  const settings = useCompanySettings();
  if (!isOpen || !certificate) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/80 backdrop-blur-xs overflow-y-auto print:p-0 print:bg-white print:static">
      <div className="relative w-full max-w-4xl my-8 bg-white text-slate-900 rounded-2xl shadow-2xl border border-slate-200 overflow-hidden print:border-none print:shadow-none print:m-0 print:w-full print:rounded-none">
        {/* Modal Controls (Hidden in Print) */}
        <div className="flex items-center justify-between px-6 py-3 bg-slate-900 text-white print:hidden">
          <div className="flex items-center gap-2 text-xs font-semibold">
            <Printer className="w-4 h-4 text-blue-400" />
            <span>Official Print Preview - Form Model TOC-01 ({certificate.docRef})</span>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={() => window.print()}
              className="px-4 py-1.5 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 shadow-sm"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print Taking-Over Sheet</span>
            </button>
            <button
              onClick={onClose}
              className="p-1 hover:bg-slate-800 text-slate-400 hover:text-white rounded-lg"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* PRINTABLE OFFICIAL SHEET */}
        <div className="p-8 space-y-6 bg-white font-sans text-xs">
          {/* Header Block with dynamic CompanyLogo */}
          <div className="border-2 border-slate-900 p-4 rounded-xl flex items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <CompanyLogo size={64} className="rounded-lg border border-slate-200 p-1" />
              <div>
                <h1 className="text-sm font-black uppercase tracking-wider text-slate-900">
                  {settings.companyNameEn}
                </h1>
                <h2 className="text-xs font-bold text-slate-700">
                  {settings.companyNameAm}
                </h2>
                <p className="text-[10px] text-slate-500 font-medium">
                  Engineering Commercial & Contract Administration Department • {settings.address}
                </p>
              </div>
            </div>

            <div className="text-right border-l-2 border-slate-900 pl-4 space-y-0.5">
              <div className="text-[10px] font-bold uppercase text-slate-500">Document Control</div>
              <div className="font-mono font-black text-xs text-blue-700">{certificate.docRef}</div>
              <div className="text-[10px] font-semibold text-slate-600">Model: {certificate.formCode}</div>
              <div className="font-mono font-bold text-xs text-slate-900">{certificate.certificateNo}</div>
              <div className="text-[9px] text-slate-400">Issue: 01 • Status: {certificate.status}</div>
            </div>
          </div>

          {/* Title Banner */}
          <div className="text-center py-2.5 bg-slate-100 border-y-2 border-slate-900">
            <h2 className="text-sm font-black uppercase tracking-wide text-slate-900">
              TAKING-OVER CERTIFICATE (FIDIC CLAUSE 10 / ERA STANDARD SPECIFICATIONS)
            </h2>
            <p className="text-xs font-bold text-slate-700">
              የጊዜያዊ ርክክብ እና ስራ ማጠናቀቂያ ሰነድ
            </p>
          </div>

          {/* Project & Contract Metadata */}
          <div className="grid grid-cols-2 gap-4 border border-slate-300 p-3.5 rounded-lg bg-slate-50/50">
            <div className="space-y-1.5">
              <div>
                <span className="font-bold text-slate-600">Project Name:</span>{" "}
                <span className="font-semibold text-slate-900">{certificate.project?.name || certificate.contract?.title}</span>
              </div>
              <div>
                <span className="font-bold text-slate-600">Project Code:</span>{" "}
                <span className="font-mono text-slate-900">{certificate.project?.code || "PRJ-AGA"}</span>
              </div>
              <div>
                <span className="font-bold text-slate-600">Contract Number:</span>{" "}
                <span className="font-mono font-bold text-slate-900">{certificate.contract?.contractNo}</span>
              </div>
              <div>
                <span className="font-bold text-slate-600">Employer / Client:</span>{" "}
                <span className="text-slate-900">{certificate.contract?.clientName}</span>
              </div>
              <div>
                <span className="font-bold text-slate-600">Contractor:</span>{" "}
                <span className="font-semibold text-slate-900">Main Contractor</span>
              </div>
            </div>

            <div className="space-y-1.5">
              <div>
                <span className="font-bold text-slate-600">Taking-Over Scope:</span>{" "}
                <span className="font-bold text-blue-800">{certificate.takingOverScope.replace(/_/g, " ")}</span>
              </div>
              <div>
                <span className="font-bold text-slate-600">Chainage / Bounds:</span>{" "}
                <span className="font-mono text-slate-900">{certificate.sectionChainage || "Full Project Extent"}</span>
              </div>
              <div>
                <span className="font-bold text-slate-600">Substantial Completion:</span>{" "}
                <span className="font-mono font-bold text-slate-900">{formatDeterministicDate(certificate.substantialCompletionDate)}</span>{" "}
                {certificate.completionDateEth && <span className="text-slate-600 font-medium">({certificate.completionDateEth})</span>}
              </div>
              <div>
                <span className="font-bold text-slate-600">DNP Duration:</span>{" "}
                <span className="font-bold text-slate-900">{certificate.dnpDays} Calendar Days</span>
              </div>
              <div>
                <span className="font-bold text-slate-600">DNP Expiry Date:</span>{" "}
                <span className="font-mono font-bold text-amber-700">{formatDeterministicDate(certificate.dnpExpiryDate)}</span>
              </div>
            </div>
          </div>

          {/* Description of Works Handed Over */}
          <div className="border border-slate-300 p-3 rounded-lg bg-white space-y-1">
            <div className="text-[10px] font-bold uppercase text-slate-500">
              Description of Substantially Completed Works & Facilities
            </div>
            <p className="text-slate-800 leading-relaxed font-medium">
              {certificate.scopeDescription}
            </p>
          </div>

          {/* FIDIC Clause 10 Certification Statement */}
          <div className="p-3 bg-blue-50/70 border border-blue-200 rounded-lg text-slate-800 leading-relaxed space-y-1 text-[11px]">
            <div className="font-bold text-blue-900 uppercase">
              Formal Certificate of Substantial Completion & Taking-Over
            </div>
            <p>
              In accordance with <strong>FIDIC Conditions of Contract (1999 Red/Pink Book) Clause 10.1 (Taking-Over of the Works and Sections)</strong> and <strong>ERA Standard Technical Specifications</strong>, the Joint Inspection Committee confirms that the Works have reached Substantial Completion on the date certified above. Possession and operational care of the Works are hereby handed over to the Employer, subject to the Contractor rectifying the annexed punch list items and fulfilling all warranty obligations throughout the Defects Notification Period under Clause 11.
            </p>
          </div>

          {/* Financial Substantial Completion & Retention Release Matrix (FIDIC 14.9) */}
          <div>
            <div className="text-[10px] font-bold uppercase text-slate-500 mb-1.5 flex items-center justify-between">
              <span>Financial Substantial Completion & Retention Money Moiety (FIDIC Clause 14.9)</span>
              <span className="text-[9px] text-slate-400">All Figures in Ethiopian Birr (ETB)</span>
            </div>
            <table className="w-full border-collapse border border-slate-300 text-[11px]">
              <thead>
                <tr className="bg-slate-100 text-slate-700">
                  <th className="border border-slate-300 px-3 py-2 text-left">Financial Milestone Component</th>
                  <th className="border border-slate-300 px-3 py-2 text-center">Governing Clause</th>
                  <th className="border border-slate-300 px-3 py-2 text-center">Percentage</th>
                  <th className="border border-slate-300 px-3 py-2 text-right">Certified Amount (ETB)</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className="border border-slate-300 px-3 py-2 font-medium">
                    Total Value of Works Substantially Completed & Taken Over
                  </td>
                  <td className="border border-slate-300 px-3 py-2 text-center font-mono">FIDIC 10.1</td>
                  <td className="border border-slate-300 px-3 py-2 text-center">100.0%</td>
                  <td className="border border-slate-300 px-3 py-2 text-right font-mono font-bold">
                    {Number(certificate.totalCertifiedContractValue).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </td>
                </tr>
                <tr>
                  <td className="border border-slate-300 px-3 py-2 font-medium">
                    Cumulative Retention Money Withheld
                  </td>
                  <td className="border border-slate-300 px-3 py-2 text-center font-mono">FIDIC 14.3</td>
                  <td className="border border-slate-300 px-3 py-2 text-center">5.0%</td>
                  <td className="border border-slate-300 px-3 py-2 text-right font-mono text-slate-700">
                    {Number(certificate.retentionTotalWithheld).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </td>
                </tr>
                <tr className="bg-emerald-50/70 font-bold text-emerald-900">
                  <td className="border border-slate-300 px-3 py-2">
                    First 50% Moiety Retention Released upon Taking-Over
                  </td>
                  <td className="border border-slate-300 px-3 py-2 text-center font-mono">FIDIC 14.9</td>
                  <td className="border border-slate-300 px-3 py-2 text-center text-emerald-700">50.0%</td>
                  <td className="border border-slate-300 px-3 py-2 text-right font-mono text-emerald-800">
                    {Number(certificate.retention50ReleaseSum).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </td>
                </tr>
                <tr className="bg-slate-50 text-slate-700">
                  <td className="border border-slate-300 px-3 py-2 font-medium">
                    Second 50% Moiety Retained during 365-Day DNP
                  </td>
                  <td className="border border-slate-300 px-3 py-2 text-center font-mono">FIDIC 14.9 / 11.9</td>
                  <td className="border border-slate-300 px-3 py-2 text-center">50.0%</td>
                  <td className="border border-slate-300 px-3 py-2 text-right font-mono text-slate-600">
                    {Number(certificate.retentionBalanceRemaining).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Annexed Outstanding Works & Snagging List */}
          <div>
            <div className="text-[10px] font-bold uppercase text-slate-500 mb-1.5 flex items-center justify-between">
              <span>Annex A: Outstanding Works & Snagging / Punch List Register</span>
              <span className="text-[9px] text-slate-400">{certificate.snagListItems?.length || 0} Registered Defects</span>
            </div>
            <table className="w-full border-collapse border border-slate-300 text-[10px]">
              <thead>
                <tr className="bg-slate-100 text-slate-700">
                  <th className="border border-slate-300 px-2 py-1.5 text-center w-10">Item</th>
                  <th className="border border-slate-300 px-2 py-1.5 text-left">Defect / Outstanding Item Description</th>
                  <th className="border border-slate-300 px-2 py-1.5 text-left">Location / Chainage</th>
                  <th className="border border-slate-300 px-2 py-1.5 text-center">Trade</th>
                  <th className="border border-slate-300 px-2 py-1.5 text-center">Target Date</th>
                  <th className="border border-slate-300 px-2 py-1.5 text-center">Status</th>
                </tr>
              </thead>
              <tbody>
                {certificate.snagListItems && certificate.snagListItems.length > 0 ? (
                  certificate.snagListItems.map((snag: any, idx: number) => (
                    <tr key={snag.id || idx}>
                      <td className="border border-slate-300 px-2 py-1.5 text-center font-mono font-bold">
                        {snag.itemNo || idx + 1}
                      </td>
                      <td className="border border-slate-300 px-2 py-1.5 font-medium text-slate-900">
                        {snag.description}
                      </td>
                      <td className="border border-slate-300 px-2 py-1.5 text-slate-600">
                        {snag.location}
                      </td>
                      <td className="border border-slate-300 px-2 py-1.5 text-center font-mono">
                        {snag.responsibleTrade}
                      </td>
                      <td className="border border-slate-300 px-2 py-1.5 text-center font-mono">
                        {formatDeterministicDate(snag.targetRectificationDate)}
                      </td>
                      <td className="border border-slate-300 px-2 py-1.5 text-center font-bold">
                        <span
                          className={`px-1.5 py-0.5 rounded text-[9px] ${
                            snag.status === "VERIFIED_BY_ENGINEER"
                              ? "bg-emerald-100 text-emerald-800"
                              : snag.status === "RECTIFIED"
                              ? "bg-blue-100 text-blue-800"
                              : "bg-amber-100 text-amber-800"
                          }`}
                        >
                          {snag.status}
                        </span>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={6} className="border border-slate-300 px-3 py-2 text-center text-slate-400 italic">
                      Zero outstanding snag items reported upon joint committee inspection.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Cryptographic Document Security Seal */}
          <div className="pt-2">
            <DocumentSecuritySeal
              documentRef={certificate.certificateNo}
              documentType="MODEL_TOC_01"
              securityToken={`AGA-SEC-${certificate.certificateNo.replace(/[^A-Z0-9]/g, "")}`}
              securityHash={certificate.securityHash}
              issueDate={certificate.substantialCompletionDate}
            />
          </div>

          {/* Quadripartite Joint Inspection Committee Sign-Off Matrix */}
          <div>
            <div className="text-[10px] font-bold uppercase text-slate-400 mb-2">
              Official Quadripartite Handover Committee Endorsement & Sign-Off Matrix
            </div>
            <div className="grid grid-cols-4 gap-2 border border-slate-300 rounded-lg p-3 text-center">
              {/* Signatory 1: Contractor PM */}
              <div className="space-y-2 border-r border-slate-200 pr-2">
                <div className="text-[9px] font-bold text-slate-500 uppercase">
                  Contractor Project Manager
                </div>
                <div className="h-10 border-b border-dashed border-slate-300 flex items-end justify-center pb-1">
                  <span className="font-serif italic text-slate-700 text-xs">Dawit Tadesse</span>
                </div>
                <div>
                  <div className="font-bold text-[10px] text-slate-900 leading-tight">
                    {certificate.contractorRepresentative}
                  </div>
                  <div className="text-[9px] text-slate-500">Main Contractor</div>
                </div>
              </div>

              {/* Signatory 2: Resident Consultant Engineer */}
              <div className="space-y-2 border-r border-slate-200 pr-2">
                <div className="text-[9px] font-bold text-slate-500 uppercase">
                  Supervising Consultant Engineer
                </div>
                <div className="h-10 border-b border-dashed border-slate-300 flex items-end justify-center pb-1">
                  <span className="font-serif italic text-slate-700 text-xs">Fikru Haile</span>
                </div>
                <div>
                  <div className="font-bold text-[10px] text-slate-900 leading-tight">
                    {certificate.supervisingConsultant}
                  </div>
                  <div className="text-[9px] text-slate-500">Resident Engineer</div>
                </div>
              </div>

              {/* Signatory 3: Employer Director */}
              <div className="space-y-2 border-r border-slate-200 pr-2">
                <div className="text-[9px] font-bold text-slate-500 uppercase">
                  Employer Representative
                </div>
                <div className="h-10 border-b border-dashed border-slate-300 flex items-end justify-center pb-1">
                  <span className="font-serif italic text-slate-700 text-xs">Getachew Molla</span>
                </div>
                <div>
                  <div className="font-bold text-[10px] text-slate-900 leading-tight">
                    {certificate.employerRepresentative}
                  </div>
                  <div className="text-[9px] text-slate-500">ERA / AACRA Director</div>
                </div>
              </div>

              {/* Signatory 4: Regional Authority */}
              <div className="space-y-2">
                <div className="text-[9px] font-bold text-slate-500 uppercase">
                  Regional Infrastructure Authority
                </div>
                <div className="h-10 border-b border-dashed border-slate-300 flex items-end justify-center pb-1">
                  <span className="font-serif italic text-slate-700 text-xs">Mesfin Assefa</span>
                </div>
                <div>
                  <div className="font-bold text-[10px] text-slate-900 leading-tight">
                    {certificate.authorityRepresentative || "Regional Bureau"}
                  </div>
                  <div className="text-[9px] text-slate-500">Authorized Inspector</div>
                </div>
              </div>
            </div>
          </div>

          {/* Institutional Circular Seal Representation */}
          <div className="pt-2 flex items-center justify-between text-[9px] text-slate-500 border-t border-slate-200">
            <div className="flex items-center gap-2">
              <CompanyLogo size={14} className="rounded-full shadow-xs" />
              <span>Powered by AGA ERP • Specialized Construction ERP • Document ID: {certificate.id}</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="inline-block w-2 h-2 rounded-full bg-emerald-500"></span>
              <span>Substantial Completion Handover Validated Under Ethiopian Construction Law</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// -------------------------------------------------------------
// 3. SNAG / PUNCH LIST MANAGEMENT MODAL
// -------------------------------------------------------------
export function SnagListModal({
  isOpen,
  onClose,
  certificate,
}: {
  isOpen: boolean;
  onClose: () => void;
  certificate: any;
}) {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  // New snag inputs
  const [description, setDescription] = useState("");
  const [location, setLocation] = useState("");
  const [trade, setTrade] = useState("STRUCTURAL");
  const [targetDate, setTargetDate] = useState(
    new Date(Date.now() + 14 * 86400000).toISOString().split("T")[0]
  );
  const [remarks, setRemarks] = useState("");

  if (!isOpen || !certificate) return null;

  const handleAddSnag = (e: React.FormEvent) => {
    e.preventDefault();
    if (!description.trim()) return;

    const nextItemNo = (certificate.snagListItems?.length || 0) + 1;
    const formData = new FormData();
    formData.append("takingOverCertificateId", certificate.id);
    formData.append("itemNo", String(nextItemNo));
    formData.append("description", description);
    formData.append("location", location || "Site General");
    formData.append("responsibleTrade", trade);
    formData.append("targetRectificationDate", targetDate);
    formData.append("status", "PENDING");
    if (remarks) formData.append("remarks", remarks);

    startTransition(async () => {
      const res = await addSnagItem(formData);
      if (res.success) {
        setDescription("");
        setLocation("");
        setRemarks("");
      } else {
        setError(res.error || "Failed to add snag item");
      }
    });
  };

  const handleStatusChange = (snagId: string, status: string) => {
    startTransition(async () => {
      const res = await resolveSnagItem(snagId, status);
      if (!res.success) {
        setError(res.error || "Failed to update snag item status");
      }
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/80 backdrop-blur-xs overflow-y-auto">
      <div className="relative w-full max-w-4xl my-8 bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 bg-slate-900 text-white">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-amber-500/20 rounded-lg border border-amber-400/30">
              <ClipboardCheck className="w-5 h-5 text-amber-400" />
            </div>
            <div>
              <h2 className="text-base font-bold">
                Punch List & Snagging Matrix • {certificate.certificateNo}
              </h2>
              <p className="text-xs text-slate-300">
                {certificate.scopeDescription} ({certificate.snagListItems?.length || 0} Total Items)
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 hover:bg-white/10 text-slate-300 hover:text-white rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div className="mx-6 mt-4 p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
            <span>{error}</span>
          </div>
        )}

        <div className="p-6 space-y-6">
          {/* Add New Snag Form */}
          <form
            onSubmit={handleAddSnag}
            className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-3"
          >
            <div className="text-xs font-bold uppercase text-slate-600 flex items-center gap-2">
              <Plus className="w-3.5 h-3.5 text-blue-600" />
              <span>Record New Punch List Item</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div className="md:col-span-2">
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Defect Description
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Scrape and touch up bridge parapet epoxy coating"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full text-xs px-3 py-2 border border-slate-300 rounded-lg bg-white"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Location / Chainage
                </label>
                <input
                  type="text"
                  placeholder="e.g. Pier P-03 / Km 14+300"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  className="w-full text-xs px-3 py-2 border border-slate-300 rounded-lg bg-white"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Responsible Trade
                </label>
                <select
                  value={trade}
                  onChange={(e) => setTrade(e.target.value)}
                  className="w-full text-xs px-3 py-2 border border-slate-300 rounded-lg bg-white"
                >
                  <option value="STRUCTURAL">Structural Concrete & Steel</option>
                  <option value="DRAINAGE">Culverts & Drainage Works</option>
                  <option value="ROAD_MARKING">Road Markings & Signage</option>
                  <option value="ELECTRICAL">Lighting & Electrical</option>
                  <option value="FINISHING">Finishing & Landscaping</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Target Rectification Date
                </label>
                <input
                  type="date"
                  required
                  value={targetDate}
                  onChange={(e) => setTargetDate(e.target.value)}
                  className="w-full text-xs px-3 py-2 border border-slate-300 rounded-lg bg-white font-mono"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Rectification Instructions / Notes
                </label>
                <input
                  type="text"
                  placeholder="e.g. Engineer inspection required upon finish"
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  className="w-full text-xs px-3 py-2 border border-slate-300 rounded-lg bg-white"
                />
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={isPending}
                className="px-4 py-1.5 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 shadow-xs transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add to Punch List</span>
              </button>
            </div>
          </form>

          {/* List of Existing Snags */}
          <div className="space-y-3">
            <div className="text-xs font-bold uppercase text-slate-600">
              Outstanding & Verified Defects ({certificate.snagListItems?.length || 0})
            </div>

            <div className="border border-slate-200 rounded-xl overflow-hidden divide-y divide-slate-100">
              {certificate.snagListItems && certificate.snagListItems.length > 0 ? (
                certificate.snagListItems.map((item: any) => (
                  <div key={item.id} className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-slate-50 transition-colors">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-xs text-blue-700 bg-blue-50 px-2 py-0.5 rounded">
                          #{item.itemNo}
                        </span>
                        <span className="font-bold text-xs text-slate-900">
                          {item.description}
                        </span>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                            item.status === "VERIFIED_BY_ENGINEER"
                              ? "bg-emerald-100 text-emerald-800"
                              : item.status === "RECTIFIED"
                              ? "bg-blue-100 text-blue-800"
                              : "bg-amber-100 text-amber-800"
                          }`}
                        >
                          {item.status}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-500">
                        <span className="flex items-center gap-1">
                          <MapPin className="w-3 h-3 text-slate-400" />
                          {item.location}
                        </span>
                        <span className="flex items-center gap-1">
                          <Wrench className="w-3 h-3 text-slate-400" />
                          {item.responsibleTrade}
                        </span>
                        <span className="flex items-center gap-1">
                          <Clock className="w-3 h-3 text-slate-400" />
                          Due: {formatDeterministicDate(item.targetRectificationDate)}
                        </span>
                        {item.verifiedBy && (
                          <span className="flex items-center gap-1 text-emerald-700 font-semibold">
                            <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                            Verified by: {item.verifiedBy}
                          </span>
                        )}
                      </div>

                      {item.remarks && (
                        <div className="text-[11px] text-slate-600 italic">
                          Notes: {item.remarks}
                        </div>
                      )}
                    </div>

                    {/* Status Action Buttons */}
                    <div className="flex items-center gap-2 shrink-0">
                      {item.status !== "RECTIFIED" && item.status !== "VERIFIED_BY_ENGINEER" && (
                        <button
                          onClick={() => handleStatusChange(item.id, "RECTIFIED")}
                          disabled={isPending}
                          className="px-2.5 py-1 bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 rounded-lg text-xs font-bold transition-colors"
                        >
                          Mark Rectified
                        </button>
                      )}
                      {item.status !== "VERIFIED_BY_ENGINEER" && (
                        <button
                          onClick={() => handleStatusChange(item.id, "VERIFIED_BY_ENGINEER")}
                          disabled={isPending}
                          className="px-2.5 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 rounded-lg text-xs font-bold transition-colors flex items-center gap-1"
                        >
                          <Check className="w-3 h-3" />
                          <span>Verify (Engineer)</span>
                        </button>
                      )}
                      <button
                        onClick={() => {
                          if (confirm("Are you sure you want to delete this punch list item?")) {
                            startTransition(async () => {
                              const res = await deleteSnagItem(item.id);
                              if (!res.success) {
                                setError(res.error || "Failed to delete snag item");
                              }
                            });
                          }
                        }}
                        disabled={isPending}
                        title="Delete Snag Item"
                        className="p-1 hover:bg-red-50 text-red-500 rounded transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))
              ) : (
                <div className="p-8 text-center text-xs text-slate-400 italic">
                  No punch list items registered for this Taking-Over Certificate.
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex justify-end px-6 py-4 bg-slate-50 border-t border-slate-200">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-xl text-xs font-bold transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

// -------------------------------------------------------------
// 4. UPDATE TAKING-OVER STATUS MODAL
// -------------------------------------------------------------
export function UpdateTakingOverStatusModal({
  isOpen,
  onClose,
  certificate,
}: {
  isOpen: boolean;
  onClose: () => void;
  certificate: any;
}) {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState(certificate?.status || "COMMITTEE_INSPECTED");
  const [notes, setNotes] = useState(certificate?.handoverNotes || "");

  if (!isOpen || !certificate) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    startTransition(async () => {
      const res = await updateTakingOverStatus(certificate.id, status, notes);
      if (res.success) {
        onClose();
      } else {
        setError(res.error || "Failed to update status");
      }
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/80 backdrop-blur-xs overflow-y-auto">
      <div className="relative w-full max-w-md bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 bg-slate-900 text-white">
          <div className="flex items-center gap-3">
            <Award className="w-5 h-5 text-amber-400" />
            <h2 className="text-sm font-bold">
              Update Taking-Over Status • {certificate.certificateNo}
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-1 hover:bg-white/10 text-slate-300 hover:text-white rounded-lg"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div className="mx-6 mt-4 p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Handover Lifecycle Stage
            </label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="w-full text-xs px-3 py-2 border border-slate-300 rounded-lg bg-white font-medium"
            >
              <option value="APPLICATION_SUBMITTED">1. Application Submitted by Contractor</option>
              <option value="COMMITTEE_INSPECTED">2. Committee Inspected & Punch List Established</option>
              <option value="ENGINEER_CERTIFIED">3. Resident Engineer Formally Certified</option>
              <option value="CLIENT_ACCEPTED">4. Employer Accepted & Works Operational</option>
              <option value="DNP_ACTIVE">5. DNP Active (365-Day Warranty Period Running)</option>
              <option value="FINAL_HANDOVER_COMPLETE">6. Final Handover Complete (DNP Concluded)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Handover Remarks & Progress Notes
            </label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={3}
              placeholder="e.g. Punch list items verified by Consultant. Initial 50% retention released under IPC-009."
              className="w-full text-xs px-3 py-2 border border-slate-300 rounded-lg"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={isPending}
              className="px-4 py-2 border border-slate-300 hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-bold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isPending}
              className="px-5 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold shadow-md transition-colors"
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
// 5. DELETE TAKING-OVER CERTIFICATE MODAL
// -------------------------------------------------------------
export function DeleteTakingOverModal({
  isOpen,
  onClose,
  certificate,
}: {
  isOpen: boolean;
  onClose: () => void;
  certificate: any;
}) {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  if (!isOpen || !certificate) return null;

  const handleDelete = () => {
    setError(null);
    startTransition(async () => {
      const res = await deleteTakingOverCertificate(certificate.id);
      if (res.success) {
        onClose();
      } else {
        setError(res.error || "Failed to delete certificate");
      }
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/80 backdrop-blur-xs">
      <div className="relative w-full max-w-md bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden">
        <div className="p-6 text-center space-y-4">
          <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center mx-auto text-red-600">
            <AlertTriangle className="w-6 h-6" />
          </div>

          <div>
            <h3 className="text-base font-bold text-slate-900">
              Delete Taking-Over Certificate?
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              Are you sure you want to delete certificate{" "}
              <span className="font-mono font-bold text-slate-800">
                {certificate.certificateNo}
              </span>
              ? This will remove all associated punch list records and cannot be undone.
            </p>
          </div>

          {error && (
            <div className="p-2.5 bg-red-50 border border-red-200 rounded-lg text-xs text-red-700">
              {error}
            </div>
          )}

          <div className="flex justify-center gap-3 pt-2">
            <button
              onClick={onClose}
              disabled={isPending}
              className="px-4 py-2 border border-slate-300 hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-bold"
            >
              Cancel
            </button>
            <button
              onClick={handleDelete}
              disabled={isPending}
              className="px-5 py-2 bg-red-600 hover:bg-red-500 text-white rounded-xl text-xs font-bold shadow-md transition-colors"
            >
              {isPending ? "Deleting..." : "Confirm Delete"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// -------------------------------------------------------------
// 6. VIEW TAKING-OVER DOSSIER MODAL (MODEL TOC-01 / OF-070)
// -------------------------------------------------------------
export function ViewTakingOverModal({
  isOpen,
  onClose,
  certificate,
  onPrint,
}: {
  isOpen: boolean;
  onClose: () => void;
  certificate: any;
  onPrint?: () => void;
}) {
  if (!isOpen || !certificate) return null;

  const totalContractVal = Number(certificate.totalCertifiedContractValue || 0);
  const release50 = Number(certificate.retention50ReleaseSum || 0);
  const remainingRetention = Number(certificate.retentionBalanceRemaining || 0);
  const dnpDays = certificate.dnpDays || 365;

  const snags = certificate.snagListItems || [];
  const pendingSnags = snags.filter((s: any) => s.status === "PENDING").length;
  const rectifiedSnags = snags.filter(
    (s: any) => s.status === "RECTIFIED" || s.status === "VERIFIED_BY_ENGINEER"
  ).length;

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
                  Taking-Over Certificate Dossier
                </h2>
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-blue-100 text-blue-800 dark:bg-blue-900/50 dark:text-blue-300">
                  {certificate.formCode || "MODEL TOC-01"}
                </span>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                    certificate.status === "FINAL_HANDOVER_COMPLETE"
                      ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-300"
                      : certificate.status === "EMPLOYER_APPROVED"
                      ? "bg-purple-100 text-purple-800 dark:bg-purple-900/50 dark:text-purple-300"
                      : "bg-blue-100 text-blue-800 dark:bg-blue-900/50 dark:text-blue-300"
                  }`}
                >
                  {certificate.status}
                </span>
              </div>
              <p className="text-xs text-slate-500 font-mono mt-0.5">
                Ref: {certificate.certificateNo} • Doc Code: {certificate.docRef || "OF/AGA/CON/070"}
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
          {/* 4 Financial & DNP KPI Cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700">
              <span className="text-[11px] font-medium text-slate-500">Certified Contract Sum</span>
              <div className="text-base font-bold font-mono text-slate-900 dark:text-white mt-0.5">
                ETB {totalContractVal.toLocaleString(undefined, { minimumFractionDigits: 2 })}
              </div>
            </div>
            <div className="p-3.5 rounded-xl bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-800">
              <span className="text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
                50% Retention Released
              </span>
              <div className="text-base font-bold font-mono text-emerald-700 dark:text-emerald-400 mt-0.5">
                ETB {release50.toLocaleString(undefined, { minimumFractionDigits: 2 })}
              </div>
            </div>
            <div className="p-3.5 rounded-xl bg-amber-50/50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800">
              <span className="text-[11px] font-medium text-amber-700 dark:text-amber-400">
                Remaining Retention (DNP)
              </span>
              <div className="text-base font-bold font-mono text-amber-700 dark:text-amber-400 mt-0.5">
                ETB {remainingRetention.toLocaleString(undefined, { minimumFractionDigits: 2 })}
              </div>
            </div>
            <div className="p-3.5 rounded-xl bg-purple-50/50 dark:bg-purple-950/20 border border-purple-200 dark:border-purple-800">
              <span className="text-[11px] font-medium text-purple-700 dark:text-purple-400">DNP Duration</span>
              <div className="text-base font-bold font-mono text-purple-700 dark:text-purple-400 mt-0.5">
                {dnpDays} Days
              </div>
            </div>
          </div>

          {/* Project & Scope Details */}
          <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/40 space-y-3">
            <h3 className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
              Project & Scope of Taking-Over
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div>
                <span className="text-slate-500 block">Project:</span>
                <span className="font-semibold text-slate-900 dark:text-white">
                  {certificate.project?.name || "General Civil Works"} ({certificate.project?.code || "PRJ"})
                </span>
              </div>
              <div>
                <span className="text-slate-500 block">Prime Contract:</span>
                <span className="font-semibold text-slate-900 dark:text-white">
                  {certificate.contract?.title || certificate.contract?.contractNo || "FIDIC Red Book Standard"}
                </span>
              </div>
              <div>
                <span className="text-slate-500 block">Scope Coverage:</span>
                <span className="font-semibold text-slate-900 dark:text-white">
                  {certificate.takingOverScope === "WHOLE_WORKS"
                    ? "Whole of the Works (FIDIC 10.1)"
                    : certificate.takingOverScope === "SECTION_OF_WORKS"
                    ? "Specific Section / Milestone (FIDIC 10.2)"
                    : "Substantial Part / Facility"}
                </span>
              </div>
              <div>
                <span className="text-slate-500 block">Section Chainage / Station:</span>
                <span className="font-semibold font-mono text-slate-900 dark:text-white">
                  {certificate.sectionChainage || "Complete Alignment"}
                </span>
              </div>
              <div className="md:col-span-2">
                <span className="text-slate-500 block">Detailed Scope Description:</span>
                <p className="mt-1 text-slate-700 dark:text-slate-300 leading-relaxed bg-slate-50 dark:bg-slate-800 p-2.5 rounded-lg border border-slate-200 dark:border-slate-700">
                  {certificate.scopeDescription}
                </p>
              </div>
            </div>
          </div>

          {/* Milestones & Statutory Dates */}
          <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/40 space-y-3">
            <h3 className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
              Milestones & Defects Notification Period (DNP)
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
              <div>
                <span className="text-slate-500 block">Substantial Completion Date:</span>
                <span className="font-semibold font-mono text-slate-900 dark:text-white">
                  {formatDeterministicDate(certificate.substantialCompletionDate)}
                </span>
                {certificate.completionDateEth && (
                  <span className="text-[11px] text-slate-400 block font-mono">
                    Eth: {certificate.completionDateEth}
                  </span>
                )}
              </div>
              <div>
                <span className="text-slate-500 block">DNP Expiry Date:</span>
                <span className="font-semibold font-mono text-purple-700 dark:text-purple-400">
                  {formatDeterministicDate(certificate.dnpExpiryDate)}
                </span>
                {certificate.dnpExpiryDateEth && (
                  <span className="text-[11px] text-slate-400 block font-mono">
                    Eth: {certificate.dnpExpiryDateEth}
                  </span>
                )}
              </div>
              <div>
                <span className="text-slate-500 block">Defects Period Status:</span>
                <span className="font-semibold text-slate-900 dark:text-white">
                  {dnpDays} Days statutory liability (FIDIC Cl. 11)
                </span>
              </div>
              {certificate.handoverNotes && (
                <div className="md:col-span-3">
                  <span className="text-slate-500 block">Handover Notes & Observations:</span>
                  <p className="mt-1 text-slate-700 dark:text-slate-300 bg-slate-50 dark:bg-slate-800 p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 italic">
                    {certificate.handoverNotes}
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Punch List Summary */}
          <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/40 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                Outstanding Punch List / Snag Items ({snags.length})
              </h3>
              <div className="flex items-center gap-2 text-[11px]">
                <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 font-semibold">
                  {pendingSnags} Pending
                </span>
                <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-semibold">
                  {rectifiedSnags} Resolved / Verified
                </span>
              </div>
            </div>

            {snags.length > 0 ? (
              <div className="divide-y divide-slate-200 dark:divide-slate-700 max-h-48 overflow-y-auto rounded-lg border border-slate-200 dark:border-slate-700">
                {snags.map((s: any, idx: number) => (
                  <div
                    key={s.id || idx}
                    className="p-2.5 flex items-center justify-between text-xs bg-slate-50/50 dark:bg-slate-800/30"
                  >
                    <div className="space-y-0.5">
                      <div className="font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                        <span className="font-mono text-[10px] text-slate-400">#{s.itemNo || idx + 1}</span>
                        <span>{s.description}</span>
                      </div>
                      <div className="text-[11px] text-slate-500 flex items-center gap-3">
                        <span>Loc: {s.location || "Site"}</span>
                        <span>Trade: {s.responsibleTrade}</span>
                        <span>Target: {formatDeterministicDate(s.targetRectificationDate)}</span>
                      </div>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        s.status === "VERIFIED_BY_ENGINEER"
                          ? "bg-emerald-100 text-emerald-800"
                          : s.status === "RECTIFIED"
                          ? "bg-blue-100 text-blue-800"
                          : "bg-amber-100 text-amber-800"
                      }`}
                    >
                      {s.status}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-4 text-xs text-slate-400 italic">
                Zero outstanding defects recorded at time of inspection.
              </div>
            )}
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
                <span className="text-[10px] text-slate-400 uppercase block font-semibold">
                  Supervising Consultant / RE
                </span>
                <span className="font-medium text-slate-800 dark:text-slate-200 mt-1 block">
                  {certificate.supervisingConsultant || "Eng. Fikru Haile"}
                </span>
              </div>
              <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                <span className="text-[10px] text-slate-400 uppercase block font-semibold">
                  Employer Representative
                </span>
                <span className="font-medium text-slate-800 dark:text-slate-200 mt-1 block">
                  {certificate.employerRepresentative || "Ato Getachew Molla"}
                </span>
              </div>
              <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                <span className="text-[10px] text-slate-400 uppercase block font-semibold">
                  Authority Representative
                </span>
                <span className="font-medium text-slate-800 dark:text-slate-200 mt-1 block">
                  {certificate.authorityRepresentative || "Eng. Mesfin Assefa"}
                </span>
              </div>
            </div>
          </div>

          {/* Cryptographic SHA-256 Seal */}
          {certificate.securityHash && (
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
              <DocumentSecuritySeal
                documentRef={certificate.certificateNo}
                documentType={certificate.formCode || "MODEL_TOC_01"}
                securityToken={`AGA-SEC-${certificate.certificateNo.replace(/[^A-Z0-9]/g, "")}`}
                securityHash={certificate.securityHash}
                issueDate={certificate.substantialCompletionDate}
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
                Print Sheet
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

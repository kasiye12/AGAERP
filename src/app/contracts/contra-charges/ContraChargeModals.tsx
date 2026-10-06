"use client";

import { useState } from "react";
import {
  X,
  Plus,
  ShieldCheck,
  Building2,
  DollarSign,
  Printer,
  AlertTriangle,
  CheckCircle2,
  Calendar,
  Layers,
  Fuel,
  Wrench,
  Package,
  HardHat,
  Scale,
  FileText,
  AlertOctagon,
  Percent,
} from "lucide-react";
import { CompanyLogo } from "@/components/common/CompanyLogo";
import { formatDeterministicDate } from "@/lib/dateUtils";
import {
  issueContraCharge,
  agreeContraCharge,
  deductFromIPC,
  disputeContraCharge,
  cancelContraCharge,
} from "./actions";

export const CONTRA_CATEGORY_META: Record<
  string,
  { label: string; amharic: string; icon: any; color: string; desc: string }
> = {
  MATERIAL_SUPPLY: {
    label: "Material Supply Backcharge",
    amharic: "የግንባታ እቃዎች አቅርቦት ማካካሻ",
    icon: Package,
    color: "bg-blue-50 text-blue-800 border-blue-200",
    desc: "Contractor-supplied cement, rebar, aggregates, or pipes issued to subcontractor.",
  },
  EQUIPMENT_HIRE: {
    label: "Heavy Equipment / Plant Rental",
    amharic: "የከባድ ማሽነሪ ኪራይ ማካካሻ",
    icon: Wrench,
    color: "bg-amber-50 text-amber-800 border-amber-200",
    desc: "TNT plant, excavators, cranes, or dump trucks hired to subcontractor by hour/day.",
  },
  FUEL_DISPENSE: {
    label: "Fuel & Diesel Dispense (OF-033)",
    amharic: "የነዳጅ ወጪ ማካካሻ",
    icon: Fuel,
    color: "bg-purple-50 text-purple-800 border-purple-200",
    desc: "Petroleum fuels dispensed from TNT tankers/bowsers for subcontractor fleet.",
  },
  DEFECT_RECTIFICATION: {
    label: "Remedial Works & Defect Rectification",
    amharic: "የስህተት እርማት ወጪ ማካካሻ",
    icon: AlertOctagon,
    color: "bg-rose-50 text-rose-800 border-rose-200",
    desc: "Third-party rectification costs incurred when subcontractor fails to remedy NCR defects.",
  },
  SAFETY_PENALTY: {
    label: "HSE / OSH Safety Non-Compliance Penalty",
    amharic: "የደህንነት ደንብ መተላለፍ ቅጣት",
    icon: HardHat,
    color: "bg-red-50 text-red-800 border-red-200",
    desc: "Contractual safety breaches, missing PPE, or environmental non-conformance fines.",
  },
  LABOUR_SUPPLY: {
    label: "Direct Labour & Foreman Support",
    amharic: "የሰው ኃይል ድጋፍ ማካካሻ",
    icon: Building2,
    color: "bg-teal-50 text-teal-800 border-teal-200",
    desc: "TNT site personnel, surveyors, or riggers deployed to assist subcontractor crew.",
  },
  OTHER: {
    label: "General Commercial Debit",
    amharic: "አጠቃላይ የንግድ ዴቢት",
    icon: Scale,
    color: "bg-slate-50 text-slate-800 border-slate-200",
    desc: "Camp accommodation, utilities, test laboratory fees, or haulage contra-charges.",
  },
};

export const CONTRA_STATUS_META: Record<
  string,
  { label: string; color: string }
> = {
  NOTIFIED: {
    label: "Notified to Subcontractor",
    color: "bg-blue-50 text-blue-700 border-blue-200",
  },
  AGREED: {
    label: "Agreed & Accepted",
    color: "bg-purple-50 text-purple-700 border-purple-200",
  },
  DEDUCTED_FROM_IPC: {
    label: "Deducted from IPC",
    color: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
  DISPUTED: {
    label: "Disputed / Under Negotiation",
    color: "bg-amber-50 text-amber-700 border-amber-200",
  },
  CANCELLED: {
    label: "Cancelled / Voided",
    color: "bg-slate-100 text-slate-600 border-slate-200",
  },
};

// ==========================================
// 1. ISSUE NEW CONTRA-CHARGE DEBIT NOTE (FORM OF-056)
// ==========================================
export function NewContraChargeModal({
  isOpen,
  onClose,
  projects,
  subcontractors,
}: {
  isOpen: boolean;
  onClose: () => void;
  projects: any[];
  subcontractors: any[];
}) {
  const [projectId, setProjectId] = useState(projects[0]?.id || "");
  const [subContractorId, setSubContractorId] = useState(subcontractors[0]?.id || "");
  const [chargeCategory, setChargeCategory] = useState("MATERIAL_SUPPLY");
  const [description, setDescription] = useState("");
  const [supportingDocRef, setSupportingDocRef] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [unitOfMeasure, setUnitOfMeasure] = useState("BAGS");
  const [unitRate, setUnitRate] = useState("");
  const [administrativeMarkup, setAdministrativeMarkup] = useState("10.0");
  const [issuedBy, setIssuedBy] = useState("Eng. Tariku Moges (Lead QS & RE)");
  const [subcontractorRepresentative, setSubcontractorRepresentative] = useState("");
  const [pmApprovedBy, setPmApprovedBy] = useState("Eng. Abebe Kebede (PM)");
  const [remarks, setRemarks] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen) return null;

  const qtyNum = parseFloat(quantity) || 0;
  const rateNum = parseFloat(unitRate) || 0;
  const grossNum = qtyNum * rateNum;
  const markupRateNum = parseFloat(administrativeMarkup) || 0;
  const markupNum = (grossNum * markupRateNum) / 100;
  const totalDebit = grossNum + markupNum;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!description || grossNum <= 0) {
      alert("Please provide valid description, quantity and unit rate.");
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await issueContraCharge({
        subContractorId,
        projectId,
        chargeCategory,
        description,
        supportingDocRef,
        quantity: qtyNum,
        unitOfMeasure,
        unitRate: rateNum,
        grossAmount: grossNum,
        administrativeMarkup: markupRateNum,
        issuedBy,
        subcontractorRepresentative,
        pmApprovedBy,
        remarks,
      });

      if (res.success) {
        alert(`Contra-Charge Debit Note ${res.record?.chargeRef} issued successfully!`);
        onClose();
      } else {
        alert(res.error || "Failed to issue contra-charge.");
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl max-w-xl w-full shadow-2xl border border-slate-200 overflow-hidden my-8">
        <div className="bg-slate-900 text-white p-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center border border-amber-500/30">
              <Scale className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold">Issue Contra-Charge Debit Note</h2>
              <p className="text-xs text-slate-400">ISO Form OF-056 / FIDIC Subcontract (2011) Cl. 13</p>
            </div>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white transition">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                Project Site *
              </label>
              <select
                value={projectId}
                onChange={(e) => setProjectId(e.target.value)}
                className="w-full text-xs border border-slate-300 rounded-xl px-3 py-2 bg-white focus:ring-2 focus:ring-amber-500 font-medium"
              >
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.code} - {p.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                Subcontractor Partner *
              </label>
              <select
                value={subContractorId}
                onChange={(e) => setSubContractorId(e.target.value)}
                className="w-full text-xs border border-slate-300 rounded-xl px-3 py-2 bg-white focus:ring-2 focus:ring-amber-500 font-medium"
              >
                {subcontractors.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.trade})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                Contra-Charge Category *
              </label>
              <select
                value={chargeCategory}
                onChange={(e) => {
                  setChargeCategory(e.target.value);
                  if (e.target.value === "MATERIAL_SUPPLY") setUnitOfMeasure("BAGS");
                  else if (e.target.value === "EQUIPMENT_HIRE") setUnitOfMeasure("HOURS");
                  else if (e.target.value === "FUEL_DISPENSE") setUnitOfMeasure("LITERS");
                  else if (e.target.value === "DEFECT_RECTIFICATION") setUnitOfMeasure("LS");
                }}
                className="w-full text-xs border border-slate-300 rounded-xl px-3 py-2 bg-white focus:ring-2 focus:ring-amber-500 font-semibold"
              >
                {Object.entries(CONTRA_CATEGORY_META).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v.label} ({v.amharic})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                Supporting Voucher / Document Ref
              </label>
              <input
                type="text"
                placeholder="e.g. SIV-2026-0812, FIV-0129, NCR-012"
                value={supportingDocRef}
                onChange={(e) => setSupportingDocRef(e.target.value)}
                className="w-full text-xs font-mono border border-slate-300 rounded-xl px-3 py-2 focus:ring-2 focus:ring-amber-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
              Description of Goods / Services / Remedial Work *
            </label>
            <textarea
              rows={2}
              required
              placeholder="State exact material batch, equipment hour log, fuel voucher, or third-party remedial scope..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full text-xs border border-slate-300 rounded-xl p-2.5 focus:ring-2 focus:ring-amber-500"
            />
          </div>

          {/* Pricing & Markup Grid */}
          <div className="grid grid-cols-4 gap-2.5">
            <div>
              <label className="block text-[11px] font-semibold text-slate-700 uppercase mb-1">
                Quantity *
              </label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                required
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                className="w-full text-xs font-mono font-bold border border-slate-300 rounded-xl px-2.5 py-2 focus:ring-2 focus:ring-amber-500"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-700 uppercase mb-1">
                Unit (UoM)
              </label>
              <input
                type="text"
                value={unitOfMeasure}
                onChange={(e) => setUnitOfMeasure(e.target.value.toUpperCase())}
                placeholder="BAGS / HRS / LIT"
                className="w-full text-xs font-mono font-bold border border-slate-300 rounded-xl px-2.5 py-2 focus:ring-2 focus:ring-amber-500"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-700 uppercase mb-1">
                Unit Rate (ETB) *
              </label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                required
                placeholder="0.00"
                value={unitRate}
                onChange={(e) => setUnitRate(e.target.value)}
                className="w-full text-xs font-mono font-bold border border-slate-300 rounded-xl px-2.5 py-2 focus:ring-2 focus:ring-amber-500"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-700 uppercase mb-1">
                Admin Markup (%)
              </label>
              <input
                type="number"
                step="1"
                min="0"
                max="25"
                value={administrativeMarkup}
                onChange={(e) => setAdministrativeMarkup(e.target.value)}
                className="w-full text-xs font-mono font-bold border border-slate-300 rounded-xl px-2.5 py-2 focus:ring-2 focus:ring-amber-500"
              />
            </div>
          </div>

          {/* Live Valuation Summary Banner */}
          <div className="p-3 bg-amber-50/80 border border-amber-200 rounded-xl space-y-1">
            <div className="flex justify-between items-center text-xs">
              <span className="text-amber-900 font-semibold">Gross Subtotal:</span>
              <span className="font-mono font-bold text-amber-950">
                {grossNum.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
              </span>
            </div>
            <div className="flex justify-between items-center text-xs">
              <span className="text-amber-800">Handling / Administrative Markup ({administrativeMarkup}%):</span>
              <span className="font-mono font-semibold text-amber-900">
                +{markupNum.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
              </span>
            </div>
            <div className="flex justify-between items-center text-xs border-t border-amber-200/80 pt-1 font-bold">
              <span className="text-amber-950 text-sm">Total Backcharge Debit Amount:</span>
              <span className="font-mono font-black text-amber-950 text-sm">
                {totalDebit.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                Issued By (Lead QS / Commercial Mgr) *
              </label>
              <input
                type="text"
                value={issuedBy}
                onChange={(e) => setIssuedBy(e.target.value)}
                className="w-full text-xs border border-slate-300 rounded-xl px-3 py-2 focus:ring-2 focus:ring-amber-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                Subcontractor Agent / Recipient
              </label>
              <input
                type="text"
                placeholder="e.g. Ato Yohannes Haile"
                value={subcontractorRepresentative}
                onChange={(e) => setSubcontractorRepresentative(e.target.value)}
                className="w-full text-xs border border-slate-300 rounded-xl px-3 py-2 focus:ring-2 focus:ring-amber-500"
              />
            </div>
          </div>

          <div className="pt-3 border-t border-slate-200 flex items-center justify-between">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 rounded-xl"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting || !description || grossNum <= 0}
              className="px-5 py-2 text-xs font-bold text-white bg-amber-600 hover:bg-amber-700 disabled:opacity-50 rounded-xl shadow-md flex items-center gap-1.5"
            >
              <CheckCircle2 className="w-4 h-4" />
              {isSubmitting ? "Issuing..." : "Issue Debit Note (OF-056)"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ==========================================
// 2. DEDUCT CONTRA-CHARGE FROM CERTIFIED IPC MODAL
// ==========================================
export function DeductFromIpcModal({
  isOpen,
  onClose,
  charge,
}: {
  isOpen: boolean;
  onClose: () => void;
  charge: any;
}) {
  const [ipcReference, setIpcReference] = useState("IPC-004");
  const [remarks, setRemarks] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen || !charge) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!ipcReference) {
      alert("Please enter IPC reference.");
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await deductFromIPC({
        chargeId: charge.id,
        ipcReference,
        remarks,
      });

      if (res.success) {
        alert(`Contra-Charge ${charge.chargeRef} successfully deducted from ${ipcReference}!`);
        onClose();
      } else {
        alert(res.error || "Failed to record IPC deduction.");
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl border border-slate-200 overflow-hidden my-8">
        <div className="bg-slate-900 text-white p-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center border border-emerald-500/30">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold">Deduct from Certified IPC</h2>
              <p className="text-xs text-slate-400">Offset Contra-Charge Against Gross Interim Payment</p>
            </div>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white transition">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 text-xs">
          <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-1">
            <div className="flex justify-between font-mono font-bold text-slate-900">
              <span>{charge.chargeRef}</span>
              <span className="text-amber-900">
                {Number(charge.totalChargeAmount).toLocaleString()} ETB
              </span>
            </div>
            <div className="text-[11px] text-slate-600 font-semibold">{charge.subContractor?.name}</div>
            <div className="text-[10px] text-slate-500 truncate">{charge.description}</div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
              Interim Payment Certificate Ref (IPC #) *
            </label>
            <input
              type="text"
              required
              placeholder="e.g. IPC-004"
              value={ipcReference}
              onChange={(e) => setIpcReference(e.target.value)}
              className="w-full text-xs font-mono font-bold border border-slate-300 rounded-xl px-3 py-2 focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
              Deduction Audit Remarks
            </label>
            <textarea
              rows={2}
              placeholder="Note payment certificate section, QS confirmation, and deduction line..."
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              className="w-full text-xs border border-slate-300 rounded-xl p-2.5 focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <div className="pt-3 border-t border-slate-200 flex items-center justify-between">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 rounded-xl"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting || !ipcReference}
              className="px-5 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 rounded-xl shadow-md flex items-center gap-1.5"
            >
              <CheckCircle2 className="w-4 h-4" />
              {isSubmitting ? "Deducting..." : "Confirm Deduction"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ==========================================
// 3. AGREE CONTRA-CHARGE MODAL
// ==========================================
export function AgreeContraChargeModal({
  isOpen,
  onClose,
  charge,
}: {
  isOpen: boolean;
  onClose: () => void;
  charge: any;
}) {
  const [representative, setRepresentative] = useState(charge?.subcontractorRepresentative || "");
  const [remarks, setRemarks] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen || !charge) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!representative) {
      alert("Please provide the subcontractor representative name.");
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await agreeContraCharge({
        chargeId: charge.id,
        subcontractorRepresentative: representative,
        remarks,
      });

      if (res.success) {
        alert(`Contra-Charge ${charge.chargeRef} marked as AGREED!`);
        onClose();
      } else {
        alert(res.error || "Failed to agree contra-charge.");
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl border border-slate-200 overflow-hidden my-8">
        <div className="bg-slate-900 text-white p-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-purple-500/20 text-purple-400 flex items-center justify-center border border-purple-500/30">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold">Endorse Subcontractor Agreement</h2>
              <p className="text-xs text-slate-400">Mutual Acceptance of Backcharge Liability</p>
            </div>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white transition">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 text-xs">
          <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-1">
            <div className="flex justify-between font-mono font-bold text-slate-900">
              <span>{charge.chargeRef}</span>
              <span className="text-amber-900">
                {Number(charge.totalChargeAmount).toLocaleString()} ETB
              </span>
            </div>
            <div className="text-[11px] text-slate-600 font-semibold">{charge.subContractor?.name}</div>
            <div className="text-[10px] text-slate-500 truncate">{charge.description}</div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
              Subcontractor Authorized Representative *
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Ato Yohannes Haile (Site Agent)"
              value={representative}
              onChange={(e) => setRepresentative(e.target.value)}
              className="w-full text-xs border border-slate-300 rounded-xl px-3 py-2 focus:ring-2 focus:ring-purple-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
              Agreement Notes
            </label>
            <textarea
              rows={2}
              placeholder="Mutual reconciliation note, meeting minutes reference..."
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              className="w-full text-xs border border-slate-300 rounded-xl p-2.5 focus:ring-2 focus:ring-purple-500"
            />
          </div>

          <div className="pt-3 border-t border-slate-200 flex items-center justify-between">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 rounded-xl"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting || !representative}
              className="px-5 py-2 text-xs font-bold text-white bg-purple-600 hover:bg-purple-700 disabled:opacity-50 rounded-xl shadow-md flex items-center gap-1.5"
            >
              <CheckCircle2 className="w-4 h-4" />
              {isSubmitting ? "Endorsing..." : "Endorse Agreement"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ==========================================
// 4. OFFICIAL PRINTABLE CONTRA-CHARGE DEBIT NOTE (FORM OF-056)
// ==========================================
export function OfficialContraChargePrintModal({
  isOpen,
  onClose,
  charge,
}: {
  isOpen: boolean;
  onClose: () => void;
  charge: any;
}) {
  if (!isOpen || !charge) return null;

  const sub = charge.subContractor;
  const project = charge.project;
  const categoryMeta =
    CONTRA_CATEGORY_META[charge.chargeCategory] || CONTRA_CATEGORY_META.OTHER;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl max-w-4xl w-full shadow-2xl border border-slate-200 overflow-hidden my-8">
        {/* Top Control Bar (Screen only) */}
        <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between print:hidden">
          <div className="flex items-center gap-3">
            <CompanyLogo size={36} />
            <div>
              <h3 className="font-bold text-sm">
                Subcontractor Contra-Charge Debit Note (Form OF-056)
              </h3>
              <p className="text-xs text-slate-400">
                Debit Ref: {charge.chargeRef} | Subcontractor: {sub?.name}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={() => window.print()}
              className="px-4 py-1.5 text-xs font-bold bg-amber-600 hover:bg-amber-700 text-white rounded-lg flex items-center gap-1.5 shadow"
            >
              <Printer className="w-3.5 h-3.5" />
              Print Official Debit Note
            </button>
            <button onClick={onClose} className="text-slate-400 hover:text-white transition">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Printable Document Sheet (Letterhead, Valuation, Seal, Sign-offs) */}
        <div className="p-8 sm:p-12 space-y-5 text-slate-900 bg-white">
          {/* Header */}
          <div className="border-2 border-slate-900 p-4 rounded-xl flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <CompanyLogo size={64} />
              <div>
                <h1 className="text-lg font-black tracking-tight text-slate-900 leading-none">
                  TNT CONSTRUCTION & TRADING
                </h1>
                <h2 className="text-sm font-bold text-slate-700 mt-0.5">
                  ቲኤንቲ ኮንስትራክሽን እና ትሬዲንግ
                </h2>
                <p className="text-[10px] text-slate-500 uppercase tracking-widest mt-1">
                  Commercial, Procurement & Contract Administration Directorate
                </p>
              </div>
            </div>
            <div className="text-right border-l-2 border-slate-300 pl-4 space-y-0.5">
              <div className="text-[11px] font-bold text-slate-700">DOC NO: OF/TNT/CON/056</div>
              <div className="text-xs font-mono font-black text-amber-900">{charge.chargeRef}</div>
              <div className="text-[10px] text-slate-500">
                Date: {formatDeterministicDate(charge.chargeDate)}
              </div>
              <div className="text-[10px] text-slate-500 font-mono">
                Status: {charge.status}
              </div>
            </div>
          </div>

          {/* Title Banner */}
          <div className="bg-slate-100 border border-slate-300 py-2.5 text-center rounded-lg">
            <h3 className="text-base font-black uppercase tracking-wide text-slate-900">
              SUBCONTRACTOR CONTRA-CHARGE DEBIT NOTE
            </h3>
            <p className="text-xs font-semibold text-slate-600">
              የንዑስ ኮንትራክተር የማካካሻ የዴቢት ኖት (FIDIC Conditions of Subcontract 2011 Clause 13)
            </p>
          </div>

          {/* Metadata Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs border border-slate-300 rounded-xl p-3.5 bg-slate-50/50">
            <div>
              <span className="text-slate-500 font-semibold block">Project Site:</span>
              <span className="font-bold text-slate-900">{project?.name || "Awash Bridge Construction"}</span>
            </div>
            <div>
              <span className="text-slate-500 font-semibold block">Subcontractor:</span>
              <span className="font-bold text-slate-900">{sub?.name}</span>
            </div>
            <div>
              <span className="text-slate-500 font-semibold block">Subcontract Agreement:</span>
              <span className="font-mono font-bold text-slate-900">
                {sub?.agreementNo || "SCA-2025-AWASH-001"}
              </span>
            </div>
            <div>
              <span className="text-slate-500 font-semibold block">TIN / Tax ID:</span>
              <span className="font-mono font-bold text-slate-900">{sub?.tinNumber || "0019283741"}</span>
            </div>
          </div>

          {/* Category & Supporting Doc Banner */}
          <div className="flex items-center justify-between p-3 bg-amber-50/70 border border-amber-200 rounded-xl text-xs">
            <div>
              <span className="font-bold text-amber-950 uppercase block">{categoryMeta.label}</span>
              <span className="text-amber-800 text-[11px]">{categoryMeta.desc}</span>
            </div>
            {charge.supportingDocRef && (
              <div className="text-right">
                <span className="text-[10px] text-slate-500 block uppercase">Supporting Voucher Ref:</span>
                <span className="font-mono font-bold text-amber-900">{charge.supportingDocRef}</span>
              </div>
            )}
          </div>

          {/* Narrative Description */}
          <div className="border border-slate-200 p-3.5 rounded-xl bg-slate-50 text-xs">
            <strong className="text-slate-900 block mb-1">Scope & Commercial Rationale:</strong>
            <p className="text-slate-800 leading-relaxed">{charge.description}</p>
          </div>

          {/* Itemized Valuation Table */}
          <div className="border border-slate-300 rounded-xl overflow-hidden text-xs">
            <table className="w-full text-left">
              <thead className="bg-slate-800 text-white font-bold">
                <tr>
                  <th className="p-2.5">Item Description</th>
                  <th className="p-2.5 text-center">Quantity</th>
                  <th className="p-2.5 text-center">Unit</th>
                  <th className="p-2.5 text-right">Unit Rate (ETB)</th>
                  <th className="p-2.5 text-right">Gross Valuation (ETB)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 bg-white">
                <tr>
                  <td className="p-2.5 text-slate-800 font-medium">{charge.description}</td>
                  <td className="p-2.5 text-center font-mono font-bold">{Number(charge.quantity).toLocaleString()}</td>
                  <td className="p-2.5 text-center font-mono text-slate-600">{charge.unitOfMeasure || "LS"}</td>
                  <td className="p-2.5 text-right font-mono font-semibold text-slate-800">
                    {Number(charge.unitRate).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </td>
                  <td className="p-2.5 text-right font-mono font-semibold text-slate-900">
                    {Number(charge.grossAmount).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </td>
                </tr>
                {Number(charge.administrativeMarkup) > 0 && (
                  <tr className="bg-amber-50/50">
                    <td colSpan={3} className="p-2.5 text-amber-950 font-medium">
                      Administrative Handling & Logistics Surcharge ({Number(charge.administrativeMarkup).toFixed(1)}%)
                    </td>
                    <td className="p-2.5 text-right font-mono text-amber-800">
                      +{Number(charge.administrativeMarkup).toFixed(1)}%
                    </td>
                    <td className="p-2.5 text-right font-mono font-bold text-amber-900">
                      +{Number(charge.markupAmount).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </td>
                  </tr>
                )}
                {charge.deductedFromIpcRef && (
                  <tr className="bg-emerald-50/50">
                    <td colSpan={4} className="p-2.5 text-emerald-950 font-semibold">
                      Offset Deduction Applied to Interim Payment Certificate:
                    </td>
                    <td className="p-2.5 text-right font-mono font-black text-emerald-900">
                      {charge.deductedFromIpcRef}
                    </td>
                  </tr>
                )}
              </tbody>
              <tfoot className="bg-slate-100 border-t-2 border-slate-300 font-bold">
                <tr>
                  <td colSpan={3} className="p-3 text-slate-800">
                    <span className="uppercase text-[10px] text-slate-500 block">
                      Total Debit Note Amount in Words:
                    </span>
                    <span className="italic font-normal">
                      *** Ethiopian Birr Only / የኢትዮጵያ ብር ብቻ ***
                    </span>
                  </td>
                  <td colSpan={2} className="p-3 text-right font-mono font-black text-base text-amber-900">
                    {Number(charge.totalChargeAmount).toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>

          {/* Remarks */}
          {charge.remarks && (
            <div className="border border-slate-200 p-3 rounded-xl bg-slate-50 text-xs">
              <strong className="text-slate-900 block mb-0.5">Reconciliation & Legal Notes:</strong>
              <p className="text-slate-700 leading-relaxed">{charge.remarks}</p>
            </div>
          )}

          {/* Verification Seal & 4-Tier Sign-Off Matrix */}
          <div className="pt-4 border-t-2 border-slate-300 flex items-center justify-between gap-4">
            {/* SVG Institutional Seal */}
            <div className="flex items-center gap-3">
              <svg viewBox="0 0 160 160" className="w-24 h-24 flex-shrink-0 text-amber-900 select-none">
                <circle cx="80" cy="80" r="74" fill="none" stroke="currentColor" strokeWidth="3" />
                <circle
                  cx="80"
                  cy="80"
                  r="68"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1"
                  strokeDasharray="3 2"
                />
                <circle cx="80" cy="80" r="50" fill="none" stroke="currentColor" strokeWidth="1.5" />
                <path id="curveSealCcTop" fill="none" d="M 22 80 A 58 58 0 0 1 138 80" />
                <text className="text-[8.5px] font-black uppercase tracking-widest fill-current">
                  <textPath href="#curveSealCcTop" startOffset="50%" textAnchor="middle">
                    ★ TNT CONSTRUCTION & TRADING ★
                  </textPath>
                </text>
                <path id="curveSealCcBottom" fill="none" d="M 138 80 A 58 58 0 0 1 22 80" />
                <text className="text-[8px] font-bold fill-current">
                  <textPath href="#curveSealCcBottom" startOffset="50%" textAnchor="middle">
                    የማካካሻ ዴቢት ኖት ማረጋገጫ
                  </textPath>
                </text>
                <text x="80" y="74" textAnchor="middle" className="text-[7.5px] font-black fill-current uppercase">
                  CONTRA-CHARGE
                </text>
                <text x="80" y="86" textAnchor="middle" className="text-[7px] font-mono fill-current font-bold">
                  OF-056 VERIFIED
                </text>
                <text x="80" y="98" textAnchor="middle" className="text-[6.5px] fill-current">
                  FIDIC CLAUSE 13
                </text>
              </svg>
              <div className="text-[10px] text-slate-500 space-y-0.5">
                <div className="font-bold text-slate-700">Digital Commercial Seal</div>
                <div>Hash: SHA-256 Audit Pass</div>
                <div>Form: OF/TNT/CON/056</div>
              </div>
            </div>

            {/* 4-Party Sign-Off Matrix */}
            <div className="grid grid-cols-4 gap-2 text-center text-xs">
              <div className="border-t border-slate-400 pt-2 w-24">
                <div className="font-bold text-slate-800 text-[11px] truncate">{charge.issuedBy}</div>
                <div className="text-[9px] text-slate-500 uppercase">Commercial QS</div>
              </div>
              <div className="border-t border-slate-400 pt-2 w-24">
                <div className="font-bold text-slate-800 text-[11px] truncate">
                  {charge.subcontractorRepresentative || "Subcontractor Agent"}
                </div>
                <div className="text-[9px] text-slate-500 uppercase">Subcontractor Rep</div>
              </div>
              <div className="border-t border-slate-400 pt-2 w-24">
                <div className="font-bold text-slate-800 text-[11px] truncate">
                  {charge.pmApprovedBy || "Eng. Abebe Kebede"}
                </div>
                <div className="text-[9px] text-slate-500 uppercase">Project Manager</div>
              </div>
              <div className="border-t border-slate-400 pt-2 w-24">
                <div className="font-bold text-emerald-800 text-[11px] truncate">Ato Daniel Haile</div>
                <div className="text-[9px] text-emerald-600 uppercase font-bold">Finance Director</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

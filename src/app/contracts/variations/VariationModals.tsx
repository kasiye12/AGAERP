"use client";

import { useState } from "react";
import {
  X,
  Plus,
  TrendingUp,
  TrendingDown,
  Printer,
  CheckCircle2,
  AlertTriangle,
  FileText,
  Clock,
  Building2,
  Scale,
  Calendar,
  Layers,
  Sparkles,
  Trash2,
  Check,
  Edit,
  Eye,
} from "lucide-react";
import { formatDeterministicDate } from "@/lib/dateUtils";
import { formatAmountInWordsEn, formatAmountInWordsAm } from "@/lib/amountInWords";
import { CompanyLogo } from "@/components/common/CompanyLogo";
import { useCompanySettings } from "@/components/common/useCompanySettings";
import {
  createSubcontractorVariationOrder,
  updateSubcontractorVariationOrder,
  updateVariationStatus,
  deleteVariationOrder,
} from "./actions";

export const VARIATION_TYPE_META: Record<
  string,
  { label: string; badge: string; icon: any; color: string }
> = {
  ADDITION: {
    label: "Addition (ተጨማሪ ስራ)",
    badge: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300 border-emerald-300",
    icon: TrendingUp,
    color: "emerald",
  },
  OMISSION: {
    label: "Omission (የቀነሰ ስራ)",
    badge: "bg-rose-100 text-rose-800 dark:bg-rose-950/80 dark:text-rose-300 border-rose-300",
    icon: TrendingDown,
    color: "rose",
  },
  SUBSTITUTION: {
    label: "Substitution (የተተካ ስራ)",
    badge: "bg-blue-100 text-blue-800 dark:bg-blue-950/80 dark:text-blue-300 border-blue-300",
    icon: Layers,
    color: "blue",
  },
  PRICE_ESCALATION: {
    label: "Price Escalation (የዋጋ ማስተካከያ)",
    badge: "bg-amber-100 text-amber-800 dark:bg-amber-950/80 dark:text-amber-300 border-amber-300",
    icon: Scale,
    color: "amber",
  },
  DAYWORK: {
    label: "Daywork Rate (የቀን ስራ)",
    badge: "bg-purple-100 text-purple-800 dark:bg-purple-950/80 dark:text-purple-300 border-purple-300",
    icon: Clock,
    color: "purple",
  },
};

// ========================================================
// 1. INTAKE MODAL FOR NEW SUBCONTRACT VARIATION ORDER
// ========================================================
export function NewVariationOrderModal({
  subcontractors,
  projects,
  isOpen,
  onClose,
}: {
  subcontractors: any[];
  projects: any[];
  isOpen: boolean;
  onClose: () => void;
}) {
  const [selectedSubId, setSelectedSubId] = useState<string>(
    subcontractors[0]?.id || ""
  );
  const [variationType, setVariationType] = useState<string>("ADDITION");
  const [quantity, setQuantity] = useState<number>(1);
  const [unitRate, setUnitRate] = useState<number>(0);
  const [eotDays, setEotDays] = useState<number>(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const activeSub = subcontractors.find((s) => s.id === selectedSubId) || subcontractors[0];
  const baseContractSum = Number(activeSub?.contractSum || 0);

  // Calculate prior variations sum
  const priorVos = activeSub?.variationOrders || [];
  const priorVoSum = priorVos
    .filter((v: any) => v.status === "APPROVED")
    .reduce((acc: number, v: any) => acc + Number(v.amount), 0);

  // Current calculation
  const multiplier = variationType === "OMISSION" ? -1 : 1;
  const thisVoAmount = quantity * unitRate * multiplier;
  const newRevisedSum = baseContractSum + priorVoSum + thisVoAmount;

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const formData = new FormData(e.currentTarget);
    formData.set("subContractorId", selectedSubId);
    if (activeSub?.projectId) {
      formData.set("projectId", activeSub.projectId);
    }

    const res = await createSubcontractorVariationOrder(formData);
    setLoading(false);

    if (res.success) {
      onClose();
    } else {
      setError(res.message || "Failed to create variation order.");
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl max-w-2xl w-full border border-slate-200 dark:border-slate-800 overflow-hidden max-h-[92vh] flex flex-col">
        {/* Header */}
        <div className="px-6 py-4 bg-gradient-to-r from-blue-700 via-indigo-700 to-blue-800 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-white/10 rounded-xl">
              <TrendingUp className="w-5 h-5 text-amber-300" />
            </div>
            <div>
              <h2 className="text-base font-bold">New Subcontract Variation Order</h2>
              <p className="text-xs text-blue-100 font-mono">FORM OF-059 • FIDIC Subcontract Cl. 13</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-white/80 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto custom-scrollbar flex-1">
          {error && (
            <div className="p-3 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 rounded-xl text-xs text-red-600 dark:text-red-400">
              {error}
            </div>
          )}

          {/* Subcontractor Selector */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                Subcontractor *
              </label>
              <select
                value={selectedSubId}
                onChange={(e) => setSelectedSubId(e.target.value)}
                required
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-hidden"
              >
                {subcontractors.map((sub) => (
                  <option key={sub.id} value={sub.id}>
                    {sub.name} ({sub.trade})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                Project Site
              </label>
              <input
                type="text"
                readOnly
                value={activeSub?.project?.name || "Awash Bridge Construction"}
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 text-slate-600 dark:text-slate-400 cursor-not-allowed font-medium"
              />
            </div>
          </div>

          {/* Title & Variation Type */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                Variation Order Title *
              </label>
              <input
                type="text"
                name="title"
                required
                placeholder="e.g. Deep Caisson Foundation Extension Pier 2 & 3"
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-hidden font-semibold"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                Variation Type *
              </label>
              <select
                name="variationType"
                value={variationType}
                onChange={(e) => setVariationType(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-hidden font-bold"
              >
                <option value="ADDITION">Addition (+ ተጨማሪ ስራ)</option>
                <option value="OMISSION">Omission (- የቀነሰ ስራ)</option>
                <option value="SUBSTITUTION">Substitution (የተተካ ስራ)</option>
                <option value="PRICE_ESCALATION">Price Escalation (የዋጋ ማስተካከያ)</option>
                <option value="DAYWORK">Daywork (የቀን ስራ)</option>
              </select>
            </div>
          </div>

          {/* Scope Description */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
              Detailed Scope &amp; Technical Specifications *
            </label>
            <textarea
              name="description"
              required
              rows={2}
              placeholder="Specify the engineering reasons, technical drawings, station limits, and materials involved..."
              className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-hidden"
            />
          </div>

          {/* BOQ Item, Unit, Quantity, Rate */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                BOQ Item Ref
              </label>
              <input
                type="text"
                name="boqItemRef"
                placeholder="e.g. Item 2.14"
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 outline-hidden font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                UOM *
              </label>
              <select
                name="unit"
                defaultValue="M3"
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 outline-hidden font-bold"
              >
                <option value="M3">M³ (Cubic Meter)</option>
                <option value="M2">M² (Square Meter)</option>
                <option value="LM">LM (Linear Meter)</option>
                <option value="KG">KG (Kilograms)</option>
                <option value="TON">TON (Metric Tons)</option>
                <option value="HRS">HRS (Machine Hours)</option>
                <option value="LS">LS (Lump Sum)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                Quantity *
              </label>
              <input
                type="number"
                step="any"
                name="quantity"
                value={quantity}
                onChange={(e) => setQuantity(parseFloat(e.target.value) || 0)}
                required
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 outline-hidden font-mono font-bold"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                Unit Rate (ETB) *
              </label>
              <input
                type="number"
                step="any"
                name="unitRate"
                value={unitRate}
                onChange={(e) => setUnitRate(parseFloat(e.target.value) || 0)}
                required
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 outline-hidden font-mono font-bold"
              />
            </div>
          </div>

          {/* Extension of Time (EoT) & Site Instruction Reference */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                Extension of Time (EoT Days)
              </label>
              <input
                type="number"
                name="eotDays"
                value={eotDays}
                onChange={(e) => setEotDays(parseInt(e.target.value, 10) || 0)}
                placeholder="0"
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 outline-hidden font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                Site Instruction (SI #)
              </label>
              <input
                type="text"
                name="siteInstructionRef"
                placeholder="e.g. SI-AW-019"
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 outline-hidden font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                Consultant Approval Ref
              </label>
              <input
                type="text"
                name="consultantApprovalRef"
                placeholder="e.g. ERA/AW/CON/041"
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 outline-hidden font-mono"
              />
            </div>
          </div>

          {/* Engineering Justification */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
              Engineering Justification &amp; Legal Citations
            </label>
            <input
              type="text"
              name="justification"
              placeholder="e.g. Unforeseen subsurface conditions FIDIC Cl. 4.12 & Cl. 13.1"
              className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 outline-hidden"
            />
          </div>

          {/* Live Financial Reconciliation Radar */}
          <div className="p-4 rounded-xl bg-gradient-to-r from-blue-50 via-indigo-50 to-slate-50 dark:from-slate-800/80 dark:via-blue-950/40 dark:to-slate-800/60 border border-blue-200 dark:border-blue-900/60 space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-extrabold text-blue-950 dark:text-blue-300 uppercase tracking-wider">
                Financial Scope &amp; Revised Ceiling Radar
              </span>
              <span className="px-2 py-0.5 rounded bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200 font-bold text-[10px]">
                Live Calculation
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
              <div className="p-2 bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-700">
                <span className="text-[10px] text-slate-500 uppercase block">1. Base Subcontract</span>
                <span className="font-mono font-bold text-slate-900 dark:text-white">
                  ETB {baseContractSum.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </span>
              </div>

              <div className="p-2 bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-700">
                <span className="text-[10px] text-slate-500 uppercase block">2. Prior VOs Sum</span>
                <span className="font-mono font-bold text-slate-900 dark:text-white">
                  ETB {priorVoSum.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </span>
              </div>

              <div className="p-2 bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-700">
                <span className="text-[10px] text-slate-500 uppercase block">3. This VO Amount</span>
                <span className={`font-mono font-extrabold ${thisVoAmount >= 0 ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400"}`}>
                  {thisVoAmount >= 0 ? "+" : ""}ETB {thisVoAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </span>
              </div>

              <div className="p-2 bg-indigo-50 dark:bg-indigo-950/80 rounded-lg border border-indigo-200 dark:border-indigo-800">
                <span className="text-[10px] text-indigo-700 dark:text-indigo-300 font-bold uppercase block">4. New Revised Total</span>
                <span className="font-mono font-black text-indigo-950 dark:text-indigo-200">
                  ETB {newRevisedSum.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </span>
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-3 shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-semibold rounded-xl text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2 text-sm font-bold rounded-xl bg-blue-600 hover:bg-blue-700 text-white shadow-md disabled:opacity-50 transition-all flex items-center gap-1.5"
            >
              {loading ? (
                <span>Generating VO...</span>
              ) : (
                <>
                  <Check className="w-4 h-4" />
                  <span>Issue Variation Order (OF-059)</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ========================================================
// 2. OFFICIAL PRINTABLE FORM OF-059
// ========================================================
export function OfficialVariationOrderPrintModal({
  variation,
  isOpen,
  onClose,
}: {
  variation: any;
  isOpen: boolean;
  onClose: () => void;
}) {
  const settings = useCompanySettings();
  if (!isOpen || !variation) return null;

  function handlePrint() {
    window.print();
  }

  const voAmount = Number(variation.amount);
  const baseContractSum = Number(variation.baseContractSum);
  const previousVoSum = Number(variation.previousVoSum || 0);
  const revisedSubcontractSum = Number(variation.revisedSubcontractSum || (baseContractSum + previousVoSum + voAmount));

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full border border-slate-200 overflow-hidden max-h-[95vh] flex flex-col">
        {/* Top Control Bar (Hidden when printing) */}
        <div className="px-6 py-3 bg-slate-900 text-white flex items-center justify-between print:hidden shrink-0">
          <div className="flex items-center gap-2">
            <FileText className="w-4 h-4 text-amber-300" />
            <span className="text-xs font-bold font-mono">
              PREVIEW: FORM OF-059 • {variation.voNumber}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold shadow-xs transition-colors cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>Print Form OF-059</span>
            </button>
            <button
              onClick={onClose}
              className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Printable Form OF-059 Sheet */}
        <div className="printable-sheet p-8 sm:p-12 space-y-6 bg-white text-slate-900 font-sans overflow-y-auto">
          {/* Header Block with Dynamic Company Logo */}
          <div className="border-b-2 border-slate-900 pb-4">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-4">
                <CompanyLogo size={64} className="shadow-md shrink-0" />
                <div>
                  <h1 className="text-xl font-black tracking-tight text-slate-950 uppercase">
                    {settings.companyNameAm}
                  </h1>
                  <h2 className="text-base font-extrabold text-slate-800 tracking-wide">
                    {settings.companyNameEn}
                  </h2>
                  <p className="text-xs text-slate-600 font-serif">
                    Commercial &amp; Quantity Surveying Directorate • {settings.address}
                  </p>
                </div>
              </div>
              <div className="text-right border-l-2 border-slate-300 pl-4 space-y-0.5 text-xs font-mono">
                <div className="font-bold text-slate-900">FORM OF-059</div>
                <div className="text-slate-600">DOC: OF/AGA/CON/059</div>
                <div className="text-slate-600">ISSUE: 02 • 2026</div>
                <div className="px-2 py-0.5 bg-indigo-100 text-indigo-900 rounded font-bold uppercase inline-block mt-1">
                  FIDIC SUBCONTRACT CL. 13
                </div>
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-slate-200 text-center">
              <h3 className="text-base font-black uppercase tracking-wider text-slate-900">
                የውል ለውጥ እና ተጨማሪ ስራ ትዕዛዝ ቅፅ
              </h3>
              <h4 className="text-sm font-bold text-indigo-900 uppercase tracking-wide">
                OFFICIAL SUBCONTRACT VARIATION ORDER (VO)
              </h4>
            </div>
          </div>

          {/* Reference & Metadata Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 p-4 bg-slate-50 rounded-xl border border-slate-200 text-xs">
            <div>
              <span className="text-[10px] text-slate-500 uppercase block">Variation Order №:</span>
              <span className="font-mono font-bold text-slate-900 text-sm">{variation.voNumber}</span>
            </div>
            <div>
              <span className="text-[10px] text-slate-500 uppercase block">Subcontractor Name:</span>
              <span className="font-bold text-slate-900">{variation.subContractor?.name}</span>
            </div>
            <div>
              <span className="text-[10px] text-slate-500 uppercase block">Trade / Package:</span>
              <span className="font-semibold text-slate-900">{variation.subContractor?.trade}</span>
            </div>
            <div>
              <span className="text-[10px] text-slate-500 uppercase block">Effective Date:</span>
              <span className="font-semibold text-slate-900">{formatDeterministicDate(variation.effectiveDate)}</span>
            </div>

            <div>
              <span className="text-[10px] text-slate-500 uppercase block">Project / Site:</span>
              <span className="font-semibold text-slate-900">{variation.project?.name}</span>
            </div>
            <div>
              <span className="text-[10px] text-slate-500 uppercase block">Site Instruction (SI #):</span>
              <span className="font-mono font-bold text-slate-900">{variation.siteInstructionRef || "N/A"}</span>
            </div>
            <div>
              <span className="text-[10px] text-slate-500 uppercase block">Consultant Approval:</span>
              <span className="font-mono font-semibold text-slate-900">{variation.consultantApprovalRef || "N/A"}</span>
            </div>
            <div>
              <span className="text-[10px] text-slate-500 uppercase block">Variation Scope:</span>
              <span className="font-bold uppercase text-indigo-800">{variation.variationType}</span>
            </div>
          </div>

          {/* Scope & Description Box */}
          <div className="space-y-1 text-xs">
            <span className="font-bold uppercase text-slate-800 text-[11px]">
              Technical Description of Variation Scope &amp; Engineering Specifications:
            </span>
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-slate-800 leading-relaxed">
              <strong className="block text-slate-950 font-bold mb-1 text-sm">{variation.title}</strong>
              <p>{variation.description}</p>
              {variation.justification && (
                <p className="mt-2 text-[11px] text-slate-600 italic">
                  <strong>Engineering Justification:</strong> {variation.justification}
                </p>
              )}
            </div>
          </div>

          {/* Itemized Variation BOQ Table */}
          <div>
            <h5 className="text-xs font-black uppercase tracking-wider text-slate-900 mb-2">
              Itemized Measured Scope &amp; Agreed Unit Rates
            </h5>
            <table className="w-full text-xs border border-slate-300">
              <thead>
                <tr className="bg-slate-100 border-b border-slate-300 text-left font-bold text-slate-700">
                  <th className="p-2 border-r border-slate-300 w-12 text-center">Item</th>
                  <th className="p-2 border-r border-slate-300">BOQ Reference &amp; Work Description</th>
                  <th className="p-2 border-r border-slate-300 text-center w-16">UOM</th>
                  <th className="p-2 border-r border-slate-300 text-right w-24">Quantity</th>
                  <th className="p-2 border-r border-slate-300 text-right w-28">Unit Rate (ETB)</th>
                  <th className="p-2 text-right w-36">Total Amount (ETB)</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className="p-2 border-r border-slate-300 text-center font-mono">1</td>
                  <td className="p-2 border-r border-slate-300">
                    <span className="font-mono font-bold text-slate-900 block">{variation.boqItemRef || "BOQ-VO-01"}</span>
                    <span className="text-[11px] text-slate-600">{variation.title}</span>
                  </td>
                  <td className="p-2 border-r border-slate-300 text-center font-bold">{variation.unit}</td>
                  <td className="p-2 border-r border-slate-300 text-right font-mono font-bold">
                    {Number(variation.quantity).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </td>
                  <td className="p-2 border-r border-slate-300 text-right font-mono font-bold">
                    {Number(variation.unitRate).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </td>
                  <td className={`p-2 text-right font-mono font-black text-sm ${voAmount >= 0 ? "text-emerald-700" : "text-rose-700"}`}>
                    {voAmount >= 0 ? "" : "-"}ETB {Math.abs(voAmount).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Cumulative Contract Value Reconciliation Grid */}
          <div>
            <h5 className="text-xs font-black uppercase tracking-wider text-slate-900 mb-2">
              Cumulative Subcontract Sum Reconciliation &amp; Value Adjustments
            </h5>
            <div className="border border-slate-300 rounded-xl overflow-hidden text-xs">
              <table className="w-full">
                <tbody className="divide-y divide-slate-200">
                  <tr className="bg-slate-50">
                    <td className="p-2.5 font-bold text-slate-700">1. Original Baseline Subcontract Sum (የመጀመሪያ ውል ዋጋ):</td>
                    <td className="p-2.5 text-right font-mono font-bold text-slate-900 w-44">
                      ETB {baseContractSum.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </td>
                  </tr>
                  <tr>
                    <td className="p-2.5 font-semibold text-slate-700">2. Cumulative Previous Approved Variations (ቀደም ሲል የፀደቁ ተጨማሪዎች):</td>
                    <td className="p-2.5 text-right font-mono font-bold text-slate-900 w-44">
                      ETB {previousVoSum.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </td>
                  </tr>
                  <tr className={voAmount >= 0 ? "bg-emerald-50/60" : "bg-rose-50/60"}>
                    <td className="p-2.5 font-bold text-slate-900">
                      3. This Variation Order Amount ({variation.variationType}) (የዚህ ተጨማሪ/ቅናሽ ስራ ዋጋ):
                    </td>
                    <td className={`p-2.5 text-right font-mono font-black text-sm w-44 ${voAmount >= 0 ? "text-emerald-800" : "text-rose-800"}`}>
                      {voAmount >= 0 ? "+" : "-"}ETB {Math.abs(voAmount).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </td>
                  </tr>
                  <tr className="bg-indigo-50/80 font-black">
                    <td className="p-3 text-indigo-950 text-sm uppercase">
                      4. Total Revised Subcontract Sum to Date (አጠቃላይ የተሻሻለ የውል ዋጋ):
                    </td>
                    <td className="p-3 text-right font-mono font-black text-base text-indigo-950 w-44">
                      ETB {revisedSubcontractSum.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </td>
                  </tr>
                  <tr>
                    <td className="p-2.5 font-semibold text-slate-700">5. Extension of Time (EoT) Granted (የጊዜ ማራዘሚያ የተሰጠ):</td>
                    <td className="p-2.5 text-right font-mono font-bold text-slate-900 w-44">
                      {variation.eotDays > 0 ? `${variation.eotDays} Calendar Days` : "Nil (0 Days)"}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* Amount in Words */}
          <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs space-y-1">
            <div className="flex items-baseline gap-2">
              <span className="font-bold text-slate-600 uppercase text-[10px]">Net Amount in Words (English):</span>
              <span className="font-serif italic font-bold text-slate-900">
                {formatAmountInWordsEn(Math.abs(voAmount))}
              </span>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="font-bold text-slate-600 uppercase text-[10px]">የተጣራ የገንዘብ መጠን በፊደል:</span>
              <span className="font-serif font-bold text-slate-900">
                {formatAmountInWordsAm(Math.abs(voAmount))}
              </span>
            </div>
          </div>

          {/* Institutional Circular Stamp SVG & 4-Tier Sign-off Matrix */}
          <div className="pt-4 border-t-2 border-slate-900 grid grid-cols-1 md:grid-cols-5 gap-6 items-center">
            {/* SVG Verification Seal */}
            <div className="flex justify-center md:justify-start">
              <svg width="115" height="115" viewBox="0 0 140 140" className="text-indigo-950">
                <circle cx="70" cy="70" r="66" fill="none" stroke="currentColor" strokeWidth="3" />
                <circle cx="70" cy="70" r="58" fill="none" stroke="currentColor" strokeWidth="1.5" strokeDasharray="3 2" />
                <circle cx="70" cy="70" r="38" fill="none" stroke="currentColor" strokeWidth="1.5" />
                <path
                  id="voStampCircle"
                  d="M 18 70 A 52 52 0 0 1 122 70"
                  fill="none"
                />
                <text className="text-[9px] font-black tracking-widest uppercase fill-current">
                  <textPath href="#voStampCircle" startOffset="50%" textAnchor="middle">
                    ★ {settings.companyNameEn} ★
                  </textPath>
                </text>
                <path
                  id="voStampBottom"
                  d="M 122 70 A 52 52 0 0 1 18 70"
                  fill="none"
                />
                <text className="text-[8px] font-bold tracking-wider uppercase fill-current">
                  <textPath href="#voStampBottom" startOffset="50%" textAnchor="middle">
                    * APPROVED VARIATION (CL. 13) *
                  </textPath>
                </text>
                <text x="70" y="65" textAnchor="middle" className="text-[10px] font-black fill-current">
                  FIDIC
                </text>
                <text x="70" y="78" textAnchor="middle" className="text-[8px] font-bold fill-indigo-700">
                  OF-059
                </text>
              </svg>
            </div>

            {/* 4 Signatories */}
            <div className="md:col-span-4 grid grid-cols-2 sm:grid-cols-4 gap-4 text-[11px] text-center">
              <div className="border border-slate-300 p-2.5 rounded-xl space-y-3">
                <span className="font-extrabold uppercase text-slate-700 block text-[10px]">
                  1. PREPARED BY (Site QS)
                </span>
                <div className="h-9 border-b border-dashed border-slate-400" />
                <span className="font-bold text-slate-900 block truncate">{variation.preparedBy || "Site QS"}</span>
                <span className="text-[10px] text-slate-500 block">Sign &amp; Date</span>
              </div>

              <div className="border border-slate-300 p-2.5 rounded-xl space-y-3">
                <span className="font-extrabold uppercase text-slate-700 block text-[10px]">
                  2. REVIEWED BY (Resident Eng.)
                </span>
                <div className="h-9 border-b border-dashed border-slate-400" />
                <span className="font-bold text-slate-900 block truncate">{variation.reviewedBy || "Resident Engineer"}</span>
                <span className="text-[10px] text-slate-500 block">Sign &amp; Date</span>
              </div>

              <div className="border border-slate-300 p-2.5 rounded-xl space-y-3">
                <span className="font-extrabold uppercase text-slate-700 block text-[10px]">
                  3. CERTIFIED (Commercial Dir.)
                </span>
                <div className="h-9 border-b border-dashed border-slate-400" />
                <span className="font-bold text-slate-900 block truncate">{variation.certifiedBy || "Commercial Director"}</span>
                <span className="text-[10px] text-slate-500 block">Sign &amp; Date</span>
              </div>

              <div className="border border-slate-300 p-2.5 rounded-xl space-y-3">
                <span className="font-extrabold uppercase text-slate-700 block text-[10px]">
                  4. APPROVED (General Manager)
                </span>
                <div className="h-9 border-b border-dashed border-slate-400" />
                <span className="font-bold text-slate-900 block truncate">{variation.approvedBy || "General Manager"}</span>
                <span className="text-[10px] text-slate-500 block">Seal &amp; Signature</span>
              </div>
            </div>

            {/* Statutory Authentication & Verification Footer */}
            <div className="pt-4 mt-2 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between text-[10px] text-slate-500 font-mono">
              <div>
                Powered by AGA ERP • Specialized Construction ERP • Compliant with FDRE Electronic Transactions Proclamation No. 1205/2020
              </div>
              <div className="text-right">
                Security Hash: SHA-256 Authenticated • OF/AGA/CON/059
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ========================================================
// 3. DELETE VARIATION MODAL
// ========================================================
export function DeleteVariationModal({
  variation,
  isOpen,
  onClose,
}: {
  variation: any;
  isOpen: boolean;
  onClose: () => void;
}) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen || !variation) return null;

  async function handleDelete() {
    setLoading(true);
    setError(null);
    const res = await deleteVariationOrder(variation.id);
    setLoading(false);
    if (res.success) {
      onClose();
    } else {
      setError(res.message || "Failed to delete variation order.");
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
            <h3 className="font-bold text-slate-900 dark:text-white">Delete Variation Order</h3>
            <p className="text-xs text-slate-500 font-mono">{variation.voNumber}</p>
          </div>
        </div>

        <p className="text-xs text-slate-600 dark:text-slate-400">
          Are you sure you want to delete this variation order record? This will adjust cumulative subcontract reconciliation records.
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

// ========================================================
// 4. EDIT VARIATION ORDER MODAL
// ========================================================
export function EditVariationOrderModal({
  variation,
  isOpen,
  onClose,
}: {
  variation: any;
  isOpen: boolean;
  onClose: () => void;
}) {
  const [variationType, setVariationType] = useState<string>(variation?.variationType || "ADDITION");
  const [quantity, setQuantity] = useState<number>(Number(variation?.quantity) || 1);
  const [unitRate, setUnitRate] = useState<number>(Number(variation?.unitRate) || 0);
  const [eotDays, setEotDays] = useState<number>(variation?.eotDays || 0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen || !variation) return null;

  const baseContractSum = Number(variation.baseContractSum || 0);
  const priorVoSum = Number(variation.previousVoSum || 0);
  const multiplier = variationType === "OMISSION" ? -1 : 1;
  const thisVoAmount = quantity * unitRate * multiplier;
  const newRevisedSum = baseContractSum + priorVoSum + thisVoAmount;

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const formData = new FormData(e.currentTarget);
    const res = await updateSubcontractorVariationOrder(variation.id, formData);
    setLoading(false);
    if (res.success) {
      onClose();
    } else {
      setError(res.message || "Failed to update variation order.");
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl max-w-2xl w-full border border-slate-200 dark:border-slate-800 p-6 space-y-4 max-h-[92vh] overflow-y-auto">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
          <div>
            <h3 className="font-bold text-slate-900 dark:text-white text-base">
              Edit Subcontract Variation Order
            </h3>
            <p className="text-xs text-slate-500 font-mono">
              {variation.voNumber} • {variation.subContractor?.name || "Subcontractor"}
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div className="p-3 bg-red-50 text-red-600 rounded-xl text-xs font-semibold">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <div>
            <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
              Variation Title / Engineering Scope *
            </label>
            <input
              type="text"
              name="title"
              defaultValue={variation.title}
              required
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                Variation Type
              </label>
              <select
                name="variationType"
                value={variationType}
                onChange={(e) => setVariationType(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              >
                <option value="ADDITION">Addition (ተጨማሪ ስራ)</option>
                <option value="OMISSION">Omission (የቀነሰ ስራ)</option>
                <option value="SUBSTITUTION">Substitution (የተተካ ስራ)</option>
                <option value="PRICE_ESCALATION">Price Escalation (የዋጋ ማስተካከያ)</option>
                <option value="DAYWORK">Daywork Rate (የቀን ስራ)</option>
              </select>
            </div>

            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                BOQ Item Reference #
              </label>
              <input
                type="text"
                name="boqItemRef"
                defaultValue={variation.boqItemRef || ""}
                placeholder="e.g. BOQ Item 4.2.1"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                Quantity
              </label>
              <input
                type="number"
                step="0.01"
                name="quantity"
                value={quantity}
                onChange={(e) => setQuantity(parseFloat(e.target.value) || 0)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-mono"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                Unit (e.g. M3, TON)
              </label>
              <input
                type="text"
                name="unit"
                defaultValue={variation.unit || "LS"}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-mono"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                Unit Rate (ETB)
              </label>
              <input
                type="number"
                step="0.01"
                name="unitRate"
                value={unitRate}
                onChange={(e) => setUnitRate(parseFloat(e.target.value) || 0)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                Extension of Time (EoT Days)
              </label>
              <input
                type="number"
                name="eotDays"
                value={eotDays}
                onChange={(e) => setEotDays(parseInt(e.target.value, 10) || 0)}
                min="0"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-mono"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                Site Instruction Ref
              </label>
              <input
                type="text"
                name="siteInstructionRef"
                defaultValue={variation.siteInstructionRef || ""}
                placeholder="e.g. SI/AGA/BR/014"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-mono"
              />
            </div>
          </div>

          <div>
            <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
              Scope Description & Technical Justification
            </label>
            <textarea
              name="description"
              rows={2}
              defaultValue={variation.description}
              required
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
            />
          </div>

          {/* Financial Calculation Banner */}
          <div className="p-3.5 bg-slate-50 dark:bg-slate-800/80 rounded-xl border border-slate-200 dark:border-slate-700 space-y-1 font-mono text-xs">
            <div className="flex justify-between text-slate-500">
              <span>This VO Net Impact:</span>
              <span className={thisVoAmount >= 0 ? "text-emerald-600 font-bold" : "text-rose-600 font-bold"}>
                {thisVoAmount >= 0 ? "+" : ""}ETB {thisVoAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
              </span>
            </div>
            <div className="flex justify-between font-bold text-slate-900 dark:text-white pt-1 border-t border-slate-200 dark:border-slate-700">
              <span>Revised Subcontract Total:</span>
              <span>ETB {newRevisedSum.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold rounded-xl text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2 text-xs font-bold rounded-xl bg-blue-600 hover:bg-blue-700 text-white shadow-md disabled:opacity-50"
            >
              {loading ? "Saving Changes..." : "Save Changes"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

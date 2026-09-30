"use client";

import React, { useState } from "react";
import {
  Star,
  Award,
  CheckCircle2,
  AlertTriangle,
  X,
  FileCheck,
  ShieldCheck,
  Building2,
  Calendar,
  Clock,
  TrendingUp,
  Sparkles,
} from "lucide-react";
import { submitVendorEvaluation } from "../../vendors/actions";
import { formatDeterministicDate } from "@/lib/dateUtils";

export interface EvaluationRecord {
  id: string;
  evaluatorName: string;
  reviewPeriod: string;
  deliveryScore: number;
  qualityScore: number;
  pricingScore: number;
  complianceScore: number;
  overallScore: number | any;
  status: string;
  findings: string | null;
  createdAt: string | Date;
}

export interface SupplierData {
  id: string;
  supplierCode: string;
  name: string;
  tinNumber: string | null;
  rating?: number | any;
  prequalificationTier?: string | null;
}

interface ModalProps {
  supplier: SupplierData;
  poId: string;
  poNumber: string;
  buttonLabel?: string;
  buttonClassName?: string;
}

export function PoSupplierEvaluationButton({
  supplier,
  poId,
  poNumber,
  buttonLabel,
  buttonClassName,
}: ModalProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  // 4 Statutory Evaluation Pillars
  const [delivery, setDelivery] = useState(5);
  const [quality, setQuality] = useState(5);
  const [pricing, setPricing] = useState(4);
  const [compliance, setCompliance] = useState(5);

  // Weighted Score: Delivery (30%), Quality (35%), Pricing (15%), Compliance (20%)
  const computedWeighted = (
    delivery * 0.3 +
    quality * 0.35 +
    pricing * 0.15 +
    compliance * 0.2
  ).toFixed(2);

  const getTierBadge = (score: number) => {
    if (score >= 4.5) return { label: "Grade A Elite Supplier", color: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300" };
    if (score >= 3.5) return { label: "Grade B Approved Supplier", color: "bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300" };
    if (score >= 2.5) return { label: "Grade C Conditional", color: "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300" };
    return { label: "High Risk / Under Watch", color: "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300" };
  };

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const formData = new FormData(e.currentTarget);
    formData.append("supplierId", supplier.id);
    formData.append("poId", poId);
    formData.append("deliveryScore", delivery.toString());
    formData.append("qualityScore", quality.toString());
    formData.append("pricingScore", pricing.toString());
    formData.append("complianceScore", compliance.toString());

    const res = await submitVendorEvaluation(formData);
    setLoading(false);

    if (res.success) {
      setSuccess(true);
      setTimeout(() => {
        setIsOpen(false);
        setSuccess(false);
      }, 1000);
    } else {
      setError(res.message || "Failed to submit evaluation");
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className={
          buttonClassName ||
          "inline-flex items-center gap-1.5 px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white rounded-md text-xs font-semibold shadow-xs transition-colors cursor-pointer"
        }
      >
        <Star className="w-3.5 h-3.5 fill-amber-300 text-amber-300" />
        <span>{buttonLabel || "Supplier Rating & VE-01 ⭐️"}</span>
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-2xl max-w-xl w-full p-6 text-gray-900 dark:text-white max-h-[92vh] overflow-y-auto">
            {/* Header */}
            <div className="flex justify-between items-center pb-4 border-b border-gray-100 dark:border-slate-800 mb-5">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 text-amber-600 border border-amber-200 dark:border-amber-800">
                  <Award className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-lg font-bold">
                    Vendor Performance Appraisal (Model VE-01)
                  </h3>
                  <p className="text-xs text-gray-500 dark:text-gray-400 font-mono">
                    የአቅራቢዎች አፈጻጸም ምዘና • PO: {poNumber}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 text-lg font-bold cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {error && (
              <div className="p-3 mb-4 rounded-xl bg-red-50 dark:bg-red-950/30 text-red-600 dark:text-red-400 text-xs flex items-center gap-2 border border-red-200 dark:border-red-900/50">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {success && (
              <div className="p-3 mb-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 text-emerald-600 dark:text-emerald-400 text-xs flex items-center gap-2 border border-emerald-200 dark:border-emerald-900/50 font-bold">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>Evaluation submitted and vendor rating updated successfully!</span>
              </div>
            )}

            {/* Supplier Meta Badge */}
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 mb-5 flex items-center justify-between">
              <div>
                <span className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-1.5">
                  <Building2 className="w-4 h-4 text-blue-600" />
                  {supplier.name}
                </span>
                <span className="text-xs text-slate-500 font-mono">
                  Code: {supplier.supplierCode} {supplier.tinNumber ? `• TIN: ${supplier.tinNumber}` : ""}
                </span>
              </div>
              <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full ${getTierBadge(Number(computedWeighted)).color}`}>
                {getTierBadge(Number(computedWeighted)).label}
              </span>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Evaluator / Chairperson
                  </label>
                  <input
                    type="text"
                    name="evaluatorName"
                    defaultValue="Procurement Inspection Committee"
                    required
                    className="w-full text-xs rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Evaluation Period / PO Context
                  </label>
                  <input
                    type="text"
                    name="reviewPeriod"
                    defaultValue={`PO-${poNumber} / Post-Delivery`}
                    required
                    className="w-full text-xs rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white font-mono"
                  />
                </div>
              </div>

              {/* 4 Pillars Scoring Matrix */}
              <div className="p-4 rounded-xl bg-gray-50 dark:bg-slate-800/40 border border-gray-200 dark:border-slate-700/80 space-y-4">
                <span className="text-xs font-bold text-gray-800 dark:text-gray-200 uppercase tracking-wider block">
                  PPA / MoF 4-Pillar Scoring Criteria (1.0 to 5.0)
                </span>

                {/* Pillar 1 */}
                <div className="space-y-1">
                  <div className="flex justify-between items-center text-xs">
                    <span className="font-semibold text-slate-700 dark:text-slate-300">
                      1. Delivery Timeliness &amp; Logistics (30% Weight)
                    </span>
                    <span className="font-mono font-bold text-amber-600 dark:text-amber-400">
                      {delivery} / 5
                    </span>
                  </div>
                  <input
                    type="range"
                    min="1"
                    max="5"
                    step="1"
                    value={delivery}
                    onChange={(e) => setDelivery(parseInt(e.target.value))}
                    className="w-full accent-amber-500 h-1.5 bg-gray-200 dark:bg-slate-700 rounded-lg cursor-pointer"
                  />
                  <div className="flex justify-between text-[10px] text-gray-400">
                    <span>Critical Delays</span>
                    <span>Acceptable</span>
                    <span>Ahead of Schedule</span>
                  </div>
                </div>

                {/* Pillar 2 */}
                <div className="space-y-1">
                  <div className="flex justify-between items-center text-xs">
                    <span className="font-semibold text-slate-700 dark:text-slate-300">
                      2. Material Quality &amp; Specification Compliance (35% Weight)
                    </span>
                    <span className="font-mono font-bold text-amber-600 dark:text-amber-400">
                      {quality} / 5
                    </span>
                  </div>
                  <input
                    type="range"
                    min="1"
                    max="5"
                    step="1"
                    value={quality}
                    onChange={(e) => setQuality(parseInt(e.target.value))}
                    className="w-full accent-amber-500 h-1.5 bg-gray-200 dark:bg-slate-700 rounded-lg cursor-pointer"
                  />
                  <div className="flex justify-between text-[10px] text-gray-400">
                    <span>High Rejection Rate</span>
                    <span>Spec Compliant</span>
                    <span>Flawless Quality</span>
                  </div>
                </div>

                {/* Pillar 3 */}
                <div className="space-y-1">
                  <div className="flex justify-between items-center text-xs">
                    <span className="font-semibold text-slate-700 dark:text-slate-300">
                      3. Pricing Stability &amp; Invoicing Integrity (15% Weight)
                    </span>
                    <span className="font-mono font-bold text-amber-600 dark:text-amber-400">
                      {pricing} / 5
                    </span>
                  </div>
                  <input
                    type="range"
                    min="1"
                    max="5"
                    step="1"
                    value={pricing}
                    onChange={(e) => setPricing(parseInt(e.target.value))}
                    className="w-full accent-amber-500 h-1.5 bg-gray-200 dark:bg-slate-700 rounded-lg cursor-pointer"
                  />
                  <div className="flex justify-between text-[10px] text-gray-400">
                    <span>Invoice Discrepancies</span>
                    <span>Stable Contract Rate</span>
                    <span>Highly Competitive</span>
                  </div>
                </div>

                {/* Pillar 4 */}
                <div className="space-y-1">
                  <div className="flex justify-between items-center text-xs">
                    <span className="font-semibold text-slate-700 dark:text-slate-300">
                      4. Statutory Tax, TIN &amp; Withholding Compliance (20% Weight)
                    </span>
                    <span className="font-mono font-bold text-amber-600 dark:text-amber-400">
                      {compliance} / 5
                    </span>
                  </div>
                  <input
                    type="range"
                    min="1"
                    max="5"
                    step="1"
                    value={compliance}
                    onChange={(e) => setCompliance(parseInt(e.target.value))}
                    className="w-full accent-amber-500 h-1.5 bg-gray-200 dark:bg-slate-700 rounded-lg cursor-pointer"
                  />
                  <div className="flex justify-between text-[10px] text-gray-400">
                    <span>Missing WHT/TIN</span>
                    <span>Standard Compliant</span>
                    <span>Full Tax Clearance</span>
                  </div>
                </div>
              </div>

              {/* Calculated Weighted Score Meter */}
              <div className="p-4 rounded-xl bg-gradient-to-r from-slate-900 to-blue-950 text-white flex items-center justify-between border border-slate-800">
                <div>
                  <span className="text-[10px] text-slate-400 uppercase tracking-wider block font-bold">
                    Composite Audit Score (የተጠቃለለ ነጥብ)
                  </span>
                  <div className="flex items-baseline gap-2 mt-0.5">
                    <span className="text-2xl font-black font-mono text-amber-400">
                      {computedWeighted}
                    </span>
                    <span className="text-xs text-slate-400">/ 5.00</span>
                  </div>
                </div>
                <div className="text-right">
                  <span className="text-[10px] text-slate-400 uppercase tracking-wider block">
                    Prequalification Status
                  </span>
                  <span className="text-xs font-bold text-emerald-400">
                    {Number(computedWeighted) >= 3.0 ? "✓ RECOMMENDED FOR RE-ORDER" : "⚠ FLAGGED FOR REVIEW"}
                  </span>
                </div>
              </div>

              {/* Remarks */}
              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                  Audit Findings &amp; Quality Notes (የምዘና ውጤት ማብራሪያ)
                </label>
                <textarea
                  name="findings"
                  rows={2}
                  placeholder="e.g. Model 19 received on time; high tensile test results verified by resident engineer; tax documents authenticated."
                  className="w-full text-xs rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white"
                />
              </div>

              {/* Action Buttons */}
              <div className="flex justify-end gap-3 pt-3 border-t border-gray-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="px-4 py-2 text-xs font-semibold text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-800 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="inline-flex items-center gap-1.5 px-5 py-2 text-xs font-bold text-white bg-amber-600 hover:bg-amber-700 disabled:opacity-50 rounded-xl shadow transition cursor-pointer"
                >
                  <Award className="w-4 h-4" />
                  <span>{loading ? "Recording Audit..." : "Submit Model VE-01 Appraisal"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

export function PoSupplierEvaluationDossier({
  supplier,
  poId,
  poNumber,
  evaluations,
}: {
  supplier: SupplierData;
  poId: string;
  poNumber: string;
  evaluations: EvaluationRecord[];
}) {
  const latestEvaluation = evaluations[0] || null;

  return (
    <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
      <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2.5">
        <div className="flex items-center gap-2">
          <Award className="w-4 h-4 text-amber-500" />
          <h3 className="font-bold text-xs uppercase text-slate-800 dark:text-slate-200">
            Supplier Performance Appraisal (Model VE-01 - የአቅራቢዎች አፈጻጸም ምዘና)
          </h3>
        </div>
        <PoSupplierEvaluationButton
          supplier={supplier}
          poId={poId}
          poNumber={poNumber}
          buttonLabel={latestEvaluation ? "Audit Again ⭐️" : "Audit Supplier (VE-01) ⭐️"}
          buttonClassName="inline-flex items-center gap-1.5 px-3 py-1 bg-amber-600 hover:bg-amber-700 text-white rounded-md text-xs font-semibold shadow-xs transition-colors cursor-pointer"
        />
      </div>

      {!latestEvaluation ? (
        <div className="py-5 text-center space-y-2 bg-slate-50/50 dark:bg-slate-800/20 rounded-xl border border-dashed border-slate-200 dark:border-slate-700/60 p-4">
          <Star className="w-8 h-8 text-amber-400/50 mx-auto" />
          <p className="text-xs text-slate-500 font-medium">
            No formal performance appraisal logged yet for this supplier under PO {poNumber}.
          </p>
          <p className="text-[11px] text-slate-400">
            Federal Public Procurement Agency (PPA) standard requires vendor rating post-delivery.
          </p>
          <div className="pt-2">
            <PoSupplierEvaluationButton
              supplier={supplier}
              poId={poId}
              poNumber={poNumber}
              buttonLabel="Conduct Initial Performance Audit ⭐️"
              buttonClassName="inline-flex items-center gap-1.5 px-4 py-1.5 bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-xs font-bold shadow transition cursor-pointer"
            />
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          {/* Top Score Banner */}
          <div className="p-4 rounded-xl bg-gradient-to-r from-amber-950/40 via-slate-900 to-amber-950/20 border border-amber-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-white">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-amber-500/20 border border-amber-500/40 text-amber-400 font-mono font-black text-xl">
                {Number(latestEvaluation.overallScore).toFixed(2)}
              </div>
              <div>
                <span className="text-xs font-bold text-amber-300">
                  Overall Rating: {latestEvaluation.overallScore >= 4.5 ? "Grade A Elite Supplier" : latestEvaluation.overallScore >= 3.5 ? "Grade B Approved" : "Grade C Satisfactory"}
                </span>
                <p className="text-[11px] text-slate-400">
                  Evaluator: {latestEvaluation.evaluatorName} • Period: {latestEvaluation.reviewPeriod}
                </p>
              </div>
            </div>
            <div className="text-right">
              <span className="text-[10px] text-slate-400 font-mono block">
                Audited: {formatDeterministicDate(new Date(latestEvaluation.createdAt))}
              </span>
              <span className="text-[11px] font-bold text-emerald-400">
                Status: {latestEvaluation.status}
              </span>
            </div>
          </div>

          {/* 4 Pillars Breakdown */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
            <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700/60">
              <span className="text-[10px] text-slate-500 block">Delivery (30%)</span>
              <span className="font-mono font-bold text-slate-900 dark:text-white text-sm">
                {latestEvaluation.deliveryScore} / 5.0
              </span>
            </div>
            <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700/60">
              <span className="text-[10px] text-slate-500 block">Quality (35%)</span>
              <span className="font-mono font-bold text-slate-900 dark:text-white text-sm">
                {latestEvaluation.qualityScore} / 5.0
              </span>
            </div>
            <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700/60">
              <span className="text-[10px] text-slate-500 block">Pricing (15%)</span>
              <span className="font-mono font-bold text-slate-900 dark:text-white text-sm">
                {latestEvaluation.pricingScore} / 5.0
              </span>
            </div>
            <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700/60">
              <span className="text-[10px] text-slate-500 block">Compliance (20%)</span>
              <span className="font-mono font-bold text-slate-900 dark:text-white text-sm">
                {latestEvaluation.complianceScore} / 5.0
              </span>
            </div>
          </div>

          {latestEvaluation.findings && (
            <div className="p-3 rounded-lg bg-amber-50/60 dark:bg-amber-950/20 border border-amber-200/60 dark:border-amber-900/40 text-xs text-amber-900 dark:text-amber-200">
              <strong className="font-semibold block mb-0.5">Auditor Findings / Observations:</strong>
              <p>{latestEvaluation.findings}</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

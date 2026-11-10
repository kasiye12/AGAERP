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
  Scale,
  Award,
  Printer,
  TrendingUp,
  Clock,
  Trash2,
  ShieldCheck,
  Check,
  Calculator,
  DollarSign,
  Landmark,
  BarChart3,
  BookOpen,
  Eye,
  Edit3,
} from "lucide-react";
import { CompanyLogo } from "@/components/common/CompanyLogo";
import { useCompanySettings } from "@/components/common/useCompanySettings";
import { DocumentSecuritySeal } from "@/components/common/DocumentSecuritySeal";
import { formatDeterministicDate } from "@/lib/dateUtils";
import {
  createPriceAdjustmentCertificate,
  updateEscalationStatus,
  deletePriceAdjustmentCertificate,
  publishPriceIndexBulletin,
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
}

export interface BulletinOption {
  id: string;
  bulletinCode: string;
  periodMonth: string;
  periodYear: number;
  indexLabor: number;
  indexFuel: number;
  indexCement: number;
  indexBitumen: number;
  indexSteel: number;
  indexEquipment: number;
}

// -------------------------------------------------------------
// 1. NEW PRICE ADJUSTMENT CERTIFICATE MODAL
// -------------------------------------------------------------
export function NewEscalationModal({
  isOpen,
  onClose,
  contracts,
  bulletins,
}: {
  isOpen: boolean;
  onClose: () => void;
  contracts: ContractOption[];
  bulletins: BulletinOption[];
}) {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  // Form State
  const [contractId, setContractId] = useState(contracts[0]?.id || "");
  const [ipcRef, setIpcRef] = useState("IPC-008");
  const [billingMonth, setBillingMonth] = useState("Meskerem 2017 / Sep 2026");
  const [billingMonthEth, setBillingMonthEth] = useState("መስከረም 2017 ዓ.ም");
  const [executedValuation, setExecutedValuation] = useState(14850000);
  const [cumulativePrevious, setCumulativePrevious] = useState(8420000);

  // Weighting coefficients
  const [wFixed, setWFixed] = useState(0.15);
  const [wLabor, setWLabor] = useState(0.20);
  const [wFuel, setWFuel] = useState(0.25);
  const [wCement, setWCement] = useState(0.15);
  const [wBitumen, setWBitumen] = useState(0.10);
  const [wSteel, setWSteel] = useState(0.10);
  const [wEquip, setWEquip] = useState(0.05);

  // Base indices (Lo, Fo, Co, Bo, So, Eo)
  const [lo, setLo] = useState(110.0);
  const [fo, setFo] = useState(118.0);
  const [co, setCo] = useState(115.0);
  const [bo, setBo] = useState(120.0);
  const [so, setSo] = useState(125.0);
  const [eo, setEo] = useState(112.0);

  // Current indices (Ln, Fn, Cn, Bn, Sn, En)
  const [ln, setLn] = useState(136.8);
  const [fn, setFn] = useState(159.2);
  const [cn, setCn] = useState(152.0);
  const [bn, setBn] = useState(165.7);
  const [sn, setSn] = useState(174.3);
  const [en, setEn] = useState(142.5);

  // Signatories
  const [contractorQS, setContractorQS] = useState("Eng. Dawit Tadesse (Lead Commercial QS)");
  const [residentEngineer, setResidentEngineer] = useState("Eng. Fikru Haile (Resident Engineer)");
  const [employerRep, setEmployerRep] = useState("Ato Getachew Molla (ERA / AACRA Director)");

  // Quick select bulletin to populate current indices
  const handleBulletinSelect = (code: string) => {
    const b = bulletins.find((x) => x.bulletinCode === code);
    if (b) {
      setLn(Number(b.indexLabor));
      setFn(Number(b.indexFuel));
      setCn(Number(b.indexCement));
      setBn(Number(b.indexBitumen));
      setSn(Number(b.indexSteel));
      setEn(Number(b.indexEquipment));
    }
  };

  // Live Formula Calculations
  const weightSum = useMemo(() => {
    return wFixed + wLabor + wFuel + wCement + wBitumen + wSteel + wEquip;
  }, [wFixed, wLabor, wFuel, wCement, wBitumen, wSteel, wEquip]);

  const pN = useMemo(() => {
    const rL = lo > 0 ? ln / lo : 1;
    const rF = fo > 0 ? fn / fo : 1;
    const rC = co > 0 ? cn / co : 1;
    const rB = bo > 0 ? bn / bo : 1;
    const rS = so > 0 ? sn / so : 1;
    const rE = eo > 0 ? en / eo : 1;

    return (
      wFixed +
      wLabor * rL +
      wFuel * rF +
      wCement * rC +
      wBitumen * rB +
      wSteel * rS +
      wEquip * rE
    );
  }, [wFixed, wLabor, wFuel, wCement, wBitumen, wSteel, wEquip, lo, fo, co, bo, so, eo, ln, fn, cn, bn, sn, en]);

  const netEscalation = useMemo(() => {
    return (pN - 1.0) * executedValuation;
  }, [pN, executedValuation]);

  const escalationPercent = useMemo(() => {
    return (pN - 1.0) * 100.0;
  }, [pN]);

  const selectedContract = contracts.find((c) => c.id === contractId);

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);

    const formData = new FormData(e.currentTarget);
    formData.set("contractId", contractId);
    if (selectedContract?.projectId) {
      formData.set("projectId", selectedContract.projectId);
    }

    startTransition(async () => {
      const res = await createPriceAdjustmentCertificate(formData);
      if (res.success) {
        onClose();
      } else {
        setError(res.error || "Failed to create certificate.");
      }
    });
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/80 backdrop-blur-xs overflow-y-auto">
      <div className="relative w-full max-w-4xl my-8 bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400">
              <Calculator className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                New Price Adjustment Certificate (Model PA-01)
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                FIDIC Cl. 13.8 Price Fluctuation Multiplier & Index Formula
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Live Calculation Preview Banner */}
        <div className="px-6 py-3 bg-gradient-to-r from-blue-600/10 via-indigo-600/10 to-violet-600/10 border-b border-blue-500/20 flex flex-wrap items-center justify-between gap-4 text-xs">
          <div className="flex items-center gap-4">
            <div>
              <span className="text-slate-500 dark:text-slate-400 block text-[10px] uppercase font-bold">Multiplier Pn</span>
              <span className="font-mono font-bold text-base text-blue-600 dark:text-blue-400">
                {pN.toFixed(5)}
              </span>
            </div>
            <div>
              <span className="text-slate-500 dark:text-slate-400 block text-[10px] uppercase font-bold">Escalation Rate</span>
              <span className={`font-mono font-bold text-base ${escalationPercent >= 0 ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600"}`}>
                {escalationPercent >= 0 ? "+" : ""}{escalationPercent.toFixed(3)}%
              </span>
            </div>
            <div>
              <span className="text-slate-500 dark:text-slate-400 block text-[10px] uppercase font-bold">Net Escalation (ETB)</span>
              <span className="font-mono font-bold text-base text-slate-900 dark:text-white">
                {netEscalation.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ETB
              </span>
            </div>
          </div>
          <div className="text-right">
            <span className="text-slate-500 dark:text-slate-400 block text-[10px] uppercase font-bold">Weights Sum</span>
            <span className={`font-mono font-bold ${Math.abs(weightSum - 1.0) < 0.01 ? "text-emerald-600 dark:text-emerald-400" : "text-amber-500"}`}>
              {weightSum.toFixed(3)} / 1.000
            </span>
          </div>
        </div>

        {error && (
          <div className="mx-6 mt-4 p-3 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900 rounded-xl text-rose-600 dark:text-rose-300 text-xs flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="p-6 space-y-6 max-h-[75vh] overflow-y-auto">
          {/* Section 1: Contract & Billing Month */}
          <div>
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">
              1. Contract & Payment Certificate Reference
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Prime Contract *
                </label>
                <select
                  value={contractId}
                  onChange={(e) => setContractId(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                  required
                >
                  {contracts.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.contractNo} - {c.title}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Related IPC Ref *
                </label>
                <input
                  type="text"
                  name="ipcRef"
                  value={ipcRef}
                  onChange={(e) => setIpcRef(e.target.value)}
                  placeholder="e.g. IPC-008"
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-mono"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Quick Load CSA Bulletin
                </label>
                <select
                  onChange={(e) => handleBulletinSelect(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 text-slate-700 dark:text-slate-300"
                >
                  <option value="">-- Select ESS / CSA Bulletin --</option>
                  {bulletins.map((b) => (
                    <option key={b.bulletinCode} value={b.bulletinCode}>
                      {b.bulletinCode} ({b.periodMonth} {b.periodYear})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Billing Period (English) *
                </label>
                <input
                  type="text"
                  name="billingMonth"
                  value={billingMonth}
                  onChange={(e) => setBillingMonth(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  የሂሳብ ወር (በኢትዮጵያ ዘመን አቆጣጠር)
                </label>
                <input
                  type="text"
                  name="billingMonthEth"
                  value={billingMonthEth}
                  onChange={(e) => setBillingMonthEth(e.target.value)}
                  placeholder="e.g. መስከረም 2017 ዓ.ም"
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Executed Monthly Valuation Vn (ETB) *
                </label>
                <input
                  type="number"
                  step="0.01"
                  name="executedWorkValuation"
                  value={executedValuation}
                  onChange={(e) => setExecutedValuation(parseFloat(e.target.value) || 0)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-mono font-bold"
                  required
                />
              </div>
            </div>
          </div>

          {/* Section 2: Contract Weighting Coefficients */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                2. Weighting Coefficients (FIDIC Clause 13.8)
              </h3>
              <span className="text-[11px] text-slate-500">
                $\sum = a + b + c + d + e + f + g = 1.00$
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-2.5 bg-slate-50 dark:bg-slate-800/40 p-3 rounded-xl border border-slate-200 dark:border-slate-800">
              <div>
                <label className="block text-[11px] font-medium text-slate-500 mb-1">Fixed (a)</label>
                <input
                  type="number"
                  step="0.01"
                  name="weightFixed"
                  value={wFixed}
                  onChange={(e) => setWFixed(parseFloat(e.target.value) || 0)}
                  className="w-full px-2 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono"
                  required
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-500 mb-1">Labor (b)</label>
                <input
                  type="number"
                  step="0.01"
                  name="weightLabor"
                  value={wLabor}
                  onChange={(e) => setWLabor(parseFloat(e.target.value) || 0)}
                  className="w-full px-2 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono"
                  required
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-500 mb-1">Fuel (c)</label>
                <input
                  type="number"
                  step="0.01"
                  name="weightFuel"
                  value={wFuel}
                  onChange={(e) => setWFuel(parseFloat(e.target.value) || 0)}
                  className="w-full px-2 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono"
                  required
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-500 mb-1">Cement (d)</label>
                <input
                  type="number"
                  step="0.01"
                  name="weightCement"
                  value={wCement}
                  onChange={(e) => setWCement(parseFloat(e.target.value) || 0)}
                  className="w-full px-2 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono"
                  required
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-500 mb-1">Bitumen (e)</label>
                <input
                  type="number"
                  step="0.01"
                  name="weightBitumen"
                  value={wBitumen}
                  onChange={(e) => setWBitumen(parseFloat(e.target.value) || 0)}
                  className="w-full px-2 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono"
                  required
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-500 mb-1">Steel (f)</label>
                <input
                  type="number"
                  step="0.01"
                  name="weightSteel"
                  value={wSteel}
                  onChange={(e) => setWSteel(parseFloat(e.target.value) || 0)}
                  className="w-full px-2 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono"
                  required
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-500 mb-1">Plant (g)</label>
                <input
                  type="number"
                  step="0.01"
                  name="weightEquipment"
                  value={wEquip}
                  onChange={(e) => setWEquip(parseFloat(e.target.value) || 0)}
                  className="w-full px-2 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono"
                  required
                />
              </div>
            </div>
          </div>

          {/* Section 3: Cost Indices (Base vs Current) */}
          <div>
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
              3. Comparative Cost Indices (Base Month Io vs Current Month In)
            </h3>
            <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 text-[11px] uppercase">
                  <tr>
                    <th className="px-3 py-2 font-bold">Element</th>
                    <th className="px-3 py-2 font-bold">Base Index (Io)</th>
                    <th className="px-3 py-2 font-bold">Current Index (In)</th>
                    <th className="px-3 py-2 font-bold">Ratio (In/Io)</th>
                    <th className="px-3 py-2 font-bold">Weight (W)</th>
                    <th className="px-3 py-2 font-bold text-right">Weighted Pn Component</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-800 dark:text-slate-200">
                  <tr>
                    <td className="px-3 py-1.5 font-semibold text-slate-500">Fixed / Non-adjustable</td>
                    <td className="px-3 py-1.5 font-mono text-slate-400">1.00</td>
                    <td className="px-3 py-1.5 font-mono text-slate-400">1.00</td>
                    <td className="px-3 py-1.5 font-mono">1.000</td>
                    <td className="px-3 py-1.5 font-mono">{wFixed.toFixed(2)}</td>
                    <td className="px-3 py-1.5 font-mono font-bold text-right">{(wFixed * 1.0).toFixed(5)}</td>
                  </tr>
                  <tr>
                    <td className="px-3 py-1.5 font-semibold">Labor (የጉልበት ዋጋ)</td>
                    <td className="px-3 py-1.5">
                      <input
                        type="number"
                        step="0.1"
                        name="baseIndexLabor"
                        value={lo}
                        onChange={(e) => setLo(parseFloat(e.target.value) || 0)}
                        className="w-20 px-2 py-1 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono"
                      />
                    </td>
                    <td className="px-3 py-1.5">
                      <input
                        type="number"
                        step="0.1"
                        name="currentIndexLabor"
                        value={ln}
                        onChange={(e) => setLn(parseFloat(e.target.value) || 0)}
                        className="w-20 px-2 py-1 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono"
                      />
                    </td>
                    <td className="px-3 py-1.5 font-mono">{(lo > 0 ? ln / lo : 1).toFixed(4)}</td>
                    <td className="px-3 py-1.5 font-mono">{wLabor.toFixed(2)}</td>
                    <td className="px-3 py-1.5 font-mono font-bold text-right">{(wLabor * (lo > 0 ? ln / lo : 1)).toFixed(5)}</td>
                  </tr>
                  <tr>
                    <td className="px-3 py-1.5 font-semibold">Fuel / Diesel (የነዳጅ ዋጋ)</td>
                    <td className="px-3 py-1.5">
                      <input
                        type="number"
                        step="0.1"
                        name="baseIndexFuel"
                        value={fo}
                        onChange={(e) => setFo(parseFloat(e.target.value) || 0)}
                        className="w-20 px-2 py-1 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono"
                      />
                    </td>
                    <td className="px-3 py-1.5">
                      <input
                        type="number"
                        step="0.1"
                        name="currentIndexFuel"
                        value={fn}
                        onChange={(e) => setFn(parseFloat(e.target.value) || 0)}
                        className="w-20 px-2 py-1 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono"
                      />
                    </td>
                    <td className="px-3 py-1.5 font-mono">{(fo > 0 ? fn / fo : 1).toFixed(4)}</td>
                    <td className="px-3 py-1.5 font-mono">{wFuel.toFixed(2)}</td>
                    <td className="px-3 py-1.5 font-mono font-bold text-right">{(wFuel * (fo > 0 ? fn / fo : 1)).toFixed(5)}</td>
                  </tr>
                  <tr>
                    <td className="px-3 py-1.5 font-semibold">Cement (የሲሚንቶ ዋጋ)</td>
                    <td className="px-3 py-1.5">
                      <input
                        type="number"
                        step="0.1"
                        name="baseIndexCement"
                        value={co}
                        onChange={(e) => setCo(parseFloat(e.target.value) || 0)}
                        className="w-20 px-2 py-1 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono"
                      />
                    </td>
                    <td className="px-3 py-1.5">
                      <input
                        type="number"
                        step="0.1"
                        name="currentIndexCement"
                        value={cn}
                        onChange={(e) => setCn(parseFloat(e.target.value) || 0)}
                        className="w-20 px-2 py-1 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono"
                      />
                    </td>
                    <td className="px-3 py-1.5 font-mono">{(co > 0 ? cn / co : 1).toFixed(4)}</td>
                    <td className="px-3 py-1.5 font-mono">{wCement.toFixed(2)}</td>
                    <td className="px-3 py-1.5 font-mono font-bold text-right">{(wCement * (co > 0 ? cn / co : 1)).toFixed(5)}</td>
                  </tr>
                  <tr>
                    <td className="px-3 py-1.5 font-semibold">Bitumen (የአስፋልት ቢቱመን)</td>
                    <td className="px-3 py-1.5">
                      <input
                        type="number"
                        step="0.1"
                        name="baseIndexBitumen"
                        value={bo}
                        onChange={(e) => setBo(parseFloat(e.target.value) || 0)}
                        className="w-20 px-2 py-1 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono"
                      />
                    </td>
                    <td className="px-3 py-1.5">
                      <input
                        type="number"
                        step="0.1"
                        name="currentIndexBitumen"
                        value={bn}
                        onChange={(e) => setBn(parseFloat(e.target.value) || 0)}
                        className="w-20 px-2 py-1 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono"
                      />
                    </td>
                    <td className="px-3 py-1.5 font-mono">{(bo > 0 ? bn / bo : 1).toFixed(4)}</td>
                    <td className="px-3 py-1.5 font-mono">{wBitumen.toFixed(2)}</td>
                    <td className="px-3 py-1.5 font-mono font-bold text-right">{(wBitumen * (bo > 0 ? bn / bo : 1)).toFixed(5)}</td>
                  </tr>
                  <tr>
                    <td className="px-3 py-1.5 font-semibold">Reinforcing Steel (የብረት ዋጋ)</td>
                    <td className="px-3 py-1.5">
                      <input
                        type="number"
                        step="0.1"
                        name="baseIndexSteel"
                        value={so}
                        onChange={(e) => setSo(parseFloat(e.target.value) || 0)}
                        className="w-20 px-2 py-1 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono"
                      />
                    </td>
                    <td className="px-3 py-1.5">
                      <input
                        type="number"
                        step="0.1"
                        name="currentIndexSteel"
                        value={sn}
                        onChange={(e) => setSn(parseFloat(e.target.value) || 0)}
                        className="w-20 px-2 py-1 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono"
                      />
                    </td>
                    <td className="px-3 py-1.5 font-mono">{(so > 0 ? sn / so : 1).toFixed(4)}</td>
                    <td className="px-3 py-1.5 font-mono">{wSteel.toFixed(2)}</td>
                    <td className="px-3 py-1.5 font-mono font-bold text-right">{(wSteel * (so > 0 ? sn / so : 1)).toFixed(5)}</td>
                  </tr>
                  <tr>
                    <td className="px-3 py-1.5 font-semibold">Equipment & Parts (መለዋወጫ)</td>
                    <td className="px-3 py-1.5">
                      <input
                        type="number"
                        step="0.1"
                        name="baseIndexEquipment"
                        value={eo}
                        onChange={(e) => setEo(parseFloat(e.target.value) || 0)}
                        className="w-20 px-2 py-1 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono"
                      />
                    </td>
                    <td className="px-3 py-1.5">
                      <input
                        type="number"
                        step="0.1"
                        name="currentIndexEquipment"
                        value={en}
                        onChange={(e) => setEn(parseFloat(e.target.value) || 0)}
                        className="w-20 px-2 py-1 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono"
                      />
                    </td>
                    <td className="px-3 py-1.5 font-mono">{(eo > 0 ? en / eo : 1).toFixed(4)}</td>
                    <td className="px-3 py-1.5 font-mono">{wEquip.toFixed(2)}</td>
                    <td className="px-3 py-1.5 font-mono font-bold text-right">{(wEquip * (eo > 0 ? en / eo : 1)).toFixed(5)}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* Section 4: Cumulative & Signatories */}
          <div>
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
              4. Cumulative Tracking & Endorsement Matrix
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Previous Cumulative (ETB)
                </label>
                <input
                  type="number"
                  step="0.01"
                  name="cumulativePrevious"
                  value={cumulativePrevious}
                  onChange={(e) => setCumulativePrevious(parseFloat(e.target.value) || 0)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Contractor Lead QS
                </label>
                <input
                  type="text"
                  name="contractorQS"
                  value={contractorQS}
                  onChange={(e) => setContractorQS(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Resident Supervising Engineer
                </label>
                <input
                  type="text"
                  name="residentEngineer"
                  value={residentEngineer}
                  onChange={(e) => setResidentEngineer(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Employer Representative
                </label>
                <input
                  type="text"
                  name="employerRep"
                  value={employerRep}
                  onChange={(e) => setEmployerRep(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                />
              </div>
            </div>
          </div>

          {/* Form Actions */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isPending}
              className="px-6 py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-xl shadow-md disabled:opacity-50 flex items-center gap-2"
            >
              {isPending ? "Generating Certificate..." : "Issue Price Adjustment Certificate"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// -------------------------------------------------------------
// 2. OFFICIAL PRINT MODAL (MODEL PA-01 / OF/AGA/CON/068)
// -------------------------------------------------------------
export function OfficialEscalationPrintModal({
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

  const pN = Number(certificate.adjustmentFactorPn);
  const netEscalation = Number(certificate.netEscalationAmount);
  const executedVal = Number(certificate.executedWorkValuation);
  const ratePercent = Number(certificate.escalationRatePercent);

  // Components breakdown table
  const components = [
    { name: "Fixed Non-Adjustable Portion", code: "a", w: Number(certificate.weightFixed), lo: 1, ln: 1, ratio: 1 },
    { name: "Direct Site Labor", code: "b", w: Number(certificate.weightLabor), lo: Number(certificate.baseIndexLabor), ln: Number(certificate.currentIndexLabor), ratio: Number(certificate.currentIndexLabor) / (Number(certificate.baseIndexLabor) || 1) },
    { name: "Fuel & Diesel Energy", code: "c", w: Number(certificate.weightFuel), lo: Number(certificate.baseIndexFuel), ln: Number(certificate.currentIndexFuel), ratio: Number(certificate.currentIndexFuel) / (Number(certificate.baseIndexFuel) || 1) },
    { name: "Portland Cement", code: "d", w: Number(certificate.weightCement), lo: Number(certificate.baseIndexCement), ln: Number(certificate.currentIndexCement), ratio: Number(certificate.currentIndexCement) / (Number(certificate.baseIndexCement) || 1) },
    { name: "Bitumen & Asphalt Binder", code: "e", w: Number(certificate.weightBitumen), lo: Number(certificate.baseIndexBitumen), ln: Number(certificate.currentIndexBitumen), ratio: Number(certificate.currentIndexBitumen) / (Number(certificate.baseIndexBitumen) || 1) },
    { name: "Reinforcing Steel Bars", code: "f", w: Number(certificate.weightSteel), lo: Number(certificate.baseIndexSteel), ln: Number(certificate.currentIndexSteel), ratio: Number(certificate.currentIndexSteel) / (Number(certificate.baseIndexSteel) || 1) },
    { name: "Equipment & Mechanical Spares", code: "g", w: Number(certificate.weightEquipment), lo: Number(certificate.baseIndexEquipment), ln: Number(certificate.currentIndexEquipment), ratio: Number(certificate.currentIndexEquipment) / (Number(certificate.baseIndexEquipment) || 1) },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/80 backdrop-blur-xs overflow-y-auto print:p-0 print:bg-white print:static">
      <div className="relative w-full max-w-4xl my-8 bg-white text-slate-900 rounded-2xl shadow-2xl border border-slate-200 overflow-hidden print:border-none print:shadow-none print:m-0 print:w-full print:rounded-none">
        {/* Modal Controls (Hidden in Print) */}
        <div className="flex items-center justify-between px-6 py-3 bg-slate-900 text-white print:hidden">
          <div className="flex items-center gap-2 text-xs font-semibold">
            <Printer className="w-4 h-4 text-blue-400" />
            <span>Official Print Preview - Form Model PA-01 ({certificate.docRef})</span>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={() => window.print()}
              className="px-4 py-1.5 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 shadow-sm"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print Certificate</span>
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
          {/* Header Block */}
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
                <p className="text-[10px] text-slate-500">
                  Engineering Commercial Department • Contract Administration
                </p>
              </div>
            </div>

            <div className="text-right border-l-2 border-slate-900 pl-4 space-y-0.5">
              <div className="text-[10px] font-bold uppercase text-slate-500">Form Reference</div>
              <div className="font-mono font-black text-xs text-blue-700">{certificate.docRef}</div>
              <div className="text-[10px] font-semibold text-slate-600">Model: {certificate.formCode}</div>
              <div className="font-mono font-bold text-xs text-slate-900">{certificate.certificateNo}</div>
            </div>
          </div>

          {/* Title Banner */}
          <div className="text-center py-2 bg-slate-100 border-y-2 border-slate-900">
            <h2 className="text-sm font-black uppercase tracking-wide text-slate-900">
              FIDIC CLAUSE 13.8 PRICE ADJUSTMENT & ESCALATION CERTIFICATE
            </h2>
            <p className="text-xs font-bold text-slate-700">
              የዋጋ ማስተካከያ እና ማካካሻ ክፍያ ማረጋገጫ ሰነድ
            </p>
          </div>

          {/* Project & Contract Metadata */}
          <div className="grid grid-cols-2 gap-4 border border-slate-300 p-3 rounded-lg bg-slate-50/50">
            <div className="space-y-1">
              <div><span className="font-bold text-slate-600">Project Name:</span> <span className="font-semibold text-slate-900">{certificate.project?.name || "Awash Bridge Construction"}</span></div>
              <div><span className="font-bold text-slate-600">Project Code:</span> <span className="font-mono text-slate-900">{certificate.project?.code || "PRJ-AWASH-01"}</span></div>
              <div><span className="font-bold text-slate-600">Contract No:</span> <span className="font-mono font-bold text-slate-900">{certificate.contract?.contractNo || "CON-2023-001"}</span></div>
              <div><span className="font-bold text-slate-600">Employer:</span> <span className="text-slate-900">{certificate.contract?.clientName || "Ethiopian Roads Administration"}</span></div>
            </div>
            <div className="space-y-1">
              <div><span className="font-bold text-slate-600">Interim Payment Ref:</span> <span className="font-mono font-bold text-blue-700">{certificate.ipcRef}</span></div>
              <div><span className="font-bold text-slate-600">Billing Month:</span> <span className="font-semibold text-slate-900">{certificate.billingMonth}</span> {certificate.billingMonthEth && `(${certificate.billingMonthEth})`}</div>
              <div><span className="font-bold text-slate-600">Issuance Date:</span> <span className="font-mono text-slate-900">{formatDeterministicDate(certificate.issueDate)}</span></div>
              <div><span className="font-bold text-slate-600">Status:</span> <span className="font-bold text-emerald-700">{certificate.status}</span></div>
            </div>
          </div>

          {/* Mathematical Formula Banner */}
          <div className="p-3 bg-blue-50/70 border border-blue-200 rounded-lg text-center space-y-1">
            <span className="text-[10px] font-bold text-blue-800 uppercase tracking-wider block">
              Contractual Formula (FIDIC 1999 Red/Pink Book Sub-Clause 13.8)
            </span>
            <div className="font-mono text-xs font-bold text-slate-900">
              Pn = a + b(Ln/Lo) + c(Fn/Fo) + d(Cn/Co) + e(Bn/Bo) + f(Sn/So) + g(En/Eo)
            </div>
            <p className="text-[10px] text-slate-500">
              Cost indices sourced from official monthly bulletins published by Ethiopian Statistics Service (ESS / CSA).
            </p>
          </div>

          {/* Comparative Index Table */}
          <div className="border border-slate-300 rounded-lg overflow-hidden">
            <table className="w-full text-[11px] text-left">
              <thead className="bg-slate-200 text-slate-900 font-bold uppercase text-[10px]">
                <tr>
                  <th className="px-2.5 py-2">Cost Head Element</th>
                  <th className="px-2.5 py-2 text-center">Sym</th>
                  <th className="px-2.5 py-2 text-right">Weight (W)</th>
                  <th className="px-2.5 py-2 text-right">Base Index (Io)</th>
                  <th className="px-2.5 py-2 text-right">Current Index (In)</th>
                  <th className="px-2.5 py-2 text-right">Ratio (In/Io)</th>
                  <th className="px-2.5 py-2 text-right">Weighted Factor</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {components.map((c, idx) => {
                  const factor = c.w * c.ratio;
                  return (
                    <tr key={idx} className={idx === 0 ? "bg-slate-50" : ""}>
                      <td className="px-2.5 py-1.5 font-semibold">{c.name}</td>
                      <td className="px-2.5 py-1.5 text-center font-mono font-bold text-slate-500">{c.code}</td>
                      <td className="px-2.5 py-1.5 text-right font-mono">{c.w.toFixed(2)}</td>
                      <td className="px-2.5 py-1.5 text-right font-mono">{c.lo.toFixed(1)}</td>
                      <td className="px-2.5 py-1.5 text-right font-mono font-semibold">{c.ln.toFixed(1)}</td>
                      <td className="px-2.5 py-1.5 text-right font-mono">{c.ratio.toFixed(4)}</td>
                      <td className="px-2.5 py-1.5 text-right font-mono font-bold">{factor.toFixed(5)}</td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot className="bg-slate-100 font-bold border-t-2 border-slate-900 text-xs">
                <tr>
                  <td colSpan={2} className="px-2.5 py-2">TOTAL WEIGHT & ADJUSTMENT FACTOR Pn</td>
                  <td className="px-2.5 py-2 text-right font-mono">1.00</td>
                  <td colSpan={3} className="px-2.5 py-2 text-right text-slate-600">Calculated Pn Factor:</td>
                  <td className="px-2.5 py-2 text-right font-mono text-blue-700 font-black">{pN.toFixed(5)}</td>
                </tr>
              </tfoot>
            </table>
          </div>

          {/* Financial Computations Grid */}
          <div className="grid grid-cols-2 gap-4 border-2 border-slate-900 p-4 rounded-xl bg-slate-50">
            <div className="space-y-1.5">
              <div className="flex justify-between">
                <span className="font-semibold text-slate-600">Gross Interim Valuation (Vn):</span>
                <span className="font-mono font-bold text-slate-900">{executedVal.toLocaleString()} ETB</span>
              </div>
              <div className="flex justify-between">
                <span className="font-semibold text-slate-600">Price Adjustment Factor (Pn):</span>
                <span className="font-mono font-bold text-blue-700">{pN.toFixed(5)}</span>
              </div>
              <div className="flex justify-between">
                <span className="font-semibold text-slate-600">Escalation Percentage (Pn - 1):</span>
                <span className="font-mono font-bold text-emerald-700">+{ratePercent.toFixed(3)}%</span>
              </div>
            </div>
            <div className="space-y-1.5 border-l-2 border-slate-300 pl-4">
              <div className="flex justify-between">
                <span className="font-semibold text-slate-600">Current Net Price Escalation:</span>
                <span className="font-mono font-black text-sm text-slate-900">{netEscalation.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB</span>
              </div>
              <div className="flex justify-between">
                <span className="font-semibold text-slate-600">Previous Cumulative Escalation:</span>
                <span className="font-mono text-slate-700">{Number(certificate.cumulativePrevious).toLocaleString()} ETB</span>
              </div>
              <div className="flex justify-between border-t border-slate-300 pt-1">
                <span className="font-black text-slate-900">Total Cumulative to Date:</span>
                <span className="font-mono font-black text-emerald-800 text-sm">{Number(certificate.cumulativeToDate).toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB</span>
              </div>
            </div>
          </div>

          {/* Security Seal & QR Code */}
          <div className="flex items-center justify-between border-t border-b border-slate-300 py-3">
            <div className="space-y-1">
              <div className="font-bold text-[10px] uppercase text-slate-500">Security & Integrity Verification</div>
              <p className="text-[10px] text-slate-600 max-w-md">
                This document is secured by SHA-256 cryptographic hashing. Any altering of weights, indices, or figures invalidates the institutional certification.
              </p>
            </div>
            <DocumentSecuritySeal
              documentRef={certificate.certificateNo}
              documentType="MODEL_PA_01"
              securityToken={`AGA-SEC-${certificate.certificateNo.replace(/[^A-Z0-9]/g, "")}`}
              securityHash={certificate.securityHash}
              issueDate={certificate.issueDate}
            />
          </div>

          {/* Tri-Partite Endorsement Matrix */}
          <div>
            <div className="text-[10px] font-bold uppercase text-slate-400 mb-2">
              Official Tri-Partite Endorsement & Sign-Off Matrix
            </div>
            <div className="grid grid-cols-3 gap-3 border border-slate-300 rounded-lg p-3 text-center">
              <div className="space-y-3">
                <div className="text-[10px] font-bold text-slate-500 uppercase">Prepared By (Contractor)</div>
                <div className="h-10 border-b border-dashed border-slate-300 flex items-end justify-center pb-1">
                  <span className="font-serif italic text-slate-700 text-xs">Dawit Tadesse</span>
                </div>
                <div>
                  <div className="font-bold text-slate-900">{certificate.contractorQS}</div>
                  <div className="text-[10px] text-slate-500">Lead Commercial QS</div>
                </div>
              </div>

              <div className="space-y-3 border-x border-slate-200 px-2">
                <div className="text-[10px] font-bold text-slate-500 uppercase">Certified By (Consultant)</div>
                <div className="h-10 border-b border-dashed border-slate-300 flex items-end justify-center pb-1">
                  <span className="font-serif italic text-slate-700 text-xs">Eng. Fikru Haile</span>
                </div>
                <div>
                  <div className="font-bold text-slate-900">{certificate.residentEngineer}</div>
                  <div className="text-[10px] text-slate-500">Supervising Resident Engineer</div>
                </div>
              </div>

              <div className="space-y-3">
                <div className="text-[10px] font-bold text-slate-500 uppercase">Approved By (Employer)</div>
                <div className="h-10 border-b border-dashed border-slate-300 flex items-end justify-center pb-1">
                  <span className="font-serif italic text-slate-700 text-xs">Getachew Molla</span>
                </div>
                <div>
                  <div className="font-bold text-slate-900">{certificate.employerRep}</div>
                  <div className="text-[10px] text-slate-500">ERA / AACRA Representative</div>
                </div>
              </div>
            </div>
          </div>

          {/* Footer Audit Notice */}
          <div className="border-t border-black/30 pt-3 flex flex-col sm:flex-row justify-between items-center text-[10px] text-slate-600">
            <div className="flex items-center gap-2">
              <CompanyLogo size={14} className="rounded-full shadow-xs" />
              <span>Powered by AGA ERP • Specialized Construction ERP</span>
            </div>
            <div>Form Ref: OF/AGA/CON/068 • Issue № 01 • Price Adjustment &amp; Escalation Certificate</div>
          </div>
        </div>
      </div>
    </div>
  );
}

// -------------------------------------------------------------
// 3. UPDATE STATUS MODAL
// -------------------------------------------------------------
export function UpdateEscalationStatusModal({
  isOpen,
  onClose,
  certificate,
}: {
  isOpen: boolean;
  onClose: () => void;
  certificate: any;
}) {
  const [isPending, startTransition] = useTransition();
  const [status, setStatus] = useState(certificate?.status || "ENGINEER_CERTIFIED");
  const [remarks, setRemarks] = useState(certificate?.engineerRemarks || "");
  const [error, setError] = useState<string | null>(null);

  if (!isOpen || !certificate) return null;

  const handleUpdate = () => {
    setError(null);
    startTransition(async () => {
      const res = await updateEscalationStatus(certificate.id, status, remarks);
      if (res.success) {
        onClose();
      } else {
        setError(res.error || "Failed to update status.");
      }
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/80 backdrop-blur-xs">
      <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-2xl p-6 shadow-2xl border border-slate-200 dark:border-slate-800 space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <ClipboardCheck className="w-4 h-4 text-blue-500" />
            <span>Update Certificate Status</span>
          </h3>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600">
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div className="p-2.5 bg-rose-50 dark:bg-rose-950/50 text-rose-600 text-xs rounded-lg">
            {error}
          </div>
        )}

        <div className="space-y-3 text-xs">
          <div>
            <span className="text-slate-500">Certificate:</span>{" "}
            <span className="font-mono font-bold text-slate-900 dark:text-white">{certificate.certificateNo}</span>
          </div>

          <div>
            <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1">
              Workflow Status
            </label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
            >
              <option value="SUBMITTED">SUBMITTED (Under Review)</option>
              <option value="ENGINEER_CERTIFIED">ENGINEER_CERTIFIED (Consultant Approved)</option>
              <option value="EMPLOYER_APPROVED">EMPLOYER_APPROVED (Client Verified)</option>
              <option value="PAID">PAID (Disbursed via Treasury)</option>
              <option value="DISPUTED">DISPUTED (Contested Formula / Indices)</option>
            </select>
          </div>

          <div>
            <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1">
              Engineer / Employer Endorsement Remarks
            </label>
            <textarea
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              rows={3}
              placeholder="Enter determination notes or verification particulars..."
              className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
            />
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1.5 text-xs text-slate-500 hover:text-slate-700"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleUpdate}
            disabled={isPending}
            className="px-4 py-2 text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white rounded-xl shadow-sm disabled:opacity-50"
          >
            {isPending ? "Updating..." : "Save Endorsement"}
          </button>
        </div>
      </div>
    </div>
  );
}

// -------------------------------------------------------------
// 4. PUBLISH BULLETIN MODAL
// -------------------------------------------------------------
export function NewPriceIndexBulletinModal({
  isOpen,
  onClose,
}: {
  isOpen: boolean;
  onClose: () => void;
}) {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    const formData = new FormData(e.currentTarget);
    startTransition(async () => {
      const res = await publishPriceIndexBulletin(formData);
      if (res.success) {
        onClose();
      } else {
        setError(res.error || "Failed to publish index bulletin.");
      }
    });
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/80 backdrop-blur-xs">
      <div className="w-full max-w-lg bg-white dark:bg-slate-900 rounded-2xl p-6 shadow-2xl border border-slate-200 dark:border-slate-800 space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-indigo-500" />
            <span>Publish National Cost Index Bulletin (ESS / CSA)</span>
          </h3>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600">
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div className="p-2.5 bg-rose-50 text-rose-600 text-xs rounded-lg">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1">
                Period Month *
              </label>
              <input
                type="text"
                name="periodMonth"
                placeholder="e.g. Oct 2026 / Tikimt"
                required
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1">
                Period Year *
              </label>
              <input
                type="number"
                name="periodYear"
                defaultValue={2026}
                required
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            <div>
              <label className="block text-[11px] font-medium text-slate-500 mb-1">Labor Index</label>
              <input type="number" step="0.1" name="indexLabor" defaultValue={138.0} required className="w-full px-2 py-1.5 rounded border border-slate-300 dark:border-slate-700 font-mono" />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-500 mb-1">Fuel Index</label>
              <input type="number" step="0.1" name="indexFuel" defaultValue={162.5} required className="w-full px-2 py-1.5 rounded border border-slate-300 dark:border-slate-700 font-mono" />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-500 mb-1">Cement Index</label>
              <input type="number" step="0.1" name="indexCement" defaultValue={155.0} required className="w-full px-2 py-1.5 rounded border border-slate-300 dark:border-slate-700 font-mono" />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-500 mb-1">Bitumen Index</label>
              <input type="number" step="0.1" name="indexBitumen" defaultValue={168.0} required className="w-full px-2 py-1.5 rounded border border-slate-300 dark:border-slate-700 font-mono" />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-500 mb-1">Steel Index</label>
              <input type="number" step="0.1" name="indexSteel" defaultValue={178.0} required className="w-full px-2 py-1.5 rounded border border-slate-300 dark:border-slate-700 font-mono" />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-500 mb-1">Equipment Index</label>
              <input type="number" step="0.1" name="indexEquipment" defaultValue={145.0} required className="w-full px-2 py-1.5 rounded border border-slate-300 dark:border-slate-700 font-mono" />
            </div>
          </div>

          <div>
            <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1">
              Source & Agency Notes
            </label>
            <input
              type="text"
              name="remarks"
              placeholder="e.g. Statistical report released on 15 Oct 2026"
              className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1.5 text-xs text-slate-500 hover:text-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isPending}
              className="px-4 py-2 text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl shadow-sm disabled:opacity-50"
            >
              {isPending ? "Publishing..." : "Publish Bulletin"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// -------------------------------------------------------------
// 5. DELETE MODAL
// -------------------------------------------------------------
export function DeleteEscalationModal({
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
      const res = await deletePriceAdjustmentCertificate(certificate.id);
      if (res.success) {
        onClose();
      } else {
        setError(res.error || "Failed to delete certificate.");
      }
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/80 backdrop-blur-xs">
      <div className="w-full max-w-sm bg-white dark:bg-slate-900 rounded-2xl p-6 shadow-2xl border border-slate-200 dark:border-slate-800 space-y-4">
        <div className="flex items-center gap-3 text-rose-600">
          <Trash2 className="w-6 h-6" />
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">Delete Price Adjustment</h3>
        </div>

        {error && (
          <div className="p-2.5 bg-rose-50 text-rose-600 text-xs rounded-lg">
            {error}
          </div>
        )}

        <p className="text-xs text-slate-600 dark:text-slate-400">
          Are you sure you want to delete certificate <span className="font-mono font-bold text-slate-900 dark:text-white">{certificate.certificateNo}</span> ({certificate.billingMonth})? This action cannot be undone.
        </p>

        <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1.5 text-xs text-slate-500 hover:text-slate-700"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleDelete}
            disabled={isPending}
            className="px-4 py-2 text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white rounded-xl shadow-sm disabled:opacity-50"
          >
            {isPending ? "Deleting..." : "Confirm Delete"}
          </button>
        </div>
      </div>
    </div>
  );
}

// -------------------------------------------------------------
// 6. VIEW ESCALATION CERTIFICATE DOSSIER MODAL
// -------------------------------------------------------------
export function ViewEscalationModal({
  isOpen,
  onClose,
  certificate,
  onEdit,
  onPrint,
}: {
  isOpen: boolean;
  onClose: () => void;
  certificate: any;
  onEdit?: () => void;
  onPrint?: () => void;
}) {
  if (!isOpen || !certificate) return null;

  const pN = Number(certificate.adjustmentFactorPn || 1);
  const netEscalation = Number(certificate.netEscalationAmount || 0);
  const executedVal = Number(certificate.executedWorkValuation || 0);
  const ratePercent = Number(certificate.escalationRatePercent || 0);

  const components = [
    { name: "Fixed Non-Adjustable Portion", code: "a", w: Number(certificate.weightFixed || 0), lo: 1, ln: 1, ratio: 1 },
    { name: "Direct Site Labor", code: "b", w: Number(certificate.weightLabor || 0), lo: Number(certificate.baseIndexLabor || 1), ln: Number(certificate.currentIndexLabor || 1), ratio: Number(certificate.currentIndexLabor || 1) / (Number(certificate.baseIndexLabor) || 1) },
    { name: "Fuel & Diesel Energy", code: "c", w: Number(certificate.weightFuel || 0), lo: Number(certificate.baseIndexFuel || 1), ln: Number(certificate.currentIndexFuel || 1), ratio: Number(certificate.currentIndexFuel || 1) / (Number(certificate.baseIndexFuel) || 1) },
    { name: "Portland Cement", code: "d", w: Number(certificate.weightCement || 0), lo: Number(certificate.baseIndexCement || 1), ln: Number(certificate.currentIndexCement || 1), ratio: Number(certificate.currentIndexCement || 1) / (Number(certificate.baseIndexCement) || 1) },
    { name: "Bitumen & Asphalt Binder", code: "e", w: Number(certificate.weightBitumen || 0), lo: Number(certificate.baseIndexBitumen || 1), ln: Number(certificate.currentIndexBitumen || 1), ratio: Number(certificate.currentIndexBitumen || 1) / (Number(certificate.baseIndexBitumen) || 1) },
    { name: "Reinforcing Steel Bars", code: "f", w: Number(certificate.weightSteel || 0), lo: Number(certificate.baseIndexSteel || 1), ln: Number(certificate.currentIndexSteel || 1), ratio: Number(certificate.currentIndexSteel || 1) / (Number(certificate.baseIndexSteel) || 1) },
    { name: "Equipment & Mechanical Spares", code: "g", w: Number(certificate.weightEquipment || 0), lo: Number(certificate.baseIndexEquipment || 1), ln: Number(certificate.currentIndexEquipment || 1), ratio: Number(certificate.currentIndexEquipment || 1) / (Number(certificate.baseIndexEquipment) || 1) },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white dark:bg-slate-900 rounded-3xl shadow-2xl max-w-4xl w-full border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="p-6 bg-gradient-to-r from-slate-900 via-blue-950 to-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-blue-500/20 rounded-2xl border border-blue-400/30">
              <Scale className="w-6 h-6 text-blue-300" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-bold font-mono tracking-tight text-blue-200">
                  {certificate.certificateNo}
                </h2>
                <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-white/10 text-blue-100 border border-white/20">
                  {certificate.formCode || "MODEL_PA_01"}
                </span>
                <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-white/10 text-slate-300 border border-white/10">
                  {certificate.docRef}
                </span>
              </div>
              <p className="text-xs text-slate-300 mt-0.5">
                FIDIC Cl. 13.8 Price Adjustment Certificate • Interim Payment Ref: {certificate.ipcRef}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span
              className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider ${
                certificate.status === "PAID"
                  ? "bg-emerald-500/20 text-emerald-300 border border-emerald-400/30"
                  : certificate.status === "EMPLOYER_APPROVED"
                  ? "bg-blue-500/20 text-blue-300 border border-blue-400/30"
                  : certificate.status === "ENGINEER_CERTIFIED"
                  ? "bg-indigo-500/20 text-indigo-300 border border-indigo-400/30"
                  : certificate.status === "DISPUTED"
                  ? "bg-rose-500/20 text-rose-300 border border-rose-400/30"
                  : "bg-amber-500/20 text-amber-300 border border-amber-400/30"
              }`}
            >
              {certificate.status}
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
          {/* 4 Financial & Calculation KPIs */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <div className="p-3.5 bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200/80 dark:border-blue-800/60 rounded-2xl">
              <div className="text-[10px] uppercase font-bold text-blue-800 dark:text-blue-300">
                Net Price Escalation
              </div>
              <div className="text-base font-black font-mono text-blue-950 dark:text-blue-100 mt-1">
                {netEscalation.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ETB
              </div>
              <div className="text-[10px] text-blue-600 dark:text-blue-400 mt-0.5">
                Vn × (Pn - 1)
              </div>
            </div>

            <div className="p-3.5 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-2xl">
              <div className="text-[10px] uppercase font-bold text-slate-500 dark:text-slate-400">
                Adjustment Factor (Pn)
              </div>
              <div className="text-base font-black font-mono text-slate-900 dark:text-slate-100 mt-1">
                {pN.toFixed(5)}
              </div>
              <div className="text-[10px] text-emerald-600 dark:text-emerald-400 mt-0.5 font-bold">
                +{ratePercent.toFixed(2)}% net escalation
              </div>
            </div>

            <div className="p-3.5 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-2xl">
              <div className="text-[10px] uppercase font-bold text-slate-500 dark:text-slate-400">
                Executed Valuation (Vn)
              </div>
              <div className="text-base font-bold font-mono text-slate-900 dark:text-slate-100 mt-1">
                {executedVal.toLocaleString()} ETB
              </div>
              <div className="text-[10px] text-slate-500 mt-0.5">
                Effective works this IPC
              </div>
            </div>

            <div className="p-3.5 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-2xl">
              <div className="text-[10px] uppercase font-bold text-slate-500 dark:text-slate-400">
                Cumulative To Date
              </div>
              <div className="text-base font-bold font-mono text-slate-900 dark:text-slate-100 mt-1">
                {Number(certificate.cumulativeToDate || 0).toLocaleString()} ETB
              </div>
              <div className="text-[10px] text-slate-500 mt-0.5">
                Previous: {Number(certificate.cumulativePrevious || 0).toLocaleString()} ETB
              </div>
            </div>
          </div>

          {/* Contractual & Billing Details */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 bg-slate-50/70 dark:bg-slate-800/40 rounded-2xl border border-slate-200 dark:border-slate-700 space-y-2">
              <div className="text-[10px] uppercase font-bold text-slate-500">
                Contractual & IPC Baseline
              </div>
              <div>
                <span className="text-slate-500 text-[11px]">Contract:</span>
                <div className="font-bold text-slate-900 dark:text-slate-100">
                  {certificate.contract?.title || "N/A"}
                </div>
                {certificate.contract?.contractNo && (
                  <div className="text-[10px] text-slate-500 font-mono">
                    {certificate.contract.contractNo}
                  </div>
                )}
              </div>
              <div>
                <span className="text-slate-500 text-[11px]">Project:</span>
                <div className="font-semibold text-slate-800 dark:text-slate-200">
                  {certificate.project?.name || "N/A"}
                </div>
              </div>
              <div>
                <span className="text-slate-500 text-[11px]">Interim Payment Certificate:</span>
                <div className="font-mono font-bold text-blue-600 dark:text-blue-400">
                  {certificate.ipcRef}
                </div>
              </div>
            </div>

            <div className="p-4 bg-slate-50/70 dark:bg-slate-800/40 rounded-2xl border border-slate-200 dark:border-slate-700 space-y-2">
              <div className="text-[10px] uppercase font-bold text-slate-500">
                Billing Period & Governing Protocol
              </div>
              <div>
                <span className="text-slate-500 text-[11px]">Billing Month:</span>
                <div className="font-bold text-slate-900 dark:text-slate-100">
                  {certificate.billingMonth} {certificate.billingMonthEth ? `(${certificate.billingMonthEth})` : ""}
                </div>
              </div>
              <div>
                <span className="text-slate-500 text-[11px]">Issue Date:</span>
                <div className="font-medium text-slate-700 dark:text-slate-300">
                  {formatDeterministicDate(certificate.issueDate)}
                </div>
              </div>
              <div>
                <span className="text-slate-500 text-[11px]">Governing Standard:</span>
                <div className="font-semibold text-slate-800 dark:text-slate-200">
                  FIDIC Conditions of Contract Clause 13.8 (Price Adjustments)
                </div>
              </div>
            </div>
          </div>

          {/* 7-Component Index Breakdown Table */}
          <div className="space-y-2">
            <div className="text-[10px] uppercase font-bold text-slate-500">
              Clause 13.8 Weighting & Cost Indices Component Matrix
            </div>
            <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-700">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold uppercase text-[10px]">
                  <tr>
                    <th className="p-2.5">Component</th>
                    <th className="p-2.5 text-center">Sym</th>
                    <th className="p-2.5 text-right">Weight (w)</th>
                    <th className="p-2.5 text-right">Base Lo</th>
                    <th className="p-2.5 text-right">Current Ln</th>
                    <th className="p-2.5 text-right">Ratio (Ln/Lo)</th>
                    <th className="p-2.5 text-right">Weighted Term</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {components.map((c) => {
                    const contribution = c.code === "a" ? c.w : c.w * c.ratio;
                    return (
                      <tr key={c.code} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/40">
                        <td className="p-2.5 font-medium text-slate-900 dark:text-white">
                          {c.name}
                        </td>
                        <td className="p-2.5 text-center font-mono font-bold text-blue-600">
                          {c.code}
                        </td>
                        <td className="p-2.5 text-right font-mono">
                          {c.w.toFixed(3)}
                        </td>
                        <td className="p-2.5 text-right font-mono text-slate-500">
                          {c.code === "a" ? "—" : c.lo.toFixed(2)}
                        </td>
                        <td className="p-2.5 text-right font-mono text-slate-700 dark:text-slate-300">
                          {c.code === "a" ? "—" : c.ln.toFixed(2)}
                        </td>
                        <td className="p-2.5 text-right font-mono">
                          {c.code === "a" ? "1.00000" : c.ratio.toFixed(5)}
                        </td>
                        <td className="p-2.5 text-right font-mono font-bold text-slate-900 dark:text-white">
                          {contribution.toFixed(5)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
                <tfoot className="bg-slate-50 dark:bg-slate-800 font-bold border-t border-slate-200 dark:border-slate-700">
                  <tr>
                    <td colSpan={2} className="p-2.5 text-slate-900 dark:text-white uppercase text-[10px]">
                      Sum of Components (Pn Factor)
                    </td>
                    <td className="p-2.5 text-right font-mono">
                      {components.reduce((acc, c) => acc + c.w, 0).toFixed(3)}
                    </td>
                    <td colSpan={3}></td>
                    <td className="p-2.5 text-right font-mono text-blue-600 dark:text-blue-400 font-black text-sm">
                      {pN.toFixed(5)}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>

          {/* Remarks & Endorsements */}
          {certificate.engineerRemarks && (
            <div className="p-4 bg-slate-50 dark:bg-slate-800/40 rounded-2xl border border-slate-200 dark:border-slate-700 space-y-1">
              <div className="text-[10px] uppercase font-bold text-slate-500">
                Engineer Remarks & Determination Notes
              </div>
              <p className="text-slate-700 dark:text-slate-300 whitespace-pre-line">
                {certificate.engineerRemarks}
              </p>
            </div>
          )}

          {/* Endorsements Matrix */}
          <div className="p-4 bg-slate-50 dark:bg-slate-800/40 rounded-2xl border border-slate-200 dark:border-slate-700">
            <div className="text-[10px] uppercase font-bold text-slate-500 mb-3">
              Official Endorsement Sign-off
            </div>
            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="p-2.5 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800">
                <div className="text-[10px] text-slate-400 uppercase">Contractor QS (Prepared)</div>
                <div className="font-bold text-slate-800 dark:text-slate-200 mt-1 truncate">
                  {certificate.contractorQS || "Commercial QS"}
                </div>
              </div>
              <div className="p-2.5 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800">
                <div className="text-[10px] text-slate-400 uppercase">Resident Engineer (Certified)</div>
                <div className="font-bold text-slate-800 dark:text-slate-200 mt-1 truncate">
                  {certificate.residentEngineer || "Awaiting Certification"}
                </div>
              </div>
              <div className="p-2.5 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800">
                <div className="text-[10px] text-slate-400 uppercase">Employer Rep (Approved)</div>
                <div className="font-bold text-slate-800 dark:text-slate-200 mt-1 truncate">
                  {certificate.employerRep || "Awaiting Approval"}
                </div>
              </div>
            </div>
          </div>

          {/* Security Seal */}
          {certificate.securityHash && (
            <div className="p-3 bg-slate-100 dark:bg-slate-800 rounded-xl font-mono text-[10px] text-slate-500 flex items-center justify-between">
              <span>Security Hash (SHA-256): {certificate.securityHash}</span>
              <span className="text-emerald-600 font-bold">VERIFIED</span>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 bg-slate-50 dark:bg-slate-800/50 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="text-[11px] text-slate-500">
            Form Model PA-01 • Ethiopian Statistics Service (ESS) Price Indices
          </div>
          <div className="flex items-center gap-2">
            {onPrint && (
              <button
                type="button"
                onClick={onPrint}
                className="px-4 py-2 text-xs font-bold rounded-xl bg-blue-100 hover:bg-blue-200 text-blue-900 border border-blue-300 dark:bg-blue-900/40 dark:text-blue-200 dark:border-blue-700 flex items-center gap-1.5 transition"
              >
                <Printer className="w-3.5 h-3.5" />
                Print PA-01
              </button>
            )}
            {onEdit && (
              <button
                type="button"
                onClick={onEdit}
                className="px-4 py-2 text-xs font-bold rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-800 dark:bg-slate-700 dark:text-slate-200 dark:hover:bg-slate-600 flex items-center gap-1.5 transition"
              >
                <Edit3 className="w-3.5 h-3.5" />
                Update Status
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

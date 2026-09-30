"use client";

import { useState } from "react";
import { formatETB } from "@/lib/statutoryTaxes";
import { NewTaxModal, EditTaxModal } from "./TaxModals";
import { toggleTaxStatus } from "./actions";

interface TaxConfigData {
  id: string;
  code: string;
  name: string;
  nameAmharic: string | null;
  rate: number;
  taxType: string;
  applicableTo: string;
  thresholdAmount: number | null;
  isStatutory: boolean;
  legalArticle: string | null;
  description: string | null;
  isActive: boolean;
}

interface TaxesClientViewProps {
  initialTaxes: TaxConfigData[];
}

export function TaxesClientView({ initialTaxes }: TaxesClientViewProps) {
  const [taxes] = useState<TaxConfigData[]>(initialTaxes);
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("ALL");
  const [isNewModalOpen, setIsNewModalOpen] = useState(false);
  const [editingTax, setEditingTax] = useState<TaxConfigData | null>(null);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  const filteredTaxes = initialTaxes.filter((t) => {
    const matchesSearch =
      t.code.toLowerCase().includes(search.toLowerCase()) ||
      t.name.toLowerCase().includes(search.toLowerCase()) ||
      (t.nameAmharic && t.nameAmharic.includes(search)) ||
      (t.legalArticle && t.legalArticle.toLowerCase().includes(search.toLowerCase()));

    const matchesType = typeFilter === "ALL" || t.taxType === typeFilter;
    return matchesSearch && matchesType;
  });

  const activeCount = initialTaxes.filter((t) => t.isActive).length;
  const statutoryCount = initialTaxes.filter((t) => t.isStatutory).length;
  const whtCount = initialTaxes.filter((t) => t.taxType === "WITHHOLDING").length;

  async function handleToggle(tax: TaxConfigData) {
    setTogglingId(tax.id);
    await toggleTaxStatus(tax.id, tax.isActive);
    setTogglingId(null);
  }

  function getTaxTypeBadge(type: string) {
    switch (type) {
      case "VAT":
        return <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">VAT 15%</span>;
      case "WITHHOLDING":
        return <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-blue-500/10 text-blue-400 border border-blue-500/20">Withholding</span>;
      case "TOT":
        return <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-amber-500/10 text-amber-400 border border-amber-500/20">TOT</span>;
      case "RETENTION":
        return <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-purple-500/10 text-purple-400 border border-purple-500/20">Retention</span>;
      case "CUSTOMS":
        return <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">Customs</span>;
      default:
        return <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-slate-800 text-slate-300">{type}</span>;
    }
  }

  return (
    <div className="space-y-6">
      {/* Top Banner / Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-slate-900 border border-slate-800 p-6 rounded-2xl">
        <div>
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-2xl">
              ⚖️
            </div>
            <div>
              <h1 className="text-xl font-bold text-white tracking-tight">
                Tax, Withholding & Statutory Deductions Configuration
              </h1>
              <p className="text-xs text-slate-400 mt-0.5">
                የታክስ፣ የቅድመ ግብር (Withholding) እና የውል ማስከበሪያ ማቆያ ምጣኔዎች ማስተዳደሪያ
              </p>
            </div>
          </div>
          <p className="text-xs text-slate-400 mt-2 max-w-2xl">
            Administer statutory and enterprise tax rules (Proclamation No. 285/2002, 979/2016, 308/2002).
            Active configurations dynamically populate RFQs, Quotations, Purchase Orders, and Payment Vouchers across TNT ERP.
          </p>
        </div>

        <button
          onClick={() => setIsNewModalOpen(true)}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-sm font-semibold transition-all shadow-lg shadow-emerald-600/20 whitespace-nowrap"
        >
          <span>＋</span> Add Tax / Deduction Type
        </button>
      </div>

      {/* Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl">
          <div className="text-xs font-medium text-slate-400">Total Configured Taxes</div>
          <div className="text-2xl font-bold text-white mt-1">{initialTaxes.length}</div>
          <div className="text-[11px] text-emerald-400 mt-1 flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
            {activeCount} active in live workflows
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl">
          <div className="text-xs font-medium text-slate-400">Statutory Mandates</div>
          <div className="text-2xl font-bold text-white mt-1">{statutoryCount}</div>
          <div className="text-[11px] text-slate-400 mt-1">Federal FDRE Proclamations</div>
        </div>

        <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl">
          <div className="text-xs font-medium text-slate-400">Withholding Schedules</div>
          <div className="text-2xl font-bold text-white mt-1">{whtCount}</div>
          <div className="text-[11px] text-blue-400 mt-1">Art. 92 Goods & Services</div>
        </div>

        <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl">
          <div className="text-xs font-medium text-slate-400">Standard VAT Rate</div>
          <div className="text-2xl font-bold text-emerald-400 mt-1">15.00%</div>
          <div className="text-[11px] text-slate-400 mt-1">Proc. No. 285/2002</div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-slate-900/60 p-3 rounded-xl border border-slate-800">
        <div className="flex items-center gap-2 overflow-x-auto w-full sm:w-auto pb-1 sm:pb-0">
          {["ALL", "VAT", "WITHHOLDING", "TOT", "RETENTION", "CUSTOMS"].map((t) => (
            <button
              key={t}
              onClick={() => setTypeFilter(t)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                typeFilter === t
                  ? "bg-emerald-600 text-white shadow-sm"
                  : "bg-slate-800/80 text-slate-400 hover:text-white hover:bg-slate-800"
              }`}
            >
              {t === "ALL" ? "All Tax Types" : t}
            </button>
          ))}
        </div>

        <div className="w-full sm:w-72">
          <input
            type="text"
            placeholder="Search by code, name, article..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
          />
        </div>
      </div>

      {/* Tax Configurations Table */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-950/80 text-slate-400 border-b border-slate-800 uppercase font-mono tracking-wider">
              <tr>
                <th className="px-4 py-3">Code / Category</th>
                <th className="px-4 py-3">Name & Statutory Title</th>
                <th className="px-4 py-3 text-right">Rate (%)</th>
                <th className="px-4 py-3">Threshold / Applicability</th>
                <th className="px-4 py-3">Legal Basis</th>
                <th className="px-4 py-3 text-center">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 text-slate-300">
              {filteredTaxes.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-slate-500">
                    No tax configurations found matching the criteria.
                  </td>
                </tr>
              ) : (
                filteredTaxes.map((tax) => (
                  <tr key={tax.id} className="hover:bg-slate-800/30 transition-colors">
                    <td className="px-4 py-3 whitespace-nowrap">
                      <div className="font-mono font-bold text-white text-sm">{tax.code}</div>
                      <div className="mt-1">{getTaxTypeBadge(tax.taxType)}</div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-semibold text-white">{tax.name}</div>
                      {tax.nameAmharic && (
                        <div className="text-slate-400 text-[11px] mt-0.5">{tax.nameAmharic}</div>
                      )}
                      {tax.isStatutory && (
                        <span className="inline-block mt-1 text-[10px] text-amber-400 bg-amber-500/10 px-1.5 py-0.2 rounded border border-amber-500/20">
                          Federal Statutory
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <span className="text-base font-bold text-white font-mono">{tax.rate.toFixed(2)}</span>
                      <span className="text-slate-400 ml-0.5">%</span>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      {tax.thresholdAmount && tax.thresholdAmount > 0 ? (
                        <div className="text-slate-300 font-mono">
                          ≥ {formatETB(tax.thresholdAmount)}
                        </div>
                      ) : (
                        <div className="text-slate-500">No threshold</div>
                      )}
                      <div className="text-[10px] text-slate-400 mt-0.5">
                        Applies to: <span className="text-slate-300 font-medium">{tax.applicableTo}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-slate-400 max-w-xs truncate" title={tax.legalArticle || ""}>
                      {tax.legalArticle || "Enterprise Policy"}
                    </td>
                    <td className="px-4 py-3 text-center whitespace-nowrap">
                      <button
                        onClick={() => handleToggle(tax)}
                        disabled={togglingId === tax.id}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold transition-all ${
                          tax.isActive
                            ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 hover:bg-emerald-500/20"
                            : "bg-slate-800 text-slate-400 border border-slate-700 hover:bg-slate-700"
                        }`}
                      >
                        <span className={`w-1.5 h-1.5 rounded-full ${tax.isActive ? "bg-emerald-400" : "bg-slate-500"}`}></span>
                        {tax.isActive ? "Active" : "Disabled"}
                      </button>
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <button
                        onClick={() => setEditingTax(tax)}
                        className="text-slate-400 hover:text-white px-2.5 py-1 rounded-lg hover:bg-slate-800 text-xs font-medium transition-colors"
                      >
                        Edit ✎
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modals */}
      <NewTaxModal
        isOpen={isNewModalOpen}
        onClose={() => setIsNewModalOpen(false)}
      />

      <EditTaxModal
        tax={editingTax}
        onClose={() => setEditingTax(null)}
      />
    </div>
  );
}

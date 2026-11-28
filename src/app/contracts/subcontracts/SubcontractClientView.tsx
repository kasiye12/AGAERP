"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  FileText,
  DollarSign,
  ShieldCheck,
  Building2,
  Clock,
  Printer,
  Plus,
  Search,
  Filter,
  Download,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  Calculator,
  UserCheck,
  Layers,
  ChevronRight,
  Scale,
  Eye,
  Trash2,
  Edit,
  Briefcase,
  BadgeCheck,
} from "lucide-react";
import { formatDeterministicDate } from "@/lib/dateUtils";
import {
  OfficialSubcontractPrintModal,
  NewSubcontractAgreementModal,
  EditSubcontractModal,
  AddRateScheduleModal,
  AddTakeOffModal,
  AddEvaluationModal,
  UpdateSubcontractStatusModal,
  DeleteSubcontractModal,
  ProjectOption,
  SubcontractorOption,
} from "./SubcontractModals";

export function SubcontractClientView({
  agreements,
  projects,
  subcontractors,
}: {
  agreements: any[];
  projects: ProjectOption[];
  subcontractors: SubcontractorOption[];
}) {
  const [activeTab, setActiveTab] = useState<"agreements" | "rates" | "takeoffs" | "evaluations">("agreements");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedAgreementForPrint, setSelectedAgreementForPrint] = useState<any | null>(null);
  const [selectedAgreementForStatus, setSelectedAgreementForStatus] = useState<any | null>(null);
  const [selectedAgreementForRate, setSelectedAgreementForRate] = useState<string | null>(null);
  const [selectedAgreementForTakeOff, setSelectedAgreementForTakeOff] = useState<string | null>(null);
  const [selectedAgreementForEval, setSelectedAgreementForEval] = useState<string | null>(null);
  const [selectedAgreementForEdit, setSelectedAgreementForEdit] = useState<any | null>(null);
  const [selectedAgreementForDelete, setSelectedAgreementForDelete] = useState<any | null>(null);
  const [showNewModal, setShowNewModal] = useState(false);

  // Compute KPI summaries
  const totalCommitted = agreements.reduce((acc, a) => acc + Number(a.contractSum || 0), 0);
  const totalApg = agreements.reduce((acc, a) => acc + Number(a.advancePaymentSum || 0), 0);
  const totalRetention = agreements.reduce(
    (acc, a) => acc + (Number(a.contractSum || 0) * Number(a.retentionPercent || 5)) / 100,
    0
  );
  const activePartnersCount = new Set(agreements.map((a) => a.subContractorId)).size;

  // Flatten nested arrays for tab views
  const allRates = agreements.flatMap((a) =>
    (a.rateSchedules || []).map((r: any) => ({ ...r, agreementNo: a.agreementNo, partnerName: a.subcontractor?.name }))
  );
  const allTakeOffs = agreements.flatMap((a) =>
    (a.takeOffSheets || []).map((t: any) => ({ ...t, agreementNo: a.agreementNo, partnerName: a.subcontractor?.name }))
  );
  const allEvaluations = agreements.flatMap((a) =>
    (a.evaluations || []).map((e: any) => ({ ...e, agreementNo: a.agreementNo, partnerName: a.subcontractor?.name }))
  );

  // Search filtering
  const filteredAgreements = agreements.filter((a) => {
    const q = searchQuery.toLowerCase();
    return (
      a.agreementNo.toLowerCase().includes(q) ||
      a.title.toLowerCase().includes(q) ||
      a.subcontractor?.name.toLowerCase().includes(q) ||
      a.project?.name.toLowerCase().includes(q) ||
      a.tradeCategory.toLowerCase().includes(q)
    );
  });

  const exportCsv = () => {
    const headers = [
      "Agreement No",
      "Title",
      "Trade Partner",
      "Project",
      "Trade Category",
      "Contract Sum (ETB)",
      "Advance %",
      "Advance Sum (ETB)",
      "Retention %",
      "Agreement Date",
      "Deadline",
      "Status",
    ];

    const rows = filteredAgreements.map((a) => [
      a.agreementNo,
      `"${a.title.replace(/"/g, '""')}"`,
      `"${(a.subcontractor?.name || "").replace(/"/g, '""')}"`,
      `"${(a.project?.name || "").replace(/"/g, '""')}"`,
      a.tradeCategory,
      a.contractSum,
      a.advancePaymentPercent,
      a.advancePaymentSum,
      a.retentionPercent,
      formatDeterministicDate(a.agreementDate),
      formatDeterministicDate(a.completionDeadline),
      a.status,
    ]);

    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `AGA_Subcontract_Agreements_SUB01_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6">
      {/* 4 Executive KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs flex items-center gap-4">
          <div className="p-3 rounded-xl bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300">
            <DollarSign className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Total Subcontract Sum
            </span>
            <p className="text-xl font-black text-slate-900 dark:text-white">
              ETB {(totalCommitted / 1000000).toFixed(2)}M
            </p>
            <span className="text-[11px] text-slate-400">Committed Portfolio</span>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs flex items-center gap-4">
          <div className="p-3 rounded-xl bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Advance Guarantee (APG)
            </span>
            <p className="text-xl font-black text-slate-900 dark:text-white">
              ETB {(totalApg / 1000000).toFixed(2)}M
            </p>
            <span className="text-[11px] text-slate-400">15% Standard CPO Coverage</span>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs flex items-center gap-4">
          <div className="p-3 rounded-xl bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
            <Scale className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Retention Fund (5%)
            </span>
            <p className="text-xl font-black text-slate-900 dark:text-white">
              ETB {(totalRetention / 1000000).toFixed(2)}M
            </p>
            <span className="text-[11px] text-slate-400">FIDIC Red Book Clause 14.9</span>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs flex items-center gap-4">
          <div className="p-3 rounded-xl bg-purple-100 text-purple-700 dark:bg-purple-950 dark:text-purple-300">
            <Building2 className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Mobilized Partners
            </span>
            <p className="text-xl font-black text-slate-900 dark:text-white">
              {activePartnersCount} Contractors
            </p>
            <span className="text-[11px] text-slate-400">{agreements.length} Active Agreements</span>
          </div>
        </div>
      </div>

      {/* Action Controls & Navigation Tabs */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
        {/* Desk Switcher */}
        <div className="flex items-center gap-1.5 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl overflow-x-auto w-full sm:w-auto">
          <button
            onClick={() => setActiveTab("agreements")}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
              activeTab === "agreements"
                ? "bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-xs"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900"
            }`}
          >
            Agreements Register ({agreements.length})
          </button>
          <button
            onClick={() => setActiveTab("rates")}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
              activeTab === "rates"
                ? "bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-xs"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900"
            }`}
          >
            Rate Schedules (PA-SQA-002) ({allRates.length})
          </button>
          <button
            onClick={() => setActiveTab("takeoffs")}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
              activeTab === "takeoffs"
                ? "bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-xs"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900"
            }`}
          >
            Measurement Take-Offs (PA-SQA-006) ({allTakeOffs.length})
          </button>
          <button
            onClick={() => setActiveTab("evaluations")}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
              activeTab === "evaluations"
                ? "bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-xs"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900"
            }`}
          >
            Partner Evaluations (PA-SQA-003) ({allEvaluations.length})
          </button>
        </div>

        {/* Search & Intake Buttons */}
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <div className="relative flex-1 sm:w-64">
            <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-400" />
            <input
              type="text"
              placeholder="Filter agreements or partners..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full text-xs rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 pl-8 pr-3 py-2 text-slate-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <button
            onClick={exportCsv}
            title="Export CSV"
            className="p-2 rounded-xl border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300"
          >
            <Download className="w-4 h-4" />
          </button>

          <Link
            href="/contracts/subcontracts/reports/of-070"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800 text-xs font-bold hover:bg-emerald-100 transition-colors shadow-xs whitespace-nowrap"
          >
            <UserCheck className="w-3.5 h-3.5 text-emerald-600" />
            OF-070 Ratings Dossier
          </Link>

          <Link
            href="/contracts/subcontracts/reports/of-059"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 border border-blue-300 dark:border-blue-800 text-xs font-bold hover:bg-blue-100 transition-colors shadow-xs whitespace-nowrap"
            title="Form OF/AGA/CON/059 - Subcontractor Variation Orders & Scope Adjustments Dossier"
          >
            <Briefcase className="w-3.5 h-3.5 text-blue-600" />
            OF-059 Subcontract VOs
          </Link>

          <Link
            href="/contracts/subcontracts/reports/of-061"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-purple-50 dark:bg-purple-950/40 text-purple-700 dark:text-purple-300 border border-purple-300 dark:border-purple-800 text-xs font-bold hover:bg-purple-100 transition-colors shadow-xs whitespace-nowrap"
            title="Form OF/AGA/CON/061 - Subcontractor Final Account & Defect Liability Clearance Dossier"
          >
            <BadgeCheck className="w-3.5 h-3.5 text-purple-600" />
            OF-061 Final Accounts
          </Link>

          <button
            onClick={() => setShowNewModal(true)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-blue-600 text-white text-xs font-bold hover:bg-blue-700 transition-colors shadow-xs whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            New Agreement (SUB-01)
          </button>
        </div>
      </div>

      {/* Tab 1: Agreements Register Desk */}
      {activeTab === "agreements" && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 font-bold">
                  <th className="p-3.5">Agreement No</th>
                  <th className="p-3.5">Trade Partner & Scope</th>
                  <th className="p-3.5">Project Site</th>
                  <th className="p-3.5">Category</th>
                  <th className="p-3.5 text-right">Contract Sum (ETB)</th>
                  <th className="p-3.5 text-right">APG (15%)</th>
                  <th className="p-3.5">Deadline</th>
                  <th className="p-3.5">Status</th>
                  <th className="p-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-800 dark:text-slate-200">
                {filteredAgreements.map((agreement) => (
                  <tr key={agreement.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/50 transition-colors">
                    <td className="p-3.5 font-mono font-bold text-blue-600 dark:text-blue-400">
                      {agreement.agreementNo}
                    </td>
                    <td className="p-3.5">
                      <div className="font-bold text-slate-900 dark:text-white">
                        {agreement.subcontractor?.name}
                      </div>
                      <div className="text-[11px] text-slate-500 line-clamp-1 max-w-xs">
                        {agreement.title}
                      </div>
                    </td>
                    <td className="p-3.5">
                      <span className="font-semibold">{agreement.project?.name}</span>
                      <span className="block text-[10px] text-slate-400 font-mono">
                        {agreement.project?.code}
                      </span>
                    </td>
                    <td className="p-3.5">
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                        {agreement.tradeCategory.replace(/_/g, " ")}
                      </span>
                    </td>
                    <td className="p-3.5 text-right font-mono font-bold text-slate-900 dark:text-white">
                      {Number(agreement.contractSum).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </td>
                    <td className="p-3.5 text-right font-mono text-amber-600 dark:text-amber-400">
                      {Number(agreement.advancePaymentSum).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </td>
                    <td className="p-3.5 text-slate-600 dark:text-slate-400">
                      {formatDeterministicDate(agreement.completionDeadline)}
                    </td>
                    <td className="p-3.5">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                        {agreement.status}
                      </span>
                    </td>
                    <td className="p-3.5 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => setSelectedAgreementForPrint(agreement)}
                          title="View 360° Agreement & Print (Model SUB-01)"
                          className="p-1.5 rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100 dark:bg-blue-950 dark:text-blue-300 transition-colors"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => setSelectedAgreementForEdit(agreement)}
                          title="Edit Subcontract Agreement"
                          className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 transition-colors"
                        >
                          <Edit className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => setSelectedAgreementForRate(agreement.id)}
                          title="Add Rate Item (PA-SQA-002)"
                          className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 transition-colors"
                        >
                          <DollarSign className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => setSelectedAgreementForTakeOff(agreement.id)}
                          title="Add Take-Off Sheet (PA-SQA-006)"
                          className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 transition-colors"
                        >
                          <Calculator className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => setSelectedAgreementForEval(agreement.id)}
                          title="Performance Rating (PA-SQA-003)"
                          className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 transition-colors"
                        >
                          <UserCheck className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => setSelectedAgreementForStatus(agreement)}
                          title="Update Status"
                          className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 transition-colors"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => setSelectedAgreementForDelete(agreement)}
                          title="Delete Subcontract Agreement"
                          className="p-1.5 rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-100 dark:bg-rose-950/40 dark:text-rose-400 transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 2: Rate Schedules Desk (PA-SQA-002 & PA-SQA-004) */}
      {activeTab === "rates" && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
          <div className="p-4 bg-slate-50 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-800">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
              Subcontractor Rates & Unit Rate Schedules (Fulfills SRS PA-SQA-002 & PA-SQA-004)
            </h3>
            <p className="text-[11px] text-slate-500">
              All agreed rates, descriptions of work, units of measure, rates in ETB, and approved variations.
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 font-bold">
                  <th className="p-3.5">Item No</th>
                  <th className="p-3.5">Agreement & Partner</th>
                  <th className="p-3.5">Description of Work</th>
                  <th className="p-3.5">Unit</th>
                  <th className="p-3.5 text-right">Unit Rate (ETB)</th>
                  <th className="p-3.5 text-right">Est. Quantity</th>
                  <th className="p-3.5 text-right">Total Amount (ETB)</th>
                  <th className="p-3.5">Remarks</th>
                  <th className="p-3.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {allRates.map((rate, idx) => (
                  <tr key={idx} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/50">
                    <td className="p-3.5 font-mono font-bold text-slate-900 dark:text-white">{rate.itemNo}</td>
                    <td className="p-3.5">
                      <span className="font-bold block text-blue-600 dark:text-blue-400">{rate.agreementNo}</span>
                      <span className="text-[10px] text-slate-400">{rate.partnerName}</span>
                    </td>
                    <td className="p-3.5 font-semibold text-slate-900 dark:text-white max-w-sm">
                      {rate.workDescription}
                    </td>
                    <td className="p-3.5 font-mono">{rate.unit}</td>
                    <td className="p-3.5 font-mono text-right font-bold text-slate-900 dark:text-white">
                      {Number(rate.unitRate).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </td>
                    <td className="p-3.5 font-mono text-right">{Number(rate.estimatedQuantity).toLocaleString()}</td>
                    <td className="p-3.5 font-mono text-right font-bold text-blue-600 dark:text-blue-400">
                      {Number(rate.totalAmount).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </td>
                    <td className="p-3.5 text-slate-500">{rate.remarks || "-"}</td>
                    <td className="p-3.5">
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800">
                        {rate.approvalStatus}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 3: Measurement Take-Off Sheets Desk (PA-SQA-006) */}
      {activeTab === "takeoffs" && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
          <div className="p-4 bg-slate-50 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-800">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
              Subcontractor Joint Measurement Take-Off Sheets (Fulfills SRS PA-SQA-006)
            </h3>
            <p className="text-[11px] text-slate-500">
              Captures dimensions L x W x H, calculated quantity, chainage station, and quantity surveyor verification.
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 font-bold">
                  <th className="p-3.5">Sheet No</th>
                  <th className="p-3.5">Agreement Ref</th>
                  <th className="p-3.5">Element & Description</th>
                  <th className="p-3.5">Chainage</th>
                  <th className="p-3.5 text-right">Length (L)</th>
                  <th className="p-3.5 text-right">Width (W)</th>
                  <th className="p-3.5 text-right">Height (H)</th>
                  <th className="p-3.5 text-right">Quantity</th>
                  <th className="p-3.5">Unit</th>
                  <th className="p-3.5">Verified By</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {allTakeOffs.map((t, idx) => (
                  <tr key={idx} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/50">
                    <td className="p-3.5 font-mono font-bold text-slate-900 dark:text-white">{t.sheetNo}</td>
                    <td className="p-3.5 font-mono text-blue-600">{t.agreementNo}</td>
                    <td className="p-3.5">
                      <div className="font-bold text-slate-900 dark:text-white">{t.structureElement}</div>
                      <div className="text-[11px] text-slate-500">{t.description}</div>
                    </td>
                    <td className="p-3.5 text-slate-600">{t.locationChainage || "-"}</td>
                    <td className="p-3.5 font-mono text-right">{Number(t.length).toFixed(2)}m</td>
                    <td className="p-3.5 font-mono text-right">{Number(t.width).toFixed(2)}m</td>
                    <td className="p-3.5 font-mono text-right">{Number(t.height).toFixed(2)}m</td>
                    <td className="p-3.5 font-mono text-right font-bold text-emerald-600">
                      {Number(t.quantity).toFixed(2)}
                    </td>
                    <td className="p-3.5 font-mono">{t.unit}</td>
                    <td className="p-3.5 text-slate-600">{t.verifiedBy}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 4: Partner Evaluations Desk (PA-SQA-003 & PA-SQA-005) */}
      {activeTab === "evaluations" && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
          <div className="p-4 bg-slate-50 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-800">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
              Subcontractor Statutory Performance & Tax Ratings (Fulfills SRS PA-SQA-003 & PA-SQA-005)
            </h3>
            <p className="text-[11px] text-slate-500">
              6 Mandated Criteria: Output, Quality of Work, Manpower Adequacy, Honesty, Supervision, and VAT/TOT compliance.
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 font-bold">
                  <th className="p-3.5">Audit Period</th>
                  <th className="p-3.5">Agreement / Partner</th>
                  <th className="p-3.5 text-center">Output</th>
                  <th className="p-3.5 text-center">Quality</th>
                  <th className="p-3.5 text-center">Manpower</th>
                  <th className="p-3.5 text-center">Honesty</th>
                  <th className="p-3.5 text-center">Supervision</th>
                  <th className="p-3.5">Tax Status</th>
                  <th className="p-3.5 text-right">Score (/5.0)</th>
                  <th className="p-3.5">Evaluator</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {allEvaluations.map((evalRecord, idx) => (
                  <tr key={idx} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/50">
                    <td className="p-3.5 font-bold text-slate-900 dark:text-white">{evalRecord.evalPeriod}</td>
                    <td className="p-3.5">
                      <span className="font-bold text-blue-600 block">{evalRecord.agreementNo}</span>
                      <span className="text-[10px] text-slate-400">{evalRecord.partnerName}</span>
                    </td>
                    <td className="p-3.5 text-center font-bold">{evalRecord.outputRating}/5</td>
                    <td className="p-3.5 text-center font-bold">{evalRecord.qualityRating}/5</td>
                    <td className="p-3.5 text-center font-bold">{evalRecord.manpowerRating}/5</td>
                    <td className="p-3.5 text-center font-bold">{evalRecord.honestyRating}/5</td>
                    <td className="p-3.5 text-center font-bold">{evalRecord.supervisionRating}/5</td>
                    <td className="p-3.5">
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-100 text-blue-800">
                        {evalRecord.taxComplianceType.replace(/_/g, " ")}
                      </span>
                    </td>
                    <td className="p-3.5 text-right font-mono font-bold text-emerald-600 text-sm">
                      {Number(evalRecord.overallScore).toFixed(2)}
                    </td>
                    <td className="p-3.5 text-slate-500 text-[11px]">{evalRecord.evaluatedBy}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Interactive Dialog Modals */}
      {selectedAgreementForPrint && (
        <OfficialSubcontractPrintModal
          agreement={selectedAgreementForPrint}
          onClose={() => setSelectedAgreementForPrint(null)}
        />
      )}

      {showNewModal && (
        <NewSubcontractAgreementModal
          projects={projects}
          subcontractors={subcontractors}
          onClose={() => setShowNewModal(false)}
        />
      )}

      {selectedAgreementForStatus && (
        <UpdateSubcontractStatusModal
          agreement={selectedAgreementForStatus}
          onClose={() => setSelectedAgreementForStatus(null)}
        />
      )}

      {selectedAgreementForRate && (
        <AddRateScheduleModal
          agreementId={selectedAgreementForRate}
          onClose={() => setSelectedAgreementForRate(null)}
        />
      )}

      {selectedAgreementForTakeOff && (
        <AddTakeOffModal
          agreementId={selectedAgreementForTakeOff}
          onClose={() => setSelectedAgreementForTakeOff(null)}
        />
      )}

      {selectedAgreementForEval && (
        <AddEvaluationModal
          agreementId={selectedAgreementForEval}
          onClose={() => setSelectedAgreementForEval(null)}
        />
      )}

      {selectedAgreementForEdit && (
        <EditSubcontractModal
          agreement={selectedAgreementForEdit}
          isOpen={!!selectedAgreementForEdit}
          onClose={() => setSelectedAgreementForEdit(null)}
        />
      )}

      {selectedAgreementForDelete && (
        <DeleteSubcontractModal
          agreement={selectedAgreementForDelete}
          isOpen={!!selectedAgreementForDelete}
          onClose={() => setSelectedAgreementForDelete(null)}
        />
      )}
    </div>
  );
}

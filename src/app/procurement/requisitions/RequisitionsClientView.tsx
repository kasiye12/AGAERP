"use client";

import { useState } from "react";
import Link from "next/link";
import { formatETB } from "@/lib/statutoryTaxes";
import { PurchaseRequisitionModal, PRDetail } from "@/components/common/PurchaseRequisitionModal";
import {
  NewPRModal,
  ApprovePRModal,
  ViewPRModal,
  EditPRModal,
  DeletePRModal,
  PRDetailModalData,
} from "./PRModals";
import { Eye, Edit3, Trash2 } from "lucide-react";
import { ApprovalStatusBadge } from "@/components/common/ApprovalStatusBadge";

interface PRRowData {
  id: string;
  prNumber: string;
  requisitionDate: string;
  requisitionDateEth: string | null;
  materialRequestId: string | null;
  materialRequestNo: string | null;
  projectId: string | null;
  projectName: string | null;
  department: string;
  purpose: string | null;
  urgency: string;
  status: string;
  requestedByName: string;
  approvedByName: string | null;
  approvalRemarks: string | null;
  itemsCount: number;
  totalEstimatedCost: number;
  items: Array<{
    id: string;
    materialCode: string;
    materialName: string;
    uom: string;
    quantityRequested: number;
    estimatedUnitPrice: number | null;
    estimatedTotalPrice: number | null;
    specifications: string | null;
  }>;
}

interface RequisitionsClientViewProps {
  initialPRs: PRRowData[];
  materials: Array<{ id: string; name: string; code: string; uom: string; unitCost?: number | null }>;
  projects: Array<{ id: string; name: string; code: string }>;
  approvedMaterialRequests: Array<{
    id: string;
    requestNo: string;
    projectId: string | null;
    items: Array<{
      materialId: string;
      quantity: number;
      materialName: string;
      materialCode: string;
      uom: string;
    }>;
  }>;
  preselectedMrId?: string | null;
}

export function RequisitionsClientView({
  initialPRs,
  materials,
  projects,
  approvedMaterialRequests,
  preselectedMrId,
}: RequisitionsClientViewProps) {
  const [prs] = useState<PRRowData[]>(initialPRs);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [isNewModalOpen, setIsNewModalOpen] = useState(Boolean(preselectedMrId));
  const [viewingPR, setViewingPR] = useState<PRDetail | null>(null);
  const [approvingPR, setApprovingPR] = useState<{ id: string; prNumber: string } | null>(null);
  const [viewingPRDetail, setViewingPRDetail] = useState<PRDetailModalData | null>(null);
  const [editingPR, setEditingPR] = useState<PRDetailModalData | null>(null);
  const [deletingPR, setDeletingPR] = useState<{ id: string; prNumber: string; status: string; totalEstimatedCost: number } | null>(null);

  const filteredPRs = prs.filter((p) => {
    const matchesSearch =
      p.prNumber.toLowerCase().includes(search.toLowerCase()) ||
      (p.projectName && p.projectName.toLowerCase().includes(search.toLowerCase())) ||
      (p.materialRequestNo && p.materialRequestNo.toLowerCase().includes(search.toLowerCase())) ||
      p.department.toLowerCase().includes(search.toLowerCase());

    const matchesStatus = statusFilter === "ALL" || p.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const pendingCount = prs.filter((p) => p.status === "PENDING_APPROVAL").length;
  const approvedCount = prs.filter((p) => p.status === "APPROVED").length;
  const totalEstBudget = prs.reduce((s, p) => s + p.totalEstimatedCost, 0);

  function getStatusBadge(status: string) {
    switch (status) {
      case "APPROVED":
        return <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">Approved (Ready for RFQ)</span>;
      case "PENDING_APPROVAL":
        return <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-amber-500/10 text-amber-400 border border-amber-500/20">Pending Approval</span>;
      case "RFQ_GENERATED":
        return <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-blue-500/10 text-blue-400 border border-blue-500/20">RFQ Bids Solicited</span>;
      case "REJECTED":
        return <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-rose-500/10 text-rose-400 border border-rose-500/20">Rejected</span>;
      default:
        return <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-slate-800 text-slate-300">{status}</span>;
    }
  }

  function getUrgencyBadge(urgency: string) {
    switch (urgency) {
      case "EMERGENCY":
        return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-rose-500/15 text-rose-400 border border-rose-500/30">EMERGENCY</span>;
      case "HIGH":
        return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-500/15 text-amber-400 border border-amber-500/30">HIGH</span>;
      default:
        return <span className="px-2 py-0.5 rounded text-[10px] font-medium bg-slate-800 text-slate-400">NORMAL</span>;
    }
  }

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-slate-900 border border-slate-800 p-6 rounded-2xl">
        <div>
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-blue-500/10 text-blue-400 border border-blue-500/20 text-2xl">
              📋
            </div>
            <div>
              <h1 className="text-xl font-bold text-white tracking-tight">
                Purchase Requisitions (PR) Management Hub
              </h1>
              <p className="text-xs text-slate-400 mt-0.5">
                የዕቃ ግዥ መጠየቂያ ሰነዶች አስተዳደር (የመጋዘን እጥረት ወደ ውጪያዊ ግዥ ማሸጋገሪያ)
              </p>
            </div>
          </div>
          <p className="text-xs text-slate-400 mt-2 max-w-2xl">
            Step 2 in Ethiopian Enterprise P2P Flow. When site store inventory is insufficient for an approved Material Request (MR/SR),
            the storekeeper or site engineer raises an official Purchase Requisition (Model PR-01) for management authorization and RFQ bidding.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/materials/requests/reports/of-008"
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-semibold transition-colors shadow-sm"
            title="Official Form OF/AGA/MAT/008 - Material Purchase Requisition to GRN Dossier"
          >
            <span>📊</span>
            <span>Official OF-008 Dossier</span>
          </Link>

          <Link
            href="/procurement/requisitions/reports/requisition-slip"
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-xs font-semibold border border-slate-700 transition-colors shadow-sm"
            title="Official Purchase Requisition Voucher Suite Engine (OF/AGA/PRC/001)"
          >
            <span>🖨️</span>
            <span>Official PR Voucher (OF-001)</span>
          </Link>

          <button
            onClick={() => setIsNewModalOpen(true)}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-sm font-semibold transition-all shadow-lg shadow-blue-600/20 whitespace-nowrap"
          >
            <span>＋</span> New Purchase Requisition (PR)
          </button>
        </div>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl">
          <div className="text-xs font-medium text-slate-400">Total Purchase Requisitions</div>
          <div className="text-2xl font-bold text-white mt-1">{prs.length}</div>
          <div className="text-[11px] text-slate-400 mt-1">Active fiscal cycle</div>
        </div>

        <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl">
          <div className="text-xs font-medium text-slate-400">Pending Authorization</div>
          <div className="text-2xl font-bold text-amber-400 mt-1">{pendingCount}</div>
          <div className="text-[11px] text-amber-400/80 mt-1">Requires Project/Finance Signoff</div>
        </div>

        <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl">
          <div className="text-xs font-medium text-slate-400">Approved for RFQ</div>
          <div className="text-2xl font-bold text-emerald-400 mt-1">{approvedCount}</div>
          <div className="text-[11px] text-emerald-400 mt-1">Ready for 3-way vendor comparison</div>
        </div>

        <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl">
          <div className="text-xs font-medium text-slate-400">Total Estimated Budget</div>
          <div className="text-2xl font-bold text-blue-400 mt-1">{formatETB(totalEstBudget)}</div>
          <div className="text-[11px] text-slate-400 mt-1">Procurement commitment pipeline</div>
        </div>
      </div>

      {/* Official Voucher Suite Engine Banner */}
      <div className="bg-gradient-to-r from-blue-950 via-slate-900 to-indigo-950 text-white p-5 rounded-2xl shadow-sm border border-blue-900/50 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="bg-amber-400 text-blue-950 text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded font-mono">
              PPPA &amp; ISO 9001:2015
            </span>
            <span className="text-xs font-bold text-blue-200 uppercase tracking-wider">
              Official Purchase Requisition Voucher Suite
            </span>
          </div>
          <h2 className="text-lg font-black tracking-tight text-white flex items-center gap-2">
            የዕቃ ግዥ መጠየቂያ ሰነድ • Purchase Requisition Voucher (OF/AGA/PRC/001)
          </h2>
          <p className="text-xs text-blue-200/80 max-w-2xl">
            Compliant 3-column ISO bounded corporate document engine with itemized lines, estimated prices, 15% VAT calculation, warehouse stock exhaustion certificate, and 4-tier signature matrix.
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <Link
            href="/procurement/requisitions/reports/requisition-slip"
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold rounded-xl transition shadow-sm"
          >
            <span>🖨️</span>
            <span>Open Voucher Suite</span>
          </Link>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-slate-900/60 p-3 rounded-xl border border-slate-800">
        <div className="flex items-center gap-2 overflow-x-auto w-full sm:w-auto pb-1 sm:pb-0">
          {["ALL", "PENDING_APPROVAL", "APPROVED", "RFQ_GENERATED", "REJECTED"].map((s) => (
            <button
              key={s}
              onClick={() => setStatusFilter(s)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                statusFilter === s
                  ? "bg-blue-600 text-white shadow-sm"
                  : "bg-slate-800/80 text-slate-400 hover:text-white hover:bg-slate-800"
              }`}
            >
              {s.replace(/_/g, " ")}
            </button>
          ))}
        </div>

        <div className="w-full sm:w-72">
          <input
            type="text"
            placeholder="Search by PR #, project, MR #..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
          />
        </div>
      </div>

      {/* PR Table */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-950/80 text-slate-400 border-b border-slate-800 uppercase font-mono tracking-wider">
              <tr>
                <th className="px-4 py-3">PR Number / Upstream MR</th>
                <th className="px-4 py-3">Project & Department</th>
                <th className="px-4 py-3">Urgency & Date</th>
                <th className="px-4 py-3 text-center">Items</th>
                <th className="px-4 py-3 text-right">Est. Total Cost</th>
                <th className="px-4 py-3 text-center">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 text-slate-300">
              {filteredPRs.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-slate-500">
                    No purchase requisitions found matching the criteria.
                  </td>
                </tr>
              ) : (
                filteredPRs.map((pr) => (
                  <tr key={pr.id} className="hover:bg-slate-800/30 transition-colors">
                    <td className="px-4 py-3 whitespace-nowrap">
                      <div className="font-mono font-bold text-white text-sm">{pr.prNumber}</div>
                      {pr.materialRequestNo ? (
                        <div className="text-[11px] text-blue-400 mt-0.5 flex items-center gap-1 font-mono">
                          <span>↳ MR:</span> {pr.materialRequestNo}
                        </div>
                      ) : (
                        <div className="text-[10px] text-slate-500 mt-0.5">Direct Requisition</div>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-semibold text-white">{pr.projectName || "Central Headquarters"}</div>
                      <div className="text-slate-400 text-[11px] mt-0.5">{pr.department}</div>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <div>{getUrgencyBadge(pr.urgency)}</div>
                      <div className="text-slate-400 text-[11px] mt-1 font-mono">
                        {new Date(pr.requisitionDate).toLocaleDateString("en-GB")}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-center font-mono font-semibold text-slate-200">
                      {pr.itemsCount} lines
                    </td>
                    <td className="px-4 py-3 text-right font-mono font-bold text-emerald-400 text-sm whitespace-nowrap">
                      {formatETB(pr.totalEstimatedCost)}
                    </td>
                    <td className="px-4 py-3 text-center whitespace-nowrap">
                      <ApprovalStatusBadge
                        entityType="PURCHASE_REQ"
                        entityId={pr.id}
                        entityTitle={pr.prNumber}
                        currentStatus={pr.status}
                        amount={pr.totalEstimatedCost}
                      >
                        {getStatusBadge(pr.status)}
                      </ApprovalStatusBadge>
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => setViewingPRDetail(pr)}
                          className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition cursor-pointer"
                          title="View Requisition Details"
                        >
                          <Eye className="w-4 h-4" />
                        </button>

                        <button
                          type="button"
                          onClick={() => setEditingPR(pr)}
                          className="p-1.5 text-slate-400 hover:text-amber-400 rounded-lg hover:bg-slate-800 transition cursor-pointer"
                          title="Edit Purchase Requisition"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>

                        <button
                          type="button"
                          onClick={() => setDeletingPR(pr)}
                          className="p-1.5 text-slate-400 hover:text-rose-400 rounded-lg hover:bg-slate-800 transition cursor-pointer"
                          title="Delete Purchase Requisition"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>

                        <Link
                          href={`/procurement/requisitions/reports/requisition-slip?id=${pr.id}`}
                          className="inline-flex items-center gap-1 text-blue-400 hover:text-blue-300 px-2 py-1 rounded-lg hover:bg-slate-800 text-xs font-semibold transition-colors"
                          title="Print Official Document OF/AGA/PRC/001"
                        >
                          OF-001 🖨️
                        </Link>

                        {pr.status === "PENDING_APPROVAL" && (
                          <button
                            onClick={() => setApprovingPR({ id: pr.id, prNumber: pr.prNumber })}
                            className="px-2.5 py-1 bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-400 border border-emerald-500/30 rounded-lg text-xs font-semibold transition-colors cursor-pointer"
                          >
                            Approve ✍️
                          </button>
                        )}

                        {pr.status === "APPROVED" && (
                          <Link
                            href={`/procurement/quotations?prId=${pr.id}`}
                            className="inline-block px-2.5 py-1 bg-blue-600/20 hover:bg-blue-600/30 text-blue-400 border border-blue-500/30 rounded-lg text-xs font-semibold transition-colors"
                          >
                            Solicit Bids (RFQ) ⚖️
                          </Link>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modals */}
      <NewPRModal
        isOpen={isNewModalOpen}
        onClose={() => setIsNewModalOpen(false)}
        materials={materials}
        projects={projects}
        approvedMaterialRequests={approvedMaterialRequests}
        preselectedMrId={preselectedMrId}
      />

      <ApprovePRModal
        prId={approvingPR?.id || null}
        prNumber={approvingPR?.prNumber || null}
        onClose={() => setApprovingPR(null)}
      />

      <ViewPRModal
        pr={viewingPRDetail}
        onClose={() => setViewingPRDetail(null)}
      />

      <EditPRModal
        pr={editingPR}
        materials={materials}
        projects={projects}
        onClose={() => setEditingPR(null)}
      />

      <DeletePRModal
        pr={deletingPR}
        onClose={() => setDeletingPR(null)}
      />

      <PurchaseRequisitionModal
        pr={viewingPR}
        onClose={() => setViewingPR(null)}
      />
    </div>
  );
}

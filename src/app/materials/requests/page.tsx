import { prisma } from "@/lib/prisma";
import Link from "next/link";
import {
  PackageCheck,
  Plus,
  Warehouse,
  ArrowDownToLine,
  Activity,
  CheckCircle2,
  Clock,
  AlertTriangle,
  FileText,
  UserCheck,
  ArrowRight,
  ShieldCheck,
  Building,
} from "lucide-react";
import {
  StoreIssueModal,
  GoodsReceiptModal,
  ApproveRejectButtons,
} from "./RequestModals";

export const dynamic = "force-dynamic";

export default async function MaterialRequestsPage() {
  const [requests, stores, materials, projects, recentTransactions] = await Promise.all([
    prisma.materialRequest.findMany({
      include: {
        project: true,
        requestor: true,
        approver: true,
        items: {
          include: {
            material: true,
          },
        },
      },
      orderBy: {
        requestDate: "desc",
      },
    }),
    prisma.store.findMany({
      select: {
        id: true,
        name: true,
        location: true,
      },
      orderBy: { name: "asc" },
    }),
    prisma.materialItem.findMany({
      select: {
        id: true,
        code: true,
        name: true,
        uom: true,
      },
      orderBy: { name: "asc" },
    }),
    prisma.project.findMany({
      select: {
        id: true,
        name: true,
        code: true,
      },
      orderBy: { name: "asc" },
    }),
    prisma.inventoryTransaction.findMany({
      take: 6,
      orderBy: { date: "desc" },
      include: {
        material: true,
        project: true,
        issuedBy: true,
      },
    }),
  ]);

  const totalRequests = requests.length;
  const pendingCount = requests.filter(
    (r) => r.status === "PENDING" || r.status === "PENDING_PM" || r.status === "PENDING_FINANCE"
  ).length;
  const approvedCount = requests.filter(
    (r) => r.status === "APPROVED" || r.status === "PENDING_STORE"
  ).length;
  const issuedCount = requests.filter(
    (r) => r.status === "ISSUED" || r.status === "COMPLETED"
  ).length;

  return (
    <div className="space-y-8 pb-12">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-gray-900 dark:text-white tracking-tight flex items-center gap-3">
            <span className="p-2 rounded-xl bg-blue-600 text-white shadow-md shadow-blue-500/20">
              <PackageCheck className="w-6 h-6" />
            </span>
            Material Requisitions & Store Issue Vouchers (MM-SIV)
          </h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            TNT Construction & Trading • Multi-Stage Approval, SIV Warehouse Issuance & GRN Ingestion
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Link
            href="/materials/inventory"
            className="inline-flex items-center gap-2 px-3 py-2 bg-white dark:bg-slate-900 border border-gray-300 dark:border-slate-700 hover:bg-gray-50 dark:hover:bg-slate-800 text-gray-700 dark:text-gray-300 rounded-xl font-medium text-xs shadow-xs transition-colors"
          >
            <Warehouse className="w-4 h-4 text-blue-600" />
            View Store Stock
          </Link>

          <GoodsReceiptModal stores={stores} materials={materials} projects={projects} />

          <Link
            href="/materials/requests/new"
            className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl shadow-xs font-semibold text-xs tracking-wide transition-all"
          >
            <Plus className="w-4 h-4" />
            New Requisition
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
              Total Requisitions
            </p>
            <h3 className="text-2xl font-black text-gray-900 dark:text-white mt-1">{totalRequests}</h3>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Project site material requests</p>
          </div>
          <div className="p-3 bg-blue-50 dark:bg-blue-950/50 text-blue-600 rounded-xl">
            <FileText className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-amber-600 dark:text-amber-400 uppercase tracking-wider">
              Awaiting PM Review
            </p>
            <h3 className="text-2xl font-black text-amber-600 dark:text-amber-400 mt-1">{pendingCount}</h3>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Pending authorization</p>
          </div>
          <div className="p-3 bg-amber-50 dark:bg-amber-950/50 text-amber-600 rounded-xl">
            <Clock className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 uppercase tracking-wider">
              Approved • Ready for SIV
            </p>
            <h3 className="text-2xl font-black text-indigo-600 dark:text-indigo-400 mt-1">{approvedCount}</h3>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Ready for warehouse dispatch</p>
          </div>
          <div className="p-3 bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 rounded-xl">
            <PackageCheck className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider">
              Executed Store Issues (SIV)
            </p>
            <h3 className="text-2xl font-black text-emerald-600 dark:text-emerald-400 mt-1">{issuedCount}</h3>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Deducted & dispatched to site</p>
          </div>
          <div className="p-3 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 rounded-xl">
            <CheckCircle2 className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Main Material Requisitions Register Table */}
      <div className="bg-white dark:bg-slate-900 shadow-xs border border-gray-200 dark:border-slate-800 rounded-2xl overflow-hidden">
        <div className="p-5 border-b border-gray-100 dark:border-slate-800 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
          <div>
            <h3 className="text-base font-bold text-gray-900 dark:text-white">
              Material Requisitions & Voucher Control
            </h3>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              Multi-stage workflow: Requisition &rarr; Engineering Review &rarr; Store Issue Voucher (SIV)
            </p>
          </div>
          <span className="text-xs font-semibold text-gray-500 dark:text-gray-400">
            {requests.length} Total Records
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200 dark:divide-slate-800 text-xs">
            <thead className="bg-gray-50 dark:bg-slate-950 text-gray-500 dark:text-gray-400 uppercase font-semibold">
              <tr>
                <th className="px-5 py-3.5 text-left">Req No & Date</th>
                <th className="px-5 py-3.5 text-left">Project Site</th>
                <th className="px-5 py-3.5 text-left">Requestor</th>
                <th className="px-5 py-3.5 text-left">Requested Materials</th>
                <th className="px-5 py-3.5 text-center">Status</th>
                <th className="px-5 py-3.5 text-right">Workflow Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-slate-800 bg-white dark:bg-slate-900 text-gray-700 dark:text-gray-300">
              {requests.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-10 text-center text-sm text-gray-500 dark:text-gray-400">
                    No material requisitions found. Click &quot;New Requisition&quot; above to submit an order.
                  </td>
                </tr>
              ) : (
                requests.map((req) => {
                  const isPending = req.status === "PENDING" || req.status === "PENDING_PM";
                  const isApproved = req.status === "APPROVED" || req.status === "PENDING_STORE";
                  const isIssued = req.status === "ISSUED" || req.status === "COMPLETED";
                  const isRejected = req.status === "REJECTED";

                  return (
                    <tr key={req.id} className="hover:bg-gray-50/80 dark:hover:bg-slate-800/50 transition-colors">
                      {/* Req No & Date */}
                      <td className="px-5 py-4">
                        <span className="font-mono font-bold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/60 px-2 py-0.5 rounded border border-blue-200 dark:border-blue-900">
                          {req.requestNo}
                        </span>
                        <div className="text-[11px] text-gray-400 mt-1">
                          {req.requestDate.toLocaleDateString()}
                        </div>
                      </td>

                      {/* Project */}
                      <td className="px-5 py-4">
                        <div className="font-semibold text-gray-900 dark:text-white">
                          {req.project?.name || "HQ / Central Logistics"}
                        </div>
                        {req.project && (
                          <div className="text-[11px] text-gray-400 font-mono">
                            Code: {req.project.code}
                          </div>
                        )}
                      </td>

                      {/* Requestor */}
                      <td className="px-5 py-4">
                        <div className="font-medium text-gray-900 dark:text-white flex items-center gap-1">
                          <UserCheck className="w-3.5 h-3.5 text-gray-400" />
                          {req.requestor.firstName} {req.requestor.lastName}
                        </div>
                        <div className="text-[10px] text-gray-400">Site Engineer</div>
                      </td>

                      {/* Requested Items */}
                      <td className="px-5 py-4 max-w-xs">
                        <span className="font-bold text-gray-900 dark:text-white block mb-1">
                          {req.items.length} {req.items.length === 1 ? "Item" : "Items"}
                        </span>
                        <ul className="space-y-1 text-[11px]">
                          {req.items.map((it) => (
                            <li key={it.id} className="flex justify-between items-center gap-2">
                              <span className="truncate text-gray-600 dark:text-gray-300">
                                {it.material.name}
                              </span>
                              <span className="font-mono font-semibold text-gray-900 dark:text-white shrink-0">
                                {Number(it.quantity)} {it.material.uom}
                              </span>
                            </li>
                          ))}
                        </ul>
                      </td>

                      {/* Status */}
                      <td className="px-5 py-4 text-center">
                        <span
                          className={`inline-flex px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                            isIssued
                              ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
                              : isApproved
                              ? "bg-indigo-100 text-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300"
                              : isRejected
                              ? "bg-red-100 text-red-800 dark:bg-red-950/60 dark:text-red-300"
                              : "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 animate-pulse"
                          }`}
                        >
                          {req.status}
                        </span>
                      </td>

                      {/* Action */}
                      <td className="px-5 py-4 text-right">
                        {isPending && (
                          <ApproveRejectButtons requestId={req.id} />
                        )}

                        {isApproved && (
                          <StoreIssueModal
                            requestId={req.id}
                            requestNo={req.requestNo}
                            projectName={req.project?.name}
                            items={req.items.map((it) => ({
                              materialName: it.material.name,
                              quantity: Number(it.quantity),
                              uom: it.material.uom,
                            }))}
                            stores={stores}
                          />
                        )}

                        {isIssued && (
                          <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 flex items-center justify-end gap-1">
                            <CheckCircle2 className="w-3.5 h-3.5" /> SIV Issued
                          </span>
                        )}

                        {isRejected && (
                          <span className="text-[11px] text-gray-400 dark:text-gray-500">
                            Requisition Voided
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Recent Inventory Transactions & Vouchers Stream (SIV / GRN / SRV) */}
      <div className="bg-white dark:bg-slate-900 shadow-xs border border-gray-200 dark:border-slate-800 rounded-2xl overflow-hidden">
        <div className="p-5 border-b border-gray-100 dark:border-slate-800 flex justify-between items-center">
          <div>
            <h3 className="text-base font-bold text-gray-900 dark:text-white flex items-center gap-2">
              <Warehouse className="w-4 h-4 text-blue-600" />
              Recent Warehouse Inventory Transactions (SIV & GRN)
            </h3>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              Official stock vouchers debited or credited in central and project warehouses
            </p>
          </div>
          <Link
            href="/materials/inventory"
            className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1"
          >
            All Inventory Logs <ArrowRight className="w-3 h-3" />
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200 dark:divide-slate-800 text-xs">
            <thead className="bg-gray-50 dark:bg-slate-950 text-gray-500 dark:text-gray-400 uppercase font-semibold">
              <tr>
                <th className="py-3 px-4 text-left">Voucher No & Type</th>
                <th className="py-3 px-4 text-left">Material Item</th>
                <th className="py-3 px-4 text-right">Quantity</th>
                <th className="py-3 px-4 text-left">Project / Allocation</th>
                <th className="py-3 px-4 text-left">Remarks & Authorization</th>
                <th className="py-3 px-4 text-right">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-slate-800 bg-white dark:bg-slate-900 text-gray-700 dark:text-gray-300">
              {recentTransactions.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-6 text-center text-xs text-gray-500 dark:text-gray-400">
                    No store transactions recorded yet.
                  </td>
                </tr>
              ) : (
                recentTransactions.map((tx) => (
                  <tr key={tx.id} className="hover:bg-gray-50 dark:hover:bg-slate-800/50 transition-colors">
                    <td className="py-3 px-4">
                      <span
                        className={`font-mono font-bold px-2 py-0.5 rounded text-[11px] ${
                          tx.voucherType === "SIV"
                            ? "bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300"
                            : "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
                        }`}
                      >
                        {tx.voucherNo}
                      </span>
                      <span className="text-[10px] text-gray-400 block mt-0.5 font-bold">
                        {tx.voucherType === "SIV" ? "Store Issue (Outflow)" : "Goods Receipt (Inflow)"}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-medium text-gray-900 dark:text-white">
                      {tx.material.name}
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-bold">
                      <span
                        className={
                          tx.voucherType === "SIV"
                            ? "text-red-600 dark:text-red-400"
                            : "text-emerald-600 dark:text-emerald-400"
                        }
                      >
                        {tx.voucherType === "SIV" ? "-" : "+"}
                        {Number(tx.quantity)} {tx.material.uom}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-gray-600 dark:text-gray-300">
                      {tx.project ? tx.project.name : "Central Stock"}
                    </td>
                    <td className="py-3 px-4 text-gray-500 dark:text-gray-400 max-w-xs truncate">
                      {tx.remarks || "Standard warehouse transaction"}
                    </td>
                    <td className="py-3 px-4 text-right text-gray-400 whitespace-nowrap">
                      {tx.date.toLocaleDateString()}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* TNT Standard Material Requisition & Store Issue Protocol Matrix */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 overflow-hidden shadow-xs">
        <div className="p-6 border-b border-gray-100 dark:border-slate-800 flex items-center gap-3">
          <div className="p-2.5 bg-blue-50 dark:bg-blue-950/50 text-blue-600 rounded-xl">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-gray-900 dark:text-white">
              TNT Standard Operating Procedures: Material Requisition & Warehouse Control
            </h3>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              ISO 9001:2015 Compliant Requisition (MR), Store Issue (SIV), and Goods Receiving (GRN) Protocols
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-gray-50 dark:bg-slate-950 border-b border-gray-200 dark:border-slate-800 text-gray-600 dark:text-gray-400 uppercase font-semibold">
              <tr>
                <th className="py-3 px-4">Stage</th>
                <th className="py-3 px-4">Voucher / Document</th>
                <th className="py-3 px-4">Authorized Roles</th>
                <th className="py-3 px-6">Operating Procedure & Ledger Impact</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-slate-800 text-gray-700 dark:text-gray-300">
              <tr className="hover:bg-gray-50 dark:hover:bg-slate-800/50">
                <td className="py-3 px-4 font-bold text-gray-900 dark:text-white">1. Site Requisition</td>
                <td className="py-3 px-4 font-mono font-bold text-blue-600">MR (REQ-XXXXXX)</td>
                <td className="py-3 px-4">Site Engineer, Project Supervisor</td>
                <td className="py-3 px-6">
                  Initiated on site with required bill of quantities and associated project cost code.
                </td>
              </tr>
              <tr className="hover:bg-gray-50 dark:hover:bg-slate-800/50">
                <td className="py-3 px-4 font-bold text-gray-900 dark:text-white">2. Technical Review</td>
                <td className="py-3 px-4 font-mono font-bold text-indigo-600">PM Endorsement</td>
                <td className="py-3 px-4">Resident Engineer, Project Manager</td>
                <td className="py-3 px-6">
                  Verification against project BOQ, concrete pour schedules, and progress burn-down metrics.
                </td>
              </tr>
              <tr className="hover:bg-gray-50 dark:hover:bg-slate-800/50">
                <td className="py-3 px-4 font-bold text-gray-900 dark:text-white">3. Warehouse Outflow</td>
                <td className="py-3 px-4 font-mono font-bold text-amber-600">SIV (SIV-XXXXXX)</td>
                <td className="py-3 px-4">Warehouse Storekeeper, Logistics Lead</td>
                <td className="py-3 px-6">
                  Decrements physical inventory balance (`Inventory.quantityOnHand`), generates security gate pass.
                </td>
              </tr>
              <tr className="hover:bg-gray-50 dark:hover:bg-slate-800/50">
                <td className="py-3 px-4 font-bold text-gray-900 dark:text-white">4. Inbound Delivery</td>
                <td className="py-3 px-4 font-mono font-bold text-emerald-600">GRN / SRV (GRN-XXXXXX)</td>
                <td className="py-3 px-4">Receiving Storekeeper, QA Inspector</td>
                <td className="py-3 px-6">
                  Increments warehouse stock upon physical delivery and QA lab compliance certification.
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

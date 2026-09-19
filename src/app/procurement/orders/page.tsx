import { prisma } from "@/lib/prisma";
import Link from "next/link";
import {
  ShoppingCart,
  Printer,
  ArrowLeft,
  FileText,
  Building,
  CheckCircle,
  Clock,
  Package,
  DollarSign,
  AlertTriangle,
  BadgeCheck,
  MapPin,
  Layers,
} from "lucide-react";
import {
  NewPOModal,
  GenerateRFQModal,
  UpdatePOStatusButton,
} from "./POModals";

export default async function PurchaseOrdersPage() {
  const [purchaseOrders, suppliers, projects, materials] = await Promise.all([
    prisma.purchaseOrder.findMany({
      include: {
        supplier: true,
        project: true,
        lines: {
          include: { material: true },
        },
      },
      orderBy: { orderDate: "desc" },
    }),
    prisma.supplier.findMany({
      where: { status: "ACTIVE" },
      orderBy: { name: "asc" },
      select: { id: true, name: true, supplierCode: true, tinNumber: true },
    }),
    prisma.project.findMany({
      orderBy: { name: "asc" },
      select: { id: true, name: true, code: true },
    }),
    prisma.materialItem.findMany({
      orderBy: { name: "asc" },
      select: { id: true, name: true, code: true, uom: true, category: true },
    }),
  ]);

  // KPI Calculations
  const totalOrders = purchaseOrders.length;
  const approvedOrders = purchaseOrders.filter((po) => po.status === "APPROVED").length;
  const rfqOrders = purchaseOrders.filter((po) => po.status === "RFQ").length;
  const receivedOrders = purchaseOrders.filter((po) => po.status === "RECEIVED").length;

  const totalCommittedSpend = purchaseOrders
    .filter((po) => po.status === "APPROVED" || po.status === "RECEIVED")
    .reduce((sum, po) => sum + Number(po.totalAmount), 0);

  return (
    <div className="space-y-6">
      {/* Executive Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white dark:bg-slate-900 p-6 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-sm">
        <div>
          <Link
            href="/procurement"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline mb-2"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Procurement Dashboard
          </Link>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wider bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-400 border border-blue-200 dark:border-blue-800">
              PM-PO • Order Fulfillment Engine
            </span>
          </div>
          <h1 className="text-2xl font-black text-gray-900 dark:text-white mt-1">
            Purchase Orders & RFQ Quotations
          </h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Generate enforceable supplier contracts, solicit quotations, track jobsite material deliveries, and print official PO vouchers.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <GenerateRFQModal suppliers={suppliers} projects={projects} materials={materials} />
          <NewPOModal suppliers={suppliers} projects={projects} materials={materials} />
        </div>
      </div>

      {/* 4 Executive KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-gray-200 dark:border-slate-800 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase text-gray-500 dark:text-gray-400">Purchase Orders</span>
            <ShoppingCart className="w-5 h-5 text-blue-600 dark:text-blue-400" />
          </div>
          <div className="mt-2 text-2xl font-black text-gray-900 dark:text-white">
            {totalOrders} <span className="text-xs font-normal text-gray-500">Orders</span>
          </div>
          <div className="mt-1 text-xs text-gray-500 dark:text-gray-400 flex items-center justify-between">
            <span>Approved: <strong className="text-emerald-600">{approvedOrders}</strong></span>
            <span>Delivered: <strong className="text-blue-600">{receivedOrders}</strong></span>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-gray-200 dark:border-slate-800 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase text-gray-500 dark:text-gray-400">Committed Value</span>
            <DollarSign className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
          </div>
          <div className="mt-2 text-2xl font-black text-emerald-600 dark:text-emerald-400">
            {(totalCommittedSpend / 1_000_000).toFixed(2)}M <span className="text-xs font-normal">ETB</span>
          </div>
          <div className="mt-1 text-xs text-gray-500 dark:text-gray-400 flex items-center justify-between">
            <span>Authorized Spend: <strong>{totalCommittedSpend.toLocaleString()} ETB</strong></span>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-gray-200 dark:border-slate-800 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase text-gray-500 dark:text-gray-400">Active RFQ Inquiries</span>
            <Clock className="w-5 h-5 text-amber-500" />
          </div>
          <div className="mt-2 text-2xl font-black text-amber-600 dark:text-amber-400">
            {rfqOrders} <span className="text-xs font-normal text-gray-500">Quotations</span>
          </div>
          <div className="mt-1 text-xs text-gray-500 dark:text-gray-400 flex items-center justify-between">
            <span>Price Bids Pending</span>
            <span>Commercial Comparison</span>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-gray-200 dark:border-slate-800 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase text-gray-500 dark:text-gray-400">Site Warehouse Deliveries</span>
            <Package className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
          </div>
          <div className="mt-2 text-2xl font-black text-indigo-600 dark:text-indigo-400">
            {receivedOrders} <span className="text-xs font-normal text-gray-500">Fulfilled</span>
          </div>
          <div className="mt-1 text-xs text-gray-500 dark:text-gray-400 flex items-center justify-between">
            <span>Fulfilled Rate: <strong>{totalOrders > 0 ? Math.round((receivedOrders / totalOrders) * 100) : 0}%</strong></span>
            <span>GRN Matched</span>
          </div>
        </div>
      </div>

      {/* Main Purchase Orders Register */}
      <div className="bg-white dark:bg-slate-900 shadow-sm rounded-2xl border border-gray-200 dark:border-slate-800 overflow-hidden">
        <div className="p-6 border-b border-gray-100 dark:border-slate-800 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h3 className="text-base font-bold text-gray-900 dark:text-white flex items-center gap-2">
              <ShoppingCart className="w-5 h-5 text-blue-600 dark:text-blue-400" />
              Purchase Orders & Quotation Contracts Register
            </h3>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
              Review committed order quantities, unit prices, supplier fulfillment states, and print statutory vouchers
            </p>
          </div>
          <span className="text-xs font-semibold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/40 px-3 py-1 rounded-full border border-blue-200 dark:border-blue-800">
            {purchaseOrders.length} Total Contracts
          </span>
        </div>

        <div className="divide-y divide-gray-100 dark:divide-slate-800">
          {purchaseOrders.length === 0 ? (
            <div className="p-12 text-center text-gray-500 dark:text-gray-400 italic">
              No purchase orders found. Click &ldquo;New Purchase Order&rdquo; to initiate supplier procurement.
            </div>
          ) : (
            purchaseOrders.map((po) => {
              let statusBadge = (
                <span className="px-2.5 py-1 rounded-full text-[10px] font-black uppercase bg-gray-100 text-gray-700 dark:bg-slate-800 dark:text-gray-300">
                  {po.status}
                </span>
              );

              if (po.status === "APPROVED") {
                statusBadge = (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-black uppercase bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800">
                    <CheckCircle className="w-3 h-3" /> APPROVED
                  </span>
                );
              } else if (po.status === "RFQ") {
                statusBadge = (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-black uppercase bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-400 border border-amber-200 dark:border-amber-800">
                    <Clock className="w-3 h-3" /> RFQ QUOTATION
                  </span>
                );
              } else if (po.status === "RECEIVED") {
                statusBadge = (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-black uppercase bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-400 border border-blue-200 dark:border-blue-800">
                    <Package className="w-3 h-3" /> RECEIVED
                  </span>
                );
              }

              return (
                <div key={po.id} className="p-6 hover:bg-gray-50/70 dark:hover:bg-slate-800/40 transition">
                  <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                    <div className="flex items-start gap-4">
                      <div className="p-3 bg-blue-50 dark:bg-blue-950/50 rounded-xl text-blue-600 dark:text-blue-400 border border-blue-100 dark:border-blue-900/50 shrink-0">
                        <ShoppingCart className="w-6 h-6" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="text-base font-bold text-gray-900 dark:text-white">
                            {po.poNumber}
                          </h3>
                          <span className="text-xs text-gray-400">•</span>
                          <span className="text-sm font-semibold text-gray-800 dark:text-gray-200">
                            {po.supplier.name}
                          </span>
                          {po.supplier.tinNumber && (
                            <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-gray-300">
                              TIN: {po.supplier.tinNumber}
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-gray-500 dark:text-gray-400 mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
                          <span className="flex items-center gap-1">
                            <MapPin className="w-3 h-3 text-gray-400" />
                            {po.project ? po.project.name : "Central Depot Stock"}
                          </span>
                          <span>•</span>
                          <span>Order Date: {new Date(po.orderDate).toLocaleDateString()}</span>
                          <span>•</span>
                          <span>{po.lines.length} Line Items</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-col sm:items-end gap-2 w-full sm:w-auto self-end sm:self-center">
                      <div className="flex items-center gap-3">
                        {statusBadge}
                        <span className="text-lg font-black font-mono text-gray-900 dark:text-white">
                          {Number(po.totalAmount).toLocaleString(undefined, { minimumFractionDigits: 2 })} <span className="text-xs font-normal text-gray-500">ETB</span>
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <UpdatePOStatusButton poId={po.id} currentStatus={po.status} />
                        <Link
                          href={`/procurement/orders/${po.id}`}
                          className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-900 hover:bg-blue-100 dark:hover:bg-blue-900/60 transition shadow-xs"
                          title="View Official Statutory PO Document"
                        >
                          <Printer className="w-3.5 h-3.5" />
                          Official Document
                        </Link>
                      </div>
                    </div>
                  </div>

                  {/* Order Lines Itemized Table */}
                  {po.lines.length > 0 && (
                    <div className="mt-4 pl-0 sm:pl-16">
                      <div className="bg-gray-50 dark:bg-slate-800/60 rounded-xl p-3 border border-gray-100 dark:border-slate-800 overflow-x-auto">
                        <table className="min-w-full text-xs text-left">
                          <thead>
                            <tr className="text-[11px] font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider border-b border-gray-200 dark:border-slate-700">
                              <th className="pb-2 pl-2">Material Description</th>
                              <th className="pb-2 text-right">Quantity</th>
                              <th className="pb-2 text-right">Unit Price</th>
                              <th className="pb-2 pr-2 text-right">Line Total (ETB)</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-gray-200 dark:divide-slate-700">
                            {po.lines.map((line) => (
                              <tr key={line.id}>
                                <td className="py-2 pl-2 font-medium text-gray-900 dark:text-white">
                                  {line.material.name}{" "}
                                  <span className="font-mono text-[10px] text-gray-400">
                                    ({line.material.code})
                                  </span>
                                </td>
                                <td className="py-2 text-right font-mono text-gray-700 dark:text-gray-300">
                                  {Number(line.quantity).toLocaleString()} {line.material.uom}
                                </td>
                                <td className="py-2 text-right font-mono text-gray-700 dark:text-gray-300">
                                  {Number(line.unitPrice).toLocaleString()}
                                </td>
                                <td className="py-2 pr-2 text-right font-mono font-bold text-gray-900 dark:text-white">
                                  {Number(line.totalPrice).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Statutory Guidelines & Ethiopian Commercial Code Reference Matrix */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-gray-200 dark:border-slate-800 shadow-sm">
        <h3 className="text-sm font-bold uppercase tracking-wider text-gray-900 dark:text-white mb-4 flex items-center gap-2">
          <BadgeCheck className="w-4 h-4 text-blue-600" />
          Ethiopian Commercial Code & PPPA Public Procurement Standards
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs text-gray-600 dark:text-gray-300">
          <div className="p-4 rounded-xl bg-gray-50 dark:bg-slate-800/60 border border-gray-100 dark:border-slate-800 space-y-2">
            <div className="font-bold text-gray-900 dark:text-white flex items-center gap-1.5">
              <ShoppingCart className="w-4 h-4 text-blue-600" /> Binding Commercial Contract
            </div>
            <p className="text-[11px] leading-relaxed">
              Under Commercial Code of Ethiopia Article 2270, an issued Purchase Order countersigned or fulfilled by an approved supplier constitutes a legally enforceable delivery contract with binding specifications and delivery deadlines.
            </p>
            <div className="text-[10px] font-semibold text-blue-600 dark:text-blue-400">
              Statutory Law: Comm. Code Art. 2270
            </div>
          </div>

          <div className="p-4 rounded-xl bg-gray-50 dark:bg-slate-800/60 border border-gray-100 dark:border-slate-800 space-y-2">
            <div className="font-bold text-gray-900 dark:text-white flex items-center gap-1.5">
              <DollarSign className="w-4 h-4 text-emerald-600" /> 15% VAT & Withholding Tax
            </div>
            <p className="text-[11px] leading-relaxed">
              Every purchase order must distinctly calculate 15% Value Added Tax (VAT). For suppliers without verified electronic tax registration, a mandatory 2% withholding tax must be deducted and remitted directly to the Ministry of Revenue (MoREV).
            </p>
            <div className="text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
              Regulation: MoREV Directive No. 49/2016
            </div>
          </div>

          <div className="p-4 rounded-xl bg-gray-50 dark:bg-slate-800/60 border border-gray-100 dark:border-slate-800 space-y-2">
            <div className="font-bold text-gray-900 dark:text-white flex items-center gap-1.5">
              <Package className="w-4 h-4 text-indigo-600" /> Three-Way Matching Audit
            </div>
            <p className="text-[11px] leading-relaxed">
              Final supplier disbursement is strictly prohibited until a Three-Way Match is completed: Purchase Order (PO), Store Goods Receiving Note (GRN / SRV), and official Supplier Commercial Tax Invoice must reconcile to within 0% discrepancy.
            </p>
            <div className="text-[10px] font-semibold text-indigo-600 dark:text-indigo-400">
              SOP Ref: TNT-PROC-3WAY-MATCH-01
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Building2, CheckCircle2, ShieldCheck } from "lucide-react";
import { PrintButton } from "@/components/common/PrintButton";

export default async function PurchaseOrderDetailPage({
  params
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params;

  const po = await prisma.purchaseOrder.findUnique({
    where: { id },
    include: {
      supplier: true,
      project: true,
      lines: {
        include: { material: true }
      }
    }
  });

  if (!po) {
    notFound();
  }

  const subtotal = po.lines.reduce(
    (acc, line) => acc + Number(line.totalPrice),
    0
  );
  const vat = subtotal * 0.15;
  const grandTotal = subtotal + vat;

  return (
    <div className="space-y-6 max-w-5xl mx-auto pb-16">
      {/* Top Action Bar - Hidden in Print */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 print:hidden">
        <Link
          href="/procurement/orders"
          className="inline-flex items-center text-sm text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white transition-colors"
        >
          <ArrowLeft className="w-4 h-4 mr-1.5" /> Back to Purchase Orders
        </Link>
        <div className="flex items-center gap-3">
          <span
            className={`px-3 py-1 rounded-full text-xs font-semibold uppercase tracking-wider ${
              po.status === "APPROVED"
                ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                : po.status === "RECEIVED"
                ? "bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300"
                : "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300"
            }`}
          >
            Status: {po.status}
          </span>
          <PrintButton label="Print Official PO" />
        </div>
      </div>

      {/* Official Printable Sheet */}
      <div className="bg-white dark:bg-slate-900 shadow-xl rounded-xl border border-gray-200 dark:border-slate-800 p-8 sm:p-12 print:shadow-none print:border-none print:p-0 print:m-0 print:max-w-none print:text-black">
        {/* Company Header / Letterhead */}
        <div className="border-b-2 border-gray-900 dark:border-white pb-6 mb-6">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div>
              <div className="flex items-center gap-2">
                <Building2 className="w-8 h-8 text-blue-600 print:text-black" />
                <span className="text-2xl font-black tracking-tight text-gray-900 dark:text-white print:text-black">
                  TNT CONSTRUCTION & TRADING
                </span>
              </div>
              <p className="text-xs text-gray-600 dark:text-gray-400 print:text-gray-600 font-medium tracking-wide mt-1">
                GENERAL CONTRACTOR CATEGORY-1 | BUILDING & CIVIL WORKS
              </p>
              <p className="text-[11px] text-gray-500 dark:text-gray-400 print:text-gray-600 mt-0.5">
                Kirkos Subcity, Woreda 02, House No. 412, Addis Ababa, Ethiopia
              </p>
            </div>
            <div className="text-left sm:text-right text-xs text-gray-600 dark:text-gray-400 print:text-gray-600 space-y-0.5">
              <p>
                <strong className="text-gray-900 dark:text-white print:text-black">TIN:</strong> 0048192841
              </p>
              <p>
                <strong className="text-gray-900 dark:text-white print:text-black">VAT Reg:</strong> 8492049182
              </p>
              <p>
                <strong className="text-gray-900 dark:text-white print:text-black">Tel:</strong> +251 11 552 4890
              </p>
              <p>
                <strong className="text-gray-900 dark:text-white print:text-black">Email:</strong> procurement@tntconstruction.et
              </p>
            </div>
          </div>

          <div className="mt-6 text-center">
            <h2 className="text-lg font-bold tracking-wider text-gray-900 dark:text-white print:text-black uppercase border-y border-gray-200 dark:border-slate-800 print:border-gray-400 py-1.5 inline-block px-8">
              OFFICIAL PURCHASE ORDER
            </h2>
          </div>
        </div>

        {/* PO & Supplier Metadata */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8 text-xs">
          {/* Supplier Info */}
          <div className="bg-gray-50 dark:bg-slate-950/50 print:bg-transparent rounded-lg p-4 border border-gray-200 dark:border-slate-800 print:border-gray-300">
            <h3 className="font-bold text-gray-900 dark:text-white print:text-black uppercase text-[11px] tracking-wider mb-2 text-blue-700 dark:text-blue-400 print:text-black">
              Supplier Details
            </h3>
            <div className="space-y-1 text-gray-700 dark:text-gray-300 print:text-black">
              <p className="font-semibold text-sm text-gray-900 dark:text-white print:text-black">
                {po.supplier.name}
              </p>
              <p>
                <span className="text-gray-500 print:text-gray-600">Vendor Code:</span> {po.supplier.supplierCode}
              </p>
              <p>
                <span className="text-gray-500 print:text-gray-600">TIN Number:</span> {po.supplier.tinNumber || "0029418291"}
              </p>
              <p>
                <span className="text-gray-500 print:text-gray-600">Contact:</span> {po.supplier.contactPerson || "Sales Manager"} ({po.supplier.phone || "+251 91 123 4567"})
              </p>
              <p>
                <span className="text-gray-500 print:text-gray-600">Address:</span> {po.supplier.address || "Addis Ababa, Ethiopia"}
              </p>
            </div>
          </div>

          {/* PO Details */}
          <div className="bg-gray-50 dark:bg-slate-950/50 print:bg-transparent rounded-lg p-4 border border-gray-200 dark:border-slate-800 print:border-gray-300">
            <h3 className="font-bold text-gray-900 dark:text-white print:text-black uppercase text-[11px] tracking-wider mb-2 text-blue-700 dark:text-blue-400 print:text-black">
              Order References
            </h3>
            <div className="space-y-1 text-gray-700 dark:text-gray-300 print:text-black">
              <p>
                <span className="text-gray-500 print:text-gray-600">PO Number:</span>{" "}
                <strong className="text-gray-900 dark:text-white print:text-black">{po.poNumber}</strong>
              </p>
              <p>
                <span className="text-gray-500 print:text-gray-600">Order Date:</span>{" "}
                {po.orderDate.toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })}
              </p>
              <p>
                <span className="text-gray-500 print:text-gray-600">Destination Project:</span>{" "}
                {po.project ? `${po.project.name} (${po.project.code})` : "Central Logistics Warehouse"}
              </p>
              <p>
                <span className="text-gray-500 print:text-gray-600">Delivery Site:</span>{" "}
                {po.project?.location || "Kality Central Logistics Yard"}
              </p>
              <p>
                <span className="text-gray-500 print:text-gray-600">Payment Terms:</span> 30 Days Net upon verification of Goods Receipt Note (GRN)
              </p>
            </div>
          </div>
        </div>

        {/* Itemized Line Items Table */}
        <div className="mb-8 border border-gray-200 dark:border-slate-800 print:border-gray-400 rounded-lg overflow-hidden">
          <table className="min-w-full divide-y divide-gray-200 dark:divide-slate-800 print:divide-gray-400 text-xs">
            <thead className="bg-gray-100 dark:bg-slate-950 print:bg-gray-100 text-gray-900 dark:text-white print:text-black">
              <tr>
                <th className="py-2.5 px-3 text-left font-bold w-12">#</th>
                <th className="py-2.5 px-3 text-left font-bold">Item Code & Material Description</th>
                <th className="py-2.5 px-3 text-center font-bold w-20">UOM</th>
                <th className="py-2.5 px-3 text-right font-bold w-24">Quantity</th>
                <th className="py-2.5 px-3 text-right font-bold w-32">Unit Price (ETB)</th>
                <th className="py-2.5 px-3 text-right font-bold w-36">Total Amount (ETB)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 dark:divide-slate-800 print:divide-gray-300 text-gray-800 dark:text-gray-200 print:text-black">
              {po.lines.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-6 text-center text-gray-400 italic">
                    No itemized lines recorded on this purchase order.
                  </td>
                </tr>
              ) : (
                po.lines.map((line, idx) => (
                  <tr key={line.id} className="hover:bg-gray-50/50 dark:hover:bg-slate-800/30">
                    <td className="py-2.5 px-3">{idx + 1}</td>
                    <td className="py-2.5 px-3">
                      <span className="font-semibold">{line.material.name}</span>
                      <span className="text-[10px] text-gray-400 block">{line.material.code}</span>
                    </td>
                    <td className="py-2.5 px-3 text-center uppercase">{line.material.uom}</td>
                    <td className="py-2.5 px-3 text-right font-medium">{Number(line.quantity).toLocaleString()}</td>
                    <td className="py-2.5 px-3 text-right font-mono">{Number(line.unitPrice).toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                    <td className="py-2.5 px-3 text-right font-bold font-mono">{Number(line.totalPrice).toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Financial Calculation Summary */}
        <div className="flex justify-end mb-8 text-xs">
          <div className="w-full sm:w-80 space-y-2 border-t border-gray-200 dark:border-slate-800 print:border-gray-300 pt-3">
            <div className="flex justify-between text-gray-600 dark:text-gray-400 print:text-gray-600">
              <span>Subtotal (Before Tax):</span>
              <span className="font-mono font-medium text-gray-900 dark:text-white print:text-black">
                {subtotal.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
              </span>
            </div>
            <div className="flex justify-between text-gray-600 dark:text-gray-400 print:text-gray-600">
              <span>Ethiopian VAT (15%):</span>
              <span className="font-mono font-medium text-gray-900 dark:text-white print:text-black">
                {vat.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
              </span>
            </div>
            <div className="flex justify-between text-sm font-bold border-t-2 border-gray-900 dark:border-white print:border-black pt-2 text-gray-900 dark:text-white print:text-black">
              <span>Total Invoiced Value:</span>
              <span className="font-mono text-blue-600 print:text-black">
                {grandTotal.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
              </span>
            </div>
          </div>
        </div>

        {/* Commercial Instructions & Terms */}
        <div className="mb-10 p-3 bg-gray-50 dark:bg-slate-950/40 print:bg-transparent rounded-lg border border-gray-200 dark:border-slate-800 print:border-gray-300 text-[11px] text-gray-600 dark:text-gray-400 print:text-gray-600 space-y-1">
          <p className="font-bold text-gray-800 dark:text-gray-200 print:text-black">Terms & Conditions of Procurement:</p>
          <p>1. Delivery must be accompanied by an official Supplier Commercial Invoice and Delivery Ticket.</p>
          <p>2. Acceptance is subject to on-site quality inspection and certification by the Resident Project Engineer.</p>
          <p>3. Liquidated damages shall be levied at 0.1% per calendar day for unauthorized delivery delays.</p>
        </div>

        {/* Official Sign-off and Authorization Blocks */}
        <div className="grid grid-cols-3 gap-6 pt-6 border-t-2 border-gray-300 dark:border-slate-700 print:border-gray-400 text-center text-xs">
          <div>
            <div className="h-16 border-b border-gray-400 dark:border-slate-600 print:border-black flex items-end justify-center pb-1">
              <span className="text-[10px] text-gray-400 italic">Authorized Signature</span>
            </div>
            <p className="font-bold text-gray-900 dark:text-white print:text-black mt-1.5">Prepared By</p>
            <p className="text-[11px] text-gray-500 dark:text-gray-400 print:text-gray-600">Procurement Officer</p>
          </div>

          <div>
            <div className="h-16 border-b border-gray-400 dark:border-slate-600 print:border-black flex items-end justify-center pb-1">
              <span className="text-[10px] text-gray-400 italic">Budget Certified</span>
            </div>
            <p className="font-bold text-gray-900 dark:text-white print:text-black mt-1.5">Verified By</p>
            <p className="text-[11px] text-gray-500 dark:text-gray-400 print:text-gray-600">Financial Controller</p>
          </div>

          <div>
            <div className="h-16 border-b border-gray-400 dark:border-slate-600 print:border-black flex items-end justify-center pb-1">
              <span className="text-[10px] text-gray-400 italic">Company Stamp & Signature</span>
            </div>
            <p className="font-bold text-gray-900 dark:text-white print:text-black mt-1.5">Approved By</p>
            <p className="text-[11px] text-gray-500 dark:text-gray-400 print:text-gray-600">Managing Director</p>
          </div>
        </div>
      </div>
    </div>
  );
}

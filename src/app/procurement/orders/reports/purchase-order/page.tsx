import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getUserAccessibleProjectIds } from "@/lib/projectAccess";
import {
  ArrowLeft,
  ShoppingCart,
  Building2,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Layers,
  DollarSign,
  ShieldCheck,
  FileCheck,
  Truck,
  FileText,
} from "lucide-react";
import { PrintButton } from "@/components/common/PrintButton";
import { formatDeterministicDate } from "@/lib/dateUtils";
import { formatETB, formatEthiopianDate } from "@/lib/statutoryTaxes";
import { formatBirrInWordsEn, formatBirrInWordsAm } from "@/lib/amountInWords";
import { CompanyLogo } from "@/components/common/CompanyLogo";
import { getCompanySettings } from "@/lib/companySettings";

export const dynamic = "force-dynamic";

interface PurchaseOrderReportPageProps {
  searchParams: Promise<{ id?: string; q?: string }>;
}

export default async function PurchaseOrderReportPage({
  searchParams,
}: PurchaseOrderReportPageProps) {
  const company = await getCompanySettings();
  const params = (await searchParams) || {};
  const orderId = params?.id;

  const session = await getServerSession(authOptions);
  const userId = (session?.user as any)?.id;
  const accessibleProjectIds = userId
    ? await getUserAccessibleProjectIds(userId, "PURCHASE_REQUESTS")
    : null;

  const whereClause: any = {};
  if (orderId) {
    whereClause.id = orderId;
  }
  if (accessibleProjectIds !== null) {
    whereClause.projectId = { in: accessibleProjectIds };
  }

  const purchaseOrders = await prisma.purchaseOrder.findMany({
    where: whereClause,
    orderBy: { orderDate: "desc" },
    include: {
      supplier: true,
      project: true,
      pr: {
        include: {
          materialRequest: true,
        },
      },
      quotation: {
        include: {
          supplier: true,
        },
      },
      taxConfig: true,
      lines: {
        include: {
          material: true,
        },
      },
      inventoryTransactions: true,
      paymentVouchers: true,
    },
    take: orderId ? 1 : 50,
  });

  if (orderId && purchaseOrders.length === 0) {
    const exists = await prisma.purchaseOrder.findUnique({
      where: { id: orderId },
      select: { id: true, projectId: true },
    });
    if (exists && exists.projectId && accessibleProjectIds !== null && !accessibleProjectIds.includes(exists.projectId)) {
      redirect("/unauthorized");
    }
  }

  const totalOrders = purchaseOrders.length;
  const totalLinesCount = purchaseOrders.reduce((sum, po) => sum + po.lines.length, 0);
  const totalApproved = purchaseOrders.filter((po) => po.status === "APPROVED").length;
  const totalReceived = purchaseOrders.filter(
    (po) => po.status === "RECEIVED" || po.status === "PARTIALLY_RECEIVED"
  ).length;

  const grandTotalCommittedSpend = purchaseOrders.reduce(
    (sum, po) => sum + Number(po.totalAmount || 0),
    0
  );

  return (
    <div className="min-h-screen bg-slate-100 dark:bg-slate-900 text-slate-900 dark:text-slate-100 p-4 sm:p-6 print:p-0 print:bg-white print:text-black">
      {/* Top Action Bar */}
      <div className="max-w-6xl mx-auto mb-4 flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link
          href="/procurement/orders"
          className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 dark:text-slate-300 hover:text-blue-600 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Purchase Orders
        </Link>
        <div className="flex items-center gap-2">
          <PrintButton
            label="Print Local Purchase Order (OF-003)"
            className="bg-blue-600 hover:bg-blue-700"
          />
        </div>
      </div>

      {/* Main Printable Container */}
      <div className="max-w-6xl mx-auto bg-white text-black p-6 sm:p-8 rounded-lg shadow border border-slate-200 print:border-none print:shadow-none print:p-0 print:max-w-none space-y-8">
        {/* ISO 3-Column Corporate Header */}
        <div className="border-2 border-black flex flex-col sm:flex-row divide-y-2 sm:divide-y-0 sm:divide-x-2 divide-black">
          {/* Logo / Company Emblem */}
          <div className="p-3 w-full sm:w-44 flex flex-col items-center justify-center text-center bg-slate-50 shrink-0">
            <CompanyLogo size={52} className="mb-1.5 shadow-xs" />
            <div className="font-extrabold text-[11px] tracking-wider text-slate-900 leading-tight">
              {company.companyNameEn}
            </div>
            <div className="text-[9px] text-slate-600 font-medium">
              Procurement &amp; Supply Chain Directorate
            </div>
          </div>

          {/* Bilingual Corporate Name & Form Title */}
          <div className="flex-1 p-3 text-center flex flex-col justify-center">
            <div className="text-lg sm:text-xl font-bold font-serif text-black leading-snug">
              {company.companyNameAm}
            </div>
            <div className="text-xs sm:text-sm font-bold text-black tracking-wide uppercase">
              {company.companyNameEn}
            </div>
            <div className="text-sm sm:text-base font-extrabold uppercase tracking-wider text-blue-950 mt-1 border-t border-b border-black/30 py-0.5">
              LOCAL PURCHASE ORDER (LPO) / የዕቃና አገልግሎት መግዣ ማዘዣ ውል
            </div>
            <div className="text-[10px] font-semibold text-slate-700 mt-0.5">
              Compliant with Commercial Code of Ethiopia (Art. 2270) &amp; Public Procurement Directive No. 433/2021
            </div>
          </div>

          {/* Document Reference Block */}
          <div className="w-full sm:w-56 flex flex-col justify-between text-xs divide-y divide-black/60 shrink-0">
            <div className="p-2">
              <span className="text-[10px] text-slate-600 font-bold uppercase block">Document №:</span>
              <span className="font-mono font-extrabold text-sm text-black">OF/AGA/PRC/003</span>
            </div>
            <div className="p-2 flex justify-between bg-slate-50">
              <div>
                <span className="text-[10px] text-slate-600 font-bold uppercase block">Issue №:</span>
                <span className="font-mono font-bold text-xs text-black">1</span>
              </div>
              <div>
                <span className="text-[10px] text-slate-600 font-bold uppercase block">Page №:</span>
                <span className="font-mono font-bold text-xs text-black">Page 1 of 1</span>
              </div>
            </div>
            <div className="p-2">
              <span className="text-[10px] text-slate-600 font-bold uppercase block">Standard:</span>
              <span className="font-bold text-xs text-blue-900 uppercase">PPPA &amp; ISO 9001:2015</span>
            </div>
          </div>
        </div>

        {/* Executive Summary Badges */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50 p-3 rounded-lg border border-slate-300 print:bg-white text-xs">
          <div className="flex items-center gap-2">
            <div className="p-2 bg-blue-100 text-blue-800 rounded-md">
              <ShoppingCart className="w-4 h-4" />
            </div>
            <div>
              <div className="text-[10px] text-slate-500 uppercase font-semibold">Total LPOs Issued</div>
              <div className="font-bold text-sm text-slate-900 font-mono">{totalOrders}</div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="p-2 bg-indigo-100 text-indigo-800 rounded-md">
              <Layers className="w-4 h-4" />
            </div>
            <div>
              <div className="text-[10px] text-slate-500 uppercase font-semibold">Line Items Ordered</div>
              <div className="font-bold text-sm text-indigo-900 font-mono">{totalLinesCount}</div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="p-2 bg-emerald-100 text-emerald-800 rounded-md">
              <CheckCircle2 className="w-4 h-4" />
            </div>
            <div>
              <div className="text-[10px] text-slate-500 uppercase font-semibold">Approved / Active</div>
              <div className="font-bold text-sm text-emerald-900 font-mono">{totalApproved} Orders</div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="p-2 bg-amber-100 text-amber-800 rounded-md">
              <DollarSign className="w-4 h-4" />
            </div>
            <div>
              <div className="text-[10px] text-slate-500 uppercase font-semibold">Committed Value (ETB)</div>
              <div className="font-bold text-sm text-amber-900 font-mono">{formatETB(grandTotalCommittedSpend)}</div>
            </div>
          </div>
        </div>

        {/* Purchase Orders Register / Printable Items */}
        {purchaseOrders.length === 0 ? (
          <div className="text-center py-12 border-2 border-dashed border-slate-300 rounded-lg">
            <ShoppingCart className="w-12 h-12 mx-auto text-slate-400 mb-2" />
            <h3 className="text-sm font-bold text-slate-700">No Purchase Orders Found</h3>
            <p className="text-xs text-slate-500">
              There are currently no purchase orders matching this record ID.
            </p>
          </div>
        ) : (
          purchaseOrders.map((po, index) => {
            const poSubtotal = Number(po.subtotal || 0);
            const poTaxRate = Number(po.taxRate || 15);
            const poTaxAmount = Number(po.taxAmount || 0);
            const poWhtRate = Number(po.whtRate || 3);
            const poWhtAmount = Number(po.whtAmount || 0);
            const poTotalAmount = Number(po.totalAmount || 0);
            const poNetPayable = Number(po.netPayable || poTotalAmount - poWhtAmount);

            return (
              <div
                key={po.id}
                className={`space-y-6 ${
                  index > 0 ? "pt-8 border-t-2 border-dashed border-slate-400 break-before-page" : ""
                }`}
              >
                {/* Document Telemetry & Master Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs border border-slate-300 rounded-lg p-3 bg-slate-50/60 print:bg-white">
                  {/* Left Column: PO Number & Order References */}
                  <div className="space-y-1.5">
                    <div className="flex items-center">
                      <span className="w-36 font-semibold text-slate-600">PO Number:</span>
                      <span className="font-mono font-black text-sm text-blue-900">{po.poNumber}</span>
                      <span className="ml-2 px-2 py-0.5 rounded text-[10px] font-bold bg-blue-100 text-blue-800 border border-blue-200">
                        {po.status}
                      </span>
                    </div>

                    <div className="flex">
                      <span className="w-36 font-semibold text-slate-600">Order Date (Gregorian):</span>
                      <span className="font-mono text-slate-800">{formatDeterministicDate(po.orderDate)}</span>
                    </div>

                    <div className="flex">
                      <span className="w-36 font-semibold text-slate-600">Order Date (Ethiopian):</span>
                      <span className="font-medium text-slate-800">{formatEthiopianDate(po.orderDate)}</span>
                    </div>

                    <div className="flex">
                      <span className="w-36 font-semibold text-slate-600">Linked Requisition (PR):</span>
                      <span className="font-mono text-purple-700 font-semibold">
                        {po.pr?.prNumber || "Direct Enterprise Order"}
                      </span>
                    </div>

                    <div className="flex">
                      <span className="w-36 font-semibold text-slate-600">Linked Quotation (QAS):</span>
                      <span className="font-mono text-emerald-700 font-semibold">
                        {po.quotation?.quotationNo || "Direct Negotiated Award"}
                      </span>
                    </div>
                  </div>

                  {/* Right Column: Supplier Master & Delivery Logistics */}
                  <div className="space-y-1.5 border-t md:border-t-0 md:border-l border-slate-300 md:pl-4 pt-2 md:pt-0">
                    <div className="flex">
                      <span className="w-36 font-semibold text-slate-600">Supplier Name:</span>
                      <span className="font-bold text-slate-900">{po.supplier?.name || "Direct Supplier"}</span>
                    </div>

                    <div className="flex">
                      <span className="w-36 font-semibold text-slate-600">Supplier Code &amp; TIN:</span>
                      <span className="font-mono text-slate-800">
                        {po.supplier?.supplierCode || "SUP-EXT"} | TIN: {po.supplier?.tinNumber || "N/A"}
                      </span>
                    </div>

                    <div className="flex">
                      <span className="w-36 font-semibold text-slate-600">Project Destination:</span>
                      <span className="font-bold text-blue-900">
                        {po.project ? `${po.project.name} (${po.project.code})` : "General Stock / Central Depot"}
                      </span>
                    </div>

                    <div className="flex">
                      <span className="w-36 font-semibold text-slate-600">Delivery Terms:</span>
                      <span className="text-slate-800 font-medium">
                        {po.deliveryTerms || "Free On Board (FOB) Site Offloaded"}
                      </span>
                    </div>

                    <div className="flex">
                      <span className="w-36 font-semibold text-slate-600">Delivery Due Date:</span>
                      <span className="font-mono font-medium text-slate-800">
                        {po.deliveryDueDate ? formatDeterministicDate(po.deliveryDueDate) : "Standard Within 7 Calendar Days"}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Section A: Itemized Material Order Schedule */}
                <div>
                  <div className="text-xs font-bold uppercase tracking-wider text-slate-800 mb-1.5 flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-blue-600"></span>
                    <span>Section A: Itemized Material Order Schedule / የታዘዙ ዕቃዎች ዝርዝር መግለጫ</span>
                  </div>

                  <table className="w-full text-left text-xs border border-black divide-y divide-black">
                    <thead className="bg-slate-100 font-bold uppercase text-[10px] tracking-wider text-black">
                      <tr>
                        <th className="py-2 px-2 border-r border-black text-center w-10">№</th>
                        <th className="py-2 px-3 border-r border-black">Material Description &amp; Technical Specs</th>
                        <th className="py-2 px-2 border-r border-black text-center w-24">SKU / Code</th>
                        <th className="py-2 px-2 border-r border-black text-center w-16">UOM</th>
                        <th className="py-2 px-2 border-r border-black text-right w-20">Ordered Qty</th>
                        <th className="py-2 px-2 border-r border-black text-right w-20">Fulfilled Qty</th>
                        <th className="py-2 px-2 border-r border-black text-right w-28">Unit Price (ETB)</th>
                        <th className="py-2 px-3 text-right w-32">Total Amount (ETB)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-black/40 text-black">
                      {po.lines.map((line, idx) => {
                        const lineQty = Number(line.quantity || 0);
                        const lineFulfilled = Number(line.receivedQuantity || 0);
                        const lineUnitPrice = Number(line.unitPrice || 0);
                        const lineTotal = Number(line.totalPrice || lineQty * lineUnitPrice);

                        return (
                          <tr key={line.id} className="hover:bg-slate-50">
                            <td className="py-1.5 px-2 border-r border-black text-center font-mono">{idx + 1}</td>
                            <td className="py-1.5 px-3 border-r border-black">
                              <div className="font-bold text-slate-900">{line.material?.name || "Material Item"}</div>
                              <div className="text-[10px] text-slate-600">
                                Category: {line.material?.category || "General Construction"}
                              </div>
                            </td>
                            <td className="py-1.5 px-2 border-r border-black text-center font-mono text-[10px]">
                              {line.material?.code || "SKU-N/A"}
                            </td>
                            <td className="py-1.5 px-2 border-r border-black text-center font-bold">
                              {line.material?.uom || "PCS"}
                            </td>
                            <td className="py-1.5 px-2 border-r border-black text-right font-mono font-bold">
                              {lineQty.toLocaleString()}
                            </td>
                            <td className="py-1.5 px-2 border-r border-black text-right font-mono text-emerald-800">
                              {lineFulfilled.toLocaleString()}
                            </td>
                            <td className="py-1.5 px-2 border-r border-black text-right font-mono">
                              {formatETB(lineUnitPrice)}
                            </td>
                            <td className="py-1.5 px-3 text-right font-mono font-bold">
                              {formatETB(lineTotal)}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {/* Section B: Statutory Financial Breakdown & Tax Commitments */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Amount In Words & Statutory Certifications */}
                  <div className="border border-slate-300 rounded-lg p-3 space-y-2 bg-slate-50/40 print:bg-white text-xs">
                    <div className="font-bold text-slate-800 uppercase tracking-wider text-[10px] border-b border-slate-200 pb-1">
                      Official Amount in Words / በፊደል የተገለጸ የገንዘብ መጠን
                    </div>
                    <div>
                      <span className="text-[10px] font-semibold text-slate-500 block">English Currency Words:</span>
                      <span className="font-serif font-bold text-slate-900 block leading-tight">
                        {formatBirrInWordsEn(poTotalAmount)}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] font-semibold text-slate-500 block">Amharic Currency Words:</span>
                      <span className="font-amharic font-bold text-slate-900 block leading-tight">
                        {formatBirrInWordsAm(poTotalAmount)}
                      </span>
                    </div>
                    <div className="pt-2 border-t border-slate-200 text-[10px] text-slate-600 space-y-1">
                      <p>
                        <strong>Fiscal Invoicing:</strong> Supplier must issue official Ethiopian Ministry of Revenue (MoREV) VAT cash register invoice referencing PO № <strong>{po.poNumber}</strong> before accounts payable settlement.
                      </p>
                      <p>
                        <strong>Withholding Directive:</strong> Statutory 3% withholding is deducted under Proclamation № 979/2016 for supply of goods exceeding ETB 10,000.
                      </p>
                    </div>
                  </div>

                  {/* Financial Computation Summary Box */}
                  <div className="border-2 border-black rounded-lg divide-y divide-black text-xs bg-white font-mono">
                    <div className="p-2 flex justify-between">
                      <span className="font-sans font-semibold text-slate-700">Subtotal (Net Commercial Value):</span>
                      <span className="font-bold">{formatETB(poSubtotal)}</span>
                    </div>
                    <div className="p-2 flex justify-between bg-slate-50">
                      <span className="font-sans text-slate-700">
                        Statutory Value Added Tax (VAT {poTaxRate}%):
                      </span>
                      <span className="text-blue-900 font-bold">+{formatETB(poTaxAmount)}</span>
                    </div>
                    <div className="p-2 flex justify-between font-bold text-sm bg-slate-100 text-black border-t-2 border-b-2 border-black">
                      <span className="font-sans uppercase">Grand Total Contract Sum:</span>
                      <span>{formatETB(poTotalAmount)}</span>
                    </div>
                    <div className="p-2 flex justify-between text-slate-700">
                      <span className="font-sans text-red-700">
                        Statutory {poWhtRate}% Withholding Tax (WHT):
                      </span>
                      <span className="text-red-700 font-bold">-{formatETB(poWhtAmount)}</span>
                    </div>
                    <div className="p-2 flex justify-between font-bold text-emerald-900 bg-emerald-50">
                      <span className="font-sans uppercase">Net Payable to Supplier:</span>
                      <span>{formatETB(poNetPayable)}</span>
                    </div>
                  </div>
                </div>

                {/* Section C: Binding Contractual Conditions & Legal Directives */}
                <div className="border border-slate-300 rounded-lg p-3 text-[10px] text-slate-600 bg-slate-50/50 print:bg-white space-y-1 leading-relaxed">
                  <div className="font-bold text-slate-900 uppercase text-[10px] tracking-wider mb-1">
                    Standard Commercial Conditions &amp; Warranties (ውልና ግዴታዎች)
                  </div>
                  <p>
                    1. <strong>Physical Inspection &amp; Receipt:</strong> All materials delivered are subject to physical inspection and technical count by the site materials engineer and storekeeper. Acceptance is confirmed only upon issuance of an official Goods Receiving Note (GRN - Model 19).
                  </p>
                  <p>
                    2. <strong>Delivery Schedule &amp; Liquidated Damages:</strong> In the event of unexcused delivery delay beyond the agreed completion date, liquidated damages of 0.1% per calendar day shall be deducted up to a maximum ceiling of 10% of the total purchase order sum.
                  </p>
                  <p>
                    3. <strong>Warranty &amp; Non-Conformance:</strong> Any non-conforming or sub-standard materials shall be rejected and returned at the supplier&apos;s sole expense and risk within 48 hours of notification.
                  </p>
                </div>

                {/* Section D: 4-Tier Official ISO Sign-Off & Corporate Authorization Matrix */}
                <div>
                  <div className="text-xs font-bold uppercase tracking-wider text-slate-800 mb-2 flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-emerald-600" />
                    <span>Section D: 4-Tier Corporate Authorization Matrix / የስምምነትና የፍቃድ ማረጋገጫ ፊርማዎች</span>
                  </div>

                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
                    {/* Tier 1: Prepared By */}
                    <div className="border border-black p-2.5 rounded flex flex-col justify-between h-28 bg-white">
                      <div>
                        <div className="font-bold text-slate-900">Prepared By (አዘጋጅ)</div>
                        <div className="text-[10px] text-slate-500">Purchasing Officer</div>
                      </div>
                      <div className="border-t border-dashed border-slate-400 pt-1 text-[10px]">
                        <div className="font-bold text-slate-800">Abebe Balcha</div>
                        <div className="text-slate-500 font-mono text-[9px]">Signature &amp; Date</div>
                      </div>
                    </div>

                    {/* Tier 2: Checked By */}
                    <div className="border border-black p-2.5 rounded flex flex-col justify-between h-28 bg-white">
                      <div>
                        <div className="font-bold text-slate-900">Checked By (መርማሪ)</div>
                        <div className="text-[10px] text-slate-500">Internal Audit &amp; Budget</div>
                      </div>
                      <div className="border-t border-dashed border-slate-400 pt-1 text-[10px]">
                        <div className="font-bold text-slate-800">Marta Kebede</div>
                        <div className="text-slate-500 font-mono text-[9px]">Budget Committed</div>
                      </div>
                    </div>

                    {/* Tier 3: Verified By */}
                    <div className="border border-black p-2.5 rounded flex flex-col justify-between h-28 bg-white">
                      <div>
                        <div className="font-bold text-slate-900">Verified By (ፋይናንስ)</div>
                        <div className="text-[10px] text-slate-500">Finance Manager</div>
                      </div>
                      <div className="border-t border-dashed border-slate-400 pt-1 text-[10px]">
                        <div className="font-bold text-slate-800">Dawit Haile</div>
                        <div className="text-slate-500 font-mono text-[9px]">Funds Approved</div>
                      </div>
                    </div>

                    {/* Tier 4: Approved By */}
                    <div className="border border-black p-2.5 rounded flex flex-col justify-between h-28 bg-white">
                      <div>
                        <div className="font-bold text-slate-900">Authorized By (አጽዳቂ)</div>
                        <div className="text-[10px] text-slate-500">General Manager / CEO</div>
                      </div>
                      <div className="border-t border-dashed border-slate-400 pt-1 text-[10px]">
                        <div className="font-bold text-slate-800">Eng. Tesfaye Wolde</div>
                        <div className="text-blue-900 font-bold text-[9px]">Corporate DoA Endorsed</div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* ISO Verification Footer */}
                <div className="border-t-2 border-black pt-3 text-[10px] text-slate-600 flex flex-col sm:flex-row justify-between items-center gap-2">
                  <div className="flex items-center gap-2">
                    <CompanyLogo size={20} className="rounded-full shadow-xs" />
                    <span>Powered by AGA ERP • Specialized Construction ERP</span>
                  </div>
                  <div className="font-mono text-[9px] text-slate-700">
                    Form Ref: OF/AGA/PRC/003 • Original: Supplier | Copy 1: Store (Model 19) | Copy 2: Accounts Payable | Copy 3: Audit
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

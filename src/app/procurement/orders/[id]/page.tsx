import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CheckCircle2, ShieldCheck, Scale, Calculator } from "lucide-react";
import { PrintButton } from "@/components/common/PrintButton";
import { CompanyLetterhead } from "@/components/common/CompanyLetterhead";

export default async function PurchaseOrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const [po, companySetting] = await Promise.all([
    prisma.purchaseOrder.findUnique({
      where: { id },
      include: {
        supplier: true,
        project: true,
        lines: {
          include: { material: true },
        },
      },
    }),
    prisma.companySetting.findUnique({
      where: { id: "default" },
    }),
  ]);

  if (!po) {
    notFound();
  }

  const subtotal = po.lines.reduce(
    (acc, line) => acc + Number(line.totalPrice),
    0
  );

  const vatRate = Number(companySetting?.vatRate || 15.0) / 100;
  const whtRate = Number(companySetting?.whtRate || 2.0) / 100;
  const whtNonTinRate = Number(companySetting?.whtNonTinRate || 30.0) / 100;

  const hasTin = !!po.supplier.tinNumber;
  const effectiveWhtRate = hasTin ? whtRate : whtNonTinRate;

  const vat = subtotal * vatRate;
  const grandTotal = subtotal + vat;

  // WHT applies on goods/services > 10,000 ETB under Proclamation 979/2016 Art. 92
  const whtAmount = subtotal >= 10000 ? subtotal * effectiveWhtRate : 0;
  const netPayableToSupplier = grandTotal - whtAmount;

  const letterheadSettings = {
    companyNameEn: companySetting?.companyNameEn || "TNT CONSTRUCTION & TRADING",
    companyNameAm: companySetting?.companyNameAm || "ቲኤንቲ ኮንስትራክሽንና ንግድ ሥራዎች",
    grade: companySetting?.grade || "Grade 1 General Contractor (GC-1 / BC-1)",
    tinNumber: companySetting?.tinNumber || "0048192841",
    vatNumber: companySetting?.vatNumber || "9812749102",
    phone: companySetting?.phone || "+251 11-663-12-60 / +251 11-662-00-86",
    fax: companySetting?.fax || "0116-63-12-63",
    poBox: companySetting?.poBox || "190038",
    email: companySetting?.email || "info@tntconstruction.et",
    address: companySetting?.address || "Bole Sub-City, Addis Ababa, Ethiopia",
    mottoEn: companySetting?.mottoEn || "Striving for Building The Future",
    showIsoBadges: companySetting?.showIsoBadges ?? true,
    showAmharicHeader: companySetting?.showAmharicHeader ?? true,
    showFooterSwoosh: companySetting?.showFooterSwoosh ?? true,
    showWatermark: companySetting?.showWatermark ?? false,
    watermarkText: companySetting?.watermarkText || "OFFICIAL",
    headerAccentColor: companySetting?.headerAccentColor || "#dc2626",
    letterheadStyle: companySetting?.letterheadStyle || "GRAPHIC_BANNER",
    headerImageUrl: companySetting?.headerImageUrl || "/images/company/tnt-header.png",
    footerImageUrl: companySetting?.footerImageUrl || "/images/company/tnt-footer.png",
    fullLetterheadUrl: companySetting?.fullLetterheadUrl || "/images/company/tnt-letterhead-full.png",
  };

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
          <PrintButton label="Print Official PO (ትዕዛዝ አትም)" />
        </div>
      </div>

      {/* Official Printable Sheet with Authentic Company Letterhead */}
      <div className="flex justify-center">
        <CompanyLetterhead
          referenceNo={po.poNumber}
          dateStr={po.orderDate.toLocaleDateString("en-GB", {
            day: "2-digit",
            month: "short",
            year: "numeric",
          })}
          settings={letterheadSettings}
          className="print:shadow-none print:border-none"
        >
          {/* Document Title */}
          <div className="text-center mb-6">
            <h2 className="text-lg font-black tracking-wider text-gray-900 uppercase border-y-2 border-blue-900 py-1 inline-block px-8">
              OFFICIAL LOCAL PURCHASE ORDER (LPO / የዕቃ ግዥ ማዘዣ)
            </h2>
            <p className="text-xs text-blue-900 font-bold mt-1">
              PPPA DIRECTIVE NO. 433/2021 &amp; ETHIOPIAN COMMERCIAL CODE 3-WAY MATCH COMPLIANT
            </p>
          </div>

          {/* PO & Supplier Metadata */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6 text-xs font-sans">
            {/* Supplier Info */}
            <div className="bg-gray-50 rounded-lg p-3.5 border border-gray-200">
              <h3 className="font-bold text-gray-900 uppercase text-[11px] tracking-wider mb-2 text-blue-700">
                Supplier / Vendor Details (የአቅራቢው መረጃ)
              </h3>
              <div className="space-y-1 text-gray-700">
                <p className="font-bold text-sm text-gray-900">
                  {po.supplier.name}
                </p>
                <p>
                  <span className="text-gray-500 font-medium">Vendor Code:</span>{" "}
                  <span className="font-mono">{po.supplier.supplierCode}</span>
                </p>
                <p>
                  <span className="text-gray-500 font-medium">TIN Number:</span>{" "}
                  <span className="font-mono font-bold">
                    {po.supplier.tinNumber || "Not Registered (30% WHT Applied)"}
                  </span>
                </p>
                <p>
                  <span className="text-gray-500 font-medium">Contact:</span>{" "}
                  {po.supplier.contactPerson || "Sales Office"} (
                  {po.supplier.phone || "+251 91 123 4567"})
                </p>
                <p>
                  <span className="text-gray-500 font-medium">Address:</span>{" "}
                  {po.supplier.address || "Addis Ababa, Ethiopia"}
                </p>
              </div>
            </div>

            {/* PO Details */}
            <div className="bg-gray-50 rounded-lg p-3.5 border border-gray-200">
              <h3 className="font-bold text-gray-900 uppercase text-[11px] tracking-wider mb-2 text-blue-700">
                Order Specifications (የትዕዛዝ ዝርዝር)
              </h3>
              <div className="space-y-1 text-gray-700">
                <p>
                  <span className="text-gray-500 font-medium">PO Number:</span>{" "}
                  <strong className="font-mono text-gray-900">{po.poNumber}</strong>
                </p>
                <p>
                  <span className="text-gray-500 font-medium">Order Date:</span>{" "}
                  {po.orderDate.toLocaleDateString("en-US", {
                    year: "numeric",
                    month: "long",
                    day: "numeric",
                  })}
                </p>
                <p>
                  <span className="text-gray-500 font-medium">Destination Project:</span>{" "}
                  <strong>
                    {po.project
                      ? `${po.project.name} (${po.project.code})`
                      : "Central Logistics Warehouse"}
                  </strong>
                </p>
                <p>
                  <span className="text-gray-500 font-medium">Delivery Depot / Site:</span>{" "}
                  {po.project?.location || "Kality Central Logistics Depot, Addis Ababa"}
                </p>
                <p>
                  <span className="text-gray-500 font-medium">Commercial Terms:</span>{" "}
                  Net 30 Days after Model 19 (Goods Receiving Note) &amp; Commercial Invoice
                </p>
              </div>
            </div>
          </div>

          {/* Itemized Line Items Table */}
          <div className="mb-6 border border-gray-200 rounded-lg overflow-hidden font-sans">
            <table className="min-w-full divide-y divide-gray-200 text-xs">
              <thead className="bg-gray-100 text-gray-900 font-bold">
                <tr>
                  <th className="py-2 px-3 text-left w-10">#</th>
                  <th className="py-2 px-3 text-left">Item Code &amp; Description</th>
                  <th className="py-2 px-3 text-center w-16">UOM</th>
                  <th className="py-2 px-3 text-right w-24">Quantity</th>
                  <th className="py-2 px-3 text-right w-28">Unit Price (ETB)</th>
                  <th className="py-2 px-3 text-right w-32">Total (ETB)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 text-gray-800">
                {po.lines.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-6 text-center text-gray-400 italic">
                      No itemized lines recorded on this purchase order.
                    </td>
                  </tr>
                ) : (
                  po.lines.map((line, idx) => (
                    <tr key={line.id} className="hover:bg-gray-50/50">
                      <td className="py-2 px-3 font-mono text-gray-500">{idx + 1}</td>
                      <td className="py-2 px-3">
                        <span className="font-semibold">{line.material.name}</span>
                        <span className="text-[10px] text-gray-400 block font-mono">
                          {line.material.code}
                        </span>
                      </td>
                      <td className="py-2 px-3 text-center uppercase font-mono">
                        {line.material.uom}
                      </td>
                      <td className="py-2 px-3 text-right font-medium font-mono">
                        {Number(line.quantity).toLocaleString()}
                      </td>
                      <td className="py-2 px-3 text-right font-mono">
                        {Number(line.unitPrice).toLocaleString(undefined, {
                          minimumFractionDigits: 2,
                        })}
                      </td>
                      <td className="py-2 px-3 text-right font-bold font-mono">
                        {Number(line.totalPrice).toLocaleString(undefined, {
                          minimumFractionDigits: 2,
                        })}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Drilldown Tax & Financial Valuation Breakdown */}
          <div className="mb-6 border border-gray-200 rounded-xl p-4 bg-gray-50 font-sans">
            <div className="flex items-center gap-2 mb-3">
              <Calculator className="w-4 h-4 text-blue-600" />
              <h3 className="text-xs font-bold text-gray-900 uppercase tracking-wider">
                Statutory Commercial Tax &amp; Withholding Drilldown (FDRE Proclamation 979/2016 &amp; 285/2002)
              </h3>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div className="space-y-1.5 text-gray-600">
                <div className="flex justify-between py-1 border-b border-gray-200">
                  <span>Goods / Supplies Value (Before Tax):</span>
                  <span className="font-mono font-bold text-gray-900">
                    {subtotal.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                  </span>
                </div>
                <div className="flex justify-between py-1 border-b border-gray-200">
                  <span>Value Added Tax (VAT 15%):</span>
                  <span className="font-mono font-bold text-blue-700">
                    +{vat.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                  </span>
                </div>
                <div className="flex justify-between py-1 font-bold text-gray-900">
                  <span>Total Invoiced Gross:</span>
                  <span className="font-mono">
                    {grandTotal.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                  </span>
                </div>
              </div>

              <div className="space-y-1.5 text-gray-600 bg-white p-3 rounded-lg border border-gray-200">
                <div className="flex justify-between py-1 border-b border-gray-100">
                  <span>
                    Statutory WHT ({hasTin ? "2% TIN Verified" : "30% Non-TIN"}):
                  </span>
                  <span className="font-mono font-bold text-rose-600">
                    -{whtAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                  </span>
                </div>
                <div className="text-[10px] text-gray-400">
                  {hasTin
                    ? "Remitted to Ministry of Revenues by TNT Construction under WHT Receipt."
                    : "Caution: 30% statutory penalty withheld due to unverified TIN."}
                </div>
                <div className="flex justify-between py-1 pt-2 border-t-2 border-blue-900 font-bold text-emerald-700 text-sm">
                  <span>Net Payable to Vendor:</span>
                  <span className="font-mono font-black">
                    {netPayableToSupplier.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Commercial Instructions & Terms */}
          <div className="mb-8 p-3 bg-gray-50 rounded-lg border border-gray-200 text-[11px] text-gray-600 font-sans space-y-1">
            <p className="font-bold text-gray-900">Commercial &amp; Statutory Delivery Terms:</p>
            <p>1. Delivery must be accompanied by an official Supplier Commercial Invoice and Delivery Ticket.</p>
            <p>2. Acceptance is strictly subject to site quality verification and Model 19 (Goods Receiving Note) issuance.</p>
            <p>3. Liquidated damages shall be levied at 0.1% per calendar day for unauthorized delivery delays.</p>
          </div>

          {/* Official Sign-off and Authorization Blocks */}
          <div className="grid grid-cols-3 gap-6 pt-6 border-t-2 border-gray-300 text-center text-xs font-sans">
            <div>
              <div className="h-14 border-b border-gray-400 flex items-end justify-center pb-1">
                <span className="text-[10px] text-gray-400 italic">Authorized Signature</span>
              </div>
              <p className="font-bold text-gray-900 mt-1.5">Prepared By</p>
              <p className="text-[10px] text-gray-500">Procurement Officer</p>
            </div>

            <div>
              <div className="h-14 border-b border-gray-400 flex items-end justify-center pb-1">
                <span className="text-[10px] text-gray-400 italic">Budget Certified</span>
              </div>
              <p className="font-bold text-gray-900 mt-1.5">Verified By</p>
              <p className="text-[10px] text-gray-500">Financial Controller</p>
            </div>

            <div>
              <div className="h-14 border-b border-gray-400 flex items-end justify-center pb-1">
                <span className="text-[10px] text-gray-400 italic">Company Stamp &amp; Signature</span>
              </div>
              <p className="font-bold text-gray-900 mt-1.5">Approved By</p>
              <p className="text-[10px] text-gray-500">
                {companySetting?.defaultSignatoryTitle || "Managing Director"}
              </p>
            </div>
          </div>
        </CompanyLetterhead>
      </div>
    </div>
  );
}

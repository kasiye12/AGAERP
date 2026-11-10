import { prisma } from "@/lib/prisma";
import Link from "next/link";
import {
  ArrowLeft,
  Building2,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Layers,
  DollarSign,
  ShieldCheck,
  FileCheck,
  Star,
  Award,
  Truck,
  Phone,
  Mail,
  MapPin,
  FileText,
  BadgeAlert,
  ShoppingCart,
} from "lucide-react";
import { PrintButton } from "@/components/common/PrintButton";
import { formatDeterministicDate } from "@/lib/dateUtils";
import { formatETB, formatEthiopianDate } from "@/lib/statutoryTaxes";
import { CompanyLogo } from "@/components/common/CompanyLogo";
import { getCompanySettings } from "@/lib/companySettings";

export const dynamic = "force-dynamic";

interface VendorEvaluationReportPageProps {
  searchParams: Promise<{ id?: string; q?: string }>;
}

export default async function VendorEvaluationReportPage({
  searchParams,
}: VendorEvaluationReportPageProps) {
  const company = await getCompanySettings();
  const params = await searchParams;
  const vendorId = params.id;

  const whereClause = vendorId ? { id: vendorId } : {};

  const suppliers = await prisma.supplier.findMany({
    where: whereClause,
    orderBy: { name: "asc" },
    include: {
      evaluations: {
        orderBy: { createdAt: "desc" },
      },
      purchaseOrders: {
        orderBy: { orderDate: "desc" },
        take: 5,
        include: {
          project: true,
        },
      },
    },
  });

  // Telemetry Aggregations
  const totalVendors = suppliers.length;
  const strategicPartners = suppliers.filter(
    (s) => s.prequalificationTier === "STRATEGIC_PARTNER"
  ).length;
  const evaluatedCount = suppliers.filter((s) => s.evaluations.length > 0).length;

  const validTaxClearanceCount = suppliers.filter((s) => {
    if (!s.taxClearanceExpiry) return false;
    const expiry = new Date(s.taxClearanceExpiry).getTime();
    return expiry > Date.now();
  }).length;

  const taxClearanceRate =
    totalVendors > 0
      ? Math.round((validTaxClearanceCount / totalVendors) * 100)
      : 0;

  return (
    <div className="min-h-screen bg-slate-100 dark:bg-slate-900 text-slate-900 dark:text-slate-100 p-4 sm:p-6 print:p-0 print:bg-white print:text-black">
      {/* Top Action Bar */}
      <div className="max-w-6xl mx-auto mb-4 flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link
          href="/procurement/vendors"
          className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 dark:text-slate-300 hover:text-blue-600 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Approved Vendors
        </Link>
        <div className="flex items-center gap-2">
          <PrintButton
            label="Print Official Evaluation Register (OF-004)"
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
              APPROVED VENDOR EVALUATION &amp; PREQUALIFICATION REGISTER / የተፈቀዱ አቅራቢዎች ምዘናና ብቃት መመዝገቢያ ሰነድ
            </div>
            <div className="text-[10px] font-semibold text-slate-700 mt-0.5">
              Compliant with ISO 9001:2015 Clause 8.4 (External Providers) &amp; Public Procurement Directive No. 433/2021
            </div>
          </div>

          {/* Document Reference Block */}
          <div className="w-full sm:w-56 flex flex-col justify-between text-xs divide-y divide-black/60 shrink-0">
            <div className="p-2">
              <span className="text-[10px] text-slate-600 font-bold uppercase block">Document №:</span>
              <span className="font-mono font-extrabold text-sm text-black">OF/AGA/PRC/004</span>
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
              <span className="font-bold text-xs text-blue-900 uppercase">ISO 9001:2015 &amp; PPPA</span>
            </div>
          </div>
        </div>

        {/* Executive Summary Badges */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50 p-3 rounded-lg border border-slate-300 print:bg-white text-xs">
          <div className="flex items-center gap-2">
            <div className="p-2 bg-blue-100 text-blue-800 rounded-md">
              <Building2 className="w-4 h-4" />
            </div>
            <div>
              <div className="text-[10px] text-slate-500 uppercase font-semibold">Registered Suppliers</div>
              <div className="font-bold text-sm text-slate-900 font-mono">{totalVendors}</div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="p-2 bg-emerald-100 text-emerald-800 rounded-md">
              <Award className="w-4 h-4" />
            </div>
            <div>
              <div className="text-[10px] text-slate-500 uppercase font-semibold">Strategic Partners</div>
              <div className="font-bold text-sm text-emerald-900 font-mono">{strategicPartners} Tier 1</div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="p-2 bg-indigo-100 text-indigo-800 rounded-md">
              <FileCheck className="w-4 h-4" />
            </div>
            <div>
              <div className="text-[10px] text-slate-500 uppercase font-semibold">Audited Suppliers</div>
              <div className="font-bold text-sm text-indigo-900 font-mono">{evaluatedCount} Recorded</div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="p-2 bg-amber-100 text-amber-800 rounded-md">
              <ShieldCheck className="w-4 h-4" />
            </div>
            <div>
              <div className="text-[10px] text-slate-500 uppercase font-semibold">Tax Compliance Rate</div>
              <div className="font-bold text-sm text-amber-900 font-mono">{taxClearanceRate}% MoREV Clear</div>
            </div>
          </div>
        </div>

        {/* Vendors Register / Printable Evaluation Records */}
        {suppliers.length === 0 ? (
          <div className="text-center py-12 border-2 border-dashed border-slate-300 rounded-lg">
            <Building2 className="w-12 h-12 mx-auto text-slate-400 mb-2" />
            <h3 className="text-sm font-bold text-slate-700">No Supplier Records Found</h3>
            <p className="text-xs text-slate-500">
              There are currently no approved suppliers matching this query.
            </p>
          </div>
        ) : (
          suppliers.map((vendor, index) => {
            const latestEval = vendor.evaluations[0];
            const ratingNum = vendor.rating ? Number(vendor.rating) : 4.0;

            // Tax clearance calculation
            let taxStatus = "MISSING";
            let daysRemaining = 0;
            if (vendor.taxClearanceExpiry) {
              const expiry = new Date(vendor.taxClearanceExpiry).getTime();
              const now = Date.now();
              const diff = Math.ceil((expiry - now) / (1000 * 60 * 60 * 24));
              daysRemaining = diff;
              if (diff < 0) taxStatus = "EXPIRED";
              else if (diff <= 30) taxStatus = "EXPIRING_SOON";
              else taxStatus = "VALID";
            }

            const totalPoSpend = vendor.purchaseOrders.reduce(
              (sum, po) => sum + Number(po.totalAmount || 0),
              0
            );

            return (
              <div
                key={vendor.id}
                className={`space-y-6 ${
                  index > 0 ? "pt-8 border-t-2 border-dashed border-slate-400 break-before-page" : ""
                }`}
              >
                {/* SECTION A: Corporate Profile & Master Grid */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between border-b border-black pb-1.5">
                    <h3 className="text-xs font-black uppercase tracking-wider text-slate-900 flex items-center gap-1.5">
                      <Building2 className="w-4 h-4 text-blue-700" />
                      Section A: Vendor Corporate Identity &amp; Statutory Prequalification (የአቅራቢው ህጋዊና ንግድ መረጃ)
                    </h3>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-black px-2 py-0.5 rounded bg-blue-100 text-blue-900 border border-blue-300">
                        {vendor.supplierCode}
                      </span>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase border ${
                          vendor.status === "ACTIVE"
                            ? "bg-emerald-100 text-emerald-800 border-emerald-300"
                            : vendor.status === "BLACKLISTED"
                            ? "bg-rose-100 text-rose-800 border-rose-300"
                            : "bg-slate-100 text-slate-700 border-slate-300"
                        }`}
                      >
                        {vendor.status}
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs border border-slate-300 rounded-lg p-3 bg-slate-50/60 print:bg-white">
                    {/* Left Column: Legal Name & Registration */}
                    <div className="space-y-1.5">
                      <div className="flex">
                        <span className="w-36 font-semibold text-slate-600">Supplier Legal Name:</span>
                        <span className="font-bold text-slate-900">{vendor.name}</span>
                      </div>

                      <div className="flex">
                        <span className="w-36 font-semibold text-slate-600">Supply Category:</span>
                        <span className="font-semibold text-blue-900">
                          {vendor.category?.replace(/_/g, " ") || "GENERAL SUPPLIES"}
                        </span>
                      </div>

                      <div className="flex">
                        <span className="w-36 font-semibold text-slate-600">Prequalification Tier:</span>
                        <span className="font-bold text-indigo-900">
                          {vendor.prequalificationTier?.replace(/_/g, " ") || "APPROVED"}
                        </span>
                      </div>

                      <div className="flex">
                        <span className="w-36 font-semibold text-slate-600">Contact Person:</span>
                        <span className="text-slate-800">{vendor.contactPerson || "Official Commercial Rep"}</span>
                      </div>

                      <div className="flex">
                        <span className="w-36 font-semibold text-slate-600">Telephone / Mobile:</span>
                        <span className="font-mono text-slate-800">{vendor.phone || "N/A"}</span>
                      </div>
                    </div>

                    {/* Right Column: Tax & Logistics */}
                    <div className="space-y-1.5 border-t md:border-t-0 md:border-l border-slate-300 md:pl-4 pt-2 md:pt-0">
                      <div className="flex">
                        <span className="w-36 font-semibold text-slate-600">Tax Identification (TIN):</span>
                        <span className="font-mono font-bold text-slate-900">{vendor.tinNumber || "Not Registered"}</span>
                      </div>

                      <div className="flex">
                        <span className="w-36 font-semibold text-slate-600">MoREV Clearance Status:</span>
                        <span
                          className={`font-semibold ${
                            taxStatus === "VALID"
                              ? "text-emerald-700"
                              : taxStatus === "EXPIRING_SOON"
                              ? "text-amber-700"
                              : "text-rose-700"
                          }`}
                        >
                          {taxStatus === "VALID"
                            ? `Valid (${daysRemaining} days remaining)`
                            : taxStatus === "EXPIRING_SOON"
                            ? `Expiring Soon (${daysRemaining} days)`
                            : "Expired / Missing"}
                        </span>
                      </div>

                      <div className="flex">
                        <span className="w-36 font-semibold text-slate-600">Tax Expiry Date:</span>
                        <span className="font-mono text-slate-800">
                          {vendor.taxClearanceExpiry
                            ? `${formatDeterministicDate(vendor.taxClearanceExpiry)} (${formatEthiopianDate(
                                vendor.taxClearanceExpiry
                              )})`
                            : "No Document on File"}
                        </span>
                      </div>

                      <div className="flex">
                        <span className="w-36 font-semibold text-slate-600">Corporate Email:</span>
                        <span className="font-mono text-slate-800">{vendor.email || "N/A"}</span>
                      </div>

                      <div className="flex">
                        <span className="w-36 font-semibold text-slate-600">Physical Depot / Office:</span>
                        <span className="text-slate-800">{vendor.address || "Addis Ababa, Ethiopia"}</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* SECTION B: 4-Dimensional Performance Scorecard */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between border-b border-black pb-1.5">
                    <h3 className="text-xs font-black uppercase tracking-wider text-slate-900 flex items-center gap-1.5">
                      <Award className="w-4 h-4 text-amber-600" />
                      Section B: 4-Dimensional Performance Scorecard &amp; Quality Audit Matrix (የክንውንና ጥራት ምዘና)
                    </h3>
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-slate-600 font-semibold">Composite Score:</span>
                      <span className="font-mono font-black text-sm text-amber-600 px-2 py-0.5 rounded bg-amber-50 border border-amber-300">
                        {ratingNum.toFixed(2)} / 5.00
                      </span>
                    </div>
                  </div>

                  {latestEval ? (
                    <div className="border border-slate-300 rounded-lg p-3 space-y-3 bg-white">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs border-b border-slate-200 pb-2">
                        <div>
                          <span className="font-semibold text-slate-600">Latest Review Period: </span>
                          <span className="font-bold text-slate-900">{latestEval.reviewPeriod}</span>
                          <span className="ml-2 text-slate-500">
                            (Conducted: {formatDeterministicDate(latestEval.createdAt)})
                          </span>
                        </div>
                        <div>
                          <span className="font-semibold text-slate-600">Evaluator / Authority: </span>
                          <span className="font-bold text-slate-900">{latestEval.evaluatorName}</span>
                        </div>
                        <div>
                          <span className="font-semibold text-slate-600">Audit Outcome: </span>
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase border ${
                              latestEval.status === "APPROVED"
                                ? "bg-emerald-100 text-emerald-800 border-emerald-300"
                                : latestEval.status === "CONDITIONAL"
                                ? "bg-amber-100 text-amber-800 border-amber-300"
                                : "bg-rose-100 text-rose-800 border-rose-300"
                            }`}
                          >
                            {latestEval.status}
                          </span>
                        </div>
                      </div>

                      {/* 4 Performance Dimension Progress Bars & Values */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                        {/* Dimension 1: Delivery */}
                        <div className="p-2.5 rounded-lg border border-slate-200 bg-slate-50/50">
                          <div className="flex justify-between items-center mb-1">
                            <span className="font-bold text-slate-800">
                              1. On-Time Delivery &amp; Logistics (Weight: 30%)
                            </span>
                            <span className="font-mono font-bold text-blue-900">
                              {latestEval.deliveryScore} / 5
                            </span>
                          </div>
                          <div className="w-full bg-slate-200 rounded-full h-2">
                            <div
                              className="bg-blue-600 h-2 rounded-full"
                              style={{ width: `${(latestEval.deliveryScore / 5) * 100}%` }}
                            />
                          </div>
                          <span className="text-[10px] text-slate-500 mt-1 block">
                            Adherence to PO delivery schedules &amp; site lead times
                          </span>
                        </div>

                        {/* Dimension 2: Quality */}
                        <div className="p-2.5 rounded-lg border border-slate-200 bg-slate-50/50">
                          <div className="flex justify-between items-center mb-1">
                            <span className="font-bold text-slate-800">
                              2. Technical Quality &amp; Compliance (Weight: 35%)
                            </span>
                            <span className="font-mono font-bold text-emerald-900">
                              {latestEval.qualityScore} / 5
                            </span>
                          </div>
                          <div className="w-full bg-slate-200 rounded-full h-2">
                            <div
                              className="bg-emerald-600 h-2 rounded-full"
                              style={{ width: `${(latestEval.qualityScore / 5) * 100}%` }}
                            />
                          </div>
                          <span className="text-[10px] text-slate-500 mt-1 block">
                            Mill certificates, ASTM / EBCS laboratory test pass rate
                          </span>
                        </div>

                        {/* Dimension 3: Pricing */}
                        <div className="p-2.5 rounded-lg border border-slate-200 bg-slate-50/50">
                          <div className="flex justify-between items-center mb-1">
                            <span className="font-bold text-slate-800">
                              3. Price Stability &amp; Competitiveness (Weight: 15%)
                            </span>
                            <span className="font-mono font-bold text-amber-900">
                              {latestEval.pricingScore} / 5
                            </span>
                          </div>
                          <div className="w-full bg-slate-200 rounded-full h-2">
                            <div
                              className="bg-amber-600 h-2 rounded-full"
                              style={{ width: `${(latestEval.pricingScore / 5) * 100}%` }}
                            />
                          </div>
                          <span className="text-[10px] text-slate-500 mt-1 block">
                            Competitive tender pricing &amp; payment term flexibility
                          </span>
                        </div>

                        {/* Dimension 4: Compliance */}
                        <div className="p-2.5 rounded-lg border border-slate-200 bg-slate-50/50">
                          <div className="flex justify-between items-center mb-1">
                            <span className="font-bold text-slate-800">
                              4. Statutory &amp; MoREV Tax Compliance (Weight: 20%)
                            </span>
                            <span className="font-mono font-bold text-purple-900">
                              {latestEval.complianceScore} / 5
                            </span>
                          </div>
                          <div className="w-full bg-slate-200 rounded-full h-2">
                            <div
                              className="bg-purple-600 h-2 rounded-full"
                              style={{ width: `${(latestEval.complianceScore / 5) * 100}%` }}
                            />
                          </div>
                          <span className="text-[10px] text-slate-500 mt-1 block">
                            Valid business license, TIN invoice legality &amp; tax clearance
                          </span>
                        </div>
                      </div>

                      {latestEval.findings && (
                        <div className="p-2.5 rounded-lg bg-blue-50/60 border border-blue-200 text-xs">
                          <span className="font-bold text-blue-900 block mb-0.5">
                            Audit Committee Findings &amp; Quality Engineer Remarks:
                          </span>
                          <p className="text-slate-800 italic">{latestEval.findings}</p>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="p-4 rounded-lg border border-dashed border-slate-300 text-xs text-center text-slate-500">
                      Standard initial onboarding rating ({ratingNum.toFixed(2)}/5.00). Formal structured quarterly audit pending.
                    </div>
                  )}
                </div>

                {/* SECTION C: Order Fulfillment & Historical Procurements */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between border-b border-black pb-1.5">
                    <h3 className="text-xs font-black uppercase tracking-wider text-slate-900 flex items-center gap-1.5">
                      <ShoppingCart className="w-4 h-4 text-indigo-700" />
                      Section C: Procure-to-Pay (P2P) Order History &amp; Commercial Spend (የትዕዛዞችና የክፍያ ታሪክ)
                    </h3>
                    <span className="text-xs font-semibold text-slate-700">
                      Recent Orders Issued: {vendor.purchaseOrders.length}
                    </span>
                  </div>

                  {vendor.purchaseOrders.length === 0 ? (
                    <div className="p-3 text-xs text-slate-500 text-center border border-dashed border-slate-300 rounded-lg">
                      No purchase orders recorded for this supplier yet.
                    </div>
                  ) : (
                    <table className="w-full text-left text-xs border border-black">
                      <thead>
                        <tr className="bg-slate-200 border-b border-black font-bold">
                          <th className="p-2 border-r border-black">PO Number</th>
                          <th className="p-2 border-r border-black">Order Date</th>
                          <th className="p-2 border-r border-black">Destination Project</th>
                          <th className="p-2 border-r border-black text-center">Status</th>
                          <th className="p-2 text-right">Order Value (ETB)</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-black/30">
                        {vendor.purchaseOrders.map((po) => (
                          <tr key={po.id} className="hover:bg-slate-50">
                            <td className="p-2 border-r border-black font-mono font-bold text-blue-900">
                              {po.poNumber}
                            </td>
                            <td className="p-2 border-r border-black font-mono">
                              {formatDeterministicDate(po.orderDate)}
                            </td>
                            <td className="p-2 border-r border-black">
                              {po.project?.name || "General Central Depot"}
                            </td>
                            <td className="p-2 border-r border-black text-center">
                              <span className="px-1.5 py-0.5 rounded text-[10px] font-bold uppercase bg-slate-100 border border-slate-300">
                                {po.status}
                              </span>
                            </td>
                            <td className="p-2 text-right font-mono font-bold">
                              {formatETB(Number(po.totalAmount || 0))}
                            </td>
                          </tr>
                        ))}
                        <tr className="bg-slate-100 border-t-2 border-black font-bold">
                          <td colSpan={4} className="p-2 text-right border-r border-black">
                            Subtotal Sample Spend Value:
                          </td>
                          <td className="p-2 text-right font-mono font-black text-slate-900">
                            {formatETB(totalPoSpend)}
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  )}
                </div>

                {/* SECTION D: 4-Tier ISO Sign-Off Matrix */}
                <div className="space-y-3 pt-2">
                  <div className="border-b border-black pb-1">
                    <h3 className="text-xs font-black uppercase tracking-wider text-slate-900 flex items-center gap-1.5">
                      <FileCheck className="w-4 h-4 text-emerald-700" />
                      Section D: Evaluation Sign-Off &amp; Corporate Accreditation Matrix (የአጽዳቂዎች ማረጋገጫ ፊርማ)
                    </h3>
                  </div>

                  <div className="border border-black grid grid-cols-1 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-black text-[11px]">
                    {/* Tier 1 */}
                    <div className="p-3 space-y-5 bg-white">
                      <div>
                        <span className="text-[10px] text-slate-500 font-bold uppercase block">1. Evaluated By:</span>
                        <div className="font-bold text-slate-900 mt-1">Purchasing &amp; Sourcing Officer</div>
                        <div className="text-[10px] text-slate-600">ያዘጋጀው / መርማሪ</div>
                      </div>
                      <div className="space-y-1">
                        <div className="border-b border-dotted border-black h-6"></div>
                        <div className="flex justify-between text-[10px] text-slate-500">
                          <span>Signature: __________</span>
                          <span>Date: ___/___/20__</span>
                        </div>
                      </div>
                    </div>

                    {/* Tier 2 */}
                    <div className="p-3 space-y-5 bg-white">
                      <div>
                        <span className="text-[10px] text-slate-500 font-bold uppercase block">2. Quality Verified:</span>
                        <div className="font-bold text-slate-900 mt-1">Quality Control &amp; Materials Eng.</div>
                        <div className="text-[10px] text-slate-600">የቴክኒክና ጥራት መሐንዲስ</div>
                      </div>
                      <div className="space-y-1">
                        <div className="border-b border-dotted border-black h-6"></div>
                        <div className="flex justify-between text-[10px] text-slate-500">
                          <span>Signature: __________</span>
                          <span>Date: ___/___/20__</span>
                        </div>
                      </div>
                    </div>

                    {/* Tier 3 */}
                    <div className="p-3 space-y-5 bg-white">
                      <div>
                        <span className="text-[10px] text-slate-500 font-bold uppercase block">3. Statutory Audit:</span>
                        <div className="font-bold text-slate-900 mt-1">Finance &amp; Tax Compliance Manager</div>
                        <div className="text-[10px] text-slate-600">የግብርና ህጋዊነት ተቆጣጣሪ</div>
                      </div>
                      <div className="space-y-1">
                        <div className="border-b border-dotted border-black h-6"></div>
                        <div className="flex justify-between text-[10px] text-slate-500">
                          <span>Signature: __________</span>
                          <span>Date: ___/___/20__</span>
                        </div>
                      </div>
                    </div>

                    {/* Tier 4 */}
                    <div className="p-3 space-y-5 bg-white">
                      <div>
                        <span className="text-[10px] text-slate-500 font-bold uppercase block">4. Final Approval:</span>
                        <div className="font-bold text-slate-900 mt-1">Procurement Director / GM</div>
                        <div className="text-[10px] text-slate-600">ያፀደቀው / ዋና ዳይሬክተር</div>
                      </div>
                      <div className="space-y-1">
                        <div className="border-b border-dotted border-black h-6"></div>
                        <div className="flex justify-between text-[10px] text-slate-500">
                          <span>Signature: __________</span>
                          <span>Date: ___/___/20__</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* ISO Footer & Document Control */}
                <div className="pt-4 border-t-2 border-black flex flex-col sm:flex-row justify-between items-center text-[10px] text-slate-600 gap-2 print:text-black">
                  <div className="flex items-center gap-2">
                    <CompanyLogo size={24} className="inline-block" />
                    <span className="font-bold text-black">Powered by AGA ERP • Specialized Construction ERP</span>
                    <span>• Quality Management System (QMS)</span>
                  </div>
                  <div className="text-right">
                    <span>
                      Form Ref: OF/AGA/PRC/004 • ISO 9001:2015 Clause 8.4 • PPPA Directive No. 433/2021
                    </span>
                    <div className="text-[9px] text-slate-500">
                      Distribution: Original: Procurement Records | Copy 1: QMS | Copy 2: Internal Audit | Copy 3: Finance
                    </div>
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

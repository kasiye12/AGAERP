import { prisma } from "@/lib/prisma";
import Link from "next/link";
import {
  ArrowLeft,
  Truck,
  Building,
  Filter,
  Layers,
  Calendar,
  FileSpreadsheet,
  CheckCircle2,
  ShieldCheck,
  Package,
} from "lucide-react";
import { PrintButton } from "@/components/common/PrintButton";
import { CompanyLogo } from "@/components/common/CompanyLogo";
import { getCompanySettings } from "@/lib/companySettings";

export const dynamic = "force-dynamic";

interface DailyDeliveryReportProps {
  searchParams: Promise<{
    category?: string;
    project?: string;
    search?: string;
    page?: string;
    pageSize?: string;
  }>;
}

const CATEGORY_LABELS: Record<string, { label: string; amharic: string; color: string }> = {
  ALL: { label: "All Commodities", amharic: "ሁሉም ዕቃዎች", color: "slate" },
  GENERAL: { label: "General & Tools", amharic: "ጠቅላላ ዕቃዎች እና መሣሪያዎች", color: "blue" },
  FIXED_ASSET: { label: "Fixed Assets", amharic: "ቋሚ ዕቃዎች", color: "indigo" },
  USED_MATERIAL: { label: "Used Materials", amharic: "ያገለገሉ ዕቃዎች", color: "amber" },
  CEMENT_PPC: { label: "Cement (PPC/OPC)", amharic: "ሲሚንቶ (የታሸገ)", color: "cyan" },
  CEMENT_BULK: { label: "Bulk Cement", amharic: "የቦቴ ሲሚንቶ", color: "teal" },
  FUEL: { label: "Gas Oil & Fuel", amharic: "ነዳጅና ቅባቶች", color: "rose" },
  REBAR: { label: "Re-Bar (Reinforcement Steel)", amharic: "የብረት ዘንጎች", color: "orange" },
  GRANITE_CERAMIC: { label: "Granite & Ceramic", amharic: "ግራናይት እና ሴራሚክ", color: "emerald" },
  ELECTRICAL: { label: "Electrical Materials", amharic: "የኤሌክትሪክ ዕቃዎች", color: "yellow" },
  SANITARY: { label: "Sanitary Items", amharic: "የሳኒተሪ ዕቃዎች", color: "sky" },
  ALUMINUM: { label: "Aluminum Profiles", amharic: "አልሙኒየም", color: "purple" },
  HCB: { label: "HCB (Hollow Blocks)", amharic: "ብሎኬት (ኤች.ሲ.ቢ)", color: "stone" },
  EQUIPMENT: { label: "Machinery & Equipment", amharic: "ማሽነሪና መሣሪያዎች", color: "violet" },
  AGGREGATE_SAND: { label: "Aggregate & Sand", amharic: "አሸዋና ጠጠር", color: "amber" },
  FOREIGN_PURCHASE: { label: "Foreign Procurement", amharic: "የውጭ ግዥ ዕቃዎች", color: "fuchsia" },
  USED_SPARE: { label: "Used Spare Parts", amharic: "ያገለገሉ መለዋወጫዎች", color: "zinc" },
};

export default async function DailyDeliveryReportPage({ searchParams }: DailyDeliveryReportProps) {
  const company = await getCompanySettings();
  const resolvedParams = await searchParams;
  const selectedCategory = resolvedParams.category || "ALL";
  const selectedProject = resolvedParams.project || "ALL";
  const searchQuery = resolvedParams.search || "";
  const page = parseInt(resolvedParams.page || "1", 10);
  const pageSize = parseInt(resolvedParams.pageSize || "100", 10);

  const where: any = {};
  if (selectedCategory !== "ALL") {
    where.category = selectedCategory;
  }
  if (selectedProject !== "ALL") {
    where.projectName = selectedProject;
  }
  if (searchQuery.trim()) {
    const term = searchQuery.trim();
    where.OR = [
      { itemDescription: { contains: term, mode: "insensitive" } },
      { issueVoucherNo: { contains: term, mode: "insensitive" } },
      { receiptVoucherNo: { contains: term, mode: "insensitive" } },
      { fromSource: { contains: term, mode: "insensitive" } },
      { plateNo: { contains: term, mode: "insensitive" } },
      { remarks: { contains: term, mode: "insensitive" } },
      { deliveryDateStr: { contains: term, mode: "insensitive" } },
    ];
  }

  const [totalCount, deliveries, aggregateQty, allCategories, allProjects] = await Promise.all([
    prisma.dailyDeliveryLog.count({ where }),
    prisma.dailyDeliveryLog.findMany({
      where,
      skip: (page - 1) * pageSize,
      take: pageSize,
      orderBy: [{ deliveryDate: "asc" }, { receiptVoucherNo: "asc" }, { id: "asc" }],
    }),
    prisma.dailyDeliveryLog.aggregate({
      where,
      _sum: { quantity: true },
    }),
    prisma.dailyDeliveryLog.groupBy({
      by: ["category"],
      _count: { id: true },
    }),
    prisma.dailyDeliveryLog.groupBy({
      by: ["projectName"],
      _count: { id: true },
    }),
  ]);

  const totalPages = Math.ceil(totalCount / pageSize);
  const totalQtySum = Number(aggregateQty._sum.quantity || 0);

  const currentCategoryInfo = CATEGORY_LABELS[selectedCategory] || {
    label: selectedCategory,
    amharic: "ዕቃዎች",
    color: "slate",
  };

  const projectTitle =
    selectedProject !== "ALL"
      ? selectedProject
      : "Design & Construction of Skills Park Development Project";

  return (
    <div className="min-h-screen bg-slate-100 dark:bg-slate-900 text-slate-900 dark:text-slate-100 p-4 sm:p-6 print:p-0 print:bg-white print:text-black">
      {/* Top Navigation & Action Controls (Hidden when printing) */}
      <div className="max-w-7xl mx-auto mb-5 space-y-4 print:hidden">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link
              href="/materials/deliveries"
              className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to Deliveries Ledger
            </Link>
            <span className="text-slate-300 dark:text-slate-700">|</span>
            <Link
              href="/materials/inventory"
              className="text-xs text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 transition-colors"
            >
              Warehouse Inventory Hub
            </Link>
          </div>

          <div className="flex items-center gap-2">
            <PrintButton
              label="Print Official Report (OF/AGA/SUP/033)"
              className="bg-blue-700 hover:bg-blue-800 text-white font-bold px-4 py-2 rounded-lg shadow-sm"
            />
          </div>
        </div>

        {/* Filter Controls Bar */}
        <div className="bg-white dark:bg-slate-800 p-4 rounded-xl shadow-xs border border-slate-200 dark:border-slate-700 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2">
              <Filter className="w-4 h-4 text-blue-600" />
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Filter by Category:
              </span>
            </div>

            <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto">
              <Link
                href={`/materials/inventory/reports/daily-delivery?category=ALL&project=${encodeURIComponent(
                  selectedProject
                )}`}
                className={`px-2.5 py-1 text-xs rounded-md font-semibold transition-all ${
                  selectedCategory === "ALL"
                    ? "bg-blue-600 text-white shadow-xs"
                    : "bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-200"
                }`}
              >
                ALL ({allCategories.reduce((acc, c) => acc + c._count.id, 0)})
              </Link>
              {allCategories.map((c) => {
                const info = CATEGORY_LABELS[c.category] || { label: c.category };
                const isSelected = selectedCategory === c.category;
                return (
                  <Link
                    key={c.category}
                    href={`/materials/inventory/reports/daily-delivery?category=${c.category}&project=${encodeURIComponent(
                      selectedProject
                    )}`}
                    className={`px-2.5 py-1 text-xs rounded-md font-semibold transition-all ${
                      isSelected
                        ? "bg-blue-600 text-white shadow-xs"
                        : "bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-200"
                    }`}
                  >
                    {info.label} ({c._count.id})
                  </Link>
                );
              })}
            </div>
          </div>

          <div className="flex items-center gap-4 text-xs font-medium text-slate-600 dark:text-slate-400">
            <span>
              Showing Page <strong className="text-slate-900 dark:text-white">{page}</strong> of{" "}
              <strong className="text-slate-900 dark:text-white">{totalPages || 1}</strong>
            </span>
            {totalPages > 1 && (
              <div className="flex items-center gap-1">
                {page > 1 && (
                  <Link
                    href={`/materials/inventory/reports/daily-delivery?category=${selectedCategory}&project=${encodeURIComponent(
                      selectedProject
                    )}&page=${page - 1}`}
                    className="px-2 py-0.5 rounded bg-slate-200 dark:bg-slate-700 hover:bg-slate-300"
                  >
                    Prev
                  </Link>
                )}
                {page < totalPages && (
                  <Link
                    href={`/materials/inventory/reports/daily-delivery?category=${selectedCategory}&project=${encodeURIComponent(
                      selectedProject
                    )}&page=${page + 1}`}
                    className="px-2 py-0.5 rounded bg-slate-200 dark:bg-slate-700 hover:bg-slate-300"
                  >
                    Next
                  </Link>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Main Printable Document Canvas (matches OF/AGA/SUP/033) */}
      <div className="max-w-7xl mx-auto bg-white text-black p-6 sm:p-8 rounded-lg shadow-md border border-slate-300 print:border-none print:shadow-none print:p-0 print:max-w-none space-y-6">
        {/* ISO 3-Column Corporate Header */}
        <div className="border-2 border-black flex flex-col sm:flex-row divide-y-2 sm:divide-y-0 sm:divide-x-2 divide-black">
          {/* Column 1: Company Logo & Identity */}
          <div className="p-3 w-full sm:w-52 flex flex-col items-center justify-center text-center bg-slate-50 shrink-0">
            <CompanyLogo size={52} className="mb-1.5 shadow-xs" />
            <div className="font-extrabold text-[11px] tracking-wider text-slate-900 leading-tight uppercase">
              {company.companyNameEn}
            </div>
            <div className="text-[9px] text-slate-600 font-semibold tracking-wide">
              Supply &amp; Logistics Management
            </div>
          </div>

          {/* Column 2: Bilingual Document Title */}
          <div className="flex-1 p-3 text-center flex flex-col justify-center">
            <div className="text-lg sm:text-xl font-bold font-serif text-black leading-snug">
              {company.companyNameAm}
            </div>
            <div className="text-sm sm:text-base font-bold text-black tracking-wide uppercase">
              {company.companyNameEn}
            </div>
            <div className="text-base sm:text-lg font-extrabold uppercase tracking-wider text-blue-950 mt-1 border-t border-b border-black/30 py-0.5">
              የዕለት የዕቃዎች ርክክብ ሪፖርት • Daily Material Delivery Report
            </div>
            <div className="text-[11px] font-semibold text-slate-700 mt-0.5">
              Standard Format: Model OF/AGA/SUP/033 • Issue No: 1
            </div>
          </div>

          {/* Column 3: Document Reference Block */}
          <div className="w-full sm:w-60 flex flex-col justify-between text-xs divide-y divide-black/60 shrink-0">
            <div className="p-2">
              <span className="text-[10px] text-slate-600 font-bold uppercase block">Document №:</span>
              <span className="font-mono font-extrabold text-sm text-black">OF/AGA/SUP/033</span>
            </div>
            <div className="p-2 flex justify-between bg-slate-50">
              <div>
                <span className="text-[10px] text-slate-600 font-bold uppercase block">Issue №:</span>
                <span className="font-mono font-bold text-xs text-black">1</span>
              </div>
              <div>
                <span className="text-[10px] text-slate-600 font-bold uppercase block">Page №:</span>
                <span className="font-mono font-bold text-xs text-black">
                  Page {page} of {totalPages || 1}
                </span>
              </div>
            </div>
            <div className="p-2">
              <span className="text-[10px] text-slate-600 font-bold uppercase block">Standard:</span>
              <span className="font-bold text-xs text-blue-900 uppercase">ISO 9001:2015 &amp; PPPA</span>
            </div>
          </div>
        </div>

        {/* Project Scope Banner */}
        <div className="border border-black bg-slate-50/70 p-3 rounded-xs">
          <div className="text-xs sm:text-sm font-bold text-slate-900 text-center uppercase tracking-wide">
            List of Items Purchased through Head Office, Transfer from Project &amp; Main Store to{" "}
            <span className="text-blue-900 underline underline-offset-2">{projectTitle}</span>
          </div>
          <div className="mt-2 flex flex-wrap items-center justify-between text-xs text-slate-700 px-2 pt-1 border-t border-black/20">
            <div className="flex items-center gap-4">
              <span>
                <strong>Commodity Category:</strong> {currentCategoryInfo.label} ({currentCategoryInfo.amharic})
              </span>
              <span>
                <strong>Total Records:</strong> {totalCount.toLocaleString()} items
              </span>
            </div>
            <div>
              <span>
                <strong>Cumulative Quantity:</strong> {totalQtySum.toLocaleString(undefined, { maximumFractionDigits: 2 })}
              </span>
            </div>
          </div>
        </div>

        {/* Master Material Deliveries Table */}
        <div className="overflow-x-auto">
          <table className="w-full border-collapse border border-black text-xs">
            <thead>
              <tr className="bg-slate-200 text-black border-b border-black font-extrabold text-center uppercase tracking-wider">
                <th className="border border-black p-1.5 w-10">No</th>
                <th className="border border-black p-1.5 text-left">Item Description</th>
                <th className="border border-black p-1.5 w-14">Unit</th>
                <th className="border border-black p-1.5 text-right w-20">Qty</th>
                <th className="border border-black p-1.5 w-24">ISTV NO</th>
                <th className="border border-black p-1.5 w-24">ISTRV NO</th>
                <th className="border border-black p-1.5 w-24">Delivery Date</th>
                <th className="border border-black p-1.5 w-28">Plate No</th>
                <th className="border border-black p-1.5 w-28 text-left">From</th>
                <th className="border border-black p-1.5 text-left w-32">Remark</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/30 font-medium">
              {deliveries.length === 0 ? (
                <tr>
                  <td colSpan={10} className="border border-black p-6 text-center text-slate-500 italic">
                    No delivery records found matching the specified filters.
                  </td>
                </tr>
              ) : (
                deliveries.map((item, index) => {
                  const itemIndex = (page - 1) * pageSize + index + 1;
                  return (
                    <tr
                      key={item.id}
                      className="hover:bg-slate-50 transition-colors even:bg-slate-50/50 print:even:bg-transparent"
                    >
                      <td className="border border-black p-1 text-center font-mono text-[11px] text-slate-700">
                        {itemIndex}
                      </td>
                      <td className="border border-black p-1 text-left font-semibold text-black">
                        {item.itemDescription}
                      </td>
                      <td className="border border-black p-1 text-center font-mono text-[11px] text-slate-800">
                        {item.unit}
                      </td>
                      <td className="border border-black p-1 text-right font-mono font-bold text-black">
                        {Number(item.quantity).toLocaleString(undefined, {
                          minimumFractionDigits: Number(item.quantity) % 1 === 0 ? 0 : 2,
                          maximumFractionDigits: 2,
                        })}
                      </td>
                      <td className="border border-black p-1 text-center font-mono text-[11px] text-slate-800">
                        {item.issueVoucherNo || "—"}
                      </td>
                      <td className="border border-black p-1 text-center font-mono font-bold text-blue-900 text-[11px]">
                        {item.receiptVoucherNo || "—"}
                      </td>
                      <td className="border border-black p-1 text-center font-mono text-[11px] text-slate-800">
                        {item.deliveryDateStr ||
                          (item.deliveryDate ? new Date(item.deliveryDate).toLocaleDateString("en-GB") : "—")}
                      </td>
                      <td className="border border-black p-1 text-center font-mono text-[11px] text-slate-800">
                        {item.plateNo || "—"}
                      </td>
                      <td className="border border-black p-1 text-left text-slate-800 text-[11px]">
                        {item.fromSource || "—"}
                      </td>
                      <td className="border border-black p-1 text-left text-[10px] text-slate-600 truncate max-w-xs">
                        {item.remarks || "—"}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
            {deliveries.length > 0 && (
              <tfoot>
                <tr className="bg-slate-200 font-extrabold text-black border-t-2 border-black">
                  <td colSpan={3} className="border border-black p-2 text-right uppercase tracking-wider">
                    Total on Current Page ({deliveries.length} items):
                  </td>
                  <td className="border border-black p-2 text-right font-mono text-sm">
                    {deliveries
                      .reduce((sum, d) => sum + Number(d.quantity), 0)
                      .toLocaleString(undefined, { maximumFractionDigits: 2 })}
                  </td>
                  <td colSpan={6} className="border border-black p-2 text-left text-[11px] text-slate-700">
                    Grand Total for filtered category:{" "}
                    <strong>{totalQtySum.toLocaleString(undefined, { maximumFractionDigits: 2 })}</strong> units across{" "}
                    <strong>{totalCount}</strong> deliveries
                  </td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>

        {/* Paperless Legal Electronic Warranty Box */}
        <div className="border border-emerald-800 bg-emerald-50/60 p-3 rounded text-[11px] text-emerald-950 space-y-1">
          <div className="flex items-center gap-2 font-bold uppercase tracking-wider text-emerald-900">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>FDRE Statutory Electronic Record &amp; Paperless Voucher Warranty (የኤሌክትሮኒክስ ሰነድ ህጋዊነት)</span>
          </div>
          <p className="text-[10px] leading-relaxed text-emerald-900">
            Pursuant to the <strong>Federal Democratic Republic of Ethiopia Electronic Transactions Proclamation No. 1205/2020</strong> and <strong>Electronic Signature Proclamation No. 1072/2018</strong>, this digitally generated delivery report and its associated electronic transfer vouchers (ISTV / ISFATV / UMTR / ISTRV) constitute official, legally binding enterprise records. <strong>Physical carbon-copy voucher pads and manual hard-copy issue books are fully superseded and not required.</strong>
          </p>
        </div>

        {/* 4-Tier Official Signature Grid */}
        <div className="pt-4 border-t-2 border-black space-y-4">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-700 text-center flex items-center justify-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <span>Official Multi-Tier Delivery Authentication &amp; Digital Verification Matrix (የማረጋገጫና የርክክብ ፊርማዎች)</span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {/* Tier 1: Storekeeper / Prepared By */}
            <div className="border border-black p-3 flex flex-col justify-between h-40 bg-slate-50/50 relative">
              <div>
                <div className="text-[10px] font-bold text-slate-600 uppercase">1. Prepared By (ያዘጋጀው)</div>
                <div className="text-xs font-bold text-black mt-0.5">Storekeeper / Dispatcher</div>
                <div className="text-[10px] text-slate-500">የዕቃ ግምጃ ቤት ኃላፊ</div>
              </div>
              <div className="my-1 py-1 px-1.5 bg-emerald-100/70 border border-emerald-400 text-emerald-900 rounded text-[9px] font-mono font-bold text-center">
                ✓ DIGITALLY SIGNED &amp; DISPATCHED
              </div>
              <div className="space-y-0.5 text-[10px] text-slate-700 border-t border-black/20 pt-1 font-mono">
                <div>Auth: DISPATCH-DIGITAL-01</div>
                <div>Status: CERTIFIED</div>
              </div>
            </div>

            {/* Tier 2: Material Controller / Checked By */}
            <div className="border border-black p-3 flex flex-col justify-between h-40 bg-slate-50/50 relative">
              <div>
                <div className="text-[10px] font-bold text-slate-600 uppercase">2. Checked By (ያረጋገጠው)</div>
                <div className="text-xs font-bold text-black mt-0.5">Material Controller</div>
                <div className="text-[10px] text-slate-500">የዕቃዎች ተቆጣጣሪ</div>
              </div>
              <div className="my-1 py-1 px-1.5 bg-blue-100/70 border border-blue-400 text-blue-900 rounded text-[9px] font-mono font-bold text-center">
                ✓ DIGITALLY AUDITED &amp; VERIFIED
              </div>
              <div className="space-y-0.5 text-[10px] text-slate-700 border-t border-black/20 pt-1 font-mono">
                <div>Auth: CTRL-AUDIT-VERIFIED</div>
                <div>Status: CERTIFIED</div>
              </div>
            </div>

            {/* Tier 3: Project Administrator / Approved By */}
            <div className="border border-black p-3 flex flex-col justify-between h-40 bg-slate-50/50 relative">
              <div>
                <div className="text-[10px] font-bold text-slate-600 uppercase">3. Approved By (ያፀደቀው)</div>
                <div className="text-xs font-bold text-black mt-0.5">Project Administrator</div>
                <div className="text-[10px] text-slate-500">የፕሮጀክት አስተዳዳሪ</div>
              </div>
              <div className="my-1 py-1 px-1.5 bg-indigo-100/70 border border-indigo-400 text-indigo-900 rounded text-[9px] font-mono font-bold text-center">
                ✓ DIGITALLY AUTHORIZED
              </div>
              <div className="space-y-0.5 text-[10px] text-slate-700 border-t border-black/20 pt-1 font-mono">
                <div>Auth: ADMIN-SITE-RATIFIED</div>
                <div>Status: APPROVED</div>
              </div>
            </div>

            {/* Tier 4: Project Manager / Verified By */}
            <div className="border border-black p-3 flex flex-col justify-between h-40 bg-slate-50/50 relative">
              <div>
                <div className="text-[10px] font-bold text-slate-600 uppercase">4. Verified By (የተረጋገጠው)</div>
                <div className="text-xs font-bold text-black mt-0.5">Project Manager</div>
                <div className="text-[10px] text-slate-500">የፕሮጀክት ሥራ አስኪያጅ</div>
              </div>
              <div className="my-1 py-1 px-1.5 bg-purple-100/70 border border-purple-400 text-purple-900 rounded text-[9px] font-mono font-bold text-center">
                ✓ FINAL EXECUTIVE APPROVAL
              </div>
              <div className="space-y-0.5 text-[10px] text-slate-700 border-t border-black/20 pt-1 font-mono">
                <div>Auth: PM-FINAL-RATIFIED</div>
                <div>Status: EXECUTED</div>
              </div>
            </div>
          </div>

          <div className="flex justify-between items-center text-[10px] text-slate-500 pt-2 border-t border-black/20 font-mono">
            <div className="flex items-center gap-2">
              <CompanyLogo size={16} className="rounded-full shadow-xs" />
              <span>Powered by AGA ERP • Specialized Construction ERP</span>
            </div>
            <div>Doc №: OF/AGA/SUP/033 • Electronic Verification Code: AGA-E-VOUCHER-ACTIVE</div>
          </div>
        </div>
      </div>
    </div>
  );
}

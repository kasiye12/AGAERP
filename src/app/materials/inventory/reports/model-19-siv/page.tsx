import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getUserAccessibleProjectIds } from "@/lib/projectAccess";
import { ArrowLeft, Package, Download, Building, MapPin, CheckCircle2, ShieldCheck, Layers } from "lucide-react";
import { PrintButton } from "@/components/common/PrintButton";
import { formatDeterministicDate } from "@/lib/dateUtils";
import { formatETB } from "@/lib/statutoryTaxes";
import { CompanyLogo } from "@/components/common/CompanyLogo";
import { getCompanySettings } from "@/lib/companySettings";

export const dynamic = "force-dynamic";

export default async function Model19SIVReportPage() {
  const company = await getCompanySettings();
  const session = await getServerSession(authOptions);
  const userId = (session?.user as any)?.id;
  const accessibleProjectIds = userId
    ? await getUserAccessibleProjectIds(userId, "MATERIAL_REQUESTS")
    : null;

  const transactions = await prisma.inventoryTransaction.findMany({
    where: {
      voucherType: "SIV",
      ...(accessibleProjectIds !== null ? { projectId: { in: accessibleProjectIds } } : {}),
    },
    orderBy: { date: "desc" },
    include: {
      material: true,
      store: true,
      project: true,
      issuedBy: true,
    },
    take: 100,
  });

  const totalCount = transactions.length;
  const totalQuantity = transactions.reduce((sum, tx) => sum + Number(tx.quantity || 0), 0);
  const totalValue = transactions.reduce(
    (sum, tx) => sum + Number(tx.quantity || 0) * (Number(tx.unitPrice || tx.material.unitCost) || 0),
    0
  );
  const distinctProjects = new Set(transactions.map((tx) => tx.project?.code).filter(Boolean)).size;

  return (
    <div className="min-h-screen bg-slate-100 dark:bg-slate-900 text-slate-900 dark:text-slate-100 p-4 sm:p-6 print:p-0 print:bg-white print:text-black">
      {/* Top Navigation / Actions */}
      <div className="max-w-6xl mx-auto mb-4 flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link
          href="/materials/inventory"
          className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 dark:text-slate-300 hover:text-blue-600 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Warehouse Inventory Control
        </Link>
        <div className="flex items-center gap-2">
          <PrintButton label="Print Model 19 (SIV) Vouchers" className="bg-rose-600 hover:bg-rose-700" />
        </div>
      </div>

      {/* Main Printable Document Canvas */}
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
              Materials &amp; Store Admin
            </div>
          </div>

          {/* Bilingual Corporate Header */}
          <div className="flex-1 p-3 text-center flex flex-col justify-center">
            <div className="text-lg sm:text-xl font-bold font-serif text-black leading-snug">
              {company.companyNameAm}
            </div>
            <div className="text-sm sm:text-base font-bold text-black tracking-wide uppercase">
              {company.companyNameEn}
            </div>
            <div className="text-base sm:text-lg font-extrabold uppercase tracking-wider text-rose-950 mt-1 border-t border-b border-black/30 py-0.5">
              የዕቃ ወጪ ሰነድ (ሞዴል 19) • Store Issue Voucher (Model 19 - SIV)
            </div>
            <div className="text-[11px] font-semibold text-slate-700 mt-0.5">
              Public Procurement &amp; Property Administration (PPPA) Standard Store Voucher Series
            </div>
          </div>

          {/* Document Reference Block */}
          <div className="w-full sm:w-56 flex flex-col justify-between text-xs divide-y divide-black/60 shrink-0">
            <div className="p-2">
              <span className="text-[10px] text-slate-600 font-bold uppercase block">Document №:</span>
              <span className="font-mono font-extrabold text-sm text-black">OF/AGA/MAT/019</span>
            </div>
            <div className="p-2 flex justify-between bg-slate-50">
              <div>
                <span className="text-[10px] text-slate-600 font-bold uppercase block">Issue №:</span>
                <span className="font-mono font-bold text-xs text-black">1</span>
              </div>
              <div>
                <span className="text-[10px] text-slate-600 font-bold uppercase block">Page №:</span>
                <span className="font-mono font-bold text-xs text-black">Page 1 of {transactions.length || 1}</span>
              </div>
            </div>
            <div className="p-2">
              <span className="text-[10px] text-slate-600 font-bold uppercase block">Standard:</span>
              <span className="font-bold text-xs text-rose-900 uppercase">PPPA &amp; ISO 9001:2015</span>
            </div>
          </div>
        </div>

        {/* Telemetry KPI Badges */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
          <div className="border border-black p-2 bg-slate-50">
            <span className="text-[10px] text-slate-600 font-bold block uppercase">Total Vouchers Issued</span>
            <span className="text-lg font-black text-black">{totalCount} Vouchers</span>
          </div>
          <div className="border border-black p-2 bg-rose-50/50">
            <span className="text-[10px] text-rose-800 font-bold block uppercase">Disbursed Quantity</span>
            <span className="text-lg font-black text-rose-900">{totalQuantity.toLocaleString()} Units</span>
          </div>
          <div className="border border-black p-2 bg-emerald-50/50">
            <span className="text-[10px] text-emerald-800 font-bold block uppercase">Total Valuation Issued</span>
            <span className="text-lg font-black text-emerald-900">{formatETB(totalValue)}</span>
          </div>
          <div className="border border-black p-2 bg-purple-50/50">
            <span className="text-[10px] text-purple-800 font-bold block uppercase">Beneficiary Projects</span>
            <span className="text-lg font-black text-purple-900">{distinctProjects} Construction Sites</span>
          </div>
        </div>

        {/* Vouchers Stream */}
        <div className="space-y-6">
          {transactions.length === 0 ? (
            <div className="p-8 text-center text-slate-500 border border-dashed border-slate-300 rounded">
              No Model 19 Store Issue Vouchers (SIV) recorded yet.
            </div>
          ) : (
            transactions.map((tx, idx) => {
              const dateStr = formatDeterministicDate(tx.date);
              const unitCost = Number(tx.unitPrice || tx.material.unitCost || 0);
              const lineTotal = Number(tx.quantity || 0) * unitCost;

              return (
                <div
                  key={tx.id}
                  className="border-2 border-black p-4 space-y-4 break-inside-avoid page-break-inside-avoid print:page-break-after-always"
                >
                  {/* Voucher Header Banner */}
                  <div className="flex flex-wrap items-center justify-between border-b border-black pb-2 gap-2 text-xs">
                    <div className="flex items-center gap-2">
                      <span className="bg-rose-900 text-white font-mono font-bold px-2 py-0.5 text-xs">
                        ENTRY #{idx + 1}
                      </span>
                      <span className="font-bold text-sm text-black">
                        Voucher №: <span className="font-mono text-rose-900">{tx.voucherNo}</span>
                      </span>
                      <span className="text-[11px] text-slate-600 font-medium">
                        (የዕቃ ወጪ ሰነድ ቁጥር)
                      </span>
                    </div>
                    <div className="flex items-center gap-4 text-xs font-semibold">
                      <span>Date: <span className="font-mono">{dateStr}</span></span>
                      <span className="border border-black px-2 py-0.5 uppercase text-[10px] font-bold bg-slate-50">
                        Status: {tx.status}
                      </span>
                    </div>
                  </div>

                  {/* Metadata Grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs bg-slate-50 border border-black/40 p-3">
                    <div>
                      <span className="text-[10px] text-slate-600 font-bold uppercase block">
                        Issuing Warehouse Store (የወጣበት ግምጃ ቤት):
                      </span>
                      <span className="font-bold text-black text-sm">
                        {tx.store?.name || "Central Store Depot"}
                      </span>
                      {tx.store?.location && (
                        <span className="text-[11px] text-slate-600 block">
                          Location: {tx.store.location}
                        </span>
                      )}
                    </div>

                    <div>
                      <span className="text-[10px] text-slate-600 font-bold uppercase block">
                        Destination Project Site (የወጣለት ፕሮጀክት):
                      </span>
                      <span className="font-bold text-black text-sm">
                        {tx.project ? `[${tx.project.code}] ${tx.project.name}` : "General Operations / Yard Maintenance"}
                      </span>
                    </div>

                    <div>
                      <span className="text-[10px] text-slate-600 font-bold uppercase block">
                        Work Order Purpose / Narration (የወጣበት ምክንያት):
                      </span>
                      <span className="italic text-slate-800 text-[11px]">
                        {tx.remarks || "Site construction requisition fulfilled as per project engineer specification."}
                      </span>
                    </div>
                  </div>

                  {/* Itemized Table */}
                  <div className="overflow-x-auto border border-black">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="bg-slate-200 border-b border-black font-bold uppercase text-[10px]">
                          <th className="p-2 border-r border-black w-10 text-center">№</th>
                          <th className="p-2 border-r border-black w-28">Item Code</th>
                          <th className="p-2 border-r border-black">Material Description &amp; Specification</th>
                          <th className="p-2 border-r border-black w-24">Category</th>
                          <th className="p-2 border-r border-black w-16 text-center">UOM</th>
                          <th className="p-2 border-r border-black w-24 text-right">Issued Qty</th>
                          <th className="p-2 border-r border-black w-28 text-right">Unit Price (ETB)</th>
                          <th className="p-2 text-right w-32">Total Value (ETB)</th>
                        </tr>
                      </thead>
                      <tbody>
                        <tr className="border-b border-black/40">
                          <td className="p-2 border-r border-black text-center font-mono font-bold">1</td>
                          <td className="p-2 border-r border-black font-mono font-bold text-rose-950">
                            {tx.material.code}
                          </td>
                          <td className="p-2 border-r border-black font-semibold">
                            {tx.material.name}
                          </td>
                          <td className="p-2 border-r border-black text-[11px] text-slate-700">
                            {tx.material.category}
                          </td>
                          <td className="p-2 border-r border-black text-center font-mono">
                            {tx.material.uom}
                          </td>
                          <td className="p-2 border-r border-black text-right font-mono font-bold text-sm">
                            {Number(tx.quantity).toLocaleString()}
                          </td>
                          <td className="p-2 border-r border-black text-right font-mono">
                            {unitCost > 0 ? unitCost.toFixed(2) : "—"}
                          </td>
                          <td className="p-2 text-right font-mono font-bold">
                            {lineTotal > 0 ? lineTotal.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : "—"}
                          </td>
                        </tr>
                      </tbody>
                      <tfoot>
                        <tr className="bg-slate-100 font-bold border-t border-black text-xs">
                          <td colSpan={5} className="p-2 text-right uppercase border-r border-black">
                            Total Valuation / ጠቅላላ ድምር:
                          </td>
                          <td className="p-2 text-right font-mono border-r border-black">
                            {Number(tx.quantity).toLocaleString()}
                          </td>
                          <td className="p-2 border-r border-black text-right font-mono">—</td>
                          <td className="p-2 text-right font-mono text-sm text-rose-950">
                            {formatETB(lineTotal)}
                          </td>
                        </tr>
                      </tfoot>
                    </table>
                  </div>

                  {/* 3-Tier Official Sign-off Matrix */}
                  <div className="pt-2">
                    <div className="text-[10px] font-bold uppercase text-slate-700 tracking-wider mb-2">
                      Official 3-Tier Store Issue Authorization Matrix (የማረጋገጫ ፊርማዎች)
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 border border-black p-3 bg-slate-50 text-xs">
                      {/* Sign-off 1 */}
                      <div className="space-y-4">
                        <div>
                          <span className="font-bold block text-slate-900">1. Prepared &amp; Issued By:</span>
                          <span className="text-[11px] text-slate-600 block">የዕቃ ግምጃ ቤት ኃላፊ (Storekeeper)</span>
                        </div>
                        <div className="text-[11px] space-y-1">
                          <div>Name: <span className="font-semibold underline">{tx.issuedBy ? `${tx.issuedBy.firstName} ${tx.issuedBy.lastName}` : "Ato Bekele Tadesse"}</span></div>
                          <div>Signature: ______________________</div>
                          <div>Date: <span className="font-mono">{dateStr}</span></div>
                        </div>
                      </div>

                      {/* Sign-off 2 */}
                      <div className="space-y-4 border-t sm:border-t-0 sm:border-l border-black/40 pt-2 sm:pt-0 sm:pl-3">
                        <div>
                          <span className="font-bold block text-slate-900">2. Received By:</span>
                          <span className="text-[11px] text-slate-600 block">የዕቃ ተቀባይ / ሳይት መሀንዲስ (Receiver)</span>
                        </div>
                        <div className="text-[11px] space-y-1">
                          <div>Name: <span className="font-semibold underline">Site Materials Officer</span></div>
                          <div>Signature: ______________________</div>
                          <div>Date: <span className="font-mono">{dateStr}</span></div>
                        </div>
                      </div>

                      {/* Sign-off 3 */}
                      <div className="space-y-4 border-t sm:border-t-0 sm:border-l border-black/40 pt-2 sm:pt-0 sm:pl-3">
                        <div>
                          <span className="font-bold block text-slate-900">3. Verified &amp; Approved By:</span>
                          <span className="text-[11px] text-slate-600 block">ያረጋገጠው ኃላፊ (Project Manager / RE)</span>
                        </div>
                        <div className="text-[11px] space-y-1">
                          <div>Name: <span className="font-semibold underline">Resident Project Engineer</span></div>
                          <div>Signature: ______________________</div>
                          <div>Date: <span className="font-mono">{dateStr}</span></div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer Audit Information */}
        <div className="border-t border-black/40 pt-4 flex flex-wrap items-center justify-between text-[10px] text-slate-600">
          <div className="flex items-center gap-2">
            <CompanyLogo size={16} className="rounded-full shadow-xs" />
            <span>Powered by AGA ERP • Specialized Construction ERP</span>
          </div>
          <div className="font-mono">
            Generated: {new Date().toISOString()} • Doc Ref: OF/AGA/MAT/019 Rev. 02
          </div>
        </div>
      </div>
    </div>
  );
}

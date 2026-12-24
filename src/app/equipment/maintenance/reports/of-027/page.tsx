import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { ArrowLeft, ArrowRight, ShieldCheck, FileText, CheckCircle2, AlertOctagon } from "lucide-react";
import { PrintButton } from "@/components/common/PrintButton";
import { OF027ExcelExportButton } from "@/components/common/OF027ExcelExportButton";
import { ApprovalStatusBadge } from "@/components/common/ApprovalStatusBadge";
import { formatDeterministicDate } from "@/lib/dateUtils";
import { CompanyLogo } from "@/components/common/CompanyLogo";
import { getCompanySettings } from "@/lib/companySettings";
import { parsePartsList, computeTotalPartsQty, computeTotalEstPrice, resolveValidEthiopianDate } from "@/lib/cannibalizationUtils";

export const dynamic = "force-dynamic";

export default async function OfficialOF027ReportPage() {
  const company = await getCompanySettings();
  const records = await prisma.cannibalizationRecord.findMany({
    orderBy: { requestDate: "desc" },
  });

  const totalRecords = records.length;
  const approvedRecords = records.filter((r) => r.status === "APPROVED" || r.status === "TRANSFERRED").length;
  const pendingRecords = records.filter((r) => r.status === "PENDING" || r.status === "REQUESTED").length;

  return (
    <div className="min-h-screen bg-slate-100 dark:bg-slate-900 text-slate-900 dark:text-slate-100 p-4 sm:p-6 print:p-0 print:bg-white print:text-black">
      {/* Top Nav */}
      <div className="max-w-6xl mx-auto mb-4 flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link
          href="/equipment/maintenance"
          className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 dark:text-slate-300 hover:text-blue-600 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Equipment Maintenance
        </Link>
        <div className="flex items-center gap-2">
          <OF027ExcelExportButton records={records} companySettings={company} />
          <PrintButton label="Print OF/AGA/EAMD/027 Vouchers" className="bg-rose-600 hover:bg-rose-700" />
        </div>
      </div>

      {/* Main Document Canvas */}
      <div className="max-w-6xl mx-auto bg-white text-black p-6 sm:p-8 rounded-lg shadow border border-slate-200 print:border-none print:shadow-none print:p-0 print:max-w-none space-y-8">
        
        {/* ISO 3-Column Header */}
        <div className="border-2 border-black flex flex-col sm:flex-row divide-y-2 sm:divide-y-0 sm:divide-x-2 divide-black">
          {/* Logo / Company Emblem */}
          <div className="p-3 w-full sm:w-44 flex flex-col items-center justify-center text-center bg-slate-50 shrink-0">
            <CompanyLogo size={52} className="mb-1.5 shadow-xs" />
            <div className="font-extrabold text-[11px] tracking-wider text-slate-900 leading-tight">
              {company.companyNameEn}
            </div>
            <div className="text-[9px] text-slate-600 font-medium">
              EAMD Division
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
              የዕቃ መለዋወጫ ማዘዋወሪያ መጠየቂያ • Cannibalization Request Form
            </div>
            <div className="text-[11px] font-semibold text-slate-700 mt-0.5">
              Form PQEQ • Inter-Machine Controlled Component Transfer Voucher
            </div>
          </div>

          {/* Document Reference Block */}
          <div className="w-full sm:w-56 flex flex-col justify-between text-xs divide-y divide-black/60 shrink-0">
            <div className="p-2">
              <span className="text-[10px] text-slate-600 font-bold uppercase block">Document №:</span>
              <span className="font-mono font-extrabold text-sm text-black">OF/AGA/EAMD/027</span>
            </div>
            <div className="p-2 flex justify-between bg-slate-50">
              <div>
                <span className="text-[10px] text-slate-600 font-bold uppercase block">Issue №:</span>
                <span className="font-mono font-bold text-xs text-black">1</span>
              </div>
              <div>
                <span className="text-[10px] text-slate-600 font-bold uppercase block">Page №:</span>
                <span className="font-mono font-bold text-xs text-black">Page 1 of {records.length || 1}</span>
              </div>
            </div>
            <div className="p-2">
              <span className="text-[10px] text-slate-600 font-bold uppercase block">Security Protocol:</span>
              <span className="font-bold text-xs text-rose-900 uppercase">Controlled Extraction</span>
            </div>
          </div>
        </div>

        {/* Telemetry KPI Badges */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
          <div className="border border-black p-2 bg-slate-50">
            <span className="text-[10px] text-slate-600 font-bold block uppercase">Total Transfer Records</span>
            <span className="text-lg font-black text-black">{totalRecords} Vouchers</span>
          </div>
          <div className="border border-black p-2 bg-slate-50">
            <span className="text-[10px] text-slate-600 font-bold block uppercase">Authorized &amp; Executed</span>
            <span className="text-lg font-black text-emerald-900">{approvedRecords} Transfers</span>
          </div>
          <div className="border border-black p-2 bg-slate-50">
            <span className="text-[10px] text-slate-600 font-bold block uppercase">Pending Authorization</span>
            <span className="text-lg font-black text-amber-900">{pendingRecords} Requests</span>
          </div>
        </div>

        {/* Individual Printable Cannibalization Vouchers */}
        {records.map((rec) => {
          const parts = parsePartsList(rec.partsListJson);
          const totalPartsQty = computeTotalPartsQty(parts);
          const totalPartsEstPrice = computeTotalEstPrice(parts);

          return (
            <div
              key={rec.id}
              className="border-2 border-black p-5 rounded bg-white text-xs space-y-4 break-inside-avoid shadow-xs print:shadow-none"
            >
            {/* Header Ribbon */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center pb-2 border-b-2 border-black gap-2">
              <div>
                <span className="font-mono font-black text-base text-rose-950 uppercase">
                  CANNIBALIZATION VOUCHER №: {rec.requestNo}
                </span>
                <ApprovalStatusBadge
                  entityType="CannibalizationRequest"
                  entityId={rec.id}
                  entityTitle={`Cannibalization Voucher ${rec.requestNo}`}
                  currentStatus={rec.status}
                  amount={computeTotalEstPrice(parts)}
                  size="xs"
                  className="ml-3"
                />
              </div>
              <div className="text-right text-[11px] font-mono">
                <div>Date: {formatDeterministicDate(rec.requestDate)} (G.C.)</div>
                {resolveValidEthiopianDate(rec.requestDateEth, rec.requestDate) && (
                  <div className="text-slate-700 font-semibold">
                    ቀን: {resolveValidEthiopianDate(rec.requestDateEth, rec.requestDate)}
                  </div>
                )}
              </div>
            </div>

            {/* Donor vs Recipient Machinery Comparison Card */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Donor Machine (From) */}
              <div className="border-2 border-red-800 p-3 bg-red-50/40 rounded">
                <div className="flex items-center justify-between border-b border-red-300 pb-1 mb-2">
                  <span className="text-[10px] font-black uppercase text-red-800">
                    የሚፈታበት መሣሪያ / Donor Machine (FROM):
                  </span>
                  <span className="px-1.5 py-0.2 rounded text-[9px] font-bold bg-red-100 text-red-900">
                    DONOR ASSET
                  </span>
                </div>
                <div className="space-y-1">
                  <div className="text-sm font-black font-mono text-red-900">
                    {rec.fromPlateNo}
                  </div>
                  <div className="font-bold text-black uppercase">
                    {rec.fromEquipmentType} {rec.fromEquipmentMake || ""} {rec.fromModel || ""}
                  </div>
                  <div className="text-[11px] text-slate-700">
                    Site Location: <span className="font-semibold uppercase">{rec.fromAssignedSite || "Central Yard"}</span>
                  </div>
                  <div className="text-[11px] text-slate-700">
                    Asset Condition: <span className="font-semibold uppercase">{rec.fromEquipmentStatus || "DOWN / AWAITING ENGINE"}</span>
                  </div>
                </div>
              </div>

              {/* Target Machine (To) */}
              <div className="border-2 border-emerald-800 p-3 bg-emerald-50/40 rounded">
                <div className="flex items-center justify-between border-b border-emerald-300 pb-1 mb-2">
                  <span className="text-[10px] font-black uppercase text-emerald-800">
                    የሚገጠምለት መሣሪያ / Target Machine (TO):
                  </span>
                  <span className="px-1.5 py-0.2 rounded text-[9px] font-bold bg-emerald-100 text-emerald-900">
                    RECIPIENT ASSET
                  </span>
                </div>
                <div className="space-y-1">
                  <div className="text-sm font-black font-mono text-emerald-900">
                    {rec.toPlateNo}
                  </div>
                  <div className="font-bold text-black uppercase">
                    {rec.toEquipmentType} {rec.toEquipmentMake || ""} {rec.toModel || ""}
                  </div>
                  <div className="text-[11px] text-slate-700">
                    Site Location: <span className="font-semibold uppercase">{rec.toAssignedSite || "Site Project"}</span>
                  </div>
                  <div className="text-[11px] text-slate-700">
                    Urgency Priority: <span className="font-semibold uppercase text-emerald-900">ACTIVE PRODUCTION</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Extracted Spare Parts Specification */}
            <div className="border border-black overflow-hidden bg-white">
              <div className="bg-slate-100 border-b border-black px-3 py-1.5 flex flex-wrap justify-between items-center gap-2">
                <span className="text-[10px] font-black text-black uppercase tracking-wider">
                  የተፈቱ ዕቃዎች ዝርዝር / Extracted Spare Parts &amp; Components:
                </span>
                <span className="text-[10px] font-mono font-bold text-slate-700">
                  {parts.length} Line Item{parts.length === 1 ? "" : "s"} &bull; Total Qty: {totalPartsQty}
                </span>
              </div>

              {parts.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-50 border-b border-black text-[10px] font-bold uppercase text-slate-800">
                        <th className="border-r border-black p-1.5 text-center w-8">№</th>
                        <th className="border-r border-black p-1.5 text-left">የዕቃው ዓይነት / Description</th>
                        <th className="border-r border-black p-1.5 text-left font-mono">Part Number / OEM</th>
                        <th className="border-r border-black p-1.5 text-center w-12">Unit</th>
                        <th className="border-r border-black p-1.5 text-center w-12">Qty</th>
                        <th className="border-r border-black p-1.5 text-left">Replenishment MR № / Date</th>
                        <th className="border-r border-black p-1.5 text-right font-mono">Est. Price (ETB)</th>
                        <th className="border-r border-black p-1.5 text-left">Target Supplier / Vendor</th>
                        <th className="border-r border-black p-1.5 text-center">Lead Time</th>
                        <th className="p-1.5 text-left">Remark / Justification</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-black/30">
                      {parts.map((pt, idx) => (
                        <tr key={idx} className="hover:bg-slate-50/70">
                          <td className="border-r border-black p-1.5 text-center font-mono font-bold text-[11px] bg-slate-50">
                            {pt.itemNo ?? idx + 1}
                          </td>
                          <td className="border-r border-black p-1.5 font-bold text-black text-[11px]">
                            {pt.description}
                          </td>
                          <td className="border-r border-black p-1.5 font-mono font-semibold text-blue-900 text-[11px]">
                            {pt.partNumber || "-"}
                          </td>
                          <td className="border-r border-black p-1.5 text-center uppercase text-[10px] font-semibold text-slate-700">
                            {pt.unit || "PCS"}
                          </td>
                          <td className="border-r border-black p-1.5 text-center font-mono font-black text-rose-950 text-[11px]">
                            {pt.qty}
                          </td>
                          <td className="border-r border-black p-1.5 text-[10px] font-mono">
                            {pt.mrNo ? (
                              <div>
                                <span className="font-bold text-slate-900">{pt.mrNo}</span>
                                {pt.mrDate && <div className="text-slate-500">{pt.mrDate}</div>}
                              </div>
                            ) : (
                              "-"
                            )}
                          </td>
                          <td className="border-r border-black p-1.5 text-right font-mono font-bold text-[11px]">
                            {pt.estPrice
                              ? Number(pt.estPrice).toLocaleString("en-US", {
                                  minimumFractionDigits: 2,
                                  maximumFractionDigits: 2,
                                })
                              : "-"}
                          </td>
                          <td className="border-r border-black p-1.5 text-[10px] text-slate-800">
                            {pt.supplier || "-"}
                          </td>
                          <td className="border-r border-black p-1.5 text-center text-[10px] font-semibold text-amber-900">
                            {pt.estDeliveryTime || "-"}
                          </td>
                          <td className="p-1.5 text-[10px] text-slate-700 italic">
                            {pt.remark || "-"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot>
                      <tr className="bg-slate-100 border-t-2 border-black font-bold text-[10px]">
                        <td colSpan={4} className="border-r border-black p-1.5 text-right uppercase">
                          Total Cannibalized Items:
                        </td>
                        <td className="border-r border-black p-1.5 text-center font-mono text-rose-950 text-[11px]">
                          {totalPartsQty}
                        </td>
                        <td className="border-r border-black p-1.5 text-right uppercase">
                          Total Estimated Value:
                        </td>
                        <td className="border-r border-black p-1.5 text-right font-mono text-emerald-950 text-[11px]">
                          {totalPartsEstPrice > 0
                            ? totalPartsEstPrice.toLocaleString("en-US", {
                                minimumFractionDigits: 2,
                                maximumFractionDigits: 2,
                              }) + " ETB"
                            : "-"}
                        </td>
                        <td colSpan={3} className="p-1.5 text-[9px] text-slate-600 italic">
                          * Material requisition issued for donor machine replenishment.
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              ) : (
                <div className="p-3 text-xs text-slate-600 italic">
                  {rec.partsListJson && !rec.partsListJson.trim().startsWith("[")
                    ? rec.partsListJson
                    : "No components specified."}
                </div>
              )}
            </div>

            {/* Operational Reason & Production Justification */}
            <div className="border border-black p-3 bg-slate-50">
              <span className="text-[10px] font-bold text-slate-700 block uppercase tracking-wider mb-1">
                የማዘዋወሪያው ምክንያት / Operational Reason &amp; Site Target Justification:
              </span>
              <p className="text-xs text-black font-medium leading-relaxed whitespace-pre-wrap">
                {rec.reasonOfCannibalization}
              </p>
              {rec.authorizationComment && (
                <div className="mt-2 text-[11px] text-slate-700 italic border-t border-slate-300 pt-1">
                  Authorized Replacement Timeline: {rec.authorizationComment}
                </div>
              )}
            </div>

            {/* Tripartite Sign-off Approval Grid */}
            <div className="grid grid-cols-3 border-2 border-black divide-x-2 divide-black text-[11px] mt-2">
              <div className="p-3 flex flex-col justify-between h-24">
                <span className="font-bold uppercase text-[9px] text-slate-600">
                  ያመለከተው / Requested By
                </span>
                <div className="font-bold text-black border-b border-dotted border-black pb-1">
                  {rec.requestedByName || "Site Equipment Officer"}
                </div>
                <div className="flex justify-between text-[8px] text-slate-600">
                  <span>Sign: _______</span>
                  <span>Date: _______</span>
                </div>
              </div>

              <div className="p-3 flex flex-col justify-between h-24">
                <span className="font-bold uppercase text-[9px] text-slate-600">
                  የፈቀደው / Authorized By (EAMD Head)
                </span>
                <div className="font-bold text-black border-b border-dotted border-black pb-1">
                  {rec.approvedByName || "Head, EAMD Division"}
                </div>
                <div className="flex justify-between text-[8px] text-slate-600">
                  <span>Sign: _______</span>
                  <span>Date: _______</span>
                </div>
              </div>

              <div className="p-3 flex flex-col justify-between h-24">
                <span className="font-bold uppercase text-[9px] text-slate-600">
                  የፕሮጀክት ማኔጀር / Project Manager
                </span>
                <div className="font-bold text-black border-b border-dotted border-black pb-1">
                  Recipient Site Resident Manager
                </div>
                <div className="flex justify-between text-[8px] text-slate-600">
                  <span>Sign: _______</span>
                  <span>Date: _______</span>
                </div>
              </div>
            </div>
            </div>
          );
        })}

        {/* Footer Audit Notice */}
        <div className="border-t border-black/40 pt-3 flex flex-col sm:flex-row justify-between items-center text-[10px] text-slate-600">
          <div className="flex items-center gap-2">
            <CompanyLogo size={16} className="rounded-full shadow-xs" />
            <span>Powered by AGA ERP • Specialized Construction ERP</span>
          </div>
          <div>Form Ref: OF/AGA/EAMD/027 • Issue № 1 • Controlled Inter-Machine Component Extraction Voucher</div>
        </div>

      </div>
    </div>
  );
}

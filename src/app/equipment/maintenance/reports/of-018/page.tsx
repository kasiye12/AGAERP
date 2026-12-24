import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { ArrowLeft, Wrench, ShieldCheck, FileText, CheckCircle2, AlertTriangle } from "lucide-react";
import { PrintButton } from "@/components/common/PrintButton";
import { formatDeterministicDate } from "@/lib/dateUtils";
import { parsePartsList, computeTotalEstPrice, resolveValidEthiopianDate } from "@/lib/cannibalizationUtils";
import { CompanyLogo } from "@/components/common/CompanyLogo";
import { getCompanySettings } from "@/lib/companySettings";

export const dynamic = "force-dynamic";

export default async function OfficialOF018ReportPage() {
  const company = await getCompanySettings();
  const requisitions = await prisma.maintenanceRequisition.findMany({
    orderBy: { requisitionDate: "desc" },
    include: {
      equipment: true,
    },
  });

  const totalCount = requisitions.length;
  const completedCount = requisitions.filter((r) => r.status === "COMPLETED").length;
  const inRepairCount = requisitions.filter((r) => r.status === "IN_REPAIR" || r.status === "VERIFIED").length;
  const requestedCount = requisitions.filter((r) => r.status === "REQUESTED").length;

  return (
    <div className="min-h-screen bg-slate-100 dark:bg-slate-900 text-slate-900 dark:text-slate-100 p-4 sm:p-6 print:p-0 print:bg-white print:text-black">
      <style>{`
        @media print {
          @page { size: A4 portrait; margin: 10mm; }
          .work-order-card { break-inside: avoid; page-break-inside: avoid; }
        }
      `}</style>
      {/* Top Navigation / Actions */}
      <div className="max-w-6xl mx-auto mb-4 flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link
          href="/equipment/maintenance"
          className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 dark:text-slate-300 hover:text-blue-600 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Equipment Maintenance
        </Link>
        <div className="flex items-center gap-2">
          <PrintButton label="Print OF/AGA/EAMD/018 Slips" className="bg-indigo-600 hover:bg-indigo-700" />
        </div>
      </div>

      {/* Main Printable Document Canvas */}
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
            <div className="text-base sm:text-lg font-extrabold uppercase tracking-wider text-indigo-950 mt-1 border-t border-b border-black/30 py-0.5">
              የጥገና መጠየቂያ ፎርም • Maintenance Requisition Form
            </div>
            <div className="text-[11px] font-semibold text-slate-700 mt-0.5">
              Equipment &amp; Asset Management Department (EAMD)
            </div>
          </div>

          {/* Document Reference Block */}
          <div className="w-full sm:w-56 flex flex-col justify-between text-xs divide-y divide-black/60 shrink-0">
            <div className="p-2">
              <span className="text-[10px] text-slate-600 font-bold uppercase block">Document №:</span>
              <span className="font-mono font-extrabold text-sm text-black">OF/AGA/EAMD/018</span>
            </div>
            <div className="p-2 flex justify-between bg-slate-50">
              <div>
                <span className="text-[10px] text-slate-600 font-bold uppercase block">Issue №:</span>
                <span className="font-mono font-bold text-xs text-black">1</span>
              </div>
              <div>
                <span className="text-[10px] text-slate-600 font-bold uppercase block">Page №:</span>
                <span className="font-mono font-bold text-xs text-black">Page 1 of {requisitions.length || 1}</span>
              </div>
            </div>
            <div className="p-2">
              <span className="text-[10px] text-slate-600 font-bold uppercase block">Form Status:</span>
              <span className="font-bold text-xs text-indigo-900 uppercase">ISO 9001:2015 Approved</span>
            </div>
          </div>
        </div>

        {/* Telemetry KPI Badges */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
          <div className="border border-black p-2 bg-slate-50">
            <span className="text-[10px] text-slate-600 font-bold block uppercase">Total Requisitions</span>
            <span className="text-lg font-black text-black">{totalCount} Orders</span>
          </div>
          <div className="border border-black p-2 bg-slate-50">
            <span className="text-[10px] text-slate-600 font-bold block uppercase">In Repair / Verified</span>
            <span className="text-lg font-black text-amber-900">{inRepairCount} Units</span>
          </div>
          <div className="border border-black p-2 bg-slate-50">
            <span className="text-[10px] text-slate-600 font-bold block uppercase">Awaiting Action</span>
            <span className="text-lg font-black text-blue-900">{requestedCount} Pending</span>
          </div>
          <div className="border border-black p-2 bg-slate-50">
            <span className="text-[10px] text-slate-600 font-bold block uppercase">Repairs Completed</span>
            <span className="text-lg font-black text-emerald-900">{completedCount} Returned</span>
          </div>
        </div>

        {/* Individual Printable Work Order Tickets */}
        {requisitions.map((req) => {
          const parsedParts = parsePartsList(req.sparePartsReplaced);
          const totalPartsCost = computeTotalEstPrice(parsedParts);
          const reqEthDate = resolveValidEthiopianDate(req.requisitionDateEth, req.requisitionDate);
          const inEthDate = req.dateIn ? resolveValidEthiopianDate(null, req.dateIn) : "";
          const outEthDate = req.dateOut ? resolveValidEthiopianDate(null, req.dateOut) : "";

          return (
          <div
            key={req.id}
            className="work-order-card border-2 border-black p-5 rounded bg-white text-xs space-y-4 break-inside-avoid shadow-xs print:shadow-none"
          >
            {/* Header Ribbon */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center pb-2 border-b-2 border-black gap-2">
              <div>
                <span className="font-mono font-black text-base text-indigo-950 uppercase">
                  WORK ORDER №: {req.workOrderNo}
                </span>
                <span className="ml-3 px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-slate-100 border border-black/40">
                  Status: {req.status}
                </span>
              </div>
              <div className="text-right text-[11px] font-mono">
                <div>Date: {formatDeterministicDate(req.requisitionDate)} (G.C.)</div>
                {reqEthDate && (
                  <div className="text-slate-700 font-semibold">ቀን: {reqEthDate}</div>
                )}
              </div>
            </div>

            {/* Asset & Driver Details Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 border border-black p-3 bg-slate-50/50">
              <div>
                <span className="text-[10px] font-bold text-slate-600 block uppercase">የመሣሪያው ዓይነት / Machine:</span>
                <span className="font-bold text-black uppercase">{req.equipmentType}</span>
              </div>
              <div>
                <span className="text-[10px] font-bold text-slate-600 block uppercase">የመለያ ቁጥር / Plate / Code:</span>
                <span className="font-mono font-bold text-black uppercase">{req.plateOrCode}</span>
              </div>
              <div>
                <span className="text-[10px] font-bold text-slate-600 block uppercase">ኪ.ሜ/ሠዓት / Meter Reading:</span>
                <span className="font-mono font-bold text-black">
                  {req.meterReading ? `${Number(req.meterReading).toLocaleString()} hrs/km` : "—"}
                </span>
              </div>
              <div>
                <span className="text-[10px] font-bold text-slate-600 block uppercase">የሾፌር(ኦፕሬተር) ስም / Operator:</span>
                <span className="font-medium text-black">{req.driverOrOperatorName || "—"}</span>
              </div>
            </div>

            {/* Defect Symptom & Required Maintenance */}
            <div className="border border-black p-3 bg-white">
              <span className="text-[10px] font-bold text-slate-700 block uppercase tracking-wider mb-1">
                እንዲጠገን የተፈለገው / Maintenance Required &amp; Observed Defect:
              </span>
              <p className="text-xs text-black font-medium leading-relaxed whitespace-pre-wrap">
                {req.requiredMaintenance}
              </p>
            </div>

            {/* Maintenance Execution & Replaced Spare Parts */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 border border-black p-3 bg-slate-50/30">
              <div>
                <span className="text-[10px] font-bold text-slate-700 block uppercase mb-1">
                  የተከናወነው የጥገና ዓይነት / Maintenance Performed:
                </span>
                <p className="text-xs text-slate-900 font-medium">
                  {req.maintenancePerformed || "Under mechanical diagnosis and scheduled servicing."}
                </p>
              </div>
              <div>
                <span className="text-[10px] font-bold text-slate-700 block uppercase mb-1">
                  የተቀየሩ መለዋወጫዎች / Spare Parts Replaced:
                </span>
                {parsedParts.length > 0 ? (
                  <div className="border border-black/50 bg-white">
                    <table className="w-full text-[11px] border-collapse">
                      <thead>
                        <tr className="bg-slate-100 border-b border-black/40 text-[10px]">
                          <th className="p-1 text-left">Spare Part / Item</th>
                          <th className="p-1 text-center">Qty</th>
                          <th className="p-1 text-right">Unit Price</th>
                          <th className="p-1 text-right">Total (ETB)</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-black/20">
                        {parsedParts.map((pt, pIdx) => {
                          const unitP = Number(pt.estPrice ?? pt.unitPrice ?? 0);
                          const lineT = unitP * (pt.qty || 1);
                          return (
                            <tr key={pIdx}>
                              <td className="p-1 font-semibold text-black">
                                {pt.description}
                                {pt.partNumber ? ` [${pt.partNumber}]` : ""}
                              </td>
                              <td className="p-1 text-center font-mono">
                                {pt.qty} {pt.unit || "PCS"}
                              </td>
                              <td className="p-1 text-right font-mono">
                                {unitP > 0 ? unitP.toLocaleString("en-US", { minimumFractionDigits: 2 }) : "—"}
                              </td>
                              <td className="p-1 text-right font-mono font-bold">
                                {lineT > 0 ? lineT.toLocaleString("en-US", { minimumFractionDigits: 2 }) : "—"}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                      {totalPartsCost > 0 && (
                        <tfoot>
                          <tr className="bg-slate-100 border-t border-black/50 font-bold">
                            <td colSpan={3} className="p-1 text-right uppercase text-[10px]">
                              Total Parts Replaced Cost:
                            </td>
                            <td className="p-1 text-right font-mono text-indigo-950">
                              {totalPartsCost.toLocaleString("en-US", { minimumFractionDigits: 2 })} ETB
                            </td>
                          </tr>
                        </tfoot>
                      )}
                    </table>
                  </div>
                ) : (
                  <p className="text-xs text-slate-900">
                    {req.sparePartsReplaced && !req.sparePartsReplaced.trim().startsWith("[")
                      ? req.sparePartsReplaced
                      : "Pending store requisition / proforma issuance."}
                  </p>
                )}
              </div>
            </div>

            {/* Workshop Handover & Date Timeline */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 border border-black p-2 bg-slate-50 text-[11px]">
              <div>
                <span className="text-[9px] font-bold text-slate-600 block uppercase">ለጥገና የገባበት ቀንና ሠዓት / In:</span>
                <span className="font-mono block">{req.dateIn ? formatDeterministicDate(req.dateIn) : "—"}</span>
                {inEthDate && <span className="text-[10px] text-slate-600">{inEthDate}</span>}
              </div>
              <div>
                <span className="text-[9px] font-bold text-slate-600 block uppercase">ከጥገና የወጣበት ቀንና ሠዓት / Out:</span>
                <span className="font-mono block">{req.dateOut ? formatDeterministicDate(req.dateOut) : "—"}</span>
                {outEthDate && <span className="text-[10px] text-slate-600">{outEthDate}</span>}
              </div>
              <div>
                <span className="text-[9px] font-bold text-slate-600 block uppercase">የጠጋነው ባለሙያ / Mechanic:</span>
                <span className="font-bold">{req.mechanicName || "Assigned Bay Tech"}</span>
              </div>
              <div>
                <span className="text-[9px] font-bold text-slate-600 block uppercase">ርክክብ የተደረገለት / Handover:</span>
                <span className="font-bold">{req.handoverToName || "Site Driver"}</span>
              </div>
            </div>

            {/* Official 3-Tier Sign-off Stamp Block */}
            <div className="grid grid-cols-3 border-2 border-black divide-x-2 divide-black text-[11px] mt-2">
              <div className="p-3 flex flex-col justify-between h-24">
                <span className="font-bold uppercase text-[9px] text-slate-600">ያረጋገጠው / Verified By</span>
                <div className="font-bold text-black border-b border-dotted border-black pb-1">
                  {req.verifiedByName || "Workshop Inspector"}
                </div>
                <div className="flex justify-between text-[9px] text-slate-600">
                  <span>ፊርማ / Sign: ________</span>
                  <span>ቀን / Date: ________</span>
                </div>
              </div>

              <div className="p-3 flex flex-col justify-between h-24">
                <span className="font-bold uppercase text-[9px] text-slate-600">ያጸደቀው / Approved By</span>
                <div className="font-bold text-black border-b border-dotted border-black pb-1">
                  {req.approvedByName || "Maintenance Head"}
                </div>
                <div className="flex justify-between text-[9px] text-slate-600">
                  <span>ፊርማ / Sign: ________</span>
                  <span>ቀን / Date: ________</span>
                </div>
              </div>

              <div className="p-3 flex flex-col justify-between h-24">
                <span className="font-bold uppercase text-[9px] text-slate-600">የፕሮጀክቱ ማኔጀር / Resident Eng.</span>
                <div className="font-bold text-black border-b border-dotted border-black pb-1">
                  Authorized Signatory
                </div>
                <div className="flex justify-between text-[9px] text-slate-600">
                  <span>ፊርማ / Sign: ________</span>
                  <span>ቀን / Date: ________</span>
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
          <div>Form Ref: OF/AGA/EAMD/018 • Issue № 1 • Official Workshop Requisition Voucher</div>
        </div>

      </div>
    </div>
  );
}

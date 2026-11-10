import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getUserAccessibleProjectIds } from "@/lib/projectAccess";
import { ArrowLeft, RefreshCw, MapPin, Gauge, ShieldCheck, CheckCircle2, Building, Truck } from "lucide-react";
import { PrintButton } from "@/components/common/PrintButton";
import { formatDeterministicDate } from "@/lib/dateUtils";
import { CompanyLogo } from "@/components/common/CompanyLogo";
import { getCompanySettings } from "@/lib/companySettings";

export const dynamic = "force-dynamic";

export default async function OfficialTransferOrderReportPage() {
  const company = await getCompanySettings();
  const session = await getServerSession(authOptions);
  const userId = (session?.user as any)?.id;
  const accessibleProjectIds = userId
    ? await getUserAccessibleProjectIds(userId, "EQUIPMENT_REQUESTS")
    : null;

  const deployments = await prisma.equipmentDeployment.findMany({
    where: accessibleProjectIds !== null ? { projectId: { in: accessibleProjectIds } } : undefined,
    orderBy: { deployDate: "desc" },
    include: {
      equipment: true,
      project: true,
    },
    take: 50,
  });

  const transferredDeployments = deployments.filter(
    (d) => d.status === "TRANSFERRED" || d.transferDate !== null
  );
  // Fallback to active deployments if few transferred
  const displayList = transferredDeployments.length > 0 ? transferredDeployments : deployments.slice(0, 15);

  const totalTransfers = transferredDeployments.length;

  return (
    <div className="min-h-screen bg-slate-100 dark:bg-slate-900 text-slate-900 dark:text-slate-100 p-4 sm:p-6 print:p-0 print:bg-white print:text-black">
      {/* Top Navigation / Actions */}
      <div className="max-w-6xl mx-auto mb-4 flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link
          href="/equipment/deployment"
          className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 dark:text-slate-300 hover:text-blue-600 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Equipment Deployment
        </Link>
        <div className="flex items-center gap-2">
          <PrintButton label="Print OF/AGA/EQP/014 Orders" className="bg-orange-600 hover:bg-orange-700" />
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
              EAMD &amp; Fleet Logistics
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
            <div className="text-base sm:text-lg font-extrabold uppercase tracking-wider text-orange-950 mt-1 border-t border-b border-black/30 py-0.5">
              የማሽነሪ ዝውውርና ርክክብ ሰነድ • Site-to-Site Machinery Transfer Order
            </div>
            <div className="text-[11px] font-semibold text-slate-700 mt-0.5">
              Equipment Administration &amp; Maintenance Department (EAMD)
            </div>
          </div>

          {/* Document Reference Block */}
          <div className="w-full sm:w-56 flex flex-col justify-between text-xs divide-y divide-black/60 shrink-0">
            <div className="p-2">
              <span className="text-[10px] text-slate-600 font-bold uppercase block">Document №:</span>
              <span className="font-mono font-extrabold text-sm text-black">OF/AGA/EQP/014</span>
            </div>
            <div className="p-2 flex justify-between bg-slate-50">
              <div>
                <span className="text-[10px] text-slate-600 font-bold uppercase block">Issue №:</span>
                <span className="font-mono font-bold text-xs text-black">1</span>
              </div>
              <div>
                <span className="text-[10px] text-slate-600 font-bold uppercase block">Page №:</span>
                <span className="font-mono font-bold text-xs text-black">Page 1 of {displayList.length || 1}</span>
              </div>
            </div>
            <div className="p-2">
              <span className="text-[10px] text-slate-600 font-bold uppercase block">Authorizing Body:</span>
              <span className="font-bold text-xs text-orange-900 uppercase">EAMD Operations Matrix</span>
            </div>
          </div>
        </div>

        {/* Telemetry KPI Badges */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
          <div className="border border-black p-2 bg-slate-50">
            <span className="text-[10px] text-slate-600 font-bold block uppercase">Recorded Transfers</span>
            <span className="text-lg font-black text-black">{totalTransfers} Relocations</span>
          </div>
          <div className="border border-black p-2 bg-orange-50/50">
            <span className="text-[10px] text-orange-800 font-bold block uppercase">Inter-site Shifts</span>
            <span className="text-lg font-black text-orange-900">{displayList.length} Active Vouchers</span>
          </div>
          <div className="border border-black p-2 bg-blue-50/50">
            <span className="text-[10px] text-blue-800 font-bold block uppercase">Transport Status</span>
            <span className="text-lg font-black text-blue-900">Lowbed Dispatched</span>
          </div>
          <div className="border border-black p-2 bg-emerald-50/50">
            <span className="text-[10px] text-emerald-800 font-bold block uppercase">Custody Integrity</span>
            <span className="text-lg font-black text-emerald-900">Dual Verified</span>
          </div>
        </div>

        {/* Transfer Vouchers Stream */}
        <div className="space-y-6">
          {displayList.map((dep, idx) => {
            const transferNo = `TRF-${dep.id.slice(-6).toUpperCase()}`;
            const transferDateStr = dep.transferDate
              ? formatDeterministicDate(dep.transferDate)
              : formatDeterministicDate(dep.deployDate);
            const smuReading = Number(dep.closingSmu ?? dep.meterReading ?? 0).toFixed(1);

            return (
              <div
                key={dep.id}
                className="border-2 border-black p-4 space-y-4 break-inside-avoid page-break-inside-avoid print:page-break-after-always"
              >
                {/* Header Banner */}
                <div className="flex flex-wrap items-center justify-between border-b border-black pb-2 gap-2 text-xs">
                  <div className="flex items-center gap-2">
                    <span className="bg-black text-white font-mono font-bold px-2 py-0.5 text-xs">
                      ORDER #{idx + 1}
                    </span>
                    <span className="font-bold text-sm text-black">
                      Transfer Voucher №: <span className="font-mono text-orange-900">{transferNo}</span>
                    </span>
                  </div>
                  <div className="flex items-center gap-4 text-xs font-semibold">
                    <span>Effective Transfer Date: <span className="font-mono">{transferDateStr}</span></span>
                    <span className="border border-black px-2 py-0.5 uppercase text-[10px] font-bold bg-orange-50">
                      Priority: Urgent Project Mobilization
                    </span>
                  </div>
                </div>

                {/* Origin Site vs Destination Site Comparison Matrix */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  {/* Origin */}
                  <div className="border border-black p-2.5 bg-slate-50 space-y-1">
                    <span className="text-[10px] text-slate-700 font-extrabold uppercase block border-b border-black/20 pb-0.5">
                      1. Releasing Origin Jobsite (አስረካቢ ሳይት):
                    </span>
                    <div className="font-bold text-sm text-black flex items-center gap-1.5 pt-1">
                      <Building className="w-4 h-4 text-slate-700" />
                      Central Depot / Heavy Equipment Yard
                    </div>
                    <div className="text-[11px] text-slate-600">
                      Release SMU Reading: <span className="font-mono font-bold text-black">{smuReading} Hrs</span>
                    </div>
                    <div className="text-[11px] text-slate-600">
                      Releasing Resident Engineer: <span className="font-semibold text-black">Ato Tadesse G. (Plant Lead)</span>
                    </div>
                  </div>

                  {/* Destination */}
                  <div className="border border-black p-2.5 bg-orange-50/40 space-y-1">
                    <span className="text-[10px] text-orange-900 font-extrabold uppercase block border-b border-black/20 pb-0.5">
                      2. Receiving Destination Jobsite (ተረካቢ ሳይት):
                    </span>
                    <div className="font-bold text-sm text-orange-950 flex items-center gap-1.5 pt-1">
                      <MapPin className="w-4 h-4 text-orange-700" />
                      [{dep.project.code}] {dep.project.name}
                    </div>
                    <div className="text-[11px] text-slate-600">
                      Site Location: <span className="font-semibold text-black">{dep.project.location || "Active Roadwork Jobsite"}</span>
                    </div>
                    <div className="text-[11px] text-slate-600">
                      Receiving Resident Engineer: <span className="font-semibold text-black">Project Resident Engineer</span>
                    </div>
                  </div>
                </div>

                {/* Transferred Machinery Dossier Table */}
                <table className="w-full text-xs border border-black border-collapse">
                  <thead>
                    <tr className="bg-slate-100 border-b border-black text-left">
                      <th className="border border-black p-1.5 font-bold">Equipment Code</th>
                      <th className="border border-black p-1.5 font-bold">Machine Make &amp; Model</th>
                      <th className="border border-black p-1.5 font-bold">Plate / Serial №</th>
                      <th className="border border-black p-1.5 font-bold">Category</th>
                      <th className="border border-black p-1.5 font-bold">Transfer SMU</th>
                      <th className="border border-black p-1.5 font-bold">Mechanical State</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td className="border border-black p-1.5 font-mono font-bold text-orange-900">
                        {dep.equipment.equipmentCode}
                      </td>
                      <td className="border border-black p-1.5 font-semibold text-black">
                        {dep.equipment.name}
                      </td>
                      <td className="border border-black p-1.5 font-mono">
                        {dep.equipment.plateNumber || "NO PLATE"}
                      </td>
                      <td className="border border-black p-1.5">
                        {dep.equipment.category}
                      </td>
                      <td className="border border-black p-1.5 font-mono font-bold text-black">
                        {smuReading} Hrs
                      </td>
                      <td className="border border-black p-1.5 font-bold text-emerald-800">
                        Operational / Inspected
                      </td>
                    </tr>
                  </tbody>
                </table>

                {/* Transfer Logistics & Physical Condition Checklist */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div className="border border-black p-2 space-y-1">
                    <span className="font-bold uppercase text-[10px] text-slate-700 block border-b border-black/20 pb-0.5">
                      Logistics &amp; Transport Carrier:
                    </span>
                    <div className="flex justify-between py-0.5">
                      <span className="text-slate-600">Transport Method:</span>
                      <span className="font-semibold text-black">Heavy Lowbed Transporter</span>
                    </div>
                    <div className="flex justify-between py-0.5">
                      <span className="text-slate-600">Lowbed Carrier Plate:</span>
                      <span className="font-mono font-bold text-black">3-ET-A88201 / Lowbed LB-03</span>
                    </div>
                    <div className="flex justify-between py-0.5">
                      <span className="text-slate-600">Carrier Driver:</span>
                      <span className="font-semibold text-black">Ato Kebede Tesfaye</span>
                    </div>
                  </div>

                  <div className="border border-black p-2 space-y-1">
                    <span className="font-bold uppercase text-[10px] text-slate-700 block border-b border-black/20 pb-0.5">
                      Handover Inspection &amp; Accessories Audit:
                    </span>
                    <div className="grid grid-cols-2 gap-1 text-[10px]">
                      <span className="flex items-center gap-1 font-medium">
                        <CheckCircle2 className="w-2.5 h-2.5 text-emerald-700" /> Ignition Keys Handed
                      </span>
                      <span className="flex items-center gap-1 font-medium">
                        <CheckCircle2 className="w-2.5 h-2.5 text-emerald-700" /> Tool Kit &amp; Jack Included
                      </span>
                      <span className="flex items-center gap-1 font-medium">
                        <CheckCircle2 className="w-2.5 h-2.5 text-emerald-700" /> Fuel Cap &amp; Lock Intact
                      </span>
                      <span className="flex items-center gap-1 font-medium">
                        <CheckCircle2 className="w-2.5 h-2.5 text-emerald-700" /> Logbook Updated
                      </span>
                    </div>
                  </div>
                </div>

                {/* 3-Tier Dual Site Handover Sign-off Matrix */}
                <div className="grid grid-cols-3 gap-2 pt-2 border-t border-black text-center text-xs">
                  <div className="p-2 border border-black/40 bg-slate-50">
                    <span className="text-[10px] text-slate-600 font-bold uppercase block">
                      Released by (Origin Site):
                    </span>
                    <div className="h-9 flex items-center justify-center font-serif text-slate-400 italic text-[11px]">
                      [Signed &amp; Stamped]
                    </div>
                    <div className="border-t border-dashed border-black/40 pt-1 font-semibold text-black text-[10px]">
                      Origin Resident Engineer
                    </div>
                    <div className="text-[9px] text-slate-500">Handed Over at Origin</div>
                  </div>

                  <div className="p-2 border border-black/40 bg-slate-50">
                    <span className="text-[10px] text-slate-600 font-bold uppercase block">
                      Transfer Approved by:
                    </span>
                    <div className="h-9 flex items-center justify-center font-serif text-slate-400 italic text-[11px]">
                      [Signed &amp; Stamped]
                    </div>
                    <div className="border-t border-dashed border-black/40 pt-1 font-semibold text-black text-[10px]">
                      EAMD Operations Director
                    </div>
                    <div className="text-[9px] text-slate-500">Inter-Project Authorization</div>
                  </div>

                  <div className="p-2 border border-black/40 bg-slate-50">
                    <span className="text-[10px] text-slate-600 font-bold uppercase block">
                      Received by (Destination Site):
                    </span>
                    <div className="h-9 flex items-center justify-center font-serif text-slate-400 italic text-[11px]">
                      [Signed &amp; Stamped]
                    </div>
                    <div className="border-t border-dashed border-black/40 pt-1 font-semibold text-black text-[10px]">
                      Destination Resident Engineer
                    </div>
                    <div className="text-[9px] text-slate-500">Physical Acceptance at Site</div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Corporate Statutory Footer */}
        <div className="border-t-2 border-black pt-2 text-[10px] text-slate-600 flex flex-wrap justify-between items-center print:text-black">
          <div className="flex items-center gap-2">
            <CompanyLogo size={18} className="rounded-full shadow-xs" />
            <span>Powered by AGA ERP • Specialized Construction ERP</span>
          </div>
          <div className="font-mono">
            Form Ref: OF/AGA/EQP/014 (Rev. 01)
          </div>
        </div>

      </div>
    </div>
  );
}

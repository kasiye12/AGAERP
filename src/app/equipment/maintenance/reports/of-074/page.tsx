import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { ArrowLeft, Clock, ShieldCheck, FileText, CheckCircle2, AlertTriangle, AlertOctagon } from "lucide-react";
import { PrintButton } from "@/components/common/PrintButton";
import { CompanyLogo } from "@/components/common/CompanyLogo";
import { getCompanySettings } from "@/lib/companySettings";

export const dynamic = "force-dynamic";

export default async function OfficialOF074ReportPage() {
  const company = await getCompanySettings();
  const schedules = await prisma.preventiveMaintenanceSchedule.findMany({
    orderBy: [{ scheduleCategory: "asc" }, { itemNo: "asc" }],
  });

  const totalSchedules = schedules.length;
  const overdueCount = schedules.filter((s) => s.serviceStatus === "OVERDUE").length;
  const dueSoonCount = schedules.filter((s) => s.serviceStatus === "DUE_SOON").length;
  const onScheduleCount = schedules.filter((s) => s.serviceStatus === "ON_SCHEDULE").length;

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
          <PrintButton label="Print OF/EAMD/074 PM Matrix" className="bg-teal-600 hover:bg-teal-700" />
        </div>
      </div>

      {/* Main Document Canvas */}
      <div className="max-w-6xl mx-auto bg-white text-black p-6 sm:p-8 rounded-lg shadow border border-slate-200 print:border-none print:shadow-none print:p-0 print:max-w-none space-y-6">
        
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
            <div className="text-base sm:text-lg font-extrabold uppercase tracking-wider text-teal-950 mt-1 border-t border-b border-black/30 py-0.5">
              የቅድመ መከላከል ጥገና መርሃግብር • Preventive Maintenance Schedule
            </div>
            <div className="text-[11px] font-semibold text-slate-700 mt-0.5">
              Heavy Plant &amp; Fleet Vehicles Engine Service Interval Matrix (250h, 500h, 1000h, 2000h)
            </div>
          </div>

          {/* Document Reference Block */}
          <div className="w-full sm:w-56 flex flex-col justify-between text-xs divide-y divide-black/60 shrink-0">
            <div className="p-2">
              <span className="text-[10px] text-slate-600 font-bold uppercase block">Document №:</span>
              <span className="font-mono font-extrabold text-sm text-black">OF/AGA/EAMD/074</span>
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
              <span className="text-[10px] text-slate-600 font-bold uppercase block">Service Cycle:</span>
              <span className="font-bold text-xs text-teal-900 uppercase">Tier A / B / C / D</span>
            </div>
          </div>
        </div>

        {/* Telemetry KPI Badges */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
          <div className="border border-black p-2 bg-slate-50">
            <span className="text-[10px] text-slate-600 font-bold block uppercase">Total Machinery on PM</span>
            <span className="text-lg font-black text-black">{totalSchedules} Units</span>
          </div>
          <div className="border border-black p-2 bg-slate-50">
            <span className="text-[10px] text-slate-600 font-bold block uppercase">Overdue Critical Service</span>
            <span className="text-lg font-black text-red-900">{overdueCount} Overdue</span>
          </div>
          <div className="border border-black p-2 bg-slate-50">
            <span className="text-[10px] text-slate-600 font-bold block uppercase">Due Soon (&lt;50 hrs)</span>
            <span className="text-lg font-black text-amber-900">{dueSoonCount} Due Soon</span>
          </div>
          <div className="border border-black p-2 bg-slate-50">
            <span className="text-[10px] text-slate-600 font-bold block uppercase">On Schedule</span>
            <span className="text-lg font-black text-emerald-900">{onScheduleCount} Normal</span>
          </div>
        </div>

        {/* Official PM Schedule Matrix Table */}
        <div className="overflow-x-auto border-2 border-black">
          <table className="min-w-full text-xs text-left">
            <thead className="bg-slate-100 text-black font-bold uppercase tracking-wider border-b-2 border-black">
              <tr>
                <th className="py-2.5 px-2 border-r border-black text-center">ተ.ቁ<br/><span className="text-[9px]">Item</span></th>
                <th className="py-2.5 px-3 border-r border-black">የመሣሪያው ዝርዝር<br/><span className="text-[9px]">Machine / Make / Model</span></th>
                <th className="py-2.5 px-3 border-r border-black">ታርጋ / መለያ<br/><span className="text-[9px]">Plate / Serial No</span></th>
                <th className="py-2.5 px-2.5 border-r border-black">ቦታ<br/><span className="text-[9px]">Location</span></th>
                <th className="py-2.5 px-2.5 border-r border-black text-right">ያለፈው ጥገና<br/><span className="text-[9px]">Last Service (Type)</span></th>
                <th className="py-2.5 px-2.5 border-r border-black text-right">የሚቀጥለው ጥገና<br/><span className="text-[9px]">Next Service (Type)</span></th>
                <th className="py-2.5 px-2.5 border-r border-black text-right">የአሁኑ ንባብ<br/><span className="text-[9px]">Current SMU</span></th>
                <th className="py-2.5 px-2.5 border-r border-black text-right">የቀረ ንባብ<br/><span className="text-[9px]">Remaining</span></th>
                <th className="py-2.5 px-2.5 border-r border-black text-center">ሁኔታ<br/><span className="text-[9px]">Status</span></th>
                <th className="py-2.5 px-3">ማስታወሻ<br/><span className="text-[9px]">Remarks / Lubricant Plan</span></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/60 font-medium">
              {schedules.map((pm) => (
                <tr key={pm.id} className="hover:bg-slate-50">
                  <td className="py-2 px-2 border-r border-black font-mono font-bold text-center">
                    {pm.itemNo}
                  </td>
                  <td className="py-2 px-3 border-r border-black uppercase font-bold text-slate-900">
                    {pm.equipmentType} {pm.make} {pm.model}
                  </td>
                  <td className="py-2 px-3 border-r border-black font-mono font-bold text-blue-900 uppercase">
                    {pm.plateOrSerialNo}
                  </td>
                  <td className="py-2 px-2.5 border-r border-black uppercase font-semibold text-slate-700">
                    {pm.location || "CENTRAL"}
                  </td>
                  <td className="py-2 px-2.5 border-r border-black text-right font-mono">
                    {Number(pm.lastServiceReading || 0).toLocaleString()} hrs ({pm.lastServiceType || "A"})
                  </td>
                  <td className="py-2 px-2.5 border-r border-black text-right font-mono font-bold text-teal-900">
                    {Number(pm.nextServiceReading || 0).toLocaleString()} hrs ({pm.nextServiceType || "B"})
                  </td>
                  <td className="py-2 px-2.5 border-r border-black text-right font-mono font-bold text-slate-950">
                    {Number(pm.currentReading || 0).toLocaleString()} hrs
                  </td>
                  <td className="py-2 px-2.5 border-r border-black text-right font-mono font-extrabold">
                    <span
                      className={
                        Number(pm.remainingReading || 0) <= 0
                          ? "text-red-900"
                          : Number(pm.remainingReading || 0) <= 50
                          ? "text-amber-900"
                          : "text-emerald-900"
                      }
                    >
                      {Number(pm.remainingReading || 0).toLocaleString()} hrs
                    </span>
                  </td>
                  <td className="py-2 px-2.5 border-r border-black text-center font-bold">
                    <span
                      className={`px-1.5 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider border ${
                        pm.serviceStatus === "OVERDUE"
                          ? "bg-red-100 text-red-900 border-red-300"
                          : pm.serviceStatus === "DUE_SOON"
                          ? "bg-amber-100 text-amber-900 border-amber-300"
                          : "bg-emerald-100 text-emerald-900 border-emerald-300"
                      }`}
                    >
                      {pm.serviceStatus.replace(/_/g, " ")}
                    </span>
                  </td>
                  <td className="py-2 px-3 text-slate-700 text-[11px] truncate max-w-xs">
                    {pm.remarks || "Engine oil, fuel filters & hydraulic cartridge replacement plan."}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Triple Sign-off Stamp Block */}
        <div className="grid grid-cols-3 border-2 border-black divide-x-2 divide-black text-xs mt-6">
          <div className="p-4 flex flex-col justify-between h-28">
            <span className="font-bold uppercase text-[10px] text-slate-600">
              ያዘጋጀው / PM Planning Officer
            </span>
            <div className="font-bold text-black border-b border-dotted border-black pb-1">
              Preventive Maintenance Coordinator
            </div>
            <div className="flex justify-between text-[10px] text-slate-600">
              <span>ፊርማ: ____________</span>
              <span>ቀን: ____________</span>
            </div>
          </div>

          <div className="p-4 flex flex-col justify-between h-28">
            <span className="font-bold uppercase text-[10px] text-slate-600">
              ያረጋገጠው / Workshop Superintendent
            </span>
            <div className="font-bold text-black border-b border-dotted border-black pb-1">
              Lead Workshop Mechanical Engineer
            </div>
            <div className="flex justify-between text-[10px] text-slate-600">
              <span>ፊርማ: ____________</span>
              <span>ቀን: ____________</span>
            </div>
          </div>

          <div className="p-4 flex flex-col justify-between h-28">
            <span className="font-bold uppercase text-[10px] text-slate-600">
              ያጸደቀው / Head, EAMD Division
            </span>
            <div className="font-bold text-black border-b border-dotted border-black pb-1">
              Equipment &amp; Asset Management Head
            </div>
            <div className="flex justify-between text-[10px] text-slate-600">
              <span>ፊርማ: ____________</span>
              <span>ቀን: ____________</span>
            </div>
          </div>
        </div>

        {/* Footer Audit Notice */}
        <div className="border-t border-black/40 pt-3 flex flex-col sm:flex-row justify-between items-center text-[10px] text-slate-600">
          <div className="flex items-center gap-2">
            <CompanyLogo size={16} className="rounded-full shadow-xs" />
            <span>Powered by AGA ERP • Specialized Construction ERP</span>
          </div>
          <div>Form Ref: OF/AGA/EAMD/074 • Issue № 1 • Official Preventive Maintenance Interval Schedule</div>
        </div>

      </div>
    </div>
  );
}

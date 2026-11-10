import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { ArrowLeft, Wrench, ShieldCheck, FileText, CheckCircle2 } from "lucide-react";
import { PrintButton } from "@/components/common/PrintButton";
import { formatDeterministicDate } from "@/lib/dateUtils";
import { CompanyLogo } from "@/components/common/CompanyLogo";
import { getCompanySettings } from "@/lib/companySettings";

export const dynamic = "force-dynamic";

export default async function OfficialOF025ReportPage() {
  const company = await getCompanySettings();
  const tools = await prisma.workshopToolControl.findMany({
    orderBy: { borrowedDate: "desc" },
  });

  const totalTools = tools.length;
  const borrowedTools = tools.filter((t) => t.status === "BORROWED").length;
  const returnedTools = tools.filter((t) => t.status === "RETURNED").length;
  const damagedTools = tools.filter((t) => t.status === "DAMAGED" || t.status === "LOST").length;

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
          <PrintButton label="Print OF/AGA/EAMD/025 Custody Log" className="bg-amber-600 hover:bg-amber-700" />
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
            <div className="text-base sm:text-lg font-extrabold uppercase tracking-wider text-amber-950 mt-1 border-t border-b border-black/30 py-0.5">
              የመፍቻ መቆጣጠሪያ ፎርም • Workshop Tools Controlling Form
            </div>
            <div className="text-[11px] font-semibold text-slate-700 mt-0.5">
              Heavy Pneumatic Tools, Diagnostic Testers &amp; Workshop Custody Register
            </div>
          </div>

          {/* Document Reference Block */}
          <div className="w-full sm:w-56 flex flex-col justify-between text-xs divide-y divide-black/60 shrink-0">
            <div className="p-2">
              <span className="text-[10px] text-slate-600 font-bold uppercase block">Document №:</span>
              <span className="font-mono font-extrabold text-sm text-black">OF/AGA/EAMD/025</span>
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
              <span className="text-[10px] text-slate-600 font-bold uppercase block">Location:</span>
              <span className="font-bold text-xs text-slate-900 uppercase">Central Depot Workshop</span>
            </div>
          </div>
        </div>

        {/* Telemetry KPI Badges */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
          <div className="border border-black p-2 bg-slate-50">
            <span className="text-[10px] text-slate-600 font-bold block uppercase">Total Tools Tracked</span>
            <span className="text-lg font-black text-black">{totalTools} Records</span>
          </div>
          <div className="border border-black p-2 bg-slate-50">
            <span className="text-[10px] text-slate-600 font-bold block uppercase">Currently Borrowed</span>
            <span className="text-lg font-black text-amber-900">{borrowedTools} In-Bay</span>
          </div>
          <div className="border border-black p-2 bg-slate-50">
            <span className="text-[10px] text-slate-600 font-bold block uppercase">Returned to Store</span>
            <span className="text-lg font-black text-emerald-900">{returnedTools} Safe</span>
          </div>
          <div className="border border-black p-2 bg-slate-50">
            <span className="text-[10px] text-slate-600 font-bold block uppercase">Damaged / Lost</span>
            <span className="text-lg font-black text-red-900">{damagedTools} Units</span>
          </div>
        </div>

        {/* Official Workshop Tools Register Table */}
        <div className="overflow-x-auto border-2 border-black">
          <table className="min-w-full text-xs text-left">
            <thead className="bg-slate-100 text-black font-bold uppercase tracking-wider border-b-2 border-black">
              <tr>
                <th className="py-2.5 px-3 border-r border-black">ተ.ቁ<br/><span className="text-[10px]">No</span></th>
                <th className="py-2.5 px-3 border-r border-black">የተመደበበት<br/><span className="text-[10px]">Assigned Workstation</span></th>
                <th className="py-2.5 px-3 border-r border-black">የመሣሪያው ዓይነት<br/><span className="text-[10px]">Tool Type / Model</span></th>
                <th className="py-2.5 px-3 border-r border-black">መለያ ኮድ<br/><span className="text-[10px]">Tool Code</span></th>
                <th className="py-2.5 px-3 border-r border-black">የወሰደው ሠራተኛ<br/><span className="text-[10px]">Recipient Employee</span></th>
                <th className="py-2.5 px-3 border-r border-black">የተወሰደበት ቀን<br/><span className="text-[10px]">Borrowed Date</span></th>
                <th className="py-2.5 px-3 border-r border-black">የተመለሰበት ቀን<br/><span className="text-[10px]">Returned Date</span></th>
                <th className="py-2.5 px-3 border-r border-black">ምርመራ<br/><span className="text-[10px]">Inspection / Remarks</span></th>
                <th className="py-2.5 px-3 text-center">ሁኔታ<br/><span className="text-[10px]">Status</span></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/60 font-medium">
              {tools.map((tool, idx) => (
                <tr key={tool.id} className="hover:bg-slate-50">
                  <td className="py-2 px-3 border-r border-black font-mono font-bold text-center">
                    {idx + 1}
                  </td>
                  <td className="py-2 px-3 border-r border-black uppercase font-semibold">
                    {tool.assignedWorkstation}
                  </td>
                  <td className="py-2 px-3 border-r border-black uppercase font-bold text-slate-900">
                    {tool.toolType}
                  </td>
                  <td className="py-2 px-3 border-r border-black font-mono font-bold text-slate-700 uppercase">
                    {tool.toolCode || "—"}
                  </td>
                  <td className="py-2 px-3 border-r border-black">
                    {tool.recipientEmployee}
                  </td>
                  <td className="py-2 px-3 border-r border-black font-mono">
                    {formatDeterministicDate(tool.borrowedDate)}
                  </td>
                  <td className="py-2 px-3 border-r border-black font-mono">
                    {tool.returnedDate ? formatDeterministicDate(tool.returnedDate) : "—"}
                  </td>
                  <td className="py-2 px-3 border-r border-black text-slate-700">
                    {tool.inspectionRemarks || "Normal wear and tear; verified upon return."}
                  </td>
                  <td className="py-2 px-3 text-center font-bold">
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider border ${
                        tool.status === "BORROWED"
                          ? "bg-amber-100 text-amber-900 border-amber-300"
                          : tool.status === "DAMAGED"
                          ? "bg-red-100 text-red-900 border-red-300"
                          : "bg-emerald-100 text-emerald-900 border-emerald-300"
                      }`}
                    >
                      {tool.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Dual Sign-off Stamp Block */}
        <div className="grid grid-cols-2 border-2 border-black divide-x-2 divide-black text-xs mt-6">
          <div className="p-4 flex flex-col justify-between h-28">
            <span className="font-bold uppercase text-[10px] text-slate-600">
              የመሣሪያ ያዥ / Tool Room Custodian (Storekeeper)
            </span>
            <div className="font-bold text-black border-b border-dotted border-black pb-1">
              Custody Officer: Central Workshop Depot
            </div>
            <div className="flex justify-between text-[10px] text-slate-600">
              <span>ፊርማ / Signature: __________________</span>
              <span>ቀን / Date: __________________</span>
            </div>
          </div>

          <div className="p-4 flex flex-col justify-between h-28">
            <span className="font-bold uppercase text-[10px] text-slate-600">
              የጥገና ኃላፊ / Workshop Maintenance Head (EAMD)
            </span>
            <div className="font-bold text-black border-b border-dotted border-black pb-1">
              Supervising Engineer: Mechanical Bay
            </div>
            <div className="flex justify-between text-[10px] text-slate-600">
              <span>ፊርማ / Signature: __________________</span>
              <span>ቀን / Date: __________________</span>
            </div>
          </div>
        </div>

        {/* Footer Audit Notice */}
        <div className="border-t border-black/40 pt-3 flex flex-col sm:flex-row justify-between items-center text-[10px] text-slate-600">
          <div className="flex items-center gap-2">
            <CompanyLogo size={16} className="rounded-full shadow-xs" />
            <span>Powered by AGA ERP • Specialized Construction ERP</span>
          </div>
          <div>Form Ref: OF/AGA/EAMD/025 • Issue № 1 • Workshop Tool Custody Controlling Register</div>
        </div>

      </div>
    </div>
  );
}

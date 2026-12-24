import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { ArrowLeft, Wrench, Truck, Car, ShieldCheck, FileText, Download } from "lucide-react";
import { PrintButton } from "@/components/common/PrintButton";
import { formatDeterministicDate } from "@/lib/dateUtils";
import { formatEthiopianDate } from "@/lib/ethiopianCalendar";
import { CompanyLogo } from "@/components/common/CompanyLogo";
import { getCompanySettings } from "@/lib/companySettings";

export const dynamic = "force-dynamic";

export default async function OfficialOF030ReportPage() {
  const company = await getCompanySettings();
  const reports = await prisma.equipmentBreakdownReport.findMany({
    orderBy: [{ category: "asc" }, { id: "asc" }],
    include: {
      equipment: true,
    },
  });

  const earthMoving = reports.filter((r) => r.category === "EARTH_MOVING");
  const dumpTrucks = reports.filter((r) => r.category === "DUMP_TRUCK");
  const lightVehicles = reports.filter((r) => r.category === "LIGHT_VEHICLE");

  const totalDown = reports.length;
  const underMaintenance = reports.filter((r) => r.repairStatus.toUpperCase().includes("UNDER") || r.repairStatus.toUpperCase().includes("MAINT")).length;
  const inProforma = reports.filter((r) => r.repairStatus.toUpperCase().includes("PROFORMA")).length;
  const waitingPartsOrDown = reports.filter((r) => r.repairStatus.toUpperCase() === "DOWN").length;

  return (
    <div className="min-h-screen bg-slate-100 dark:bg-slate-900 text-slate-900 dark:text-slate-100 p-4 sm:p-6 print:p-0 print:bg-white print:text-black">
      {/* Top Nav / Actions (hidden in print) */}
      <div className="max-w-6xl mx-auto mb-4 flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link
          href="/equipment/maintenance"
          className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 dark:text-slate-300 hover:text-blue-600 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Equipment Maintenance
        </Link>
        <div className="flex items-center gap-2">
          <PrintButton label="Print OF/AGA/EAMD/030 Report" className="bg-emerald-600 hover:bg-emerald-700" />
        </div>
      </div>

      {/* Main Printable Document Canvas */}
      <div className="max-w-6xl mx-auto bg-white text-black p-6 sm:p-8 rounded-lg shadow border border-slate-200 print:border-none print:shadow-none print:p-0 print:max-w-none">
        
        {/* ISO 3-Column Header */}
        <div className="border-2 border-black flex flex-col sm:flex-row divide-y-2 sm:divide-y-0 sm:divide-x-2 divide-black mb-4">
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
            <div className="text-base sm:text-lg font-extrabold uppercase tracking-wider text-blue-950 mt-1 border-t border-b border-black/30 py-0.5">
              Maintenance Report • የጥገና ሪፖርት
            </div>
            <div className="text-[11px] font-semibold text-slate-700 mt-0.5">
              Equipment &amp; Asset Management Department (EAMD)
            </div>
          </div>

          {/* Document Reference Block */}
          <div className="w-full sm:w-56 flex flex-col justify-between text-xs divide-y divide-black/60 shrink-0">
            <div className="p-2">
              <span className="text-[10px] text-slate-600 font-bold uppercase block">Document №:</span>
              <span className="font-mono font-extrabold text-sm text-black">OF/AGA/EAMD/030</span>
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
              <span className="text-[10px] text-slate-600 font-bold uppercase block">Report Date:</span>
              <span className="font-mono font-bold text-xs text-black block">
                {formatEthiopianDate(new Date(), "short")}
              </span>
              <span className="font-mono text-[10px] text-slate-600">
                {formatDeterministicDate(new Date())} (G.C.)
              </span>
            </div>
          </div>
        </div>

        {/* Executive Telemetry Summary (Screen & Print) */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-4 text-xs">
          <div className="border border-black p-2 bg-slate-50">
            <span className="text-[10px] text-slate-600 font-bold block uppercase">Total Fleet Down</span>
            <span className="text-lg font-black text-black">{totalDown} Units</span>
          </div>
          <div className="border border-black p-2 bg-slate-50">
            <span className="text-[10px] text-slate-600 font-bold block uppercase">Earth Moving &amp; Plant</span>
            <span className="text-lg font-black text-blue-900">{earthMoving.length} Units</span>
          </div>
          <div className="border border-black p-2 bg-slate-50">
            <span className="text-[10px] text-slate-600 font-bold block uppercase">Dump Trucks</span>
            <span className="text-lg font-black text-amber-900">{dumpTrucks.length} Units</span>
          </div>
          <div className="border border-black p-2 bg-slate-50">
            <span className="text-[10px] text-slate-600 font-bold block uppercase">Light Vehicles</span>
            <span className="text-lg font-black text-emerald-900">{lightVehicles.length} Units</span>
          </div>
        </div>

        {/* Section 1: Earth Moving Machine and Plant */}
        <div className="mb-5">
          <div className="bg-slate-800 text-white font-bold text-xs px-3 py-1.5 flex items-center justify-between border-t-2 border-l-2 border-r-2 border-black">
            <span className="tracking-wider uppercase flex items-center gap-1.5">
              <Wrench className="w-3.5 h-3.5 text-amber-400" />
              EARTH MOVING MACHINE AND PLANT (የከባድ ማሽነሪዎችና ፕላንት)
            </span>
            <span className="text-[11px] font-mono">{earthMoving.length} Records</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-[11px] border-collapse border border-black">
              <thead>
                <tr className="bg-slate-200 border-b border-black text-left font-bold text-black">
                  <th className="border border-black p-1 text-center w-8">No</th>
                  <th className="border border-black p-1">Equipment Type</th>
                  <th className="border border-black p-1 text-center w-10">QTY</th>
                  <th className="border border-black p-1">PLATE No / SN</th>
                  <th className="border border-black p-1">DOWN DATE</th>
                  <th className="border border-black p-1">REASON OF DOWN</th>
                  <th className="border border-black p-1">ACTION TAKEN</th>
                  <th className="border border-black p-1">LOCATION</th>
                  <th className="border border-black p-1 text-center">REPAIR STATUS</th>
                  <th className="border border-black p-1 text-center">FINISHED DATE</th>
                </tr>
              </thead>
              <tbody>
                {earthMoving.map((r, idx) => (
                  <tr key={r.id} className="border-b border-black/40 hover:bg-slate-50">
                    <td className="border border-black p-1 text-center font-bold">{idx + 1}</td>
                    <td className="border border-black p-1 font-semibold">{r.equipmentType}</td>
                    <td className="border border-black p-1 text-center font-mono">1</td>
                    <td className="border border-black p-1 font-mono font-bold text-blue-950">{r.plateNo}</td>
                    <td className="border border-black p-1 font-mono">{r.downDateStr || formatDeterministicDate(r.downDate)}</td>
                    <td className="border border-black p-1">{r.reasonOfDown}</td>
                    <td className="border border-black p-1 uppercase">{r.actionTaken}</td>
                    <td className="border border-black p-1 font-medium">{r.location}</td>
                    <td className="border border-black p-1 text-center uppercase font-bold text-[10px]">
                      <span className={`px-1.5 py-0.5 rounded border ${
                        r.repairStatus.toUpperCase() === "PROFORMA"
                          ? "bg-amber-100 text-amber-900 border-amber-300"
                          : r.repairStatus.toUpperCase() === "REPAIRED"
                          ? "bg-emerald-100 text-emerald-900 border-emerald-300"
                          : "bg-red-50 text-red-900 border-red-200"
                      }`}>
                        {r.repairStatus}
                      </span>
                    </td>
                    <td className="border border-black p-1 text-center font-mono text-slate-500">
                      {r.finishedDate ? formatDeterministicDate(r.finishedDate) : "-"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Section 2: Dump Truck */}
        <div className="mb-5">
          <div className="bg-slate-800 text-white font-bold text-xs px-3 py-1.5 flex items-center justify-between border-t-2 border-l-2 border-r-2 border-black">
            <span className="tracking-wider uppercase flex items-center gap-1.5">
              <Truck className="w-3.5 h-3.5 text-amber-400" />
              DUMP TRUCK (የገላባጭና የውሃ ቦቴ መኪኖች)
            </span>
            <span className="text-[11px] font-mono">{dumpTrucks.length} Records</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-[11px] border-collapse border border-black">
              <thead>
                <tr className="bg-slate-200 border-b border-black text-left font-bold text-black">
                  <th className="border border-black p-1 text-center w-8">No</th>
                  <th className="border border-black p-1">Equipment Type</th>
                  <th className="border border-black p-1 text-center w-10">QTY</th>
                  <th className="border border-black p-1">PLATE No / SN</th>
                  <th className="border border-black p-1">DOWN DATE</th>
                  <th className="border border-black p-1">REASON OF DOWN</th>
                  <th className="border border-black p-1">ACTION TAKEN</th>
                  <th className="border border-black p-1">PROJECT</th>
                  <th className="border border-black p-1 text-center">REPAIR STATUS</th>
                  <th className="border border-black p-1 text-center">FINISHED DATE</th>
                </tr>
              </thead>
              <tbody>
                {dumpTrucks.map((r, idx) => (
                  <tr key={r.id} className="border-b border-black/40 hover:bg-slate-50">
                    <td className="border border-black p-1 text-center font-bold">{idx + 1}</td>
                    <td className="border border-black p-1 font-semibold">{r.equipmentType}</td>
                    <td className="border border-black p-1 text-center font-mono">1</td>
                    <td className="border border-black p-1 font-mono font-bold text-blue-950">{r.plateNo}</td>
                    <td className="border border-black p-1 font-mono">{r.downDateStr || formatDeterministicDate(r.downDate)}</td>
                    <td className="border border-black p-1">{r.reasonOfDown}</td>
                    <td className="border border-black p-1 uppercase">{r.actionTaken}</td>
                    <td className="border border-black p-1 font-medium">{r.location}</td>
                    <td className="border border-black p-1 text-center uppercase font-bold text-[10px]">
                      <span className="px-1.5 py-0.5 rounded border bg-red-50 text-red-900 border-red-200">
                        {r.repairStatus}
                      </span>
                    </td>
                    <td className="border border-black p-1 text-center font-mono text-slate-500">
                      {r.finishedDate ? formatDeterministicDate(r.finishedDate) : "-"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Section 3: Light Vehicles */}
        <div className="mb-6">
          <div className="bg-slate-800 text-white font-bold text-xs px-3 py-1.5 flex items-center justify-between border-t-2 border-l-2 border-r-2 border-black">
            <span className="tracking-wider uppercase flex items-center gap-1.5">
              <Car className="w-3.5 h-3.5 text-amber-400" />
              LIGHT VEHICLES (ቀላል ተሽከርካሪዎች)
            </span>
            <span className="text-[11px] font-mono">{lightVehicles.length} Records</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-[11px] border-collapse border border-black">
              <thead>
                <tr className="bg-slate-200 border-b border-black text-left font-bold text-black">
                  <th className="border border-black p-1 text-center w-8">No</th>
                  <th className="border border-black p-1">Equipment Type</th>
                  <th className="border border-black p-1 text-center w-10">QTY</th>
                  <th className="border border-black p-1">PLATE No / SN</th>
                  <th className="border border-black p-1">DOWN DATE</th>
                  <th className="border border-black p-1">REASON OF DOWN</th>
                  <th className="border border-black p-1">ACTION TAKEN</th>
                  <th className="border border-black p-1">PROJECT</th>
                  <th className="border border-black p-1 text-center">REPAIR STATUS</th>
                  <th className="border border-black p-1 text-center">FINISHED DATE</th>
                </tr>
              </thead>
              <tbody>
                {lightVehicles.map((r, idx) => (
                  <tr key={r.id} className="border-b border-black/40 hover:bg-slate-50">
                    <td className="border border-black p-1 text-center font-bold">{idx + 1}</td>
                    <td className="border border-black p-1 font-semibold">{r.equipmentType}</td>
                    <td className="border border-black p-1 text-center font-mono">1</td>
                    <td className="border border-black p-1 font-mono font-bold text-blue-950">{r.plateNo}</td>
                    <td className="border border-black p-1 font-mono">{r.downDateStr || formatDeterministicDate(r.downDate)}</td>
                    <td className="border border-black p-1">{r.reasonOfDown}</td>
                    <td className="border border-black p-1 uppercase">{r.actionTaken}</td>
                    <td className="border border-black p-1 font-medium">{r.location}</td>
                    <td className="border border-black p-1 text-center uppercase font-bold text-[10px]">
                      <span className={`px-1.5 py-0.5 rounded border ${
                        r.repairStatus.toUpperCase() === "PURCHASE"
                          ? "bg-amber-100 text-amber-900 border-amber-300"
                          : "bg-blue-50 text-blue-900 border-blue-200"
                      }`}>
                        {r.repairStatus}
                      </span>
                    </td>
                    <td className="border border-black p-1 text-center font-mono text-slate-500">
                      {r.finishedDate ? formatDeterministicDate(r.finishedDate) : "-"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* 3-Column Sign-off Authorization Stamp Matrix */}
        <div className="border-2 border-black grid grid-cols-1 sm:grid-cols-3 divide-y-2 sm:divide-y-0 sm:divide-x-2 divide-black text-xs">
          {/* Column 1: Prepared By */}
          <div className="p-3 flex flex-col justify-between h-28 bg-slate-50/50">
            <div>
              <div className="font-extrabold uppercase text-[10px] text-slate-600">PREPARED BY (ያዘጋጀው):</div>
              <div className="font-bold text-black mt-1">Workshop Maintenance Inspector</div>
              <div className="text-[10px] text-slate-500">EAMD Central Workshop</div>
            </div>
            <div className="border-t border-black/40 pt-1 flex justify-between items-end">
              <span className="text-[10px] text-slate-500">Sign / Date: _________________</span>
            </div>
          </div>

          {/* Column 2: Checked By */}
          <div className="p-3 flex flex-col justify-between h-28 bg-slate-50/50">
            <div>
              <div className="font-extrabold uppercase text-[10px] text-slate-600">CHECKED BY (ያረጋገጠው):</div>
              <div className="font-bold text-black mt-1">Equipment Maintenance Lead Eng.</div>
              <div className="text-[10px] text-slate-500">Fleet &amp; Heavy Plant Operations</div>
            </div>
            <div className="border-t border-black/40 pt-1 flex justify-between items-end">
              <span className="text-[10px] text-slate-500">Sign / Date: _________________</span>
            </div>
          </div>

          {/* Column 3: Approved By */}
          <div className="p-3 flex flex-col justify-between h-28 bg-slate-50/50">
            <div>
              <div className="font-extrabold uppercase text-[10px] text-slate-600">APPROVED BY (ያፀደቀው):</div>
              <div className="font-bold text-black mt-1">EAMD Department Manager</div>
              <div className="text-[10px] text-slate-500">Plant &amp; Fleet Operations</div>
            </div>
            <div className="border-t border-black/40 pt-1 flex justify-between items-end">
              <span className="text-[10px] text-slate-500">Sign / Date: _________________</span>
            </div>
          </div>
        </div>

        {/* Footer Audit Stamp */}
        <div className="mt-4 pt-2 border-t border-slate-300 flex justify-between items-center text-[10px] text-slate-500">
          <div className="flex items-center gap-2">
            <CompanyLogo size={16} className="rounded-full shadow-xs" />
            <span>Powered by AGA ERP • Specialized Construction ERP</span>
          </div>
          <span className="font-mono">Document: OF/AGA/EAMD/030 • Rev: 01</span>
        </div>
      </div>
    </div>
  );
}

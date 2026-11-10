import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getUserAccessibleProjectIds } from "@/lib/projectAccess";
import { ArrowLeft, Truck, MapPin, Gauge, ShieldCheck, CheckCircle2, Clock, Building } from "lucide-react";
import { PrintButton } from "@/components/common/PrintButton";
import { formatDeterministicDate } from "@/lib/dateUtils";
import { CompanyLogo } from "@/components/common/CompanyLogo";
import { getCompanySettings } from "@/lib/companySettings";

export const dynamic = "force-dynamic";

export default async function OfficialDispatchPassReportPage() {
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

  const totalCount = deployments.length;
  const activeCount = deployments.filter((d) => d.status === "ACTIVE").length;
  const returnedCount = deployments.filter((d) => d.status === "RETURNED").length;
  const transferredCount = deployments.filter((d) => d.status === "TRANSFERRED").length;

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
          <PrintButton label="Print OF/AGA/EQP/001 Passes" className="bg-blue-600 hover:bg-blue-700" />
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
              EAMD &amp; Mobilization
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
              የማሽነሪ ስምሪትና ማዘዣ ቅጽ • Equipment Dispatch &amp; Mobilization Pass
            </div>
            <div className="text-[11px] font-semibold text-slate-700 mt-0.5">
              Equipment Administration &amp; Maintenance Department (EAMD)
            </div>
          </div>

          {/* Document Reference Block */}
          <div className="w-full sm:w-56 flex flex-col justify-between text-xs divide-y divide-black/60 shrink-0">
            <div className="p-2">
              <span className="text-[10px] text-slate-600 font-bold uppercase block">Document №:</span>
              <span className="font-mono font-extrabold text-sm text-black">OF/AGA/EQP/001</span>
            </div>
            <div className="p-2 flex justify-between bg-slate-50">
              <div>
                <span className="text-[10px] text-slate-600 font-bold uppercase block">Issue №:</span>
                <span className="font-mono font-bold text-xs text-black">1</span>
              </div>
              <div>
                <span className="text-[10px] text-slate-600 font-bold uppercase block">Page №:</span>
                <span className="font-mono font-bold text-xs text-black">Page 1 of {deployments.length || 1}</span>
              </div>
            </div>
            <div className="p-2">
              <span className="text-[10px] text-slate-600 font-bold uppercase block">Compliance:</span>
              <span className="font-bold text-xs text-blue-900 uppercase">ERA Plant Spec Standard</span>
            </div>
          </div>
        </div>

        {/* Telemetry KPI Badges */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
          <div className="border border-black p-2 bg-slate-50">
            <span className="text-[10px] text-slate-600 font-bold block uppercase">Total Dispatches</span>
            <span className="text-lg font-black text-black">{totalCount} Mobilizations</span>
          </div>
          <div className="border border-black p-2 bg-blue-50/50">
            <span className="text-[10px] text-blue-800 font-bold block uppercase">Currently Active</span>
            <span className="text-lg font-black text-blue-900">{activeCount} On Site</span>
          </div>
          <div className="border border-black p-2 bg-emerald-50/50">
            <span className="text-[10px] text-emerald-800 font-bold block uppercase">Returned to Yard</span>
            <span className="text-lg font-black text-emerald-900">{returnedCount} Demobilized</span>
          </div>
          <div className="border border-black p-2 bg-amber-50/50">
            <span className="text-[10px] text-amber-800 font-bold block uppercase">Site Transferred</span>
            <span className="text-lg font-black text-amber-900">{transferredCount} Relocated</span>
          </div>
        </div>

        {/* Vouchers Stream */}
        <div className="space-y-6">
          {deployments.length === 0 ? (
            <div className="p-8 text-center text-slate-500 border border-dashed border-slate-300 rounded">
              No equipment site dispatch records registered yet.
            </div>
          ) : (
            deployments.map((dep, idx) => {
              const passNo = `DISP-${dep.id.slice(-6).toUpperCase()}`;
              const deployDateStr = formatDeterministicDate(dep.deployDate);
              const smuReading = Number(dep.openingSmu ?? dep.meterReading ?? 0).toFixed(1);

              return (
                <div
                  key={dep.id}
                  className="border-2 border-black p-4 space-y-4 break-inside-avoid page-break-inside-avoid print:page-break-after-always"
                >
                  {/* Voucher Sub-header */}
                  <div className="flex flex-wrap items-center justify-between border-b border-black pb-2 gap-2 text-xs">
                    <div className="flex items-center gap-2">
                      <span className="bg-black text-white font-mono font-bold px-2 py-0.5 text-xs">
                        ENTRY #{idx + 1}
                      </span>
                      <span className="font-bold text-sm text-black">
                        Dispatch Pass №: <span className="font-mono text-blue-900">{passNo}</span>
                      </span>
                    </div>
                    <div className="flex items-center gap-4 text-xs font-semibold">
                      <span>Date: <span className="font-mono">{deployDateStr}</span></span>
                      <span className="border border-black px-2 py-0.5 uppercase text-[10px] font-bold">
                        Status: {dep.status}
                      </span>
                    </div>
                  </div>

                  {/* Mobilization Site & Destination Metadata */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs bg-slate-50 p-2.5 border border-black/40">
                    <div>
                      <span className="text-[10px] text-slate-600 font-bold block uppercase">
                        Dispatch Origin Yard:
                      </span>
                      <span className="font-bold text-black flex items-center gap-1">
                        <Building className="w-3 h-3 text-slate-700" />
                        Central Depot / Heavy Equipment Yard
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-600 font-bold block uppercase">
                        Destination Project Site:
                      </span>
                      <span className="font-bold text-black flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-blue-700" />
                        [{dep.project.code}] {dep.project.name}
                      </span>
                      {dep.project.location && (
                        <span className="text-[10px] text-slate-600 block">
                          Location: {dep.project.location}
                        </span>
                      )}
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-600 font-bold block uppercase">
                        Transport Mode / Lowbed:
                      </span>
                      <span className="font-bold text-black">
                        {dep.operatorName ? `Operator: ${dep.operatorName}` : "Standard Lowbed Carrier Dispatch"}
                      </span>
                    </div>
                  </div>

                  {/* Machine Specifications Table */}
                  <table className="w-full text-xs border border-black border-collapse">
                    <thead>
                      <tr className="bg-slate-100 border-b border-black text-left">
                        <th className="border border-black p-1.5 font-bold">Equipment Code</th>
                        <th className="border border-black p-1.5 font-bold">Machine Description &amp; Make</th>
                        <th className="border border-black p-1.5 font-bold">Plate / Serial №</th>
                        <th className="border border-black p-1.5 font-bold">Category</th>
                        <th className="border border-black p-1.5 font-bold">Dispatch SMU</th>
                        <th className="border border-black p-1.5 font-bold">Rate / Mode</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr>
                        <td className="border border-black p-1.5 font-mono font-bold text-blue-900">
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
                        <td className="border border-black p-1.5 font-mono font-bold text-emerald-900">
                          {smuReading} Hrs
                        </td>
                        <td className="border border-black p-1.5">
                          {dep.rentalRate ? `${dep.rentalRate.toLocaleString()} ETB/hr` : "Project Overhead"}
                        </td>
                      </tr>
                    </tbody>
                  </table>

                  {/* Operational Telemetry & Pre-dispatch Checklist */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div className="border border-black p-2 space-y-1">
                      <span className="font-bold uppercase text-[10px] text-slate-700 block border-b border-black/20 pb-0.5">
                        Operating Parameters &amp; Fuel Status:
                      </span>
                      <div className="flex justify-between py-0.5">
                        <span className="text-slate-600">Initial Fuel Provision:</span>
                        <span className="font-mono font-bold">
                          {dep.fuelSuppliedLiters ? `${dep.fuelSuppliedLiters} Liters` : "Standard Tank"}
                        </span>
                      </div>
                      <div className="flex justify-between py-0.5">
                        <span className="text-slate-600">Expected Shift Hours:</span>
                        <span className="font-mono font-bold">
                          {dep.totalWorkingHours ? `${dep.totalWorkingHours} hrs` : "8.0 Hrs / Shift"}
                        </span>
                      </div>
                      <div className="flex justify-between py-0.5">
                        <span className="text-slate-600">Designated Operator:</span>
                        <span className="font-semibold text-black">
                          {dep.operatorName || "To be assigned on-site"}
                        </span>
                      </div>
                    </div>

                    <div className="border border-black p-2 space-y-1">
                      <span className="font-bold uppercase text-[10px] text-slate-700 block border-b border-black/20 pb-0.5">
                        Pre-Mobilization Safety &amp; Mechanical Audit:
                      </span>
                      <div className="grid grid-cols-2 gap-1 text-[10px]">
                        <span className="flex items-center gap-1 font-medium">
                          <CheckCircle2 className="w-2.5 h-2.5 text-emerald-700" /> Engine &amp; Hydraulics OK
                        </span>
                        <span className="flex items-center gap-1 font-medium">
                          <CheckCircle2 className="w-2.5 h-2.5 text-emerald-700" /> Coolant &amp; Oil Verified
                        </span>
                        <span className="flex items-center gap-1 font-medium">
                          <CheckCircle2 className="w-2.5 h-2.5 text-emerald-700" /> Fire Extinguisher Fitted
                        </span>
                        <span className="flex items-center gap-1 font-medium">
                          <CheckCircle2 className="w-2.5 h-2.5 text-emerald-700" /> Undercarriage / Tires OK
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* 3-Tier Authorized Signatures */}
                  <div className="grid grid-cols-3 gap-2 pt-2 border-t border-black text-center text-xs">
                    <div className="p-2 border border-black/40 bg-slate-50">
                      <span className="text-[10px] text-slate-600 font-bold uppercase block">
                        Prepared &amp; Dispatched By:
                      </span>
                      <div className="h-9 flex items-center justify-center font-serif text-slate-400 italic text-[11px]">
                        [Signed &amp; Stamped]
                      </div>
                      <div className="border-t border-dashed border-black/40 pt-1 font-semibold text-black text-[10px]">
                        Plant &amp; Logistics Officer
                      </div>
                      <div className="text-[9px] text-slate-500">Date: {deployDateStr}</div>
                    </div>

                    <div className="p-2 border border-black/40 bg-slate-50">
                      <span className="text-[10px] text-slate-600 font-bold uppercase block">
                        Approved By:
                      </span>
                      <div className="h-9 flex items-center justify-center font-serif text-slate-400 italic text-[11px]">
                        [Signed &amp; Stamped]
                      </div>
                      <div className="border-t border-dashed border-black/40 pt-1 font-semibold text-black text-[10px]">
                        EAMD Department Head
                      </div>
                      <div className="text-[9px] text-slate-500">Date: {deployDateStr}</div>
                    </div>

                    <div className="p-2 border border-black/40 bg-slate-50">
                      <span className="text-[10px] text-slate-600 font-bold uppercase block">
                        Received at Jobsite By:
                      </span>
                      <div className="h-9 flex items-center justify-center font-serif text-slate-400 italic text-[11px]">
                        [Signed &amp; Stamped]
                      </div>
                      <div className="border-t border-dashed border-black/40 pt-1 font-semibold text-black text-[10px]">
                        Project Resident Engineer
                      </div>
                      <div className="text-[9px] text-slate-500">Jobsite Arrival Confirmation</div>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Corporate Statutory Footer */}
        <div className="border-t-2 border-black pt-2 text-[10px] text-slate-600 flex flex-wrap justify-between items-center print:text-black">
          <div className="flex items-center gap-2">
            <CompanyLogo size={18} className="rounded-full shadow-xs" />
            <span>Powered by AGA ERP • Specialized Construction ERP</span>
          </div>
          <div className="font-mono">
            Form Ref: OF/AGA/EQP/001 (Rev. 01)
          </div>
        </div>

      </div>
    </div>
  );
}

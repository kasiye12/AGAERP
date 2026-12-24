import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { ArrowLeft, Wrench, Truck, ShieldCheck, Gauge, Clock, Layers, Fuel, DollarSign, Zap } from "lucide-react";
import { PrintButton } from "@/components/common/PrintButton";
import { CompanyLogo } from "@/components/common/CompanyLogo";
import { getCompanySettings } from "@/lib/companySettings";
import { formatPartsListSummary } from "@/lib/cannibalizationUtils";
import { formatEthiopianDate } from "@/lib/ethiopianCalendar";

export const dynamic = "force-dynamic";

interface Props {
  searchParams: Promise<{
    period?: string;
    projectId?: string;
  }>;
}

export default async function EquipmentPrintDossierPage({ searchParams }: Props) {
  const { period = "monthly", projectId } = await searchParams;
  const company = await getCompanySettings();

  const periodUpper = period.toUpperCase();
  const periodTitle =
    periodUpper === "WEEKLY"
      ? "WEEKLY CONTRACTUAL & OPERATIONAL REPORT (የሳምንት መደበኛ ሪፖርት)"
      : periodUpper === "ANNUAL"
      ? "ANNUAL FLEET PERFORMANCE & AUDIT REPORT (የዓመት አጠቃላይ ኦዲት ሪፖርት)"
      : "MONTHLY DIVISION PERFORMANCE REPORT (የወር አጠቃላይ የስራ ክንውን ሪፖርት)";

  // Date threshold
  const now = new Date();
  const cutoff = new Date();
  if (periodUpper === "WEEKLY") {
    cutoff.setDate(cutoff.getDate() - 7);
  } else if (periodUpper === "ANNUAL") {
    cutoff.setFullYear(cutoff.getFullYear() - 1);
  } else {
    cutoff.setMonth(cutoff.getMonth() - 1);
  }

  // Fetch relevant EAMD data
  const [
    equipments,
    jobCards,
    breakdowns,
    pmSchedules,
    cannibalizations,
    accidents,
    tireLogs,
    serviceTrips,
    shiftLogs,
    selectedProjectData,
  ] = await Promise.all([
    prisma.equipment.findMany({
      where: projectId
        ? { deployments: { some: { projectId, status: "ACTIVE" } } }
        : undefined,
      orderBy: { equipmentCode: "asc" },
      include: {
        deployments: {
          where: { status: "ACTIVE" },
          take: 1,
          include: { project: true },
        },
      },
    }),
    prisma.jobCard.findMany({
      where: { issueDate: { gte: cutoff } },
      orderBy: { issueDate: "desc" },
      include: { equipment: true, vehicle: true },
    }),
    prisma.equipmentBreakdownReport.findMany({
      where: { downDate: { gte: cutoff } },
      orderBy: { downDate: "desc" },
    }),
    prisma.preventiveMaintenanceSchedule.findMany({
      orderBy: { itemNo: "asc" },
    }),
    prisma.cannibalizationRecord.findMany({
      where: { requestDate: { gte: cutoff } },
      orderBy: { requestDate: "desc" },
    }),
    prisma.equipmentAccident.findMany({
      where: {
        accidentDate: { gte: cutoff },
        ...(projectId ? { projectId } : {}),
      },
      orderBy: { accidentDate: "desc" },
      include: { project: true },
    }),
    prisma.equipmentTireLog.findMany({
      where: { createdAt: { gte: cutoff } },
      orderBy: { createdAt: "desc" },
    }),
    prisma.serviceVehicleRoster.findMany({
      where: { date: { gte: cutoff } },
      orderBy: { date: "desc" },
    }),
    prisma.equipmentShiftLog.findMany({
      where: {
        logDate: { gte: cutoff },
        ...(projectId ? { projectId } : {}),
      },
      include: { equipment: true, project: true },
    }),
    projectId ? prisma.project.findUnique({ where: { id: projectId } }) : null,
  ]);

  // Aggregate Metrics
  const totalFleet = equipments.length;
  const availableCount = equipments.filter((e) => e.status === "AVAILABLE").length;
  const deployedCount = equipments.filter((e) => e.status === "DEPLOYED").length;
  const maintenanceCount = equipments.filter((e) => e.status === "MAINTENANCE").length;

  const totalWorkingHrs = shiftLogs.reduce((acc, l) => acc + Number(l.workingHours || 0), 0);
  const totalIdleHrs = shiftLogs.reduce((acc, l) => acc + Number(l.idleHours || 0), 0);
  const totalBreakdownHrs = shiftLogs.reduce((acc, l) => acc + Number(l.breakdownHours || 0), 0);
  const totalFuelLiters = shiftLogs.reduce((acc, l) => acc + Number(l.fuelLiters || 0), 0);

  const operatingTotal = totalWorkingHrs + totalBreakdownHrs;
  const availabilityRate =
    operatingTotal > 0
      ? ((totalWorkingHrs / operatingTotal) * 100).toFixed(1)
      : totalFleet > 0
      ? (((totalFleet - maintenanceCount) / totalFleet) * 100).toFixed(1)
      : "0.0";
  const utilizationTotal = totalWorkingHrs + totalIdleHrs + totalBreakdownHrs;
  const utilizationRate =
    utilizationTotal > 0
      ? ((totalWorkingHrs / utilizationTotal) * 100).toFixed(1)
      : totalFleet > 0
      ? ((deployedCount / totalFleet) * 100).toFixed(1)
      : "0.0";

  const totalLaborCost = jobCards.reduce((acc, j) => acc + Number(j.laborCost || 0), 0);
  const totalPartsCost = jobCards.reduce((acc, j) => acc + Number(j.partsCost || 0), 0);
  const totalOutsourceCost = jobCards.reduce((acc, j) => acc + Number(j.outsourcedCost || 0), 0);
  const totalMaintenanceCost = totalLaborCost + totalPartsCost + totalOutsourceCost;

  return (
    <div className="min-h-screen bg-slate-100 dark:bg-slate-900 text-slate-900 dark:text-slate-100 p-4 sm:p-6 print:p-0 print:bg-white print:text-black font-sans">
      {/* Top Controls (Hidden in Print) */}
      <div className="max-w-5xl mx-auto mb-4 flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link
          href="/equipment/reports"
          className="inline-flex items-center gap-2 text-xs font-bold text-slate-600 dark:text-slate-300 hover:text-blue-600 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Equipment Reports & Command Center
        </Link>
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg p-0.5 text-xs font-semibold">
            <Link
              href={`/equipment/reports/print?period=weekly${projectId ? `&projectId=${projectId}` : ""}`}
              className={`px-2.5 py-1 rounded-md ${periodUpper === "WEEKLY" ? "bg-blue-600 text-white" : "text-slate-600 dark:text-slate-300"}`}
            >
              Weekly
            </Link>
            <Link
              href={`/equipment/reports/print?period=monthly${projectId ? `&projectId=${projectId}` : ""}`}
              className={`px-2.5 py-1 rounded-md ${periodUpper === "MONTHLY" ? "bg-blue-600 text-white" : "text-slate-600 dark:text-slate-300"}`}
            >
              Monthly
            </Link>
            <Link
              href={`/equipment/reports/print?period=annual${projectId ? `&projectId=${projectId}` : ""}`}
              className={`px-2.5 py-1 rounded-md ${periodUpper === "ANNUAL" ? "bg-blue-600 text-white" : "text-slate-600 dark:text-slate-300"}`}
            >
              Annual
            </Link>
          </div>
          <PrintButton label="Print Official EAMD Dossier" className="bg-emerald-600 hover:bg-emerald-700 text-xs py-1.5" />
        </div>
      </div>

      {/* Main A4 Printable Document Container */}
      <div className="max-w-5xl mx-auto bg-white text-black p-6 sm:p-8 rounded-lg shadow-sm border border-slate-200 print:border-none print:shadow-none print:p-0 print:max-w-none space-y-5">
        
        {/* ISO 3-Column Formal Header */}
        <div className="border-2 border-black flex flex-col sm:flex-row divide-y-2 sm:divide-y-0 sm:divide-x-2 divide-black">
          {/* Logo / Company Emblem */}
          <div className="p-3 w-full sm:w-44 flex flex-col items-center justify-center text-center bg-slate-50 shrink-0">
            <CompanyLogo size={52} className="mb-1" />
            <div className="font-extrabold text-[10px] tracking-wider text-black leading-tight">
              {company.companyNameEn}
            </div>
            <div className="text-[9px] text-slate-600 font-semibold mt-0.5">
              EAMD DIVISION
            </div>
          </div>

          {/* Bilingual Corporate Header */}
          <div className="flex-1 p-3 text-center flex flex-col justify-center">
            <div className="text-base sm:text-lg font-bold font-serif text-black leading-snug">
              {company.companyNameAm}
            </div>
            <div className="text-xs sm:text-sm font-bold text-black tracking-wide uppercase">
              {company.companyNameEn}
            </div>
            <div className="text-xs sm:text-sm font-extrabold uppercase tracking-wider text-blue-950 mt-1 border-t border-b border-black/30 py-0.5">
              {periodTitle}
            </div>
            <div className="text-[10px] font-semibold text-slate-700 mt-0.5">
              Equipment Maintenance &amp; Administration Division (EAMD)
              {selectedProjectData && ` • Project: ${selectedProjectData.name}`}
            </div>
          </div>

          {/* Document Reference Block */}
          <div className="w-full sm:w-56 flex flex-col justify-between text-xs divide-y divide-black shrink-0">
            <div className="p-2">
              <span className="text-[9px] text-slate-600 font-bold uppercase block">Document №:</span>
              <span className="font-mono font-black text-xs text-black">OF/TNT/EAMD/050</span>
            </div>
            <div className="p-2 flex justify-between bg-slate-50">
              <div>
                <span className="text-[9px] text-slate-600 font-bold uppercase block">Issue №:</span>
                <span className="font-mono font-bold text-xs text-black">1</span>
              </div>
              <div>
                <span className="text-[9px] text-slate-600 font-bold uppercase block">Frequency:</span>
                <span className="font-bold text-xs text-blue-900">{periodUpper}</span>
              </div>
            </div>
            <div className="p-2">
              <span className="text-[9px] text-slate-600 font-bold uppercase block">Date Generated:</span>
              <span className="font-mono font-bold text-xs text-black block">{formatEthiopianDate(now, "short")}</span>
              <span className="font-mono text-[10px] text-slate-600">{now.toLocaleDateString()} G.C.</span>
            </div>
          </div>
        </div>

        {/* Section 1: Executive KPI Metrics (4-Box Grid) */}
        <div className="grid grid-cols-4 gap-2 text-xs">
          <div className="border border-black p-2 bg-slate-50 text-center">
            <span className="text-[9px] text-slate-600 font-bold uppercase block">Total Fleet Active</span>
            <span className="text-base font-black text-black">{totalFleet} Units</span>
            <span className="text-[9px] text-slate-500 block">{deployedCount} Deployed &bull; {availableCount} Yard</span>
          </div>
          <div className="border border-black p-2 bg-slate-50 text-center">
            <span className="text-[9px] text-slate-600 font-bold uppercase block">Availability (MA %)</span>
            <span className="text-base font-black text-blue-900">{availabilityRate}%</span>
            <span className="text-[9px] text-slate-500 block">Target: &ge; 90.0%</span>
          </div>
          <div className="border border-black p-2 bg-slate-50 text-center">
            <span className="text-[9px] text-slate-600 font-bold uppercase block">Utilization (OU %)</span>
            <span className="text-base font-black text-emerald-900">{utilizationRate}%</span>
            <span className="text-[9px] text-slate-500 block">{totalWorkingHrs.toLocaleString()} Work Hrs</span>
          </div>
          <div className="border border-black p-2 bg-slate-50 text-center">
            <span className="text-[9px] text-slate-600 font-bold uppercase block">Maintenance Total</span>
            <span className="text-base font-black text-purple-900">{totalMaintenanceCost.toLocaleString()} ETB</span>
            <span className="text-[9px] text-slate-500 block">Parts &amp; Labor</span>
          </div>
        </div>

        {/* Section 2: Division 1 - Equipment Maintenance Key Elements */}
        <div className="space-y-2">
          <div className="border-b border-black pb-1 flex items-center justify-between">
            <h3 className="text-xs font-black uppercase tracking-wider text-black flex items-center gap-1.5">
              <Wrench className="w-3.5 h-3.5 text-blue-900" />
              1. Equipment Maintenance Division — Key Elements &amp; Job Orders
            </h3>
            <span className="text-[10px] font-mono text-slate-600">OF/TNT/EAMD/WO-RPT</span>
          </div>

          <table className="w-full text-left text-[11px] border border-black">
            <thead className="bg-slate-100 border-b border-black font-bold uppercase text-[9px]">
              <tr>
                <th className="p-1.5 border-r border-black">Work Order №</th>
                <th className="p-1.5 border-r border-black">Equipment / Make</th>
                <th className="p-1.5 border-r border-black">Date Issued</th>
                <th className="p-1.5 border-r border-black">Complaint / Scope</th>
                <th className="p-1.5 border-r border-black">Lead Mechanic</th>
                <th className="p-1.5 border-r border-black text-right">Labor Cost</th>
                <th className="p-1.5 border-r border-black text-right">Parts Cost</th>
                <th className="p-1.5 border-r border-black text-right">Total Cost</th>
                <th className="p-1.5 text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/40">
              {jobCards.slice(0, 10).map((jc) => (
                <tr key={jc.id}>
                  <td className="p-1.5 border-r border-black font-mono font-bold">{jc.jobNumber}</td>
                  <td className="p-1.5 border-r border-black font-semibold">
                    {jc.equipment?.equipmentCode || jc.vehicle?.plateNumber || "Unit"}
                  </td>
                  <td className="p-1.5 border-r border-black">{new Date(jc.issueDate).toLocaleDateString()}</td>
                  <td className="p-1.5 border-r border-black truncate max-w-48">{jc.complaint}</td>
                  <td className="p-1.5 border-r border-black">{jc.mechanicName || "Workshop Crew"}</td>
                  <td className="p-1.5 border-r border-black text-right font-mono">{Number(jc.laborCost || 0).toLocaleString()}</td>
                  <td className="p-1.5 border-r border-black text-right font-mono">{Number(jc.partsCost || 0).toLocaleString()}</td>
                  <td className="p-1.5 border-r border-black text-right font-mono font-bold">
                    {Number(jc.totalCost || 0).toLocaleString()}
                  </td>
                  <td className="p-1.5 text-center font-bold text-[10px]">{jc.status}</td>
                </tr>
              ))}
              {jobCards.length === 0 && (
                <tr>
                  <td colSpan={9} className="p-2 text-center text-slate-500 italic">No job cards logged during this reporting period.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Section 3: Breakdowns (OF/030) & Cannibalization (OF/027) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          {/* Breakdown Summary */}
          <div className="border border-black p-2.5 space-y-1.5">
            <span className="text-[10px] font-black uppercase text-black block border-b border-black/40 pb-0.5">
              Active Machinery Breakdowns (OF/TNT/EAMD/030)
            </span>
            <div className="space-y-1 text-[10px]">
              {breakdowns.slice(0, 4).map((br) => (
                <div key={br.id} className="flex justify-between border-b border-dashed border-slate-200 pb-0.5">
                  <span className="font-bold">{br.plateNo} ({br.equipmentType})</span>
                  <span className="text-slate-600 truncate max-w-36">{br.reasonOfDown}</span>
                  <span className="font-mono font-bold text-rose-800">{br.repairStatus}</span>
                </div>
              ))}
              {breakdowns.length === 0 && <p className="text-slate-400 italic">No breakdowns reported.</p>}
            </div>
          </div>

          {/* Cannibalization Summary */}
          <div className="border border-black p-2.5 space-y-1.5">
            <span className="text-[10px] font-black uppercase text-black block border-b border-black/40 pb-0.5">
              Cannibalization Status (OF/TNT/EAMD/027)
            </span>
            <div className="space-y-1 text-[10px]">
              {cannibalizations.slice(0, 4).map((c) => (
                <div key={c.id} className="flex justify-between border-b border-dashed border-slate-200 pb-0.5">
                  <span className="font-bold text-rose-800">{c.fromPlateNo} &rarr; {c.toPlateNo}</span>
                  <span className="truncate max-w-48" title={formatPartsListSummary(c.partsListJson)}>
                    {formatPartsListSummary(c.partsListJson)}
                  </span>
                  <span className="font-mono text-emerald-800">{c.status}</span>
                </div>
              ))}
              {cannibalizations.length === 0 && <p className="text-slate-400 italic">No parts cannibalized.</p>}
            </div>
          </div>
        </div>

        {/* Section 4: Division 2 - Equipment Administration & Shift Telemetry */}
        <div className="space-y-2">
          <div className="border-b border-black pb-1 flex items-center justify-between">
            <h3 className="text-xs font-black uppercase tracking-wider text-black flex items-center gap-1.5">
              <Truck className="w-3.5 h-3.5 text-blue-900" />
              2. Equipment Administration Division — Daily Telemetry &amp; Shift Register
            </h3>
            <span className="text-[10px] font-mono text-slate-600">OF/TNT/EAMD/DS-01</span>
          </div>

          <table className="w-full text-left text-[11px] border border-black">
            <thead className="bg-slate-100 border-b border-black font-bold uppercase text-[9px]">
              <tr>
                <th className="p-1.5 border-r border-black">Date</th>
                <th className="p-1.5 border-r border-black">Plate / Code</th>
                <th className="p-1.5 border-r border-black">Operator</th>
                <th className="p-1.5 border-r border-black">SMU Start &rarr; End</th>
                <th className="p-1.5 border-r border-black text-right">Work (Hrs)</th>
                <th className="p-1.5 border-r border-black text-right">Idle (Hrs)</th>
                <th className="p-1.5 border-r border-black text-right">Down (Hrs)</th>
                <th className="p-1.5 border-r border-black text-right">Fuel (L)</th>
                <th className="p-1.5">Type of Work</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/40">
              {shiftLogs.slice(0, 10).map((l) => (
                <tr key={l.id}>
                  <td className="p-1.5 border-r border-black">{new Date(l.logDate).toLocaleDateString()}</td>
                  <td className="p-1.5 border-r border-black font-mono font-bold">{l.equipment?.equipmentCode || "EQ"}</td>
                  <td className="p-1.5 border-r border-black">{l.operatorName}</td>
                  <td className="p-1.5 border-r border-black font-mono text-[10px]">
                    {Number(l.openingSmu || 0).toFixed(1)} &rarr; {Number(l.closingSmu || 0).toFixed(1)}
                  </td>
                  <td className="p-1.5 border-r border-black text-right font-mono font-bold text-emerald-900">
                    {Number(l.workingHours || 0).toFixed(1)}
                  </td>
                  <td className="p-1.5 border-r border-black text-right font-mono text-amber-900">
                    {Number(l.idleHours || 0).toFixed(1)}
                  </td>
                  <td className="p-1.5 border-r border-black text-right font-mono text-rose-900">
                    {Number(l.breakdownHours || 0).toFixed(1)}
                  </td>
                  <td className="p-1.5 border-r border-black text-right font-mono">
                    {Number(l.fuelLiters || 0).toLocaleString()}
                  </td>
                  <td className="p-1.5 font-medium">{l.typeOfWork || l.activityDesc}</td>
                </tr>
              ))}
              {shiftLogs.length === 0 && (
                <tr>
                  <td colSpan={9} className="p-2 text-center text-slate-500 italic">No shift telemetry logged for this period.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Section 5: Fleet Safety, Accidents & Tire Follow-up */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          {/* Accidents Follow-up */}
          <div className="border border-black p-2.5 space-y-1.5">
            <span className="text-[10px] font-black uppercase text-black block border-b border-black/40 pb-0.5">
              Accidents &amp; Insurance Follow-up (OF/TNT/EAMD/ACC-01)
            </span>
            <div className="space-y-1 text-[10px]">
              {accidents.slice(0, 3).map((a) => (
                <div key={a.id} className="flex justify-between border-b border-dashed border-slate-200 pb-0.5">
                  <span className="font-bold">{a.accidentNo} ({a.plateOrCode})</span>
                  <span className="text-slate-600">{a.damageSeverity}</span>
                  <span className="font-mono text-blue-900">{a.insuranceStatus}</span>
                </div>
              ))}
              {accidents.length === 0 && <p className="text-slate-400 italic">Zero fleet accident incidents recorded.</p>}
            </div>
          </div>

          {/* Tire Movement Follow-up */}
          <div className="border border-black p-2.5 space-y-1.5">
            <span className="text-[10px] font-black uppercase text-black block border-b border-black/40 pb-0.5">
              Tire Utilization &amp; Movement (OF/TNT/EAMD/042)
            </span>
            <div className="space-y-1 text-[10px]">
              {tireLogs.slice(0, 3).map((t) => (
                <div key={t.id} className="flex justify-between border-b border-dashed border-slate-200 pb-0.5">
                  <span className="font-bold">{t.plateOrCode} [{t.wheelPosition}]</span>
                  <span>{t.tireBrand} {t.tireSize}</span>
                  <span className="font-mono font-bold text-emerald-800">{t.disposition}</span>
                </div>
              ))}
              {tireLogs.length === 0 && <p className="text-slate-400 italic">No tire replacement records in period.</p>}
            </div>
          </div>
        </div>

        {/* Section 6: Formal Corporate Endorsements & Quadripartite Sign-off */}
        <div className="border-2 border-black p-3 space-y-2 mt-4">
          <div className="text-[10px] font-extrabold uppercase text-black tracking-wide border-b border-black/40 pb-1">
            Official Endorsements &amp; Executive Authorization (የማረጋገጫና ማፅደቂያ ፊርማዎች)
          </div>

          <div className="grid grid-cols-4 gap-3 text-[10px] pt-1">
            <div className="space-y-6">
              <div>
                <span className="text-slate-600 block uppercase text-[9px]">Prepared By:</span>
                <span className="font-bold block mt-0.5">EAMD Data Clerk / Timekeeper</span>
              </div>
              <div className="border-b border-black/60 pt-4" />
              <div className="flex justify-between text-[9px] text-slate-500">
                <span>Signature</span>
                <span>Date</span>
              </div>
            </div>

            <div className="space-y-6">
              <div>
                <span className="text-slate-600 block uppercase text-[9px]">Checked By:</span>
                <span className="font-bold block mt-0.5">Maintenance Lead Engineer</span>
              </div>
              <div className="border-b border-black/60 pt-4" />
              <div className="flex justify-between text-[9px] text-slate-500">
                <span>Signature</span>
                <span>Date</span>
              </div>
            </div>

            <div className="space-y-6">
              <div>
                <span className="text-slate-600 block uppercase text-[9px]">Approved By:</span>
                <span className="font-bold block mt-0.5">EAMD Department Head</span>
              </div>
              <div className="border-b border-black/60 pt-4" />
              <div className="flex justify-between text-[9px] text-slate-500">
                <span>Signature</span>
                <span>Date</span>
              </div>
            </div>

            <div className="space-y-6">
              <div>
                <span className="text-slate-600 block uppercase text-[9px]">Executive Witness:</span>
                <span className="font-bold block mt-0.5">General Manager / Operations Director</span>
              </div>
              <div className="border-b border-black/60 pt-4" />
              <div className="flex justify-between text-[9px] text-slate-500">
                <span>Signature</span>
                <span>Date</span>
              </div>
            </div>
          </div>
        </div>

        {/* Footer Note */}
        <div className="flex justify-between text-[9px] text-slate-500 pt-1 border-t border-slate-200">
          <span>TNT Construction and Trading ERP System &bull; ISO 9001:2015 Compliant</span>
          <span>Security Hash: TNT-EAMD-{now.getFullYear()}-{now.getMonth() + 1}-ACT</span>
        </div>
      </div>
    </div>
  );
}

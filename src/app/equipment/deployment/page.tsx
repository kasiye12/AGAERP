import { prisma } from "@/lib/prisma";
import Link from "next/link";
import {
  Truck,
  RefreshCw,
  CalendarCheck,
  RotateCcw,
  ArrowLeft,
  Building,
  Gauge,
  Clock,
  DollarSign,
  AlertTriangle,
  CheckCircle2,
  BadgeCheck,
  Layers,
  MapPin,
} from "lucide-react";
import {
  DispatchModal,
  TransferModal,
  LogRentalModal,
  DemobilizeButton,
} from "./DeploymentModals";

export default async function EquipmentDeploymentPage() {
  const [deployments, availableEquipment, allEquipment, projects] = await Promise.all([
    prisma.equipmentDeployment.findMany({
      orderBy: { deployDate: "desc" },
      include: {
        equipment: true,
        project: true,
      },
    }),
    prisma.equipment.findMany({
      where: { status: "AVAILABLE" },
      orderBy: { name: "asc" },
      select: { id: true, name: true, plateNumber: true, category: true },
    }),
    prisma.equipment.findMany({
      select: { id: true, status: true },
    }),
    prisma.project.findMany({
      orderBy: { name: "asc" },
      select: { id: true, name: true, code: true, location: true },
    }),
  ]);

  // Active deployments for transfer modal
  const activeDeployments = deployments.filter((d) => d.status === "ACTIVE");

  // KPI Calculations
  const activeCount = activeDeployments.length;
  const availableCount = availableEquipment.length;
  const transferredCount = deployments.filter((d) => d.status === "TRANSFERRED").length;
  const commercialRentals = deployments.filter(
    (d) => d.status === "ACTIVE" && d.rentalRate && Number(d.rentalRate) > 0
  ).length;

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white dark:bg-slate-900 p-6 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-sm">
        <div>
          <Link
            href="/equipment"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline mb-2"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Equipment Master
          </Link>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wider bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-400 border border-blue-200 dark:border-blue-800">
              EA-ED & EA-ET • Fleet Deployment Engine
            </span>
          </div>
          <h1 className="text-2xl font-black text-gray-900 dark:text-white mt-1">
            Heavy Machinery Dispatch & Site Transfers
          </h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Mobilize excavators, bulldozers, rollers, and motor graders between active project sites and central depots.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <DispatchModal availableEquipment={availableEquipment} projects={projects} />
          <TransferModal activeDeployments={activeDeployments} projects={projects} />
          <LogRentalModal availableEquipment={availableEquipment} projects={projects} />
        </div>
      </div>

      {/* 4 Executive KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-gray-200 dark:border-slate-800 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase text-gray-500 dark:text-gray-400">Active Deployments</span>
            <Truck className="w-5 h-5 text-blue-600 dark:text-blue-400" />
          </div>
          <div className="mt-2 text-2xl font-black text-blue-600 dark:text-blue-400">{activeCount} Deployed</div>
          <div className="mt-1 text-xs text-gray-500 dark:text-gray-400 flex items-center justify-between">
            <span>Total Fleet: <strong>{allEquipment.length} Machines</strong></span>
            <span>Utilization: <strong>{allEquipment.length > 0 ? Math.round((activeCount / allEquipment.length) * 100) : 0}%</strong></span>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-gray-200 dark:border-slate-800 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase text-gray-500 dark:text-gray-400">Depot Reserves</span>
            <Building className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
          </div>
          <div className="mt-2 text-2xl font-black text-emerald-600 dark:text-emerald-400">{availableCount} Available</div>
          <div className="mt-1 text-xs text-gray-500 dark:text-gray-400 flex items-center justify-between">
            <span>Ready in Yard: <strong>{availableCount} units</strong></span>
            <span>Immediate Mobilization</span>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-gray-200 dark:border-slate-800 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase text-gray-500 dark:text-gray-400">Site Transfers</span>
            <RefreshCw className="w-5 h-5 text-orange-600 dark:text-orange-400" />
          </div>
          <div className="mt-2 text-2xl font-black text-orange-600 dark:text-orange-400">{transferredCount} Relocated</div>
          <div className="mt-1 text-xs text-gray-500 dark:text-gray-400 flex items-center justify-between">
            <span>Direct Site-to-Site</span>
            <span>Saved Low-Bed Haulage</span>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-gray-200 dark:border-slate-800 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase text-gray-500 dark:text-gray-400">Commercial Leases</span>
            <CalendarCheck className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
          </div>
          <div className="mt-2 text-2xl font-black text-indigo-600 dark:text-indigo-400">{commercialRentals} Leased</div>
          <div className="mt-1 text-xs text-gray-500 dark:text-gray-400 flex items-center justify-between">
            <span>Third-Party Revenue</span>
            <span>Commercial Hourly Tariffs</span>
          </div>
        </div>
      </div>

      {/* Main Deployment Register */}
      <div className="bg-white dark:bg-slate-900 shadow-sm rounded-2xl border border-gray-200 dark:border-slate-800 overflow-hidden">
        <div className="p-6 border-b border-gray-100 dark:border-slate-800 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h3 className="text-base font-bold text-gray-900 dark:text-white flex items-center gap-2">
              <Layers className="w-5 h-5 text-blue-600 dark:text-blue-400" />
              Heavy Machinery Deployment & Site Allocation Log
            </h3>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
              Live tracking of deployed assets, mobilization dates, service meters, and demobilization workflow
            </p>
          </div>
          <span className="text-xs font-semibold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/40 px-3 py-1 rounded-full border border-blue-200 dark:border-blue-800">
            {deployments.length} Total Deployment Records
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full text-xs text-left">
            <thead className="bg-gray-50 dark:bg-slate-800/70 text-gray-600 dark:text-gray-300 font-semibold border-b border-gray-200 dark:border-slate-700 uppercase tracking-wider">
              <tr>
                <th className="py-3 px-4">Equipment Machine</th>
                <th className="py-3 px-4">Project Site</th>
                <th className="py-3 px-4 text-center">Status</th>
                <th className="py-3 px-4">Deploy Date</th>
                <th className="py-3 px-4 text-right">Hour Meter (SMU)</th>
                <th className="py-3 px-4 text-right">Rate / Charge</th>
                <th className="py-3 px-4 text-right">Demobilization</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
              {deployments.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-gray-500 dark:text-gray-400 italic">
                    No equipment deployments found. Click &ldquo;Dispatch to Site&rdquo; to mobilize machinery.
                  </td>
                </tr>
              ) : (
                deployments.map((dep) => (
                  <tr key={dep.id} className="hover:bg-gray-50 dark:hover:bg-slate-800/50 transition">
                    <td className="py-3.5 px-4">
                      <div className="font-bold text-gray-900 dark:text-white text-sm">
                        {dep.equipment.name}
                      </div>
                      <div className="text-xs text-gray-500 dark:text-gray-400 flex items-center gap-2 mt-0.5">
                        <span className="font-mono bg-gray-100 dark:bg-slate-800 px-1.5 py-0.5 rounded text-[10px] font-semibold">
                          {dep.equipment.plateNumber || "NO-PLATE"}
                        </span>
                        <span>•</span>
                        <span>{dep.equipment.category || "Heavy Machinery"}</span>
                      </div>
                    </td>

                    <td className="py-3.5 px-4">
                      <div className="font-bold text-gray-900 dark:text-white flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-blue-500 shrink-0" />
                        <span>{dep.project.name}</span>
                      </div>
                      <div className="text-[11px] text-gray-500 dark:text-gray-400 mt-0.5 font-mono">
                        {dep.project.code}
                      </div>
                    </td>

                    <td className="py-3.5 px-4 text-center whitespace-nowrap">
                      <span
                        className={`inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider ${
                          dep.status === "ACTIVE"
                            ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800"
                            : dep.status === "TRANSFERRED"
                            ? "bg-orange-100 text-orange-800 dark:bg-orange-950/60 dark:text-orange-400 border border-orange-200 dark:border-orange-800"
                            : "bg-gray-100 text-gray-700 dark:bg-slate-800 dark:text-gray-300 border border-gray-200 dark:border-slate-700"
                        }`}
                      >
                        {dep.status}
                      </span>
                    </td>

                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <div className="font-medium text-gray-900 dark:text-white">
                        {new Date(dep.deployDate).toLocaleDateString()}
                      </div>
                      {dep.transferDate && (
                        <div className="text-[10px] text-orange-600 dark:text-orange-400 mt-0.5">
                          Relocated: {new Date(dep.transferDate).toLocaleDateString()}
                        </div>
                      )}
                      {dep.returnDate && (
                        <div className="text-[10px] text-gray-500 dark:text-gray-400 mt-0.5">
                          Returned: {new Date(dep.returnDate).toLocaleDateString()}
                        </div>
                      )}
                    </td>

                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      {dep.meterReading ? (
                        <span className="font-mono font-bold text-gray-900 dark:text-white">
                          {Number(dep.meterReading).toLocaleString()} <span className="text-[10px] font-normal text-gray-500">hrs</span>
                        </span>
                      ) : (
                        <span className="text-gray-400 italic">Unrecorded</span>
                      )}
                    </td>

                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      {dep.rentalRate ? (
                        <div>
                          <span className="font-mono font-bold text-indigo-600 dark:text-indigo-400">
                            {Number(dep.rentalRate).toLocaleString()}
                          </span>
                          <span className="text-[10px] text-gray-500 ml-1">ETB/hr</span>
                        </div>
                      ) : (
                        <span className="px-2 py-0.5 bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 rounded text-[10px] font-semibold">
                          Internal Cost Center
                        </span>
                      )}
                    </td>

                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      {dep.status === "ACTIVE" ? (
                        <DemobilizeButton
                          deploymentId={dep.id}
                          equipmentName={dep.equipment.name}
                        />
                      ) : (
                        <span className="text-[11px] text-gray-400 font-medium">Demobilized</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Machinery Mobilization Standards Reference Matrix */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-gray-200 dark:border-slate-800 shadow-sm">
        <h3 className="text-sm font-bold uppercase tracking-wider text-gray-900 dark:text-white mb-4 flex items-center gap-2">
          <BadgeCheck className="w-4 h-4 text-blue-600" />
          Heavy Construction Machinery Deployment & Transport Protocols (ERA & MoUI)
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs text-gray-600 dark:text-gray-300">
          <div className="p-4 rounded-xl bg-gray-50 dark:bg-slate-800/60 border border-gray-100 dark:border-slate-800 space-y-2">
            <div className="font-bold text-gray-900 dark:text-white flex items-center gap-1.5">
              <Truck className="w-4 h-4 text-blue-600" /> Low-Bed Transport & Escort
            </div>
            <p className="text-[11px] leading-relaxed">
              Tracked excavators and crawler bulldozers must not be driven on asphalt roads. Mobilization requires heavy multi-axle low-bed trailers. Transport across regional corridors requires police escort if width exceeds 3.0 meters.
            </p>
            <div className="text-[10px] font-semibold text-blue-600 dark:text-blue-400">
              Guideline: ERA-HEAVY-TR-004
            </div>
          </div>

          <div className="p-4 rounded-xl bg-gray-50 dark:bg-slate-800/60 border border-gray-100 dark:border-slate-800 space-y-2">
            <div className="font-bold text-gray-900 dark:text-white flex items-center gap-1.5">
              <Gauge className="w-4 h-4 text-orange-600" /> Daily SMU Operating Cards
            </div>
            <p className="text-[11px] leading-relaxed">
              Every deployed machine operator must maintain a daily equipment logbook recording: start SMU, stop SMU, effective working hours, idling time, and liters of diesel fueled. Must be endorsed by Project Resident Engineer weekly.
            </p>
            <div className="text-[10px] font-semibold text-orange-600 dark:text-orange-400">
              SOP Ref: TNT-EQ-SMU-012
            </div>
          </div>

          <div className="p-4 rounded-xl bg-gray-50 dark:bg-slate-800/60 border border-gray-100 dark:border-slate-800 space-y-2">
            <div className="font-bold text-gray-900 dark:text-white flex items-center gap-1.5">
              <RotateCcw className="w-4 h-4 text-emerald-600" /> Demobilization Handover
            </div>
            <p className="text-[11px] leading-relaxed">
              Upon project phase completion, a joint demobilization inspection assesses undercarriage wear, hydraulic cylinder seals, bucket teeth, and structural cracking prior to release back into available fleet inventory.
            </p>
            <div className="text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
              Checklist: TNT-EQ-DEMOB-007
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

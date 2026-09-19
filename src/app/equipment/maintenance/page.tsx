import { prisma } from "@/lib/prisma";
import Link from "next/link";
import {
  Wrench,
  Clock,
  CheckCircle2,
  AlertTriangle,
  Package,
  Activity,
  Calendar,
  ShieldCheck,
  Truck,
  Cpu,
  ArrowLeft,
  Settings2,
} from "lucide-react";
import { OpenJobCardButton, JobCardActions } from "./MaintenanceModals";

export const dynamic = "force-dynamic";

export default async function JobCardsPage() {
  const [jobCards, equipments, vehicles, materials] = await Promise.all([
    prisma.jobCard.findMany({
      include: {
        equipment: true,
        vehicle: true,
        serviceInputs: {
          include: {
            material: true,
          },
        },
      },
      orderBy: { issueDate: "desc" },
    }),
    prisma.equipment.findMany({
      select: {
        id: true,
        name: true,
        equipmentCode: true,
        status: true,
        plateNumber: true,
      },
      orderBy: { equipmentCode: "asc" },
    }),
    prisma.vehicle.findMany({
      select: {
        id: true,
        plateNumber: true,
        model: true,
        make: true,
        status: true,
      },
      orderBy: { plateNumber: "asc" },
    }),
    prisma.materialItem.findMany({
      include: {
        inventory: true,
      },
      orderBy: { name: "asc" },
    }),
  ]);

  const equipmentList = equipments.map((e) => ({
    id: e.id,
    name: e.name,
    code: e.equipmentCode,
  }));

  const vehicleList = vehicles.map((v) => ({
    id: v.id,
    plateNumber: v.plateNumber,
    model: `${v.make} ${v.model}`,
  }));

  const materialList = materials.map((m) => ({
    id: m.id,
    name: m.name,
    unit: m.uom,
    quantityOnHand: m.inventory.reduce((acc, inv) => acc + Number(inv.quantityOnHand), 0),
  }));

  const totalCards = jobCards.length;
  const openCount = jobCards.filter((j) => j.status === "OPEN" || j.status === "IN_PROGRESS").length;
  const completedCount = jobCards.filter((j) => j.status === "COMPLETED" || j.status === "CLOSED").length;
  const totalInputs = jobCards.reduce((acc, j) => acc + j.serviceInputs.length, 0);

  return (
    <div className="space-y-8 pb-12">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <Link
            href="/equipment"
            className="inline-flex items-center gap-1.5 text-blue-600 dark:text-blue-400 hover:underline text-xs font-semibold uppercase tracking-wider mb-2"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Equipment Master
          </Link>
          <h1 className="text-2xl sm:text-3xl font-black text-gray-900 dark:text-white tracking-tight flex items-center gap-3">
            <span className="p-2 rounded-xl bg-blue-600 text-white shadow-md shadow-blue-500/20">
              <Wrench className="w-6 h-6" />
            </span>
            Job Card & Maintenance Engine (MaiM-JCM)
          </h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            TNT Construction & Trading • ISO Standard Heavy Machinery & Fleet Maintenance Tracking
          </p>
        </div>

        <div className="flex items-center gap-3">
          <OpenJobCardButton equipmentList={equipmentList} vehicleList={vehicleList} />
        </div>
      </div>

      {/* KPI Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
              Total Work Orders
            </p>
            <h3 className="text-2xl font-black text-gray-900 dark:text-white mt-1">{totalCards}</h3>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Lifecycle maintenance records</p>
          </div>
          <div className="p-3 bg-blue-50 dark:bg-blue-950/50 text-blue-600 rounded-xl">
            <Activity className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-amber-600 dark:text-amber-400 uppercase tracking-wider">
              Under Repair / Open
            </p>
            <h3 className="text-2xl font-black text-amber-600 dark:text-amber-400 mt-1">{openCount}</h3>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Active workshop bay slots</p>
          </div>
          <div className="p-3 bg-amber-50 dark:bg-amber-950/50 text-amber-600 rounded-xl">
            <AlertTriangle className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider">
              Completed & Back in Service
            </p>
            <h3 className="text-2xl font-black text-emerald-600 dark:text-emerald-400 mt-1">{completedCount}</h3>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Fully serviced & signed off</p>
          </div>
          <div className="p-3 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 rounded-xl">
            <CheckCircle2 className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 uppercase tracking-wider">
              Parts & Consumables Logged
            </p>
            <h3 className="text-2xl font-black text-indigo-600 dark:text-indigo-400 mt-1">{totalInputs}</h3>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Deducted from store inventory</p>
          </div>
          <div className="p-3 bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 rounded-xl">
            <Package className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Active Work Orders Grid */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold text-gray-900 dark:text-white flex items-center gap-2">
            <Settings2 className="w-5 h-5 text-blue-600" />
            Active Job Cards & Workshop Register
          </h2>
          <span className="text-xs font-semibold text-gray-500 dark:text-gray-400">
            {jobCards.length} Registered Job Cards
          </span>
        </div>

        {jobCards.length === 0 ? (
          <div className="p-12 text-center bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-xs">
            <Wrench className="w-12 h-12 text-gray-300 dark:text-gray-600 mx-auto mb-3" />
            <h3 className="text-base font-bold text-gray-900 dark:text-white">No maintenance work orders</h3>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1 max-w-sm mx-auto">
              All plant machinery and fleet vehicles are operating smoothly. Click &quot;Open Job Card&quot; to log a new service or repair.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
            {jobCards.map((job) => {
              const isEquipment = !!job.equipment;
              const targetTitle = job.equipment
                ? job.equipment.name
                : job.vehicle
                ? `${job.vehicle.make} ${job.vehicle.model}`
                : "Unassigned Asset";
              const targetSub = job.equipment
                ? `Code: ${job.equipment.equipmentCode}${job.equipment.plateNumber ? ` • ${job.equipment.plateNumber}` : ""}`
                : job.vehicle
                ? `Plate: ${job.vehicle.plateNumber}`
                : "";

              const isOpen = job.status === "OPEN" || job.status === "IN_PROGRESS";

              return (
                <div
                  key={job.id}
                  className={`bg-white dark:bg-slate-900 rounded-2xl border shadow-xs transition-all flex flex-col justify-between overflow-hidden ${
                    isOpen
                      ? "border-amber-300 dark:border-amber-700/60 ring-1 ring-amber-400/20"
                      : "border-gray-200 dark:border-slate-800"
                  }`}
                >
                  {/* Card Header */}
                  <div className="p-5 border-b border-gray-100 dark:border-slate-800/80 bg-gray-50/50 dark:bg-slate-950/40">
                    <div className="flex justify-between items-start mb-2">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-bold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/60 px-2 py-0.5 rounded border border-blue-200 dark:border-blue-900">
                          {job.jobNumber}
                        </span>
                        <span
                          className={`text-[11px] font-bold uppercase px-2 py-0.5 rounded ${
                            job.serviceType === "PREVENTIVE"
                              ? "bg-indigo-100 text-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300"
                              : job.serviceType === "BREAKDOWN"
                              ? "bg-red-100 text-red-800 dark:bg-red-950/60 dark:text-red-300"
                              : job.serviceType === "OVERHAUL"
                              ? "bg-purple-100 text-purple-800 dark:bg-purple-950/60 dark:text-purple-300"
                              : "bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-300"
                          }`}
                        >
                          {job.serviceType}
                        </span>
                      </div>

                      <span
                        className={`text-xs font-bold px-2.5 py-1 rounded-full flex items-center gap-1 ${
                          isOpen
                            ? "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300"
                            : "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
                        }`}
                      >
                        {isOpen ? (
                          <>
                            <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
                            UNDER REPAIR
                          </>
                        ) : (
                          <>
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            COMPLETED
                          </>
                        )}
                      </span>
                    </div>

                    <div className="flex items-center gap-2.5 mt-3">
                      <div className="p-2 rounded-lg bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-gray-300">
                        {isEquipment ? <Cpu className="w-5 h-5 text-blue-600" /> : <Truck className="w-5 h-5 text-indigo-600" />}
                      </div>
                      <div>
                        <h4 className="text-base font-bold text-gray-900 dark:text-white leading-tight">{targetTitle}</h4>
                        <p className="text-xs text-gray-500 dark:text-gray-400 font-mono mt-0.5">{targetSub}</p>
                      </div>
                    </div>
                  </div>

                  {/* Card Body */}
                  <div className="p-5 space-y-4 flex-1">
                    {/* Complaint */}
                    <div>
                      <span className="block text-[11px] font-bold text-gray-400 dark:text-gray-500 uppercase tracking-wider mb-1">
                        Defect / Scope Description
                      </span>
                      <p className="text-xs text-gray-700 dark:text-gray-300 bg-gray-50 dark:bg-slate-950/80 p-3 rounded-xl border border-gray-200 dark:border-slate-800 leading-relaxed">
                        {job.complaint}
                      </p>
                    </div>

                    {/* Metadata: Mechanic & Opened Date */}
                    <div className="grid grid-cols-2 gap-3 text-xs bg-gray-50/50 dark:bg-slate-950/30 p-2.5 rounded-lg border border-gray-100 dark:border-slate-800/60">
                      <div>
                        <span className="block text-[10px] text-gray-400 dark:text-gray-500 uppercase font-semibold">
                          Assigned Mechanic
                        </span>
                        <span className="font-semibold text-gray-900 dark:text-white flex items-center gap-1 mt-0.5">
                          <Wrench className="w-3 h-3 text-gray-400" />
                          {job.mechanicName || "Not assigned"}
                        </span>
                      </div>

                      <div>
                        <span className="block text-[10px] text-gray-400 dark:text-gray-500 uppercase font-semibold">
                          Date Issued
                        </span>
                        <span className="font-semibold text-gray-900 dark:text-white flex items-center gap-1 mt-0.5">
                          <Clock className="w-3 h-3 text-gray-400" />
                          {job.issueDate.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                        </span>
                      </div>
                    </div>

                    {/* Spare Parts & Consumables */}
                    <div>
                      <div className="flex justify-between items-center mb-1.5">
                        <span className="text-[11px] font-bold text-gray-400 dark:text-gray-500 uppercase tracking-wider">
                          Spare Parts & Consumables ({job.serviceInputs.length})
                        </span>
                      </div>

                      {job.serviceInputs.length === 0 ? (
                        <p className="text-[11px] italic text-gray-400 dark:text-gray-500 py-1">
                          No spare parts deducted yet.
                        </p>
                      ) : (
                        <ul className="space-y-1.5 max-h-32 overflow-y-auto">
                          {job.serviceInputs.map((input) => (
                            <li
                              key={input.id}
                              className="text-xs bg-blue-50/50 dark:bg-blue-950/20 border border-blue-100 dark:border-blue-900/40 px-2.5 py-1.5 rounded flex justify-between items-center text-gray-800 dark:text-gray-200"
                            >
                              <span className="font-medium truncate pr-2">
                                {input.description}
                                {input.material && (
                                  <span className="text-[10px] text-blue-600 dark:text-blue-400 ml-1">
                                    [{input.material.name}]
                                  </span>
                                )}
                              </span>
                              <span className="font-mono text-xs font-bold text-gray-900 dark:text-white whitespace-nowrap">
                                {Number(input.quantityUsed)} {input.material?.uom || "qty"}
                              </span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </div>

                  {/* Card Footer Actions */}
                  <div className="p-4 bg-gray-50 dark:bg-slate-950/60 border-t border-gray-100 dark:border-slate-800 flex items-center justify-between">
                    <span className="text-[11px] font-medium text-gray-500 dark:text-gray-400">
                      {job.completionDate
                        ? `Finished ${job.completionDate.toLocaleDateString()}`
                        : "Ready for parts & sign-off"}
                    </span>
                    <JobCardActions jobCardId={job.id} status={job.status} materialList={materialList} />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Heavy Machinery & Fleet Preventive Maintenance Protocol Schedule Matrix */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 overflow-hidden shadow-xs">
        <div className="p-6 border-b border-gray-100 dark:border-slate-800 flex items-center gap-3">
          <div className="p-2.5 bg-blue-50 dark:bg-blue-950/50 text-blue-600 rounded-xl">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-gray-900 dark:text-white">
              Standard Heavy Machinery & Fleet Preventive Maintenance (PM) Matrix
            </h3>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              TNT Standard Operating Procedures • Caterpillar, Komatsu, Volvo, and Sinotruk PM Interval Guidelines
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-gray-50 dark:bg-slate-950 border-b border-gray-200 dark:border-slate-800 text-gray-600 dark:text-gray-400 uppercase font-semibold">
              <tr>
                <th className="py-3 px-4">Interval</th>
                <th className="py-3 px-4">Service Tier</th>
                <th className="py-3 px-6">Required Maintenance Scope & Parts Replacement</th>
                <th className="py-3 px-4 text-center">Equipment Target</th>
                <th className="py-3 px-4 text-center">ISO Compliance</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-slate-800 text-gray-700 dark:text-gray-300">
              <tr className="hover:bg-gray-50 dark:hover:bg-slate-800/50">
                <td className="py-3 px-4 font-mono font-bold text-blue-600">250 Hours / 5,000 KM</td>
                <td className="py-3 px-4 font-semibold text-gray-900 dark:text-white">PM-1 (Minor Lube)</td>
                <td className="py-3 px-6">
                  Engine oil and oil filter replacement (15W-40); fuel water separator drain; chassis and articulation joint greasing; tire pressure / track tension check.
                </td>
                <td className="py-3 px-4 text-center font-medium">All Plant & Fleet</td>
                <td className="py-3 px-4 text-center">
                  <span className="px-2 py-0.5 bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 rounded font-semibold text-[10px]">
                    MANDATORY
                  </span>
                </td>
              </tr>
              <tr className="hover:bg-gray-50 dark:hover:bg-slate-800/50">
                <td className="py-3 px-4 font-mono font-bold text-indigo-600">500 Hours / 15,000 KM</td>
                <td className="py-3 px-4 font-semibold text-gray-900 dark:text-white">PM-2 (Intermediate)</td>
                <td className="py-3 px-6">
                  Primary and secondary fuel filters replacement; hydraulic return filter cartridge change; air intake blow-out / element change; battery electrolyte and terminal test; brake lining inspection.
                </td>
                <td className="py-3 px-4 text-center font-medium">Excavators, Dozers, Dump Trucks</td>
                <td className="py-3 px-4 text-center">
                  <span className="px-2 py-0.5 bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 rounded font-semibold text-[10px]">
                    MANDATORY
                  </span>
                </td>
              </tr>
              <tr className="hover:bg-gray-50 dark:hover:bg-slate-800/50">
                <td className="py-3 px-4 font-mono font-bold text-purple-600">1,000 Hours / 30,000 KM</td>
                <td className="py-3 px-4 font-semibold text-gray-900 dark:text-white">PM-3 (Major Overhaul)</td>
                <td className="py-3 px-6">
                  Complete hydraulic system fluid change (ISO VG 46/68) and suction strainer clean; transmission and final drive gear oil replacement (80W-90 / SAE 50); engine valve lash calibration; coolant flush.
                </td>
                <td className="py-3 px-4 text-center font-medium">Heavy Earthmoving Plant</td>
                <td className="py-3 px-4 text-center">
                  <span className="px-2 py-0.5 bg-purple-100 dark:bg-purple-950/60 text-purple-800 dark:text-purple-300 rounded font-semibold text-[10px]">
                    AUDITED
                  </span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

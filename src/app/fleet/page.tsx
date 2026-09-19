import { prisma } from "@/lib/prisma";
import {
  Truck,
  Plus,
  Navigation,
  Fuel,
  Gauge,
  UserCheck,
  CheckCircle2,
  Clock,
  Car,
  AlertTriangle,
  ArrowRight,
} from "lucide-react";
import Link from "next/link";
import { AddVehicleModal, AddDriverModal } from "./dispatch/DispatchModals";

export const dynamic = "force-dynamic";

export default async function FleetPage() {
  const [vehicles, tripLogs, drivers] = await Promise.all([
    prisma.vehicle.findMany({
      orderBy: { plateNumber: "asc" },
      include: {
        trips: {
          take: 1,
          orderBy: { departureTime: "desc" },
        },
      },
    }),
    prisma.tripLog.findMany({
      take: 10,
      orderBy: { departureTime: "desc" },
      include: {
        vehicle: true,
        driver: true,
        project: true,
      },
    }),
    prisma.driver.findMany({
      orderBy: { firstName: "asc" },
    }),
  ]);

  const totalVehicles = vehicles.length;
  const availableCount = vehicles.filter((v) => v.status === "AVAILABLE").length;
  const onTripCount = vehicles.filter((v) => v.status === "ON_TRIP").length;
  const maintenanceCount = vehicles.filter((v) => v.status === "MAINTENANCE").length;

  return (
    <div className="space-y-8 pb-12">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-gray-900 dark:text-white tracking-tight flex items-center gap-3">
            <span className="p-2 rounded-xl bg-blue-600 text-white shadow-md shadow-blue-500/20">
              <Truck className="w-6 h-6" />
            </span>
            Fleet Asset Administration (FM)
          </h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            TNT Construction & Trading • Transport Fleet, Dedicated Drivers & Mission Dispatches
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <AddVehicleModal />
          <AddDriverModal />
          <Link
            href="/fleet/dispatch"
            className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl shadow-xs font-semibold text-xs tracking-wide transition-all"
          >
            <Navigation className="w-4 h-4" />
            Dispatch & Tracking
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
              Total Fleet Assets
            </p>
            <h3 className="text-2xl font-black text-gray-900 dark:text-white mt-1">{totalVehicles}</h3>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Trucks, pickups & heavy tippers</p>
          </div>
          <div className="p-3 bg-blue-50 dark:bg-blue-950/50 text-blue-600 rounded-xl">
            <Truck className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider">
              Ready for Dispatch
            </p>
            <h3 className="text-2xl font-black text-emerald-600 dark:text-emerald-400 mt-1">{availableCount}</h3>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Available at central yard</p>
          </div>
          <div className="p-3 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 rounded-xl">
            <CheckCircle2 className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-amber-600 dark:text-amber-400 uppercase tracking-wider">
              Currently On Trip
            </p>
            <h3 className="text-2xl font-black text-amber-600 dark:text-amber-400 mt-1">{onTripCount}</h3>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Active transit routes</p>
          </div>
          <div className="p-3 bg-amber-50 dark:bg-amber-950/50 text-amber-600 rounded-xl">
            <Navigation className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-purple-600 dark:text-purple-400 uppercase tracking-wider">
              Workshop / Maintenance
            </p>
            <h3 className="text-2xl font-black text-purple-600 dark:text-purple-400 mt-1">{maintenanceCount}</h3>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">In bay / pending inspection</p>
          </div>
          <div className="p-3 bg-purple-50 dark:bg-purple-950/50 text-purple-600 rounded-xl">
            <AlertTriangle className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Dual Section Grid: Vehicles List & Recent Trips */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Vehicles Register */}
        <div className="bg-white dark:bg-slate-900 shadow-xs border border-gray-200 dark:border-slate-800 rounded-2xl overflow-hidden">
          <div className="p-5 border-b border-gray-100 dark:border-slate-800 flex justify-between items-center">
            <div>
              <h2 className="text-base font-bold text-gray-900 dark:text-white flex items-center gap-2">
                <Car className="w-4 h-4 text-blue-600" />
                Fleet Vehicles Inventory
              </h2>
              <p className="text-xs text-gray-500 dark:text-gray-400">Registered commercial & utility fleet</p>
            </div>
            <span className="text-xs font-semibold text-gray-500 dark:text-gray-400">{vehicles.length} Units</span>
          </div>

          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200 dark:divide-slate-800 text-xs">
              <thead className="bg-gray-50 dark:bg-slate-950 text-gray-500 dark:text-gray-400 uppercase font-semibold">
                <tr>
                  <th className="py-3 px-4 text-left">Plate No.</th>
                  <th className="py-3 px-4 text-left">Make & Model</th>
                  <th className="py-3 px-4 text-center">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-slate-800 bg-white dark:bg-slate-900 text-gray-700 dark:text-gray-300">
                {vehicles.length === 0 ? (
                  <tr>
                    <td colSpan={3} className="py-8 text-center text-gray-500 dark:text-gray-400">
                      No vehicles recorded.
                    </td>
                  </tr>
                ) : (
                  vehicles.map((v) => (
                    <tr key={v.id} className="hover:bg-gray-50 dark:hover:bg-slate-800/50 transition-colors">
                      <td className="py-3.5 px-4 font-mono font-bold text-gray-900 dark:text-white">
                        {v.plateNumber}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-medium text-gray-900 dark:text-white">
                          {v.make} {v.model}
                        </div>
                        <div className="text-[11px] text-gray-400">Model Year: {v.year}</div>
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        <span
                          className={`inline-flex px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                            v.status === "AVAILABLE"
                              ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
                              : v.status === "ON_TRIP"
                              ? "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300"
                              : "bg-red-100 text-red-800 dark:bg-red-950/60 dark:text-red-300"
                          }`}
                        >
                          {v.status}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Recent Dispatches Stream */}
        <div className="bg-white dark:bg-slate-900 shadow-xs border border-gray-200 dark:border-slate-800 rounded-2xl overflow-hidden">
          <div className="p-5 border-b border-gray-100 dark:border-slate-800 flex justify-between items-center">
            <div>
              <h2 className="text-base font-bold text-gray-900 dark:text-white flex items-center gap-2">
                <Navigation className="w-4 h-4 text-blue-600" />
                Recent Trip Logs
              </h2>
              <p className="text-xs text-gray-500 dark:text-gray-400">Latest dispatched journeys & returns</p>
            </div>
            <Link
              href="/fleet/dispatch"
              className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1"
            >
              View All <ArrowRight className="w-3 h-3" />
            </Link>
          </div>

          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200 dark:divide-slate-800 text-xs">
              <thead className="bg-gray-50 dark:bg-slate-950 text-gray-500 dark:text-gray-400 uppercase font-semibold">
                <tr>
                  <th className="py-3 px-4 text-left">Vehicle & Driver</th>
                  <th className="py-3 px-4 text-left">Destination</th>
                  <th className="py-3 px-4 text-right">Distance & Fuel</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-slate-800 bg-white dark:bg-slate-900 text-gray-700 dark:text-gray-300">
                {tripLogs.length === 0 ? (
                  <tr>
                    <td colSpan={3} className="py-8 text-center text-gray-500 dark:text-gray-400">
                      No trip dispatches logged.
                    </td>
                  </tr>
                ) : (
                  tripLogs.map((t) => (
                    <tr key={t.id} className="hover:bg-gray-50 dark:hover:bg-slate-800/50 transition-colors">
                      <td className="py-3.5 px-4">
                        <div className="font-mono font-bold text-gray-900 dark:text-white">
                          {t.vehicle.plateNumber}
                        </div>
                        <div className="text-[11px] text-gray-500 dark:text-gray-400 flex items-center gap-1 mt-0.5">
                          <UserCheck className="w-3 h-3 text-emerald-500" />
                          {t.driver.firstName} {t.driver.lastName}
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-medium text-gray-900 dark:text-white">{t.destination}</div>
                        <div className="text-[11px] text-gray-400 truncate max-w-xs">{t.purpose}</div>
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <div className="font-mono font-bold text-gray-900 dark:text-white">
                          {t.mileage ? `${t.mileage} km` : "In Transit"}
                        </div>
                        <div className="text-[11px] text-gray-500 dark:text-gray-400">
                          {t.fuelConsumed ? `${Number(t.fuelConsumed)} L` : "—"}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}

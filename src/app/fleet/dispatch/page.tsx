import { prisma } from "@/lib/prisma";
import Link from "next/link";
import {
  Truck,
  MapPin,
  Calendar,
  Fuel,
  Gauge,
  UserCheck,
  ArrowLeft,
  Activity,
  CheckCircle2,
  Clock,
  Car,
  AlertTriangle,
  Flame,
  ShieldCheck,
} from "lucide-react";
import {
  NewDispatchButton,
  CompleteTripButton,
  AddVehicleModal,
  AddDriverModal,
} from "./DispatchModals";

export const dynamic = "force-dynamic";

export default async function FleetDispatchPage() {
  const [trips, vehicles, drivers, projects] = await Promise.all([
    prisma.tripLog.findMany({
      include: {
        vehicle: true,
        driver: true,
        project: true,
      },
      orderBy: { departureTime: "desc" },
    }),
    prisma.vehicle.findMany({
      orderBy: { plateNumber: "asc" },
    }),
    prisma.driver.findMany({
      orderBy: { firstName: "asc" },
    }),
    prisma.project.findMany({
      select: {
        id: true,
        name: true,
        code: true,
      },
      orderBy: { name: "asc" },
    }),
  ]);

  const vehicleOptions = vehicles.map((v) => ({
    id: v.id,
    plateNumber: v.plateNumber,
    make: v.make,
    model: v.model,
    status: v.status,
  }));

  const driverOptions = drivers.map((d) => ({
    id: d.id,
    name: `${d.firstName} ${d.lastName}`,
    license: d.licenseNumber,
    status: d.status,
  }));

  const projectOptions = projects.map((p) => ({
    id: p.id,
    name: p.name,
    code: p.code,
  }));

  const totalTrips = trips.length;
  const activeTrips = trips.filter((t) => !t.arrivalTime);
  const completedTrips = trips.filter((t) => !!t.arrivalTime);
  const totalMileage = trips.reduce((acc, t) => acc + (t.mileage || 0), 0);
  const totalFuel = trips.reduce((acc, t) => acc + Number(t.fuelConsumed || 0), 0);
  const fleetAvgKmL = totalFuel > 0 ? (totalMileage / totalFuel).toFixed(1) : "N/A";

  return (
    <div className="space-y-8 pb-12">
      {/* Top Navigation & Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <Link
            href="/fleet"
            className="inline-flex items-center gap-1.5 text-blue-600 dark:text-blue-400 hover:underline text-xs font-semibold uppercase tracking-wider mb-2"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Fleet Master
          </Link>
          <h1 className="text-2xl sm:text-3xl font-black text-gray-900 dark:text-white tracking-tight flex items-center gap-3">
            <span className="p-2 rounded-xl bg-blue-600 text-white shadow-md shadow-blue-500/20">
              <Truck className="w-6 h-6" />
            </span>
            Fleet Dispatch & Fuel Monitoring (FM-VD)
          </h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            TNT Construction & Trading • Automated Vehicle Dispatches, Mission Authorizations & Fuel Logs
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <AddVehicleModal />
          <AddDriverModal />
          <NewDispatchButton
            vehicles={vehicleOptions}
            drivers={driverOptions}
            projects={projectOptions}
          />
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-amber-600 dark:text-amber-400 uppercase tracking-wider">
              Active On-Trip Vehicles
            </p>
            <h3 className="text-2xl font-black text-amber-600 dark:text-amber-400 mt-1">{activeTrips.length}</h3>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Currently on mission routes</p>
          </div>
          <div className="p-3 bg-amber-50 dark:bg-amber-950/50 text-amber-600 rounded-xl">
            <Activity className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider">
              Completed Missions
            </p>
            <h3 className="text-2xl font-black text-emerald-600 dark:text-emerald-400 mt-1">{completedTrips.length}</h3>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Safely returned to base</p>
          </div>
          <div className="p-3 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 rounded-xl">
            <CheckCircle2 className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-blue-600 dark:text-blue-400 uppercase tracking-wider">
              Cumulative Distance
            </p>
            <h3 className="text-2xl font-black text-blue-600 dark:text-blue-400 mt-1">
              {totalMileage.toLocaleString()} <span className="text-sm font-bold text-gray-500">KM</span>
            </h3>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Total recorded travel</p>
          </div>
          <div className="p-3 bg-blue-50 dark:bg-blue-950/50 text-blue-600 rounded-xl">
            <Gauge className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 uppercase tracking-wider">
              Fuel Burned & Efficiency
            </p>
            <h3 className="text-2xl font-black text-indigo-600 dark:text-indigo-400 mt-1">
              {totalFuel.toFixed(0)} <span className="text-sm font-bold text-gray-500">Liters</span>
            </h3>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Avg: {fleetAvgKmL} KM/L</p>
          </div>
          <div className="p-3 bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 rounded-xl">
            <Fuel className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Active On-Trip Priority Alert Section */}
      {activeTrips.length > 0 && (
        <div className="bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 rounded-2xl p-6">
          <div className="flex items-center gap-2 mb-4">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-500 animate-ping" />
            <h3 className="text-base font-bold text-amber-900 dark:text-amber-200">
              Active Dispatches in Transit ({activeTrips.length})
            </h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {activeTrips.map((trip) => (
              <div
                key={trip.id}
                className="bg-white dark:bg-slate-900 rounded-xl p-4 border border-amber-200/80 dark:border-amber-700/50 shadow-xs flex flex-col justify-between space-y-3"
              >
                <div>
                  <div className="flex justify-between items-start">
                    <span className="font-mono text-xs font-bold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/60 px-2 py-0.5 rounded border border-blue-200 dark:border-blue-900">
                      {trip.vehicle.plateNumber}
                    </span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300">
                      EN ROUTE
                    </span>
                  </div>
                  <h4 className="text-sm font-bold text-gray-900 dark:text-white mt-2">
                    {trip.vehicle.make} {trip.vehicle.model}
                  </h4>
                  <p className="text-xs text-gray-600 dark:text-gray-300 flex items-center gap-1 mt-1">
                    <MapPin className="w-3.5 h-3.5 text-red-500 shrink-0" />
                    <span className="truncate">{trip.destination}</span>
                  </p>
                  <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-1 italic line-clamp-2">
                    &quot;{trip.purpose}&quot;
                  </p>
                </div>

                <div className="pt-2 border-t border-gray-100 dark:border-slate-800 flex items-center justify-between">
                  <div className="text-[11px] text-gray-500 dark:text-gray-400">
                    <span className="font-semibold text-gray-700 dark:text-gray-300">
                      {trip.driver.firstName} {trip.driver.lastName}
                    </span>
                    <span className="block text-[10px]">
                      Out: {trip.departureTime.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                    </span>
                  </div>
                  <CompleteTripButton
                    tripId={trip.id}
                    vehiclePlate={trip.vehicle.plateNumber}
                    departureTime={trip.departureTime.toLocaleDateString()}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Complete Dispatch Registry Table */}
      <div className="bg-white dark:bg-slate-900 shadow-xs border border-gray-200 dark:border-slate-800 rounded-2xl overflow-hidden">
        <div className="p-5 border-b border-gray-100 dark:border-slate-800 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
          <div>
            <h3 className="text-base font-bold text-gray-900 dark:text-white">Master Dispatch & Fuel Register</h3>
            <p className="text-xs text-gray-500 dark:text-gray-400">All authenticated vehicle movements and returns</p>
          </div>
          <span className="text-xs font-semibold text-gray-500 dark:text-gray-400">
            {trips.length} Total Trip Logs
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200 dark:divide-slate-800 text-xs">
            <thead className="bg-gray-50 dark:bg-slate-950 text-gray-500 dark:text-gray-400 uppercase font-semibold">
              <tr>
                <th className="px-5 py-3.5 text-left">Vehicle & Driver</th>
                <th className="px-5 py-3.5 text-left">Destination & Scope</th>
                <th className="px-5 py-3.5 text-left">Timing (Departure / Arrival)</th>
                <th className="px-5 py-3.5 text-right">Distance (KM)</th>
                <th className="px-5 py-3.5 text-right">Fuel (L) & Efficiency</th>
                <th className="px-5 py-3.5 text-center">Status</th>
                <th className="px-5 py-3.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-slate-800 bg-white dark:bg-slate-900 text-gray-700 dark:text-gray-300">
              {trips.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-10 text-center text-sm text-gray-500 dark:text-gray-400">
                    No dispatch trips logged yet. Click &quot;New Dispatch Request&quot; above to authorize a trip.
                  </td>
                </tr>
              ) : (
                trips.map((trip) => {
                  const isCompleted = !!trip.arrivalTime;
                  const km = trip.mileage || 0;
                  const liters = Number(trip.fuelConsumed || 0);
                  const eff = km > 0 && liters > 0 ? (km / liters).toFixed(1) : null;

                  return (
                    <tr key={trip.id} className="hover:bg-gray-50/80 dark:hover:bg-slate-800/50 transition-colors">
                      {/* Vehicle & Driver */}
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-lg bg-blue-50 dark:bg-blue-950/60 text-blue-600 flex items-center justify-center shrink-0">
                            <Truck className="w-4 h-4" />
                          </div>
                          <div>
                            <span className="font-mono font-bold text-gray-900 dark:text-white">
                              {trip.vehicle.plateNumber}
                            </span>
                            <div className="text-[11px] text-gray-500 dark:text-gray-400">
                              {trip.vehicle.make} {trip.vehicle.model}
                            </div>
                            <div className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 flex items-center gap-1 mt-0.5">
                              <UserCheck className="w-3 h-3" />
                              {trip.driver.firstName} {trip.driver.lastName}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Destination & Mission */}
                      <td className="px-5 py-4">
                        <div className="font-semibold text-gray-900 dark:text-white flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5 text-red-500 shrink-0" />
                          <span>{trip.destination}</span>
                        </div>
                        <div className="text-[11px] text-gray-500 dark:text-gray-400 mt-1 max-w-xs line-clamp-2">
                          {trip.purpose}
                        </div>
                        {trip.project && (
                          <span className="inline-block mt-1 text-[10px] font-semibold px-2 py-0.5 rounded bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-900/60">
                            {trip.project.name}
                          </span>
                        )}
                      </td>

                      {/* Timing */}
                      <td className="px-5 py-4 space-y-1">
                        <div className="flex items-center gap-1 text-gray-800 dark:text-gray-200">
                          <Clock className="w-3.5 h-3.5 text-gray-400" />
                          <span>Out: {trip.departureTime.toLocaleDateString()} {trip.departureTime.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>
                        </div>
                        {trip.arrivalTime ? (
                          <div className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>In: {trip.arrivalTime.toLocaleDateString()} {trip.arrivalTime.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>
                          </div>
                        ) : (
                          <div className="text-amber-600 dark:text-amber-400 font-semibold flex items-center gap-1 text-[11px]">
                            <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-ping" />
                            Currently in transit
                          </div>
                        )}
                      </td>

                      {/* Distance */}
                      <td className="px-5 py-4 text-right">
                        <span className="font-mono text-sm font-bold text-gray-900 dark:text-white">
                          {trip.mileage ? `${trip.mileage.toLocaleString()} km` : "—"}
                        </span>
                      </td>

                      {/* Fuel & Efficiency */}
                      <td className="px-5 py-4 text-right">
                        <div className="font-mono font-bold text-gray-900 dark:text-white">
                          {trip.fuelConsumed ? `${Number(trip.fuelConsumed)} L` : "—"}
                        </div>
                        {eff && (
                          <div className="text-[11px] font-semibold text-blue-600 dark:text-blue-400">
                            {eff} km/L
                          </div>
                        )}
                      </td>

                      {/* Status */}
                      <td className="px-5 py-4 text-center">
                        {isCompleted ? (
                          <span className="px-2.5 py-1 text-[11px] font-bold rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
                            COMPLETED
                          </span>
                        ) : (
                          <span className="px-2.5 py-1 text-[11px] font-bold rounded-full bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 animate-pulse">
                            ON TRIP
                          </span>
                        )}
                      </td>

                      {/* Action */}
                      <td className="px-5 py-4 text-right">
                        {!isCompleted ? (
                          <CompleteTripButton
                            tripId={trip.id}
                            vehiclePlate={trip.vehicle.plateNumber}
                            departureTime={trip.departureTime.toLocaleDateString()}
                          />
                        ) : (
                          <span className="text-[11px] text-gray-400 dark:text-gray-500">Archived</span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Fleet Fuel Standards & Benchmark Reference */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 overflow-hidden shadow-xs">
        <div className="p-6 border-b border-gray-100 dark:border-slate-800 flex items-center gap-3">
          <div className="p-2.5 bg-blue-50 dark:bg-blue-950/50 text-blue-600 rounded-xl">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-gray-900 dark:text-white">
              Fleet Vehicle Fuel Consumption & Benchmark Efficiency Matrix
            </h3>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              TNT Standards for Fuel Economy Tracking and Anomaly Detection
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-gray-50 dark:bg-slate-950 border-b border-gray-200 dark:border-slate-800 text-gray-600 dark:text-gray-400 uppercase font-semibold">
              <tr>
                <th className="py-3 px-4">Vehicle Category</th>
                <th className="py-3 px-4">Representative Models</th>
                <th className="py-3 px-4 text-right">Normal Fuel Economy</th>
                <th className="py-3 px-4 text-right">Standard L / 100 KM</th>
                <th className="py-3 px-6">Audit Alert Threshold</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-slate-800 text-gray-700 dark:text-gray-300">
              <tr className="hover:bg-gray-50 dark:hover:bg-slate-800/50">
                <td className="py-3 px-4 font-bold text-gray-900 dark:text-white">Heavy Tipper / Dump Truck</td>
                <td className="py-3 px-4">Sinotruk Howo 371 (6x4 / 8x4)</td>
                <td className="py-3 px-4 text-right font-mono font-bold text-blue-600">2.2 – 2.8 KM / L</td>
                <td className="py-3 px-4 text-right font-mono">35 – 45 L / 100 KM</td>
                <td className="py-3 px-6 text-amber-600 dark:text-amber-400">
                  Flag if economy drops below 2.0 KM/L or idle exceeds 35% of trip time.
                </td>
              </tr>
              <tr className="hover:bg-gray-50 dark:hover:bg-slate-800/50">
                <td className="py-3 px-4 font-bold text-gray-900 dark:text-white">Transit Concrete Mixer (10m³)</td>
                <td className="py-3 px-4">Sinotruk Howo Concrete Mixer</td>
                <td className="py-3 px-4 text-right font-mono font-bold text-blue-600">1.8 – 2.4 KM / L</td>
                <td className="py-3 px-4 text-right font-mono">42 – 55 L / 100 KM</td>
                <td className="py-3 px-6 text-amber-600 dark:text-amber-400">
                  Includes drum PTO rotation fuel penalty; drum rotation timer audited separately.
                </td>
              </tr>
              <tr className="hover:bg-gray-50 dark:hover:bg-slate-800/50">
                <td className="py-3 px-4 font-bold text-gray-900 dark:text-white">Flatbed & Cargo Trucks</td>
                <td className="py-3 px-4">Isuzu FSR 33 / FTR</td>
                <td className="py-3 px-4 text-right font-mono font-bold text-blue-600">4.5 – 6.0 KM / L</td>
                <td className="py-3 px-4 text-right font-mono">17 – 22 L / 100 KM</td>
                <td className="py-3 px-6 text-amber-600 dark:text-amber-400">
                  Audit fuel coupon vs GPS trip odometer distance.
                </td>
              </tr>
              <tr className="hover:bg-gray-50 dark:hover:bg-slate-800/50">
                <td className="py-3 px-4 font-bold text-gray-900 dark:text-white">Light Utility / Project 4x4</td>
                <td className="py-3 px-4">Toyota Hilux D/C, Land Cruiser Prado</td>
                <td className="py-3 px-4 text-right font-mono font-bold text-blue-600">9.0 – 12.5 KM / L</td>
                <td className="py-3 px-4 text-right font-mono">8 – 11 L / 100 KM</td>
                <td className="py-3 px-6 text-emerald-600 dark:text-emerald-400">
                  Standard urban & highway site inspection parameters.
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

import { prisma } from "@/lib/prisma";
import { Plus } from "lucide-react";
import Link from "next/link";

export default async function FleetPage() {
  const vehicles = await prisma.vehicle.findMany({
    orderBy: { plateNumber: "asc" }
  });

  const tripLogs = await prisma.tripLog.findMany({
    take: 10,
    orderBy: { departureTime: "desc" },
    include: {
      vehicle: true,
      driver: true,
      project: true
    }
  });

  return (
    <div>
      <div className="sm:flex sm:items-center sm:justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Fleet Management</h1>
          <p className="mt-2 text-sm text-gray-700 dark:text-gray-300">Track vehicles, drivers, and fuel consumption.</p>
        </div>
        <div className="mt-4 sm:mt-0 flex gap-4">
          <Link
            href="/fleet/dispatch"
            className="inline-flex items-center justify-center rounded-md border border-gray-300 bg-orange-50 px-4 py-2 text-sm font-medium text-orange-700 shadow-sm hover:bg-orange-100"
          >
            Dispatch & Tracking
          </Link>
          <button className="inline-flex items-center justify-center rounded-md border border-transparent bg-blue-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-blue-700">
            <Plus className="-ml-1 mr-2 h-5 w-5" />
            Add Vehicle
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div>
          <h2 className="text-lg font-medium text-gray-900 dark:text-white mb-4">Vehicles</h2>
          <div className="overflow-hidden shadow ring-1 ring-black ring-opacity-5 md:rounded-lg">
            <table className="min-w-full divide-y divide-gray-300">
              <thead className="bg-gray-50 dark:bg-slate-950">
                <tr>
                  <th className="py-3.5 pl-4 pr-3 text-left text-sm font-semibold text-gray-900 dark:text-white">Plate No</th>
                  <th className="px-3 py-3.5 text-left text-sm font-semibold text-gray-900 dark:text-white">Make/Model</th>
                  <th className="px-3 py-3.5 text-left text-sm font-semibold text-gray-900 dark:text-white">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 bg-white dark:bg-slate-900">
                {vehicles.length === 0 ? (
                  <tr><td colSpan={3} className="py-4 text-center text-sm text-gray-500 dark:text-gray-400">No vehicles tracked.</td></tr>
                ) : vehicles.map(v => (
                  <tr key={v.id}>
                    <td className="whitespace-nowrap py-3 pl-4 pr-3 text-sm font-medium text-gray-900 dark:text-white">{v.plateNumber}</td>
                    <td className="whitespace-nowrap px-3 py-3 text-sm text-gray-500 dark:text-gray-400">{v.make} {v.model} ({v.year})</td>
                    <td className="whitespace-nowrap px-3 py-3 text-sm">
                      <span className={`inline-flex rounded-full px-2 text-xs font-semibold leading-5 ${
                        v.status === 'AVAILABLE' ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'
                      }`}>
                        {v.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div>
          <h2 className="text-lg font-medium text-gray-900 dark:text-white mb-4">Recent Trips</h2>
          <div className="overflow-hidden shadow ring-1 ring-black ring-opacity-5 md:rounded-lg">
            <table className="min-w-full divide-y divide-gray-300">
              <thead className="bg-gray-50 dark:bg-slate-950">
                <tr>
                  <th className="py-3.5 pl-4 pr-3 text-left text-sm font-semibold text-gray-900 dark:text-white">Vehicle & Driver</th>
                  <th className="px-3 py-3.5 text-left text-sm font-semibold text-gray-900 dark:text-white">Destination</th>
                  <th className="px-3 py-3.5 text-left text-sm font-semibold text-gray-900 dark:text-white">Fuel</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 bg-white dark:bg-slate-900">
                {tripLogs.length === 0 ? (
                  <tr><td colSpan={3} className="py-4 text-center text-sm text-gray-500 dark:text-gray-400">No trips logged.</td></tr>
                ) : tripLogs.map(t => (
                  <tr key={t.id}>
                    <td className="whitespace-nowrap py-3 pl-4 pr-3 text-sm font-medium text-gray-900 dark:text-white">
                      <div>{t.vehicle.plateNumber}</div>
                      <div className="text-xs text-gray-500 dark:text-gray-400">{t.driver.firstName} {t.driver.lastName}</div>
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 text-sm text-gray-500 dark:text-gray-400">
                      <div>{t.destination}</div>
                      <div className="text-xs text-gray-400">{t.project?.code}</div>
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 text-sm text-gray-500 dark:text-gray-400">
                      {t.fuelConsumed ? `${t.fuelConsumed.toString()} L` : '-'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}

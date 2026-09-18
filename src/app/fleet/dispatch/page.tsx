import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { Truck, MapPin, Calendar, Fuel } from "lucide-react";

export default async function FleetDispatchPage() {
  const trips = await prisma.tripLog.findMany({
    include: {
      vehicle: true,
      driver: true
    },
    orderBy: { departureTime: 'desc' }
  });

  return (
    <div>
      <div className="mb-6 flex justify-between items-center">
        <div>
          <Link href={`/fleet`} className="text-blue-600 hover:underline text-sm mb-4 inline-block">
            &larr; Back to Fleet Dashboard
          </Link>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Vehicle Dispatching (FM-VD)</h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">Log and monitor vehicle trips, driver assignments, and fuel consumption.</p>
        </div>
        <button className="flex items-center justify-center p-3 bg-blue-600 text-white rounded-lg shadow-sm hover:bg-blue-700 font-medium text-sm">
          + New Dispatch Request
        </button>
      </div>

      <div className="bg-white dark:bg-slate-900 shadow overflow-hidden sm:rounded-lg">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50 dark:bg-slate-950">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Vehicle & Driver</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Route & Purpose</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Timing</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Metrics</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Status</th>
            </tr>
          </thead>
          <tbody className="bg-white dark:bg-slate-900 divide-y divide-gray-200">
            {trips.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-6 py-4 text-center text-sm text-gray-500 dark:text-gray-400">No dispatch logs found.</td>
              </tr>
            ) : trips.map(trip => (
              <tr key={trip.id} className="hover:bg-gray-50 dark:bg-slate-950 transition-colors">
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="flex items-center">
                    <div className="h-10 w-10 flex-shrink-0 bg-blue-100 rounded-full flex items-center justify-center">
                      <Truck className="h-5 w-5 text-blue-600" />
                    </div>
                    <div className="ml-4">
                      <div className="text-sm font-bold text-gray-900 dark:text-white">{trip.vehicle.plateNumber}</div>
                      <div className="text-xs text-gray-500 dark:text-gray-400">{trip.vehicle.make} {trip.vehicle.model}</div>
                      <div className="text-xs font-medium text-gray-700 dark:text-gray-300 mt-1 flex items-center">
                        <span className="w-2 h-2 bg-green-500 rounded-full mr-1"></span> {trip.driver.firstName} {trip.driver.lastName}
                      </div>
                    </div>
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="text-sm text-gray-900 dark:text-white flex items-center mb-1">
                    <MapPin className="w-4 h-4 text-red-500 mr-1" /> {trip.destination}
                  </div>
                  <div className="text-xs text-gray-500 dark:text-gray-400 pl-5">{trip.purpose}</div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="text-sm text-gray-900 dark:text-white flex items-center">
                    <Calendar className="w-4 h-4 text-gray-400 mr-1" />
                    Out: {trip.departureTime.toLocaleString()}
                  </div>
                  {trip.arrivalTime && (
                    <div className="text-xs text-gray-500 dark:text-gray-400 pl-5 mt-1">
                      In: {trip.arrivalTime.toLocaleString()}
                    </div>
                  )}
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="text-sm font-medium text-gray-900 dark:text-white">{trip.mileage ? `${trip.mileage} km` : '-'}</div>
                  <div className="text-xs text-gray-500 dark:text-gray-400 flex items-center mt-1">
                    <Fuel className="w-3 h-3 mr-1 text-gray-400" />
                    {trip.fuelConsumed ? `${Number(trip.fuelConsumed)} L` : '-'}
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  {trip.arrivalTime ? (
                    <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-green-100 text-green-800">
                      COMPLETED
                    </span>
                  ) : (
                    <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-yellow-100 text-yellow-800 animate-pulse">
                      ON TRIP
                    </span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

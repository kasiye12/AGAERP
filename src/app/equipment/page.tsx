import { prisma } from "@/lib/prisma";
import { Plus } from "lucide-react";
import Link from "next/link";

export default async function EquipmentPage() {
  const equipments = await prisma.equipment.findMany({
    orderBy: {
      equipmentCode: "asc"
    }
  });

  return (
    <div>
      <div className="sm:flex sm:items-center sm:justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Equipment Administration</h1>
          <p className="mt-2 text-sm text-gray-700">
            Manage heavy machinery, vehicles, and construction equipment.
          </p>
        </div>
        <div className="mt-4 sm:mt-0 flex gap-4">
          <Link
            href="/equipment/maintenance"
            className="inline-flex items-center justify-center rounded-md border border-gray-300 bg-red-50 px-4 py-2 text-sm font-medium text-red-700 shadow-sm hover:bg-red-100"
          >
            Maintenance (Job Cards)
          </Link>
          <Link
            href="/equipment/deployment"
            className="inline-flex items-center justify-center rounded-md border border-gray-300 bg-orange-50 px-4 py-2 text-sm font-medium text-orange-700 shadow-sm hover:bg-orange-100"
          >
            Dispatch & Transfer
          </Link>
          <button
            className="inline-flex items-center justify-center rounded-md border border-transparent bg-blue-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 sm:w-auto"
          >
            <Plus className="-ml-1 mr-2 h-5 w-5" />
            Add Equipment
          </button>
        </div>
      </div>

      <div className="overflow-hidden shadow ring-1 ring-black ring-opacity-5 md:rounded-lg">
        <table className="min-w-full divide-y divide-gray-300">
          <thead className="bg-gray-50">
            <tr>
              <th scope="col" className="py-3.5 pl-4 pr-3 text-left text-sm font-semibold text-gray-900 sm:pl-6">Code</th>
              <th scope="col" className="px-3 py-3.5 text-left text-sm font-semibold text-gray-900">Name</th>
              <th scope="col" className="px-3 py-3.5 text-left text-sm font-semibold text-gray-900">Category</th>
              <th scope="col" className="px-3 py-3.5 text-left text-sm font-semibold text-gray-900">Plate Number</th>
              <th scope="col" className="px-3 py-3.5 text-left text-sm font-semibold text-gray-900">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200 bg-white">
            {equipments.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-8 text-center text-sm text-gray-500">
                  No equipment found.
                </td>
              </tr>
            ) : equipments.map((eq) => (
              <tr key={eq.id}>
                <td className="whitespace-nowrap py-4 pl-4 pr-3 text-sm font-medium text-gray-900 sm:pl-6">
                  {eq.equipmentCode}
                </td>
                <td className="whitespace-nowrap px-3 py-4 text-sm text-gray-500">{eq.name}</td>
                <td className="whitespace-nowrap px-3 py-4 text-sm text-gray-500">{eq.category}</td>
                <td className="whitespace-nowrap px-3 py-4 text-sm text-gray-500">{eq.plateNumber || "-"}</td>
                <td className="whitespace-nowrap px-3 py-4 text-sm text-gray-500">
                  <span className={`inline-flex rounded-full px-2 text-xs font-semibold leading-5 ${
                    eq.status === 'AVAILABLE' ? 'bg-green-100 text-green-800' : 
                    eq.status === 'DEPLOYED' ? 'bg-blue-100 text-blue-800' :
                    'bg-yellow-100 text-yellow-800'
                  }`}>
                    {eq.status}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

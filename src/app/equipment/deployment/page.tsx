import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { Truck, RefreshCw, CalendarCheck } from "lucide-react";

export default async function EquipmentDeploymentPage() {
  const deployments = await prisma.equipmentDeployment.findMany({
    orderBy: { deployDate: 'desc' },
    include: {
      equipment: true,
      project: true
    }
  });

  return (
    <div>
      <div className="mb-6">
        <Link href={`/equipment`} className="text-blue-600 hover:underline text-sm mb-4 inline-block">
          &larr; Back to Equipment Master
        </Link>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Equipment Dispatch & Transfer (EA-ED & EA-ET)</h1>
        <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">Manage heavy machinery transfers, rentals, and active deployments.</p>
      </div>

      <div className="mb-8 grid grid-cols-1 md:grid-cols-3 gap-4">
        <button className="flex items-center justify-center p-4 bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-lg shadow-sm hover:bg-blue-50 text-blue-700 font-semibold text-sm">
          <Truck className="w-5 h-5 mr-2" />
          Dispatch to Site
        </button>
        <button className="flex items-center justify-center p-4 bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-lg shadow-sm hover:bg-orange-50 text-orange-700 font-semibold text-sm">
          <RefreshCw className="w-5 h-5 mr-2" />
          Transfer Equipment
        </button>
        <button className="flex items-center justify-center p-4 bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-lg shadow-sm hover:bg-green-50 text-green-700 font-semibold text-sm">
          <CalendarCheck className="w-5 h-5 mr-2" />
          Log Third-Party Rental
        </button>
      </div>

      <div className="bg-white dark:bg-slate-900 shadow overflow-hidden sm:rounded-lg">
        <div className="px-4 py-5 sm:px-6 border-b border-gray-200 dark:border-slate-800 bg-gray-50 dark:bg-slate-950">
          <h3 className="text-lg leading-6 font-medium text-gray-900 dark:text-white">Active Deployment Log</h3>
        </div>
        
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50 dark:bg-slate-950">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Equipment</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Project Site</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Status</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Deploy Date</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Rental Rate (ETB)</th>
              </tr>
            </thead>
            <tbody className="bg-white dark:bg-slate-900 divide-y divide-gray-200">
              {deployments.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-4 text-center text-sm text-gray-500 dark:text-gray-400">No equipment deployments found.</td>
                </tr>
              ) : deployments.map(dep => (
                <tr key={dep.id}>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm font-medium text-gray-900 dark:text-white">{dep.equipment.name}</div>
                    <div className="text-xs text-gray-500 dark:text-gray-400">{dep.equipment.plateNumber}</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                    {dep.project.name}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`px-2 py-1 inline-flex text-xs leading-5 font-semibold rounded-full 
                      ${dep.status === 'ACTIVE' ? 'bg-green-100 text-green-800' : 
                        dep.status === 'TRANSFERRED' ? 'bg-orange-100 text-orange-800' : 
                        'bg-gray-100 text-gray-800'}`}>
                      {dep.status}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                    {dep.deployDate.toLocaleDateString()}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-white text-right">
                    {dep.rentalRate ? `${Number(dep.rentalRate).toLocaleString()} / hr` : 'Internal'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

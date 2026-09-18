import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { Wrench, Clock, CheckCircle, AlertTriangle } from "lucide-react";

export default async function JobCardsPage() {
  const jobCards = await prisma.jobCard.findMany({
    include: {
      equipment: true,
      vehicle: true,
      serviceInputs: { include: { material: true } }
    },
    orderBy: { issueDate: 'desc' }
  });

  return (
    <div>
      <div className="mb-6 flex justify-between items-center">
        <div>
          <Link href={`/equipment`} className="text-blue-600 hover:underline text-sm mb-4 inline-block">
            &larr; Back to Equipment Dashboard
          </Link>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Job Card Management (MaiM-JCM)</h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">Track vehicle/equipment maintenance, mechanic assignments, and service inputs.</p>
        </div>
        <button className="flex items-center justify-center p-3 bg-blue-600 text-white rounded-lg shadow-sm hover:bg-blue-700 font-medium text-sm">
          + Open Job Card
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
        {jobCards.length === 0 ? (
          <div className="col-span-full p-8 text-center text-gray-500 dark:text-gray-400 bg-white dark:bg-slate-900 rounded-lg shadow">No job cards found.</div>
        ) : jobCards.map(job => {
          const targetName = job.equipment ? job.equipment.name : job.vehicle ? `${job.vehicle.make} ${job.vehicle.model} (${job.vehicle.plateNumber})` : 'Unknown';
          
          let statusColor = "bg-blue-100 text-blue-800";
          if (job.status === 'COMPLETED' || job.status === 'CLOSED') statusColor = "bg-green-100 text-green-800";
          
          return (
            <div key={job.id} className="bg-white dark:bg-slate-900 shadow rounded-lg p-6 border-t-4 border-gray-700">
              <div className="flex justify-between items-start mb-4">
                <div>
                  <div className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1">{job.jobNumber} • {job.serviceType}</div>
                  <h3 className="text-lg font-bold text-gray-900 dark:text-white">{targetName}</h3>
                </div>
                <span className={`px-2 py-1 text-xs font-bold rounded ${statusColor}`}>
                  {job.status}
                </span>
              </div>
              
              <div className="mb-4">
                <span className="block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase mb-1">Complaint / Issue</span>
                <p className="text-sm text-gray-800 bg-red-50 p-3 rounded border border-red-100 flex items-start">
                  <AlertTriangle className="w-4 h-4 text-red-500 mr-2 flex-shrink-0 mt-0.5" />
                  {job.complaint}
                </p>
              </div>
              
              <div className="grid grid-cols-2 gap-4 mb-4 text-sm">
                <div>
                  <span className="block text-xs text-gray-500 dark:text-gray-400">Mechanic</span>
                  <span className="font-medium flex items-center mt-1">
                    <Wrench className="w-3 h-3 mr-1 text-gray-400" />
                    {job.mechanicName || 'Unassigned'}
                  </span>
                </div>
                <div>
                  <span className="block text-xs text-gray-500 dark:text-gray-400">Opened</span>
                  <span className="font-medium flex items-center mt-1">
                    <Clock className="w-3 h-3 mr-1 text-gray-400" />
                    {job.issueDate.toLocaleDateString()}
                  </span>
                </div>
              </div>

              {job.serviceInputs.length > 0 && (
                <div className="pt-4 border-t border-gray-100">
                  <span className="block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase mb-2">Service Inputs & Parts</span>
                  <ul className="space-y-2 text-sm text-gray-600 bg-gray-50 dark:bg-slate-950 p-3 rounded">
                    {job.serviceInputs.map(input => (
                      <li key={input.id} className="flex justify-between">
                        <span>{input.description} {input.material && `(${input.material.name})`}</span>
                        <span className="font-medium">{Number(input.quantityUsed)} {input.material?.uom || 'units'}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

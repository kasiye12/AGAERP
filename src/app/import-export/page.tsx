import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { Globe, Ship, CheckCircle, Clock, MapPin } from "lucide-react";

export default async function ImportExportPage() {
  const lcs = await prisma.letterOfCredit.findMany({
    include: {
      shipments: true
    },
    orderBy: { issueDate: 'desc' }
  });

  return (
    <div>
      <div className="mb-6 flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Import/Export Operations (IE-IO)</h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">Manage LC/CAD/TT, shipments, and customs tracking.</p>
        </div>
        <div className="flex gap-3">
          <button className="flex items-center justify-center p-3 border border-gray-300 bg-white dark:bg-slate-900 text-gray-700 dark:text-gray-300 rounded-lg shadow-sm hover:bg-gray-50 dark:bg-slate-950 font-medium text-sm">
            + New Shipment
          </button>
          <button className="flex items-center justify-center p-3 bg-blue-600 text-white rounded-lg shadow-sm hover:bg-blue-700 font-medium text-sm">
            + Open LC
          </button>
        </div>
      </div>

      <div className="space-y-6">
        {lcs.length === 0 ? (
          <div className="p-8 text-center text-gray-500 dark:text-gray-400 bg-white dark:bg-slate-900 rounded-lg shadow">No import operations found.</div>
        ) : lcs.map(lc => {
          return (
            <div key={lc.id} className="bg-white dark:bg-slate-900 shadow rounded-lg overflow-hidden border border-gray-200 dark:border-slate-800">
              <div className="px-6 py-4 border-b border-gray-100 bg-gray-50 dark:bg-slate-950 flex justify-between items-center">
                <div className="flex items-center">
                  <div className="h-10 w-10 bg-indigo-100 rounded-lg flex items-center justify-center mr-4">
                    <Globe className="h-5 w-5 text-indigo-600" />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-gray-900 dark:text-white">
                      {lc.lcNumber}
                    </h3>
                    <div className="text-sm font-medium text-gray-600">Bank: {lc.bankName}</div>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-xl font-bold text-gray-900 dark:text-white">{Number(lc.amount).toLocaleString()} {lc.currency}</div>
                  <div className={`text-xs font-bold uppercase tracking-wider mt-1 ${lc.status === 'OPEN' ? 'text-green-600' : 'text-gray-500 dark:text-gray-400'}`}>
                    Status: {lc.status}
                  </div>
                </div>
              </div>
              
              <div className="p-6">
                <h4 className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-4 flex items-center">
                  <Ship className="w-4 h-4 mr-2" />
                  Shipments & Customs Clearance
                </h4>
                
                {lc.shipments.length === 0 ? (
                  <p className="text-sm text-gray-500 dark:text-gray-400 italic">No shipments registered for this LC.</p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="min-w-full text-sm text-left">
                      <thead className="bg-gray-50 dark:bg-slate-950 text-gray-600">
                        <tr>
                          <th className="py-2 px-3 font-medium rounded-l">Tracking Number</th>
                          <th className="py-2 px-3 font-medium">Route</th>
                          <th className="py-2 px-3 font-medium">Arrival (ETA)</th>
                          <th className="py-2 px-3 font-medium rounded-r">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100">
                        {lc.shipments.map(shipment => (
                          <tr key={shipment.id} className="hover:bg-gray-50 dark:bg-slate-950">
                            <td className="py-3 px-3 font-bold text-gray-900 dark:text-white">
                              {shipment.trackingNumber}
                            </td>
                            <td className="py-3 px-3 text-gray-600">
                              <div className="flex items-center text-xs">
                                <MapPin className="w-3 h-3 mr-1 text-gray-400" /> {shipment.origin} &rarr; {shipment.destination}
                              </div>
                            </td>
                            <td className="py-3 px-3 text-gray-600">
                              {shipment.eta ? shipment.eta.toLocaleDateString() : 'TBD'}
                            </td>
                            <td className="py-3 px-3">
                              <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${
                                shipment.status === 'DELIVERED' ? 'bg-green-100 text-green-800' :
                                shipment.status === 'CUSTOMS' ? 'bg-yellow-100 text-yellow-800' :
                                'bg-gray-100 text-gray-800'
                              }`}>
                                {shipment.status === 'DELIVERED' ? <CheckCircle className="w-3 h-3 mr-1" /> : <Clock className="w-3 h-3 mr-1" />}
                                {shipment.status}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { Building, Truck, Monitor, MonitorSmartphone, Settings } from "lucide-react";

export default async function FixedAssetsPage() {
  const assets = await prisma.fixedAsset.findMany({
    orderBy: { purchaseDate: 'desc' }
  });

  const getIcon = (category: string) => {
    switch (category) {
      case 'IMMOVABLE': return <Building className="w-5 h-5 text-indigo-600" />;
      case 'MOVABLE': return <Truck className="w-5 h-5 text-indigo-600" />;
      default: return <MonitorSmartphone className="w-5 h-5 text-indigo-600" />;
    }
  };

  return (
    <div>
      <div className="mb-6 flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Fixed Asset Management (FA-AA)</h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">Track company assets, depreciation, ownership, and custody.</p>
        </div>
        <button className="flex items-center justify-center p-3 bg-blue-600 text-white rounded-lg shadow-sm hover:bg-blue-700 font-medium text-sm">
          + Register Fixed Asset
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {assets.length === 0 ? (
          <div className="col-span-full p-8 text-center text-gray-500 dark:text-gray-400 bg-white dark:bg-slate-900 rounded-lg shadow">No fixed assets found.</div>
        ) : assets.map(asset => {
          return (
            <div key={asset.id} className="bg-white dark:bg-slate-900 shadow rounded-lg p-5 border border-gray-200 dark:border-slate-800">
              <div className="flex items-start justify-between border-b border-gray-100 pb-4 mb-4">
                <div className="flex items-center">
                  <div className="h-10 w-10 bg-indigo-50 rounded-lg flex items-center justify-center mr-3">
                    {getIcon(asset.category)}
                  </div>
                  <div>
                    <h3 className="text-md font-bold text-gray-900 dark:text-white">{asset.name}</h3>
                    <div className="text-xs text-gray-500 dark:text-gray-400 font-medium font-mono">{asset.assetCode}</div>
                  </div>
                </div>
                <div className="text-right">
                  <span className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                    asset.status === 'IN_USE' || asset.status === 'ACTIVE' ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'
                  }`}>
                    {asset.status}
                  </span>
                </div>
              </div>
              
              <div className="grid grid-cols-2 gap-4 text-sm mb-4">
                <div>
                  <div className="text-gray-500 dark:text-gray-400 text-xs uppercase tracking-wider font-semibold mb-1">Financials</div>
                  <div className="text-gray-900 dark:text-white font-medium">{Number(asset.purchaseValue).toLocaleString()} ETB</div>
                  <div className="text-gray-400 text-xs">Depr: {Number(asset.depreciationRate)}%</div>
                </div>
                <div>
                  <div className="text-gray-500 dark:text-gray-400 text-xs uppercase tracking-wider font-semibold mb-1">Classification</div>
                  <div className="text-gray-900 dark:text-white font-medium">{asset.category}</div>
                  <div className="text-gray-400 text-xs">{asset.subCategory || 'General'}</div>
                </div>
                <div>
                  <div className="text-gray-500 dark:text-gray-400 text-xs uppercase tracking-wider font-semibold mb-1">Dates</div>
                  <div className="text-gray-700 dark:text-gray-300 text-xs">Pur: {asset.purchaseDate.toLocaleDateString()}</div>
                  <div className="text-gray-700 dark:text-gray-300 text-xs">Svc: {asset.serviceStart ? asset.serviceStart.toLocaleDateString() : 'N/A'}</div>
                </div>
                <div>
                  <div className="text-gray-500 dark:text-gray-400 text-xs uppercase tracking-wider font-semibold mb-1">Custody</div>
                  <div className="text-gray-700 dark:text-gray-300 text-xs">{asset.custodian || 'Unassigned'}</div>
                  <div className="text-gray-700 dark:text-gray-300 text-xs">{asset.location || 'Unknown'}</div>
                </div>
              </div>
              
              <div className="border-t border-gray-100 pt-3 flex justify-between items-center">
                <span className="text-[10px] font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400 bg-gray-50 dark:bg-slate-950 px-2 py-1 rounded border border-gray-200 dark:border-slate-800">
                  {asset.ownershipType} Ownership
                </span>
                <button className="text-blue-600 text-xs font-medium hover:underline flex items-center">
                  <Settings className="w-3 h-3 mr-1" /> Manage Lifecycle
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

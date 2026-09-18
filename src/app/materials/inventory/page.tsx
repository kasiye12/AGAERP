import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { Package, ArrowRightLeft, Download, Upload } from "lucide-react";

export default async function InventoryDashboardPage() {
  const transactions = await prisma.inventoryTransaction.findMany({
    orderBy: { date: 'desc' },
    take: 20,
    include: {
      material: true,
      project: true,
      issuedBy: true
    }
  });

  const materials = await prisma.materialItem.findMany({
    include: {
      inventory: true
    }
  });

  return (
    <div>
      <div className="mb-6">
        <Link href={`/materials`} className="text-blue-600 hover:underline text-sm mb-4 inline-block">
          &larr; Back to Material Management
        </Link>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Warehouse Inventory Control (MM-GR & MM-IM)</h1>
        <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">Manage SIV, SRV, ISTV, and MDV vouchers.</p>
      </div>

      <div className="mb-8 grid grid-cols-1 md:grid-cols-4 gap-4">
        <button className="flex flex-col items-center justify-center p-4 bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-lg shadow-sm hover:bg-blue-50 text-blue-700">
          <Upload className="w-6 h-6 mb-2" />
          <span className="font-semibold text-sm">Receive Goods (GRN)</span>
        </button>
        <button className="flex flex-col items-center justify-center p-4 bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-lg shadow-sm hover:bg-green-50 text-green-700">
          <Download className="w-6 h-6 mb-2" />
          <span className="font-semibold text-sm">Issue Material (SIV)</span>
        </button>
        <button className="flex flex-col items-center justify-center p-4 bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-lg shadow-sm hover:bg-orange-50 text-orange-700">
          <ArrowRightLeft className="w-6 h-6 mb-2" />
          <span className="font-semibold text-sm">Store Transfer (ISTV)</span>
        </button>
        <button className="flex flex-col items-center justify-center p-4 bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-lg shadow-sm hover:bg-purple-50 text-purple-700">
          <Package className="w-6 h-6 mb-2" />
          <span className="font-semibold text-sm">Return Material (SRV)</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Physical Stock Overview */}
        <div className="lg:col-span-1 bg-white dark:bg-slate-900 shadow overflow-hidden sm:rounded-lg">
          <div className="px-4 py-5 sm:px-6 border-b border-gray-200 dark:border-slate-800 bg-gray-50 dark:bg-slate-950">
            <h3 className="text-lg leading-6 font-medium text-gray-900 dark:text-white">Physical Stock</h3>
          </div>
          <div className="p-0 max-h-96 overflow-y-auto">
            <ul className="divide-y divide-gray-200">
              {materials.map(mat => {
                const totalQty = mat.inventory.reduce((acc, inv) => acc + Number(inv.quantityOnHand), 0);
                return (
                  <li key={mat.id} className="p-4 hover:bg-gray-50 dark:bg-slate-950 flex justify-between items-center">
                    <div>
                      <p className="text-sm font-medium text-gray-900 dark:text-white">{mat.name}</p>
                      <p className="text-xs text-gray-500 dark:text-gray-400">{mat.code}</p>
                    </div>
                    <div className="text-right">
                      <p className={`text-sm font-bold ${totalQty < 10 ? 'text-red-600' : 'text-green-600'}`}>
                        {totalQty} {mat.uom}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>

        {/* Voucher Transaction History */}
        <div className="lg:col-span-2 bg-white dark:bg-slate-900 shadow overflow-hidden sm:rounded-lg">
          <div className="px-4 py-5 sm:px-6 border-b border-gray-200 dark:border-slate-800 bg-gray-50 dark:bg-slate-950 flex justify-between items-center">
            <h3 className="text-lg leading-6 font-medium text-gray-900 dark:text-white">Recent Voucher Transactions</h3>
            <span className="text-xs text-gray-500 dark:text-gray-400">Last 20 transactions</span>
          </div>
          
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50 dark:bg-slate-950">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Voucher</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Item</th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Qty</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Project</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Date</th>
                </tr>
              </thead>
              <tbody className="bg-white dark:bg-slate-900 divide-y divide-gray-200">
                {transactions.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-6 py-4 text-center text-sm text-gray-500 dark:text-gray-400">No inventory transactions logged.</td>
                  </tr>
                ) : transactions.map(tx => (
                  <tr key={tx.id}>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`px-2 py-1 inline-flex text-xs leading-5 font-semibold rounded-full 
                        ${tx.voucherType === 'SIV' ? 'bg-red-100 text-red-800' : 
                          tx.voucherType === 'SRV' ? 'bg-green-100 text-green-800' : 
                          'bg-blue-100 text-blue-800'}`}>
                        {tx.voucherType} - {tx.voucherNo}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                      {tx.material.name}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-bold text-gray-900 dark:text-white text-right">
                      {tx.voucherType === 'SIV' ? '-' : '+'}{Number(tx.quantity)} {tx.material.uom}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                      {tx.project?.code || 'Main Store'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                      {tx.date.toLocaleDateString()}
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

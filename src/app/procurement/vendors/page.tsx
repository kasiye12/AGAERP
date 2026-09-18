import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { Building2, Phone, Mail, FileText, CheckCircle } from "lucide-react";

export default async function VendorsPage() {
  const vendors = await prisma.supplier.findMany({
    orderBy: { name: 'asc' },
    include: {
      purchaseOrders: {
        select: { id: true, totalAmount: true, status: true }
      }
    }
  });

  return (
    <div>
      <div className="mb-6 flex justify-between items-center">
        <div>
          <Link href={`/procurement`} className="text-blue-600 hover:underline text-sm mb-4 inline-block">
            &larr; Back to Procurement
          </Link>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Vendor Management (PM-PM)</h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">Register and manage approved suppliers and service providers.</p>
        </div>
        <button className="flex items-center justify-center p-3 bg-blue-600 text-white rounded-lg shadow-sm hover:bg-blue-700 font-medium text-sm">
          + Register Vendor
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {vendors.length === 0 ? (
          <div className="col-span-full p-8 text-center text-gray-500 dark:text-gray-400 bg-white dark:bg-slate-900 rounded-lg shadow">No vendors registered.</div>
        ) : vendors.map(vendor => {
          const totalOrders = vendor.purchaseOrders.length;
          const totalSpent = vendor.purchaseOrders
            .filter(po => po.status === 'APPROVED' || po.status === 'RECEIVED')
            .reduce((sum, po) => sum + Number(po.totalAmount), 0);

          return (
            <div key={vendor.id} className="bg-white dark:bg-slate-900 shadow rounded-lg overflow-hidden border border-gray-200 dark:border-slate-800">
              <div className="p-5 border-b border-gray-100 bg-gray-50 dark:bg-slate-950 flex justify-between items-start">
                <div className="flex items-center">
                  <div className="h-10 w-10 bg-indigo-100 rounded-lg flex items-center justify-center mr-3">
                    <Building2 className="h-5 w-5 text-indigo-600" />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-gray-900 dark:text-white truncate">{vendor.name}</h3>
                    <div className="text-xs text-gray-500 dark:text-gray-400 font-medium">{vendor.supplierCode}</div>
                  </div>
                </div>
                {vendor.status === 'ACTIVE' && <CheckCircle className="h-5 w-5 text-green-500" />}
              </div>
              <div className="p-5 space-y-3">
                <div className="flex items-center text-sm text-gray-600">
                  <Phone className="w-4 h-4 mr-2 text-gray-400" />
                  {vendor.phone || 'N/A'}
                </div>
                <div className="flex items-center text-sm text-gray-600">
                  <Mail className="w-4 h-4 mr-2 text-gray-400" />
                  {vendor.email || 'N/A'}
                </div>
                <div className="flex items-center text-sm text-gray-600">
                  <FileText className="w-4 h-4 mr-2 text-gray-400" />
                  TIN: {vendor.tinNumber || 'N/A'}
                </div>
              </div>
              <div className="px-5 py-3 bg-gray-50 dark:bg-slate-950 flex justify-between items-center text-xs text-gray-500 dark:text-gray-400 border-t border-gray-100">
                <span>{totalOrders} Orders</span>
                <span className="font-bold text-gray-900 dark:text-white">{totalSpent.toLocaleString()} ETB Spent</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

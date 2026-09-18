import Link from "next/link";
import { ShoppingCart, Building2 } from "lucide-react";

export default function ProcurementPage() {
  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Procurement Management</h1>
        <p className="mt-2 text-sm text-gray-700 dark:text-gray-300">Manage vendors, purchase requests, RFQs, and purchase orders.</p>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Link href="/procurement/vendors" className="block bg-white dark:bg-slate-900 shadow rounded-lg p-6 border-l-4 border-indigo-500 hover:bg-gray-50 dark:bg-slate-950 transition-colors">
          <div className="flex items-center">
            <div className="h-12 w-12 bg-indigo-100 rounded-lg flex items-center justify-center mr-4">
              <Building2 className="h-6 w-6 text-indigo-600" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-gray-900 dark:text-white">Vendor Management</h2>
              <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">Register and track approved suppliers (PM-PM-001).</p>
            </div>
          </div>
        </Link>
        
        <Link href="/procurement/orders" className="block bg-white dark:bg-slate-900 shadow rounded-lg p-6 border-l-4 border-blue-500 hover:bg-gray-50 dark:bg-slate-950 transition-colors">
          <div className="flex items-center">
            <div className="h-12 w-12 bg-blue-100 rounded-lg flex items-center justify-center mr-4">
              <ShoppingCart className="h-6 w-6 text-blue-600" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-gray-900 dark:text-white">Purchase Orders</h2>
              <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">Manage POs, price comparisons, and approvals.</p>
            </div>
          </div>
        </Link>
      </div>
    </div>
  );
}

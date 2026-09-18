import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { FileText, CheckCircle, Clock, ShoppingCart, Printer } from "lucide-react";

export default async function PurchaseOrdersPage() {
  const purchaseOrders = await prisma.purchaseOrder.findMany({
    include: {
      supplier: true,
      project: true,
      lines: {
        include: { material: true }
      }
    },
    orderBy: { orderDate: 'desc' }
  });

  return (
    <div>
      <div className="mb-6 flex justify-between items-center">
        <div>
          <Link href={`/procurement`} className="text-blue-600 hover:underline text-sm mb-4 inline-block">
            &larr; Back to Procurement
          </Link>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Purchase Orders (PM-PM)</h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">Manage RFQs, emergency purchases, and PO approvals.</p>
        </div>
        <div className="flex gap-3">
          <button className="flex items-center justify-center p-3 border border-gray-300 bg-white dark:bg-slate-900 text-gray-700 dark:text-gray-300 rounded-lg shadow-sm hover:bg-gray-50 dark:bg-slate-950 font-medium text-sm">
            Generate RFQ
          </button>
          <button className="flex items-center justify-center p-3 bg-blue-600 text-white rounded-lg shadow-sm hover:bg-blue-700 font-medium text-sm">
            + New PO
          </button>
        </div>
      </div>

      <div className="bg-white dark:bg-slate-900 shadow overflow-hidden sm:rounded-lg">
        <ul className="divide-y divide-gray-200">
          {purchaseOrders.length === 0 ? (
            <li className="p-8 text-center text-gray-500 dark:text-gray-400">No purchase orders found.</li>
          ) : purchaseOrders.map(po => {
            let statusColor = "bg-gray-100 text-gray-800";
            if (po.status === 'APPROVED') statusColor = "bg-green-100 text-green-800";
            if (po.status === 'RFQ') statusColor = "bg-yellow-100 text-yellow-800";
            if (po.status === 'RECEIVED') statusColor = "bg-blue-100 text-blue-800";

            return (
              <li key={po.id} className="p-6 hover:bg-gray-50 dark:bg-slate-950">
                <div className="flex items-center justify-between">
                  <div className="flex items-center">
                    <div className="flex-shrink-0">
                      <ShoppingCart className="h-6 w-6 text-gray-400" />
                    </div>
                    <div className="ml-4">
                      <h3 className="text-lg font-bold text-gray-900 dark:text-white">
                        {po.poNumber} <span className="text-sm font-normal text-gray-500 dark:text-gray-400 ml-2">to {po.supplier.name}</span>
                      </h3>
                      <div className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                        {po.project ? `Project: ${po.project.name}` : 'General Stock'} • Date: {po.orderDate.toLocaleDateString()}
                      </div>
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-1.5">
                    <span className={`px-3 py-1 inline-flex text-xs leading-5 font-semibold rounded-full ${statusColor}`}>
                      {po.status}
                    </span>
                    <span className="text-base font-bold text-gray-900 dark:text-white">
                      {Number(po.totalAmount).toLocaleString()} ETB
                    </span>
                    <Link
                      href={`/procurement/orders/${po.id}`}
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-medium bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-900 hover:bg-blue-100 dark:hover:bg-blue-900/60 transition-colors shadow-xs"
                      title="View & Print Official Purchase Order"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      Official PO Document
                    </Link>
                  </div>
                </div>
                
                <div className="mt-4 pl-10">
                  <h4 className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-2">Order Lines</h4>
                  <table className="min-w-full text-sm text-gray-600">
                    <thead className="text-left bg-gray-50 dark:bg-slate-950">
                      <tr>
                        <th className="py-2 pl-3 font-medium">Material</th>
                        <th className="py-2 font-medium">Quantity</th>
                        <th className="py-2 font-medium">Unit Price</th>
                        <th className="py-2 pr-3 font-medium text-right">Total</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {po.lines.map(line => (
                        <tr key={line.id}>
                          <td className="py-2 pl-3">{line.material.name} ({line.material.code})</td>
                          <td className="py-2">{Number(line.quantity)} {line.material.uom}</td>
                          <td className="py-2">{Number(line.unitPrice).toLocaleString()} ETB</td>
                          <td className="py-2 pr-3 text-right font-medium text-gray-900 dark:text-white">{Number(line.totalPrice).toLocaleString()} ETB</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}

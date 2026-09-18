import { prisma } from "@/lib/prisma";
import { Wrench, Zap } from "lucide-react";

export default async function GeneralServicePage() {
  const requests = await prisma.facilityRequest.findMany({
    include: { requestor: true },
    orderBy: { createdAt: "desc" }
  });

  const bills = await prisma.utilityBill.findMany({
    orderBy: { dueDate: "asc" }
  });

  return (
    <div>
      <div className="sm:flex sm:items-center sm:justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">General Service (GS)</h1>
          <p className="mt-2 text-sm text-gray-700">Manage corporate facility requests and track utility bills.</p>
        </div>
        <div className="mt-4 sm:mt-0 flex gap-4">
          <button className="inline-flex items-center justify-center rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 shadow-sm hover:bg-gray-50">
            <Zap className="-ml-1 mr-2 h-5 w-5 text-gray-400" />
            Log Utility Bill
          </button>
          <button className="inline-flex items-center justify-center rounded-md border border-transparent bg-blue-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-blue-700">
            <Wrench className="-ml-1 mr-2 h-5 w-5" />
            New Facility Request
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Facility Requests */}
        <div>
          <h2 className="text-lg font-medium text-gray-900 mb-4 flex items-center">
            <Wrench className="mr-2 h-5 w-5 text-gray-500" /> Facility Requests
          </h2>
          <div className="bg-white shadow overflow-hidden sm:rounded-md">
            <ul className="divide-y divide-gray-200">
              {requests.length === 0 ? (
                <li className="px-4 py-8 text-center text-sm text-gray-500">No open requests.</li>
              ) : requests.map(req => (
                <li key={req.id}>
                  <div className="px-4 py-4 sm:px-6 hover:bg-gray-50">
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-medium text-blue-600 truncate">{req.title}</p>
                      <div className="ml-2 flex-shrink-0 flex">
                        <p className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                          req.status === 'RESOLVED' ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'
                        }`}>
                          {req.status}
                        </p>
                      </div>
                    </div>
                    <div className="mt-2 sm:flex sm:justify-between">
                      <div className="sm:flex">
                        <p className="flex items-center text-sm text-gray-500">
                          {req.category}
                        </p>
                      </div>
                      <div className="mt-2 flex items-center text-sm text-gray-500 sm:mt-0">
                        <p>Req by {req.requestor.firstName} on {req.createdAt.toLocaleDateString()}</p>
                      </div>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Utility Bills */}
        <div>
          <h2 className="text-lg font-medium text-gray-900 mb-4 flex items-center">
            <Zap className="mr-2 h-5 w-5 text-gray-500" /> Utility Bills
          </h2>
          <div className="overflow-hidden shadow ring-1 ring-black ring-opacity-5 md:rounded-lg">
            <table className="min-w-full divide-y divide-gray-300">
              <thead className="bg-gray-50">
                <tr>
                  <th className="py-3.5 pl-4 pr-3 text-left text-sm font-semibold text-gray-900">Utility</th>
                  <th className="px-3 py-3.5 text-left text-sm font-semibold text-gray-900">Period / Due</th>
                  <th className="px-3 py-3.5 text-right text-sm font-semibold text-gray-900">Amount</th>
                  <th className="px-3 py-3.5 text-center text-sm font-semibold text-gray-900">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 bg-white">
                {bills.length === 0 ? (
                  <tr><td colSpan={4} className="py-4 text-center text-sm text-gray-500">No utility bills logged.</td></tr>
                ) : bills.map(bill => (
                  <tr key={bill.id}>
                    <td className="whitespace-nowrap py-3 pl-4 pr-3 text-sm font-medium text-gray-900">
                      {bill.utilityType}
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 text-sm text-gray-500">
                      <div>{bill.billingPeriod}</div>
                      <div className="text-xs text-red-500">Due: {bill.dueDate.toLocaleDateString()}</div>
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 text-sm text-gray-900 text-right">
                      {Number(bill.amount).toLocaleString()} ETB
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 text-sm text-center">
                      <span className={`inline-flex rounded-full px-2 text-xs font-semibold leading-5 ${
                        bill.isPaid ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                      }`}>
                        {bill.isPaid ? 'PAID' : 'UNPAID'}
                      </span>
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

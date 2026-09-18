import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { Wrench, Shield, Zap, Droplet, Wifi, Calendar, CheckCircle } from "lucide-react";

export default async function FacilitiesPage() {
  const facilityReqs = await prisma.facilityRequest.findMany({
    include: { requestor: true },
    orderBy: { createdAt: 'desc' }
  });

  const utilityBills = await prisma.utilityBill.findMany({
    orderBy: { dueDate: 'desc' }
  });

  const shifts = await prisma.shiftAssignment.findMany({
    include: { staff: true },
    orderBy: { startTime: 'desc' }
  });

  const getUtilityIcon = (type: string) => {
    switch (type) {
      case 'WATER': return <Droplet className="w-4 h-4 text-blue-500" />;
      case 'ELECTRICITY': return <Zap className="w-4 h-4 text-yellow-500" />;
      case 'INTERNET': return <Wifi className="w-4 h-4 text-green-500" />;
      default: return <Zap className="w-4 h-4 text-gray-500 dark:text-gray-400" />;
    }
  };

  return (
    <div>
      <div className="mb-6 flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Facilities & Utilities (GS)</h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">Manage security shifts, cleaning, utilities, and maintenance.</p>
        </div>
        <div className="flex gap-2">
          <button className="px-4 py-2 bg-white dark:bg-slate-900 border border-gray-300 text-gray-700 dark:text-gray-300 rounded-lg shadow-sm font-medium text-sm hover:bg-gray-50 dark:bg-slate-950">
            Log Utility Bill
          </button>
          <button className="px-4 py-2 bg-indigo-600 text-white rounded-lg shadow-sm font-medium text-sm hover:bg-indigo-700">
            Assign Staff Shift
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        {/* Security & Cleaning Shifts */}
        <div className="bg-white dark:bg-slate-900 shadow rounded-lg p-6 border border-gray-200 dark:border-slate-800">
          <h3 className="text-lg font-bold text-gray-900 dark:text-white border-b border-gray-100 pb-3 mb-4 flex items-center">
            <Shield className="w-5 h-5 mr-2 text-indigo-600" /> Security & Cleaning Shifts
          </h3>
          <div className="space-y-4">
            {shifts.length === 0 ? (
              <p className="text-sm text-gray-500 dark:text-gray-400 italic">No shifts scheduled.</p>
            ) : shifts.map(shift => (
              <div key={shift.id} className="flex justify-between items-center bg-gray-50 dark:bg-slate-950 p-3 rounded-lg border border-gray-100">
                <div className="flex items-start">
                  <div className="mr-3 mt-1">
                    {shift.staff.role === 'SECURITY_GUARD' ? (
                      <Shield className="w-5 h-5 text-gray-600" />
                    ) : (
                      <Wrench className="w-5 h-5 text-blue-500" />
                    )}
                  </div>
                  <div>
                    <div className="font-bold text-gray-900 dark:text-white text-sm">{shift.staff.firstName} {shift.staff.lastName}</div>
                    <div className="text-[10px] uppercase font-bold text-gray-500 dark:text-gray-400 tracking-wider">{shift.staff.role.replace('_', ' ')} • {shift.location}</div>
                    <div className="text-xs text-gray-500 dark:text-gray-400 mt-1 flex items-center">
                      <Calendar className="w-3 h-3 mr-1" /> {shift.startTime.toLocaleDateString()} ({shift.shiftType} SHIFT)
                    </div>
                  </div>
                </div>
                <span className={`px-2 py-1 text-[10px] font-bold uppercase rounded tracking-wider ${
                  shift.status === 'COMPLETED' ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'
                }`}>
                  {shift.status}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Utility Bills */}
        <div className="bg-white dark:bg-slate-900 shadow rounded-lg p-6 border border-gray-200 dark:border-slate-800">
          <h3 className="text-lg font-bold text-gray-900 dark:text-white border-b border-gray-100 pb-3 mb-4 flex items-center">
            <Zap className="w-5 h-5 mr-2 text-yellow-500" /> Utilities Management
          </h3>
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm text-left">
              <thead className="bg-gray-50 dark:bg-slate-950 text-gray-600 border-b border-gray-200 dark:border-slate-800">
                <tr>
                  <th className="py-2 px-3 font-medium">Type</th>
                  <th className="py-2 px-3 font-medium">Period</th>
                  <th className="py-2 px-3 font-medium text-right">Amount</th>
                  <th className="py-2 px-3 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {utilityBills.length === 0 ? (
                  <tr><td colSpan={4} className="py-4 text-center text-gray-500 dark:text-gray-400 italic">No utility bills logged.</td></tr>
                ) : utilityBills.map(bill => (
                  <tr key={bill.id} className="hover:bg-gray-50 dark:bg-slate-950">
                    <td className="py-3 px-3 flex items-center font-medium text-gray-900 dark:text-white">
                      {getUtilityIcon(bill.utilityType)} <span className="ml-2">{bill.utilityType}</span>
                    </td>
                    <td className="py-3 px-3 text-gray-600 text-xs">{bill.billingPeriod}</td>
                    <td className="py-3 px-3 text-right font-medium">{Number(bill.amount).toLocaleString()} ETB</td>
                    <td className="py-3 px-3">
                      {bill.isPaid ? (
                        <span className="flex items-center text-green-600 text-xs font-bold"><CheckCircle className="w-3 h-3 mr-1" /> PAID</span>
                      ) : (
                        <span className="text-red-500 text-xs font-bold flex flex-col">
                          UNPAID
                          <span className="text-[9px] text-gray-400 font-normal">Due: {bill.dueDate.toLocaleDateString()}</span>
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Office Maintenance Requests */}
      <div className="bg-white dark:bg-slate-900 shadow rounded-lg p-6 border border-gray-200 dark:border-slate-800">
        <h3 className="text-lg font-bold text-gray-900 dark:text-white border-b border-gray-100 pb-3 mb-4 flex items-center">
          <Wrench className="w-5 h-5 mr-2 text-gray-600" /> Office Furniture & Equipment Maintenance
        </h3>
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm text-left">
            <thead className="bg-gray-50 dark:bg-slate-950 text-gray-600 border-b border-gray-200 dark:border-slate-800">
              <tr>
                <th className="py-3 px-4 font-medium">Request Title</th>
                <th className="py-3 px-4 font-medium">Category</th>
                <th className="py-3 px-4 font-medium">Requestor</th>
                <th className="py-3 px-4 font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {facilityReqs.length === 0 ? (
                <tr><td colSpan={4} className="py-4 text-center text-gray-500 dark:text-gray-400 italic">No maintenance requests found.</td></tr>
              ) : facilityReqs.map(req => (
                <tr key={req.id} className="hover:bg-gray-50 dark:bg-slate-950">
                  <td className="py-3 px-4">
                    <div className="font-bold text-gray-900 dark:text-white">{req.title}</div>
                    <div className="text-xs text-gray-500 dark:text-gray-400 truncate max-w-sm mt-1">{req.description}</div>
                  </td>
                  <td className="py-3 px-4">
                    <span className="px-2 py-1 bg-gray-100 text-gray-600 text-[10px] font-bold uppercase rounded tracking-wider">
                      {req.category.replace('_', ' ')}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-gray-700 dark:text-gray-300 font-medium">
                    {req.requestor.firstName} {req.requestor.lastName}
                  </td>
                  <td className="py-3 px-4">
                    <span className={`px-2 py-1 rounded text-xs font-bold ${
                      req.status === 'OPEN' ? 'bg-red-100 text-red-700' :
                      req.status === 'IN_PROGRESS' ? 'bg-yellow-100 text-yellow-700' :
                      'bg-green-100 text-green-700'
                    }`}>
                      {req.status}
                    </span>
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

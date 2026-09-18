import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { HeartPulse, Stethoscope, FileText, CheckCircle, Clock } from "lucide-react";

export default async function HealthAndSafetyPage() {
  const facilities = await prisma.healthFacility.findMany({
    orderBy: { name: 'asc' }
  });

  const claims = await prisma.medicalClaim.findMany({
    include: { employee: true, facility: true },
    orderBy: { filingDate: 'desc' }
  });

  return (
    <div>
      <div className="mb-6 flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Safety & Health (GS-SH)</h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">Manage medical reimbursements, clinic referrals, and accident claims.</p>
        </div>
        <div className="flex gap-3">
          <button className="flex items-center justify-center p-3 border border-gray-300 bg-white dark:bg-slate-900 text-gray-700 dark:text-gray-300 rounded-lg shadow-sm hover:bg-gray-50 dark:bg-slate-950 font-medium text-sm">
            + Lodge Claim
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Medical Claims Ledger */}
        <div className="lg:col-span-2 bg-white dark:bg-slate-900 rounded-lg shadow border border-gray-200 dark:border-slate-800 p-6">
          <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-4 flex items-center">
            <FileText className="w-5 h-5 mr-2 text-red-600" /> Claims & Reimbursements
          </h3>
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm text-left">
              <thead className="bg-gray-50 dark:bg-slate-950 text-gray-600 border-b border-gray-200 dark:border-slate-800">
                <tr>
                  <th className="py-2 px-3 font-medium">Claim # / Date</th>
                  <th className="py-2 px-3 font-medium">Employee</th>
                  <th className="py-2 px-3 font-medium">Facility & Type</th>
                  <th className="py-2 px-3 font-medium text-right">Amount</th>
                  <th className="py-2 px-3 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {claims.map(claim => (
                  <tr key={claim.id} className="hover:bg-gray-50 dark:bg-slate-950">
                    <td className="py-3 px-3">
                      <div className="font-bold text-gray-900 dark:text-white">{claim.claimNumber}</div>
                      <div className="text-[10px] text-gray-400 font-mono">{claim.filingDate.toLocaleDateString()}</div>
                    </td>
                    <td className="py-3 px-3">
                      <div className="font-medium text-gray-900 dark:text-white">{claim.employee.firstName} {claim.employee.lastName}</div>
                      <div className="text-[10px] text-gray-400 uppercase">{claim.employee.department}</div>
                    </td>
                    <td className="py-3 px-3">
                      <div className="text-gray-700 dark:text-gray-300 text-xs font-medium">{claim.facility.name}</div>
                      <span className="text-[10px] bg-gray-100 text-gray-500 dark:text-gray-400 px-1 py-0.5 rounded font-bold uppercase">{claim.claimType}</span>
                    </td>
                    <td className="py-3 px-3 text-right">
                      <div className="font-medium text-gray-900 dark:text-white">{Number(claim.amountClaimed).toLocaleString()} ETB</div>
                      {claim.amountApproved && <div className="text-[10px] text-green-600 font-bold uppercase tracking-wider">Appr: {Number(claim.amountApproved).toLocaleString()}</div>}
                    </td>
                    <td className="py-3 px-3">
                      <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                        claim.status === 'APPROVED' ? 'bg-green-100 text-green-800' :
                        claim.status === 'REJECTED' ? 'bg-red-100 text-red-800' :
                        'bg-yellow-100 text-yellow-800'
                      }`}>
                        {claim.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Approved Facilities Directory */}
        <div className="bg-white dark:bg-slate-900 rounded-lg shadow border border-gray-200 dark:border-slate-800 p-6">
          <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-4 flex items-center justify-between">
            <div className="flex items-center">
              <Stethoscope className="w-5 h-5 mr-2 text-blue-600" /> Approved Facilities
            </div>
            <button className="text-xs text-blue-600 font-medium hover:underline">Add New</button>
          </h3>
          <div className="space-y-4">
            {facilities.length === 0 ? (
              <p className="text-sm text-gray-500 dark:text-gray-400 italic">No approved facilities found.</p>
            ) : facilities.map(facility => (
              <div key={facility.id} className="p-3 bg-gray-50 dark:bg-slate-950 border border-gray-200 dark:border-slate-800 rounded-lg">
                <div className="flex justify-between items-start">
                  <h4 className="text-sm font-bold text-gray-900 dark:text-white">{facility.name}</h4>
                  <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded uppercase ${facility.type === 'HOSPITAL' ? 'bg-blue-100 text-blue-700' : 'bg-purple-100 text-purple-700'}`}>
                    {facility.type}
                  </span>
                </div>
                <div className="text-xs text-gray-600 mt-2">{facility.location}</div>
                {facility.contactNumber && <div className="text-xs text-gray-500 dark:text-gray-400 font-mono mt-1">{facility.contactNumber}</div>}
              </div>
            ))}
          </div>
        </div>

      </div>
    </div>
  );
}

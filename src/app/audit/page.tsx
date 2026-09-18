import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { ShieldAlert, CheckCircle, FileText, Calendar, AlertTriangle } from "lucide-react";

export default async function AuditPage() {
  const plans = await prisma.auditPlan.findMany({
    include: {
      findings: {
        include: {
          paymentCert: {
            include: { subContractor: true }
          }
        }
      }
    },
    orderBy: { startDate: 'desc' }
  });

  return (
    <div>
      <div className="mb-6 flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Audit & Supervision (AS)</h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">Manage technical audits, findings, and subcontract verifications.</p>
        </div>
        <div className="flex gap-3">
          <button className="flex items-center justify-center p-3 border border-gray-300 bg-white dark:bg-slate-900 text-gray-700 dark:text-gray-300 rounded-lg shadow-sm hover:bg-gray-50 dark:bg-slate-950 font-medium text-sm">
            + Log Finding
          </button>
          <button className="flex items-center justify-center p-3 bg-red-600 text-white rounded-lg shadow-sm hover:bg-red-700 font-medium text-sm">
            + New Audit Plan
          </button>
        </div>
      </div>

      <div className="space-y-6">
        {plans.length === 0 ? (
          <div className="p-8 text-center text-gray-500 dark:text-gray-400 bg-white dark:bg-slate-900 rounded-lg shadow">No audit plans found.</div>
        ) : plans.map(plan => {
          const totalFindings = plan.findings.length;
          const criticalFindings = plan.findings.filter(f => f.severity === 'CRITICAL').length;
          
          return (
            <div key={plan.id} className="bg-white dark:bg-slate-900 shadow rounded-lg overflow-hidden border border-gray-200 dark:border-slate-800">
              <div className="px-6 py-4 border-b border-gray-100 bg-gray-50 dark:bg-slate-950 flex justify-between items-start">
                <div className="flex items-start">
                  <div className={`h-10 w-10 rounded-lg flex items-center justify-center mr-4 mt-1 ${criticalFindings > 0 ? 'bg-red-100' : 'bg-blue-100'}`}>
                    <ShieldAlert className={`h-5 w-5 ${criticalFindings > 0 ? 'text-red-600' : 'text-blue-600'}`} />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-gray-900 dark:text-white">{plan.title}</h3>
                    <div className="text-sm text-gray-600 mt-1 mb-2">{plan.purpose}</div>
                    <div className="flex gap-4 text-xs font-medium text-gray-500 dark:text-gray-400">
                      <span className="flex items-center"><Calendar className="w-3 h-3 mr-1" /> {plan.startDate.toLocaleDateString()} - {plan.endDate.toLocaleDateString()}</span>
                      <span className="flex items-center">Target: {plan.targetDepartment}</span>
                    </div>
                  </div>
                </div>
                <div className="text-right">
                  <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium uppercase tracking-wider ${
                    plan.status === 'COMPLETED' ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'
                  }`}>
                    {plan.status}
                  </span>
                  <div className="mt-2 text-sm text-gray-500 dark:text-gray-400 font-medium">
                    {totalFindings} Findings
                  </div>
                </div>
              </div>
              
              <div className="p-6">
                <h4 className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-4 flex items-center">
                  <AlertTriangle className="w-4 h-4 mr-2" />
                  Audit Findings & Subcontract Verifications
                </h4>
                
                {plan.findings.length === 0 ? (
                  <p className="text-sm text-gray-500 dark:text-gray-400 italic">No findings reported for this audit.</p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="min-w-full text-sm text-left">
                      <thead className="bg-gray-50 dark:bg-slate-950 text-gray-600">
                        <tr>
                          <th className="py-2 px-3 font-medium rounded-l">Code</th>
                          <th className="py-2 px-3 font-medium">Description</th>
                          <th className="py-2 px-3 font-medium">Severity</th>
                          <th className="py-2 px-3 font-medium">Subcontract Ref</th>
                          <th className="py-2 px-3 font-medium rounded-r">Resolution</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100">
                        {plan.findings.map(finding => (
                          <tr key={finding.id} className="hover:bg-gray-50 dark:bg-slate-950">
                            <td className="py-3 px-3 font-medium text-gray-900 dark:text-white">{finding.findingCode}</td>
                            <td className="py-3 px-3 text-gray-700 dark:text-gray-300 max-w-xs truncate" title={finding.description}>
                              {finding.description}
                            </td>
                            <td className="py-3 px-3">
                              <span className={`px-2 py-1 text-[10px] font-bold uppercase rounded tracking-wider ${
                                finding.severity === 'CRITICAL' ? 'bg-red-100 text-red-700' :
                                finding.severity === 'HIGH' ? 'bg-orange-100 text-orange-700' :
                                'bg-yellow-100 text-yellow-700'
                              }`}>
                                {finding.severity}
                              </span>
                            </td>
                            <td className="py-3 px-3 text-gray-600">
                              {finding.paymentCert ? (
                                <div className="flex flex-col">
                                  <span className="font-medium text-xs">Cert: {finding.paymentCert.certificateNo}</span>
                                  <span className="text-[10px] text-gray-400">Sub: {finding.paymentCert.subContractor?.name || 'N/A'}</span>
                                </div>
                              ) : '-'}
                            </td>
                            <td className="py-3 px-3">
                              {finding.isResolved ? (
                                <span className="inline-flex items-center text-green-600 font-medium text-xs">
                                  <CheckCircle className="w-3 h-3 mr-1" /> Resolved
                                </span>
                              ) : (
                                <span className="text-red-500 font-medium text-xs">Pending Action</span>
                              )}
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

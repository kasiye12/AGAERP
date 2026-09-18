import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { Users, FileSignature, CheckCircle } from "lucide-react";

export default async function SubContractorsPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = await params;
  
  const project = await prisma.project.findUnique({
    where: { id: resolvedParams.id },
    include: {
      subContractors: {
        include: { paymentCertificates: true }
      }
    }
  });

  if (!project) return <div>Project not found</div>;

  return (
    <div>
      <div className="mb-6">
        <Link href={`/projects/${project.id}`} className="text-blue-600 hover:underline text-sm mb-4 inline-block">
          &larr; Back to Project Details
        </Link>
        <h1 className="text-2xl font-bold text-gray-900">Sub-Contractor Management (PA-SQA & PA-PP)</h1>
        <p className="mt-1 text-sm text-gray-500">Project: {project.name}</p>
      </div>

      <div className="mb-6 flex gap-3">
        <button className="bg-blue-600 text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-blue-700">
          + Add Sub-Contractor
        </button>
      </div>

      <div className="space-y-8">
        {project.subContractors.length === 0 ? (
          <div className="bg-white shadow rounded-lg p-6 text-center text-gray-500">
            No sub-contractors assigned to this project yet.
          </div>
        ) : project.subContractors.map(sc => (
          <div key={sc.id} className="bg-white shadow overflow-hidden sm:rounded-lg">
            <div className="px-4 py-5 sm:px-6 flex justify-between items-center bg-gray-50">
              <div>
                <h3 className="text-lg leading-6 font-medium text-gray-900 flex items-center">
                  <Users className="w-5 h-5 mr-2 text-gray-500" />
                  {sc.name}
                </h3>
                <p className="mt-1 max-w-2xl text-sm text-gray-500">Trade: {sc.trade} | Status: {sc.status}</p>
              </div>
              <button className="text-sm border border-gray-300 rounded px-3 py-1 bg-white hover:bg-gray-50">
                Rate Performance
              </button>
            </div>
            
            <div className="border-t border-gray-200 px-4 py-5 sm:p-0">
              <div className="p-4">
                <div className="flex justify-between items-center mb-4">
                  <h4 className="text-sm font-medium text-gray-900">Payment Certificates (Invoices)</h4>
                  <button className="text-xs bg-green-50 text-green-700 border border-green-200 px-2 py-1 rounded">
                    + Generate Certificate
                  </button>
                </div>
                
                {sc.paymentCertificates.length === 0 ? (
                  <p className="text-xs text-gray-500 italic">No payment certificates generated.</p>
                ) : (
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase">Cert No</th>
                        <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase">Desc</th>
                        <th className="px-3 py-2 text-right text-xs font-medium text-gray-500 uppercase">Amount</th>
                        <th className="px-3 py-2 text-center text-xs font-medium text-gray-500 uppercase">Status</th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {sc.paymentCertificates.map(pc => (
                        <tr key={pc.id}>
                          <td className="px-3 py-2 whitespace-nowrap text-xs text-gray-900">{pc.certificateNo}</td>
                          <td className="px-3 py-2 text-xs text-gray-500">{pc.description}</td>
                          <td className="px-3 py-2 whitespace-nowrap text-xs text-gray-900 text-right">{Number(pc.amount).toLocaleString()} ETB</td>
                          <td className="px-3 py-2 whitespace-nowrap text-xs text-center">
                            <span className="bg-yellow-100 text-yellow-800 px-2 py-0.5 rounded-full font-medium">{pc.status}</span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

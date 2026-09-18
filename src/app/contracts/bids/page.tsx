import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { FileSignature, ShieldCheck, Trophy, XCircle } from "lucide-react";

export default async function BidsPage() {
  const bids = await prisma.bidProposal.findMany({
    orderBy: { submissionDate: 'asc' }
  });

  return (
    <div>
      <div className="mb-6 flex justify-between items-center">
        <div>
          <Link href={`/contracts`} className="text-blue-600 hover:underline text-sm mb-4 inline-block">
            &larr; Back to Contracts Dashboard
          </Link>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Bid Preparation & Tenders (CA-BP)</h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">Track financial proposals, bank guarantees, and bid outcomes.</p>
        </div>
        <button className="flex items-center justify-center p-3 bg-blue-600 text-white rounded-lg shadow-sm hover:bg-blue-700 font-medium text-sm">
          + Draft New Bid
        </button>
      </div>

      <div className="bg-white dark:bg-slate-900 shadow overflow-hidden sm:rounded-lg">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50 dark:bg-slate-950">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Tender / Project</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Client</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Submission Date</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Bid Amount (BOQ)</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Checklist</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Status</th>
            </tr>
          </thead>
          <tbody className="bg-white dark:bg-slate-900 divide-y divide-gray-200">
            {bids.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-6 py-4 text-center text-sm text-gray-500 dark:text-gray-400">No active bids found.</td>
              </tr>
            ) : bids.map(bid => (
              <tr key={bid.id} className="hover:bg-gray-50 dark:bg-slate-950">
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="text-sm font-medium text-blue-600 hover:underline cursor-pointer">{bid.projectName}</div>
                  <div className="text-xs text-gray-500 dark:text-gray-400">Code: {bid.bidCode}</div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">{bid.clientName}</td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">{bid.submissionDate.toLocaleDateString()}</td>
                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-white">
                  {bid.boqAmount ? `${Number(bid.boqAmount).toLocaleString()} ETB` : 'Pending BOQ'}
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="flex space-x-2">
                    <span title="Bank Guarantee" className={`flex h-6 w-6 items-center justify-center rounded-full ${bid.bankGuarantee ? 'bg-green-100 text-green-600' : 'bg-gray-100 text-gray-400'}`}>
                      <ShieldCheck className="w-4 h-4" />
                    </span>
                    <span title="Technical Proposal Pass" className={`flex h-6 w-6 items-center justify-center rounded-full ${bid.technicalPass ? 'bg-green-100 text-green-600' : 'bg-gray-100 text-gray-400'}`}>
                      <FileSignature className="w-4 h-4" />
                    </span>
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  {bid.status === 'WON' && <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-green-100 text-green-800"><Trophy className="w-3 h-3 mr-1" /> WON</span>}
                  {bid.status === 'LOST' && <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-red-100 text-red-800"><XCircle className="w-3 h-3 mr-1" /> LOST</span>}
                  {bid.status === 'SUBMITTED' && <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-blue-100 text-blue-800">SUBMITTED</span>}
                  {bid.status === 'PREPARATION' && <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-yellow-100 text-yellow-800">PREPARATION</span>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

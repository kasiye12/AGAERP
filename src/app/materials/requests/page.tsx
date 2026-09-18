import { prisma } from "@/lib/prisma";
import { Plus } from "lucide-react";
import Link from "next/link";
import { updateRequestStatus } from "./actions";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

export default async function MaterialRequestsPage() {
  const session = await getServerSession(authOptions);
  
  const requests = await prisma.materialRequest.findMany({
    include: {
      project: true,
      requestor: true,
      approver: true,
      items: {
        include: {
          material: true
        }
      }
    },
    orderBy: {
      requestDate: "desc"
    }
  });

  return (
    <div>
      <div className="sm:flex sm:items-center sm:justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Material Requests</h1>
          <p className="mt-2 text-sm text-gray-700 dark:text-gray-300">
            Multi-stage approval workflow for construction materials.
          </p>
        </div>
        <div className="mt-4 sm:mt-0 flex gap-4">
          <Link
            href="/materials/requests/new"
            className="inline-flex items-center justify-center rounded-md border border-transparent bg-blue-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 sm:w-auto"
          >
            <Plus className="-ml-1 mr-2 h-5 w-5" />
            New Request
          </Link>
        </div>
      </div>

      <div className="overflow-hidden shadow ring-1 ring-black ring-opacity-5 md:rounded-lg">
        <table className="min-w-full divide-y divide-gray-300">
          <thead className="bg-gray-50 dark:bg-slate-950">
            <tr>
              <th scope="col" className="py-3.5 pl-4 pr-3 text-left text-sm font-semibold text-gray-900 dark:text-white sm:pl-6">Req No</th>
              <th scope="col" className="px-3 py-3.5 text-left text-sm font-semibold text-gray-900 dark:text-white">Project</th>
              <th scope="col" className="px-3 py-3.5 text-left text-sm font-semibold text-gray-900 dark:text-white">Requestor</th>
              <th scope="col" className="px-3 py-3.5 text-left text-sm font-semibold text-gray-900 dark:text-white">Items</th>
              <th scope="col" className="px-3 py-3.5 text-left text-sm font-semibold text-gray-900 dark:text-white">Status</th>
              <th scope="col" className="px-3 py-3.5 text-left text-sm font-semibold text-gray-900 dark:text-white">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200 bg-white dark:bg-slate-900">
            {requests.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-8 text-center text-sm text-gray-500 dark:text-gray-400">
                  No material requests found.
                </td>
              </tr>
            ) : requests.map((req) => (
              <tr key={req.id}>
                <td className="whitespace-nowrap py-4 pl-4 pr-3 text-sm font-medium text-gray-900 dark:text-white sm:pl-6">
                  {req.requestNo}
                </td>
                <td className="whitespace-nowrap px-3 py-4 text-sm text-gray-500 dark:text-gray-400">{req.project?.name || "N/A"}</td>
                <td className="whitespace-nowrap px-3 py-4 text-sm text-gray-500 dark:text-gray-400">{req.requestor.firstName} {req.requestor.lastName}</td>
                <td className="px-3 py-4 text-sm text-gray-500 dark:text-gray-400">
                  {req.items.length} items
                  <ul className="text-xs text-gray-400 mt-1">
                    {req.items.slice(0,2).map(item => (
                      <li key={item.id}>{item.quantity.toString()} {item.material.uom} of {item.material.name}</li>
                    ))}
                    {req.items.length > 2 && <li>...</li>}
                  </ul>
                </td>
                <td className="whitespace-nowrap px-3 py-4 text-sm text-gray-500 dark:text-gray-400">
                  <span className={`inline-flex rounded-full px-2 text-xs font-semibold leading-5 ${
                    req.status === 'APPROVED' ? 'bg-green-100 text-green-800' : 
                    req.status === 'REJECTED' ? 'bg-red-100 text-red-800' :
                    'bg-yellow-100 text-yellow-800'
                  }`}>
                    {req.status}
                  </span>
                </td>
                <td className="whitespace-nowrap px-3 py-4 text-sm font-medium">
                  {req.status === 'PENDING_PM' && (
                    <form action={async () => {
                      "use server";
                      await updateRequestStatus(req.id, "PENDING_FINANCE");
                    }}>
                      <button type="submit" className="text-blue-600 hover:text-blue-900">Approve (PM)</button>
                    </form>
                  )}
                  {req.status === 'PENDING_FINANCE' && (
                    <form action={async () => {
                      "use server";
                      await updateRequestStatus(req.id, "APPROVED");
                    }}>
                      <button type="submit" className="text-blue-600 hover:text-blue-900">Approve (Finance)</button>
                    </form>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

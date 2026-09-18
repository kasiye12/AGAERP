import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { ApprovalButtons } from "./ApprovalButtons";

export default async function ApprovalsPage({
  searchParams
}: {
  searchParams: Promise<{ type?: string }>
}) {
  const resolvedParams = await searchParams;
  const type = resolvedParams.type || 'MATERIAL';

  // Fetch all pending counts for badges
  const [materialCount, leaveCount, poCount, paymentCount] = await Promise.all([
    prisma.materialRequest.count({ where: { status: { in: ['PENDING_PM', 'PENDING_FINANCE'] } } }),
    prisma.leaveRequest.count({ where: { status: 'PENDING' } }),
    prisma.purchaseOrder.count({ where: { status: 'PENDING' } }),
    prisma.paymentCertificate.count({ where: { status: 'PENDING' } })
  ]);

  let data: any[] = [];

  if (type === 'MATERIAL') {
    data = await prisma.materialRequest.findMany({
      where: { status: { in: ['PENDING_PM', 'PENDING_FINANCE'] } },
      include: { project: true, requestor: true },
      orderBy: { requestDate: 'asc' }
    });
  } else if (type === 'LEAVE') {
    data = await prisma.leaveRequest.findMany({
      where: { status: 'PENDING' },
      include: { employee: true },
      orderBy: { startDate: 'asc' }
    });
  } else if (type === 'PO') {
    data = await prisma.purchaseOrder.findMany({
      where: { status: 'PENDING' },
      include: { supplier: true, project: true },
      orderBy: { orderDate: 'asc' }
    });
  } else if (type === 'PAYMENT') {
    data = await prisma.paymentCertificate.findMany({
      where: { status: 'PENDING' },
      include: { subContractor: true }
    });
  }

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Unified Approvals Inbox</h1>
        <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">Review and authorize pending requests across all modules.</p>
      </div>

      <div className="bg-white dark:bg-slate-900 rounded-lg shadow border border-gray-200 dark:border-slate-800 overflow-hidden">
        {/* Navigation Tabs */}
        <div className="border-b border-gray-200 dark:border-slate-800 bg-gray-50 dark:bg-slate-950 px-4 flex space-x-6 overflow-x-auto">
          <Link 
            href="?type=MATERIAL" 
            className={`py-4 px-2 border-b-2 font-medium text-sm whitespace-nowrap flex items-center ${type === 'MATERIAL' ? 'border-blue-600 text-blue-600' : 'border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:text-gray-300'}`}
          >
            Material Requests
            {materialCount > 0 && <span className="ml-2 bg-red-100 text-red-600 py-0.5 px-2 rounded-full text-xs">{materialCount}</span>}
          </Link>
          <Link 
            href="?type=LEAVE" 
            className={`py-4 px-2 border-b-2 font-medium text-sm whitespace-nowrap flex items-center ${type === 'LEAVE' ? 'border-blue-600 text-blue-600' : 'border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:text-gray-300'}`}
          >
            Leave Requests
            {leaveCount > 0 && <span className="ml-2 bg-red-100 text-red-600 py-0.5 px-2 rounded-full text-xs">{leaveCount}</span>}
          </Link>
          <Link 
            href="?type=PO" 
            className={`py-4 px-2 border-b-2 font-medium text-sm whitespace-nowrap flex items-center ${type === 'PO' ? 'border-blue-600 text-blue-600' : 'border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:text-gray-300'}`}
          >
            Purchase Orders
            {poCount > 0 && <span className="ml-2 bg-red-100 text-red-600 py-0.5 px-2 rounded-full text-xs">{poCount}</span>}
          </Link>
          <Link 
            href="?type=PAYMENT" 
            className={`py-4 px-2 border-b-2 font-medium text-sm whitespace-nowrap flex items-center ${type === 'PAYMENT' ? 'border-blue-600 text-blue-600' : 'border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:text-gray-300'}`}
          >
            Payment Certificates
            {paymentCount > 0 && <span className="ml-2 bg-red-100 text-red-600 py-0.5 px-2 rounded-full text-xs">{paymentCount}</span>}
          </Link>
        </div>

        {/* Content Table */}
        <div className="overflow-x-auto p-4">
          <table className="min-w-full text-sm text-left border border-gray-200 dark:border-slate-800">
            <thead className="bg-gray-100 text-gray-700 dark:text-gray-300 border-b border-gray-200 dark:border-slate-800">
              <tr>
                <th className="py-2 px-3 font-bold border-r">Reference / ID</th>
                <th className="py-2 px-3 font-bold border-r">Requested By / Entity</th>
                <th className="py-2 px-3 font-bold border-r">Project / Department</th>
                <th className="py-2 px-3 font-bold border-r">Date / Period</th>
                <th className="py-2 px-3 font-bold border-r">Details / Amount</th>
                <th className="py-2 px-3 font-bold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {data.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-gray-500 dark:text-gray-400">
                    You're all caught up! No pending approvals in this category.
                  </td>
                </tr>
              ) : data.map((item: any) => {
                
                let ref = "", entity = "", proj = "", date = "", details = "";

                if (type === 'MATERIAL') {
                  ref = item.requestNo;
                  entity = `${item.requestor.firstName} ${item.requestor.lastName}`;
                  proj = item.project?.name || 'N/A';
                  date = item.requestDate.toLocaleDateString();
                  details = item.status;
                } else if (type === 'LEAVE') {
                  ref = item.id.split('-')[0];
                  entity = `${item.employee.firstName} ${item.employee.lastName}`;
                  proj = item.employee.department;
                  date = `${item.startDate.toLocaleDateString()} - ${item.endDate.toLocaleDateString()}`;
                  details = item.leaveType;
                } else if (type === 'PO') {
                  ref = item.poNumber;
                  entity = item.supplier?.name || 'Unknown';
                  proj = item.project?.name || 'N/A';
                  date = item.orderDate.toLocaleDateString();
                  details = `${Number(item.totalAmount).toLocaleString()} ETB`;
                } else if (type === 'PAYMENT') {
                  ref = item.certificateNo;
                  entity = item.subContractor.name;
                  proj = 'N/A';
                  date = 'N/A';
                  details = `${Number(item.amount).toLocaleString()} ETB`;
                }

                return (
                  <tr key={item.id} className="hover:bg-gray-50 dark:bg-slate-950">
                    <td className="py-2 px-3 border-r font-medium text-gray-900 dark:text-white">{ref}</td>
                    <td className="py-2 px-3 border-r">{entity}</td>
                    <td className="py-2 px-3 border-r text-gray-600">{proj}</td>
                    <td className="py-2 px-3 border-r text-gray-600">{date}</td>
                    <td className="py-2 px-3 border-r font-medium">{details}</td>
                    <td className="py-2 px-3">
                      <ApprovalButtons type={type} id={item.id} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

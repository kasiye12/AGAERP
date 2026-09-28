import { prisma } from "@/lib/prisma";
import Link from "next/link";
import {
  CheckCircle,
  Clock,
  FileCheck2,
  HeartPulse,
  Package,
  ShoppingCart,
  Calendar,
  Wrench,
  AlertTriangle,
  Building,
  DollarSign,
  ShieldCheck,
  BadgeCheck,
  Inbox,
  Send,
} from "lucide-react";
import { ApprovalButtons, BatchApproveButton } from "./ApprovalButtons";
import { formatDeterministicDate } from "@/lib/dateUtils";

export default async function ApprovalsPage({
  searchParams,
}: {
  searchParams: Promise<{ type?: string }>;
}) {
  const resolvedParams = await searchParams;
  const type = resolvedParams.type || "PAYMENT";

  // Fetch all pending counts for badges
  const [certCount, claimCount, materialCount, poCount, leaveCount, jobCount] =
    await Promise.all([
      prisma.paymentCertificate.count({ where: { status: "PENDING" } }),
      prisma.medicalClaim.count({ where: { status: "SUBMITTED" } }),
      prisma.materialRequest.count({
        where: { status: { in: ["PENDING_PM", "PENDING_FINANCE"] } },
      }),
      prisma.purchaseOrder.count({
        where: { status: { in: ["DRAFT", "RFQ", "PENDING"] } },
      }),
      prisma.leaveRequest.count({ where: { status: "PENDING" } }),
      prisma.jobCard.count({ where: { status: "OPEN" } }),
    ]);

  const totalPending =
    certCount + claimCount + materialCount + poCount + leaveCount + jobCount;

  let data: any[] = [];
  let currentCount = 0;

  if (type === "PAYMENT") {
    currentCount = certCount;
    data = await prisma.paymentCertificate.findMany({
      where: { status: "PENDING" },
      include: {
        subContractor: {
          include: { project: true },
        },
      },
      orderBy: { certificateNo: "asc" },
    });
  } else if (type === "CLAIM") {
    currentCount = claimCount;
    data = await prisma.medicalClaim.findMany({
      where: { status: "SUBMITTED" },
      include: { employee: true, facility: true },
      orderBy: { filingDate: "desc" },
    });
  } else if (type === "MATERIAL") {
    currentCount = materialCount;
    data = await prisma.materialRequest.findMany({
      where: { status: { in: ["PENDING_PM", "PENDING_FINANCE"] } },
      include: { project: true, requestor: true, items: { include: { material: true } } },
      orderBy: { requestDate: "desc" },
    });
  } else if (type === "PO") {
    currentCount = poCount;
    data = await prisma.purchaseOrder.findMany({
      where: { status: { in: ["DRAFT", "RFQ", "PENDING"] } },
      include: { supplier: true, project: true },
      orderBy: { orderDate: "desc" },
    });
  } else if (type === "LEAVE") {
    currentCount = leaveCount;
    data = await prisma.leaveRequest.findMany({
      where: { status: "PENDING" },
      include: { employee: true },
      orderBy: { startDate: "asc" },
    });
  } else if (type === "JOB_CARD") {
    currentCount = jobCount;
    data = await prisma.jobCard.findMany({
      where: { status: "OPEN" },
      include: { equipment: true, vehicle: true },
      orderBy: { issueDate: "desc" },
    });
  }

  return (
    <div className="space-y-6">
      {/* Executive Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white dark:bg-slate-900 p-6 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-sm">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wider bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-800">
              DoA • Delegation of Authority Engine
            </span>
          </div>
          <h1 className="text-2xl font-black text-gray-900 dark:text-white mt-1">
            Unified Executive Approvals Inbox
          </h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Multi-tier executive review, commercial commitments, subcontractor certificates, and compliance sign-offs.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <BatchApproveButton type={type} count={currentCount} />
        </div>
      </div>

      {/* 4 Executive KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-gray-200 dark:border-slate-800 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase text-gray-500 dark:text-gray-400">Total Pending Inbox</span>
            <Inbox className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
          </div>
          <div className="mt-2 text-2xl font-black text-gray-900 dark:text-white">
            {totalPending} <span className="text-xs font-normal text-gray-500">Items</span>
          </div>
          <div className="mt-1 text-xs text-gray-500 dark:text-gray-400 flex items-center justify-between">
            <span>Awaiting Sign-Off</span>
            <span className="text-indigo-600 dark:text-indigo-400 font-semibold">6 Categories</span>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-gray-200 dark:border-slate-800 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase text-gray-500 dark:text-gray-400">Subcontract IPCs</span>
            <FileCheck2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
          </div>
          <div className="mt-2 text-2xl font-black text-emerald-600 dark:text-emerald-400">
            {certCount} <span className="text-xs font-normal text-gray-500">Certificates</span>
          </div>
          <div className="mt-1 text-xs text-gray-500 dark:text-gray-400 flex items-center justify-between">
            <span>FIDIC Subcontracts</span>
            <span className="text-emerald-600 font-semibold">Interim Payments</span>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-gray-200 dark:border-slate-800 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase text-gray-500 dark:text-gray-400">Procurement & Store</span>
            <ShoppingCart className="w-5 h-5 text-blue-600 dark:text-blue-400" />
          </div>
          <div className="mt-2 text-2xl font-black text-blue-600 dark:text-blue-400">
            {materialCount + poCount} <span className="text-xs font-normal text-gray-500">Orders/Requisitions</span>
          </div>
          <div className="mt-1 text-xs text-gray-500 dark:text-gray-400 flex items-center justify-between">
            <span>Materials: <strong>{materialCount}</strong></span>
            <span>POs: <strong>{poCount}</strong></span>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-gray-200 dark:border-slate-800 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase text-gray-500 dark:text-gray-400">Personnel & Safety</span>
            <HeartPulse className="w-5 h-5 text-rose-500" />
          </div>
          <div className="mt-2 text-2xl font-black text-rose-600 dark:text-rose-400">
            {leaveCount + claimCount} <span className="text-xs font-normal text-gray-500">Requests</span>
          </div>
          <div className="mt-1 text-xs text-gray-500 dark:text-gray-400 flex items-center justify-between">
            <span>Leave: <strong>{leaveCount}</strong></span>
            <span>OSH Claims: <strong className="text-rose-600">{claimCount}</strong></span>
          </div>
        </div>
      </div>

      {/* Main Approvals Inbox Container */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-gray-200 dark:border-slate-800 overflow-hidden">
        {/* Navigation Tabs */}
        <div className="border-b border-gray-200 dark:border-slate-800 bg-gray-50/70 dark:bg-slate-800/40 px-4 flex space-x-2 sm:space-x-4 overflow-x-auto">
          <Link
            href="?type=PAYMENT"
            className={`py-4 px-3 border-b-2 font-semibold text-xs whitespace-nowrap flex items-center gap-2 transition ${
              type === "PAYMENT"
                ? "border-emerald-600 text-emerald-600 dark:text-emerald-400"
                : "border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200"
            }`}
          >
            <FileCheck2 className="w-4 h-4" />
            Payment Certificates
            {certCount > 0 && (
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-400">
                {certCount}
              </span>
            )}
          </Link>

          <Link
            href="?type=CLAIM"
            className={`py-4 px-3 border-b-2 font-semibold text-xs whitespace-nowrap flex items-center gap-2 transition ${
              type === "CLAIM"
                ? "border-rose-600 text-rose-600 dark:text-rose-400"
                : "border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200"
            }`}
          >
            <HeartPulse className="w-4 h-4" />
            Medical & OSH Claims
            {claimCount > 0 && (
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-400">
                {claimCount}
              </span>
            )}
          </Link>

          <Link
            href="?type=MATERIAL"
            className={`py-4 px-3 border-b-2 font-semibold text-xs whitespace-nowrap flex items-center gap-2 transition ${
              type === "MATERIAL"
                ? "border-blue-600 text-blue-600 dark:text-blue-400"
                : "border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200"
            }`}
          >
            <Package className="w-4 h-4" />
            Material Requests
            {materialCount > 0 && (
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-400">
                {materialCount}
              </span>
            )}
          </Link>

          <Link
            href="?type=PO"
            className={`py-4 px-3 border-b-2 font-semibold text-xs whitespace-nowrap flex items-center gap-2 transition ${
              type === "PO"
                ? "border-indigo-600 text-indigo-600 dark:text-indigo-400"
                : "border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200"
            }`}
          >
            <ShoppingCart className="w-4 h-4" />
            Purchase Orders
            {poCount > 0 && (
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-100 text-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-400">
                {poCount}
              </span>
            )}
          </Link>

          <Link
            href="?type=LEAVE"
            className={`py-4 px-3 border-b-2 font-semibold text-xs whitespace-nowrap flex items-center gap-2 transition ${
              type === "LEAVE"
                ? "border-amber-600 text-amber-600 dark:text-amber-400"
                : "border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200"
            }`}
          >
            <Calendar className="w-4 h-4" />
            Leave Requests
            {leaveCount > 0 && (
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-400">
                {leaveCount}
              </span>
            )}
          </Link>

          <Link
            href="?type=JOB_CARD"
            className={`py-4 px-3 border-b-2 font-semibold text-xs whitespace-nowrap flex items-center gap-2 transition ${
              type === "JOB_CARD"
                ? "border-teal-600 text-teal-600 dark:text-teal-400"
                : "border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200"
            }`}
          >
            <Wrench className="w-4 h-4" />
            Machinery Job Cards
            {jobCount > 0 && (
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-teal-100 text-teal-800 dark:bg-teal-950/60 dark:text-teal-400">
                {jobCount}
              </span>
            )}
          </Link>
        </div>

        {/* Content Table */}
        <div className="overflow-x-auto p-4">
          <table className="min-w-full text-xs text-left">
            <thead className="bg-gray-50 dark:bg-slate-800/70 text-gray-600 dark:text-gray-300 font-semibold border-b border-gray-200 dark:border-slate-700 uppercase tracking-wider">
              <tr>
                <th className="py-3 px-4">Reference / Voucher</th>
                <th className="py-3 px-4">Entity / Counterparty</th>
                <th className="py-3 px-4">Project / Department</th>
                <th className="py-3 px-4">Filing Date</th>
                <th className="py-3 px-4 text-right">Commitment / Amount</th>
                <th className="py-3 px-4 text-right">Executive Decision</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
              {data.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-gray-500 dark:text-gray-400 italic">
                    <CheckCircle className="w-8 h-8 text-emerald-500 mx-auto mb-2" />
                    You&apos;re all caught up! No pending authorizations in this category.
                  </td>
                </tr>
              ) : (
                data.map((item: any) => {
                  let ref = "";
                  let entity = "";
                  let proj = "";
                  let date = "";
                  let details = "";
                  let amountDisplay = "";

                  if (type === "PAYMENT") {
                    ref = item.certificateNo;
                    entity = item.subContractor?.name || "Subcontractor";
                    proj = item.subContractor?.project?.name || "Civil Project";
                    date = formatDeterministicDate(new Date());
                    details = item.description;
                    amountDisplay = `${Number(item.amount).toLocaleString()} ETB`;
                  } else if (type === "CLAIM") {
                    ref = item.claimNumber;
                    entity = `${item.employee.firstName} ${item.employee.lastName} (${item.employee.employeeCode})`;
                    proj = `${item.facility.name} • ${item.claimType.replace("_", " ")}`;
                    date = formatDeterministicDate(item.filingDate);
                    details = item.description;
                    amountDisplay = `${Number(item.amountClaimed).toLocaleString()} ETB`;
                  } else if (type === "MATERIAL") {
                    ref = item.requestNo;
                    entity = `${item.requestor.firstName} ${item.requestor.lastName}`;
                    proj = item.project?.name || "Depot Stock";
                    date = formatDeterministicDate(item.requestDate);
                    details = `${item.items?.length || 0} Material Items`;
                    amountDisplay = item.status;
                  } else if (type === "PO") {
                    ref = item.poNumber;
                    entity = item.supplier?.name || "Supplier";
                    proj = item.project?.name || "General Stock";
                    date = formatDeterministicDate(item.orderDate);
                    details = "Material Purchase Order";
                    amountDisplay = `${Number(item.totalAmount).toLocaleString()} ETB`;
                  } else if (type === "LEAVE") {
                    ref = `LV-${item.id.slice(-6)}`;
                    entity = `${item.employee.firstName} ${item.employee.lastName}`;
                    proj = item.employee.department || "Corporate";
                    date = `${formatDeterministicDate(item.startDate)} - ${formatDeterministicDate(item.endDate)}`;
                    details = `${item.days} Days • ${item.leaveType}`;
                    amountDisplay = `${item.days} Workdays`;
                  } else if (type === "JOB_CARD") {
                    ref = item.jobNumber;
                    entity = item.equipment?.name || "Machinery";
                    proj = item.maintenanceType;
                    date = formatDeterministicDate(item.openedDate);
                    details = item.description;
                    amountDisplay = "Maintenance Order";
                  }

                  return (
                    <tr key={item.id} className="hover:bg-gray-50 dark:hover:bg-slate-800/50 transition">
                      <td className="py-3 px-4">
                        <div className="font-bold text-gray-900 dark:text-white font-mono text-sm">
                          {ref}
                        </div>
                        {details && (
                          <div className="text-[11px] text-gray-500 dark:text-gray-400 mt-0.5 line-clamp-1">
                            {details}
                          </div>
                        )}
                      </td>

                      <td className="py-3 px-4">
                        <div className="font-medium text-gray-900 dark:text-white">{entity}</div>
                      </td>

                      <td className="py-3 px-4 text-gray-600 dark:text-gray-300">
                        <div className="line-clamp-1">{proj}</div>
                      </td>

                      <td className="py-3 px-4 text-gray-500 dark:text-gray-400 whitespace-nowrap">
                        {date}
                      </td>

                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <span className="font-bold font-mono text-gray-900 dark:text-white text-sm">
                          {amountDisplay}
                        </span>
                      </td>

                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="flex justify-end">
                          <ApprovalButtons type={type} id={item.id} entityTitle={ref} />
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Statutory Guidelines & Delegation of Authority (DoA) Matrix */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-gray-200 dark:border-slate-800 shadow-sm">
        <h3 className="text-sm font-bold uppercase tracking-wider text-gray-900 dark:text-white mb-4 flex items-center gap-2">
          <BadgeCheck className="w-4 h-4 text-blue-600" />
          Delegation of Authority (DoA) & Financial Governance Matrix
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs text-gray-600 dark:text-gray-300">
          <div className="p-4 rounded-xl bg-gray-50 dark:bg-slate-800/60 border border-gray-100 dark:border-slate-800 space-y-2">
            <div className="font-bold text-gray-900 dark:text-white flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-blue-600" /> Level 1: Site Project Manager
            </div>
            <p className="text-[11px] leading-relaxed">
              Authorized to endorse material store issue requisitions, daily staff attendance, emergency repairs, and petty cash disbursements up to <strong>250,000 ETB</strong> per transaction.
            </p>
            <div className="text-[10px] font-semibold text-blue-600 dark:text-blue-400">
              Authority Threshold: &le; 250,000 ETB
            </div>
          </div>

          <div className="p-4 rounded-xl bg-gray-50 dark:bg-slate-800/60 border border-gray-100 dark:border-slate-800 space-y-2">
            <div className="font-bold text-gray-900 dark:text-white flex items-center gap-1.5">
              <FileCheck2 className="w-4 h-4 text-emerald-600" /> Level 2: Operations Director
            </div>
            <p className="text-[11px] leading-relaxed">
              Authorized to approve commercial Purchase Orders, Subcontract Interim Payment Certificates (IPCs), and heavy machinery transfers up to <strong>1,500,000 ETB</strong>.
            </p>
            <div className="text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
              Authority Threshold: &le; 1,500,000 ETB
            </div>
          </div>

          <div className="p-4 rounded-xl bg-gray-50 dark:bg-slate-800/60 border border-gray-100 dark:border-slate-800 space-y-2">
            <div className="font-bold text-gray-900 dark:text-white flex items-center gap-1.5">
              <DollarSign className="w-4 h-4 text-indigo-600" /> Level 3: CFO & Managing Director
            </div>
            <p className="text-[11px] leading-relaxed">
              Mandatory dual authorization for contract awards, bank guarantees, letters of credit (LC), budget virement transfers, and all payments <strong>exceeding 1,500,000 ETB</strong>.
            </p>
            <div className="text-[10px] font-semibold text-indigo-600 dark:text-indigo-400">
              Authority Threshold: &gt; 1,500,000 ETB
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

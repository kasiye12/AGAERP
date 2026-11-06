import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getUserAccessibleProjectIds } from "@/lib/projectAccess";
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
  GitMerge,
  ArrowRight,
  UserCheck,
  CheckCircle2,
  Activity,
  Laptop,
} from "lucide-react";
import { ApprovalButtons, BatchApproveButton } from "./ApprovalButtons";
import { formatDeterministicDate } from "@/lib/dateUtils";

export const dynamic = "force-dynamic";

export default async function ApprovalsPage({
  searchParams,
}: {
  searchParams: Promise<{ type?: string }>;
}) {
  const resolvedParams = await searchParams;
  const type = resolvedParams.type || "PAYMENT";

  // Mapping from category tab to canonical workflow code
  const workflowCodeMap: Record<string, string> = {
    PAYMENT: "subcontractor-ipc",
    CLAIM: "medical-claim",
    MATERIAL: "material-requisition",
    PO: "purchase-order",
    LEAVE: "staff-leave",
    JOB_CARD: "equipment-maintenance",
    LOAN: "WF_EMPLOYEE_LOAN",
    ICT: "WF_ICT_OPERATIONS",
  };

  const session = await getServerSession(authOptions);
  const userId = (session?.user as any)?.id;
  const accessibleProjectIds = userId
    ? await getUserAccessibleProjectIds(userId)
    : null;

  const certWhere =
    accessibleProjectIds !== null
      ? { status: "PENDING", subContractor: { projectId: { in: accessibleProjectIds } } }
      : { status: "PENDING" };

  const materialWhere =
    accessibleProjectIds !== null
      ? {
          status: { in: ["PENDING_PM", "PENDING_FINANCE"] },
          projectId: { in: accessibleProjectIds },
        }
      : { status: { in: ["PENDING_PM", "PENDING_FINANCE"] } };

  const poWhere =
    accessibleProjectIds !== null
      ? {
          status: { in: ["DRAFT", "RFQ", "PENDING"] },
          projectId: { in: accessibleProjectIds },
        }
      : { status: { in: ["DRAFT", "RFQ", "PENDING"] } };

  const loanWhere =
    accessibleProjectIds !== null
      ? {
          status: { in: ["PENDING" as any, "REVIEWED" as any] },
          OR: [
            { projectId: { in: accessibleProjectIds } },
            { projectId: null },
          ],
        }
      : { status: { in: ["PENDING" as any, "REVIEWED" as any] } };

  const ictWhere =
    accessibleProjectIds !== null
      ? {
          status: { in: ["NEW", "ASSIGNED", "IN_PROGRESS", "PENDING"] },
          OR: [
            { projectId: { in: accessibleProjectIds } },
            { projectId: null },
          ],
        }
      : { status: { in: ["NEW", "ASSIGNED", "IN_PROGRESS", "PENDING"] } };

  // Fetch all pending counts, active workflow definition, and recent audit decisions in parallel
  const [
    certCount,
    claimCount,
    materialCount,
    poCount,
    leaveCount,
    jobCount,
    loanCount,
    ictCount,
    activeWorkflow,
    recentApprovalActions,
  ] = await Promise.all([
    prisma.paymentCertificate.count({ where: certWhere }),
    prisma.medicalClaim.count({ where: { status: "SUBMITTED" } }),
    prisma.materialRequest.count({
      where: materialWhere,
    }),
    prisma.purchaseOrder.count({
      where: poWhere,
    }),
    prisma.leaveRequest.count({ where: { status: "PENDING" } }),
    prisma.jobCard.count({ where: { status: "OPEN" } }),
    prisma.employeeLoan.count({ where: loanWhere }),
    prisma.ictTicket.count({ where: ictWhere }),
    prisma.approvalWorkflowDefinition.findUnique({
      where: { code: workflowCodeMap[type] || "subcontractor-ipc" },
      include: {
        steps: {
          orderBy: { stepNumber: "asc" },
        },
      },
    }),
    prisma.approvalActionLog.findMany({
      orderBy: { createdAt: "desc" },
      take: 8,
    }),
  ]);

  const totalPending =
    certCount + claimCount + materialCount + poCount + leaveCount + jobCount + loanCount + ictCount;

  let data: any[] = [];
  let currentCount = 0;

  if (type === "PAYMENT") {
    currentCount = certCount;
    data = await prisma.paymentCertificate.findMany({
      where: certWhere,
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
      where: materialWhere,
      include: {
        project: true,
        requestor: true,
        items: { include: { material: true } },
      },
      orderBy: { requestDate: "desc" },
    });
  } else if (type === "PO") {
    currentCount = poCount;
    data = await prisma.purchaseOrder.findMany({
      where: poWhere,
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
  } else if (type === "LOAN") {
    currentCount = loanCount;
    data = await prisma.employeeLoan.findMany({
      where: loanWhere,
      include: {
        employee: true,
        project: true,
      },
      orderBy: { requestedAt: "desc" },
    });
  } else if (type === "ICT") {
    currentCount = ictCount;
    data = await prisma.ictTicket.findMany({
      where: ictWhere,
      include: {
        asset: true,
        project: true,
        requester: true,
      },
      orderBy: [{ priority: "desc" }, { createdAt: "desc" }],
    });
  }

  // Helper function to calculate required DoA level based on financial valuation
  const getRequiredDoaLevel = (amount: number | null): { level: number; label: string; badge: string } => {
    if (amount === null || isNaN(amount) || amount <= 0) {
      return { level: 1, label: "L1: Field Operative", badge: "bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300" };
    }
    if (amount <= 50000) {
      return { level: 1, label: "L1: Originator (≤ 50k ETB)", badge: "bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300" };
    }
    if (amount <= 500000) {
      return { level: 2, label: "L2: Section Reviewer (≤ 500k ETB)", badge: "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300" };
    }
    if (amount <= 5000000) {
      return { level: 3, label: "L3: Department Manager (≤ 5M ETB)", badge: "bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300" };
    }
    if (amount <= 12000000) {
      return { level: 4, label: "L4: Corporate Director (≤ 12M ETB)", badge: "bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300" };
    }
    return { level: 5, label: "L5: Executive GM / Board (> 12M ETB)", badge: "bg-purple-100 text-purple-700 dark:bg-purple-950 dark:text-purple-300" };
  };

  return (
    <div className="space-y-6">
      {/* Executive Command Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white dark:bg-slate-900 p-6 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-sm">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wider bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-800 flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5" />
              DoA • Delegation of Authority Approval Engine
            </span>
            <span className="text-xs text-gray-400 font-mono">FIDIC &amp; Ethiopian Procurement Standard</span>
          </div>
          <h1 className="text-2xl font-black text-gray-900 dark:text-white mt-1.5 tracking-tight">
            Executive Approvals Command Center
          </h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400 max-w-3xl">
            Multi-tier sequential approval pipelines, Delegation of Authority (DoA) financial ceilings, revision callbacks, and immutable sign-off audit logging.
          </p>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <Link
            href="/settings/roles"
            className="px-3 py-2 text-xs font-bold rounded-xl border border-gray-200 dark:border-slate-700 hover:bg-gray-100 dark:hover:bg-slate-800 text-gray-700 dark:text-gray-300 transition flex items-center gap-1.5"
          >
            <GitMerge className="w-3.5 h-3.5 text-blue-600" />
            Manage Workflows &amp; DoA
          </Link>
          <BatchApproveButton type={type} count={currentCount} />
        </div>
      </div>

      {/* 4 Executive KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase text-gray-500 dark:text-gray-400">Total Pending Inbox</span>
            <Inbox className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
          </div>
          <div className="mt-2 text-2xl font-black text-gray-900 dark:text-white">
            {totalPending} <span className="text-xs font-normal text-gray-500">Items</span>
          </div>
          <div className="mt-1 text-xs text-gray-500 dark:text-gray-400 flex items-center justify-between">
            <span>Awaiting Authorization</span>
            <span className="text-indigo-600 dark:text-indigo-400 font-bold">8 Workflows</span>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase text-gray-500 dark:text-gray-400">Subcontract IPCs</span>
            <FileCheck2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
          </div>
          <div className="mt-2 text-2xl font-black text-emerald-600 dark:text-emerald-400">
            {certCount} <span className="text-xs font-normal text-gray-500">Certificates</span>
          </div>
          <div className="mt-1 text-xs text-gray-500 dark:text-gray-400 flex items-center justify-between">
            <span>FIDIC Interim Payments</span>
            <span className="text-emerald-600 font-bold">L2 – L5 Ceiling</span>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase text-gray-500 dark:text-gray-400">Procurement &amp; Store</span>
            <ShoppingCart className="w-5 h-5 text-blue-600 dark:text-blue-400" />
          </div>
          <div className="mt-2 text-2xl font-black text-blue-600 dark:text-blue-400">
            {materialCount + poCount} <span className="text-xs font-normal text-gray-500">Orders</span>
          </div>
          <div className="mt-1 text-xs text-gray-500 dark:text-gray-400 flex items-center justify-between">
            <span>Materials: <strong>{materialCount}</strong></span>
            <span>POs: <strong>{poCount}</strong></span>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase text-gray-500 dark:text-gray-400">Personnel &amp; Safety</span>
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

      {/* Active Workflow Pipeline Visual Strip */}
      {activeWorkflow && (
        <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 border border-blue-200 dark:border-blue-900">
              <GitMerge className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-gray-900 dark:text-white">
                  Active SOP Pipeline: {activeWorkflow.title}
                </span>
                <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-gray-100 dark:bg-slate-800 font-bold text-gray-700 dark:text-gray-300">
                  {activeWorkflow.code}
                </span>
              </div>
              <p className="text-[11px] text-gray-500 dark:text-gray-400">
                {activeWorkflow.description} • Requires sequential sign-offs across {activeWorkflow.steps.length} authorization stages.
              </p>
            </div>
          </div>

          {/* Stepper pills */}
          <div className="flex items-center gap-1.5 flex-wrap">
            {activeWorkflow.steps.map((step, idx) => (
              <div key={step.id} className="flex items-center gap-1.5">
                <div className="px-2.5 py-1 rounded-lg bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-[11px] font-semibold text-gray-700 dark:text-gray-300 flex items-center gap-1.5">
                  <span className="w-4 h-4 rounded-full bg-blue-600 text-white text-[9px] font-black flex items-center justify-center">
                    {step.stepNumber}
                  </span>
                  <span>{step.stepName}</span>
                  <span className="text-[9px] font-bold text-blue-600 dark:text-blue-400">
                    (L{step.approvalLevel})
                  </span>
                </div>
                {idx < activeWorkflow.steps.length - 1 && (
                  <ArrowRight className="w-3.5 h-3.5 text-gray-400" />
                )}
              </div>
            ))}
          </div>
        </div>
      )}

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
            Medical &amp; OSH Claims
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

          <Link
            href="?type=LOAN"
            className={`py-4 px-3 border-b-2 font-semibold text-xs whitespace-nowrap flex items-center gap-2 transition ${
              type === "LOAN"
                ? "border-emerald-600 text-emerald-600 dark:text-emerald-400"
                : "border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200"
            }`}
          >
            <DollarSign className="w-4 h-4" />
            Employee Loans & Advances
            {loanCount > 0 && (
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-400">
                {loanCount}
              </span>
            )}
          </Link>

          <Link
            href="?type=ICT"
            className={`py-4 px-3 border-b-2 font-semibold text-xs whitespace-nowrap flex items-center gap-2 transition ${
              type === "ICT"
                ? "border-sky-600 text-sky-600 dark:text-sky-400"
                : "border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200"
            }`}
          >
            <Laptop className="w-4 h-4" />
            ICT Support &amp; Maintenance
            {ictCount > 0 && (
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-sky-100 text-sky-800 dark:bg-sky-950/60 dark:text-sky-400">
                {ictCount}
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
                <th className="py-3 px-4">DoA Authority Level</th>
                <th className="py-3 px-4 text-right">Commitment / Amount</th>
                <th className="py-3 px-4 text-right">Executive Decision</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
              {data.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-gray-500 dark:text-gray-400 italic">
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
                  let amountNum: number | null = null;
                  let amountDisplay = "";

                  if (type === "PAYMENT") {
                    ref = item.certificateNo;
                    entity = item.subContractor?.name || "Subcontractor";
                    proj = item.subContractor?.project?.name || "Civil Project";
                    date = formatDeterministicDate(new Date());
                    details = item.description;
                    amountNum = Number(item.amount);
                    amountDisplay = `${Number(item.amount).toLocaleString()} ETB`;
                  } else if (type === "CLAIM") {
                    ref = item.claimNumber;
                    entity = `${item.employee.firstName} ${item.employee.lastName} (${item.employee.employeeCode})`;
                    proj = `${item.facility.name} • ${item.claimType.replace("_", " ")}`;
                    date = formatDeterministicDate(item.filingDate);
                    details = item.description;
                    amountNum = Number(item.amountClaimed);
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
                    amountNum = Number(item.totalAmount);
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
                  } else if (type === "LOAN") {
                    ref = item.loanNo;
                    entity = item.employee?.nameAmharic || `${item.employee?.firstName} ${item.employee?.lastName} (${item.employee?.employeeCode})`;
                    proj = item.project?.name || item.employee?.department || "Corporate";
                    date = formatDeterministicDate(item.requestedAt);
                    details = `${item.loanType.replace("_", " ")} • ${item.purpose} • ${item.status === "PENDING" ? "Awaiting HR Review" : "Awaiting Management Approval"}`;
                    amountNum = Number(item.principalAmount);
                    amountDisplay = `${Number(item.principalAmount).toLocaleString()} ETB`;
                  } else if (type === "ICT") {
                    ref = item.ticketNumber;
                    entity = item.requesterName || (item.requester ? `${item.requester.name}` : "ICT Requester");
                    proj = item.project?.name || item.location || item.department || "Head Office";
                    date = formatDeterministicDate(item.createdAt);
                    details = `${item.category.replace("_", " ")} • ${item.title} • Priority: ${item.priority} (${item.status})`;
                    amountDisplay = item.priority;
                  }

                  const doaInfo = getRequiredDoaLevel(amountNum);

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

                      <td className="py-3 px-4 whitespace-nowrap">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-wider ${doaInfo.badge}`}>
                          Level {doaInfo.level}
                        </span>
                      </td>

                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <span className="font-bold font-mono text-gray-900 dark:text-white text-sm">
                          {amountDisplay}
                        </span>
                      </td>

                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="flex justify-end">
                          <ApprovalButtons
                            type={type}
                            id={item.id}
                            entityTitle={ref}
                            amount={amountNum}
                            requiredTier={doaInfo.level}
                          />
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

      {/* Live Approval Action Log Feed */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-gray-200 dark:border-slate-800 shadow-sm space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-gray-100 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <span className="p-2 rounded-xl bg-purple-50 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400 border border-purple-200 dark:border-purple-900">
              <Activity className="w-5 h-5" />
            </span>
            <div>
              <h3 className="text-sm font-bold text-gray-900 dark:text-white">
                Recent Executive Sign-Off &amp; Review Audit Stream
              </h3>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Immutable chronological log of approval sign-offs, revision callbacks, rejections, and proxy delegations.
              </p>
            </div>
          </div>
          <span className="text-xs font-mono text-gray-400">Live Ledger Feed</span>
        </div>

        {recentApprovalActions.length === 0 ? (
          <div className="py-6 text-center text-xs text-gray-400 italic">
            No recent approval decision records found.
          </div>
        ) : (
          <div className="divide-y divide-gray-100 dark:divide-slate-800">
            {recentApprovalActions.map((log) => (
              <div key={log.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2.5">
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-wider ${
                      log.action === "APPROVED"
                        ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                        : log.action === "REVISION_REQUESTED"
                        ? "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300"
                        : log.action === "REJECTED"
                        ? "bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300"
                        : log.action === "DELEGATED"
                        ? "bg-indigo-100 text-indigo-800 dark:bg-indigo-950 dark:text-indigo-300"
                        : "bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-300"
                    }`}
                  >
                    {log.action.replace("_", " ")}
                  </span>
                  <div>
                    <span className="font-bold text-gray-900 dark:text-white">
                      {log.entityTitle || log.entityId}
                    </span>
                    <span className="text-[11px] text-gray-500 dark:text-gray-400 ml-2">
                      by <strong className="text-gray-700 dark:text-gray-300">{log.actorName}</strong> ({log.actorRole} • L{log.approvalLevel})
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-3 text-gray-500 dark:text-gray-400 text-[11px]">
                  {log.remarks && (
                    <span className="italic truncate max-w-sm" title={log.remarks}>
                      &ldquo;{log.remarks}&rdquo;
                    </span>
                  )}
                  <span className="font-mono whitespace-nowrap">
                    {new Date(log.createdAt).toLocaleString()}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Statutory Guidelines & Delegation of Authority (DoA) Matrix */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-gray-200 dark:border-slate-800 shadow-sm">
        <h3 className="text-sm font-bold uppercase tracking-wider text-gray-900 dark:text-white mb-4 flex items-center gap-2">
          <BadgeCheck className="w-4 h-4 text-blue-600" />
          Delegation of Authority (DoA) &amp; Financial Governance Matrix
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs text-gray-600 dark:text-gray-300">
          <div className="p-4 rounded-xl bg-gray-50 dark:bg-slate-800/60 border border-gray-100 dark:border-slate-800 space-y-2">
            <div className="font-bold text-gray-900 dark:text-white flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-blue-600" /> Level 1 &amp; 2: Field &amp; Section Engineers
            </div>
            <p className="text-[11px] leading-relaxed">
              Authorized to endorse material store issue vouchers (Model 19), site daily diary inputs, machinery work orders, and emergency repairs up to <strong>500,000 ETB</strong> per transaction.
            </p>
            <div className="text-[10px] font-semibold text-blue-600 dark:text-blue-400">
              Authority Threshold: &le; 500,000 ETB
            </div>
          </div>

          <div className="p-4 rounded-xl bg-gray-50 dark:bg-slate-800/60 border border-gray-100 dark:border-slate-800 space-y-2">
            <div className="font-bold text-gray-900 dark:text-white flex items-center gap-1.5">
              <FileCheck2 className="w-4 h-4 text-emerald-600" /> Level 3 &amp; 4: Department Managers &amp; Directors
            </div>
            <p className="text-[11px] leading-relaxed">
              Authorized to approve commercial Purchase Orders, Subcontract Interim Payment Certificates (IPCs), and fleet capital repairs up to <strong>5,000,000 ETB</strong> (Managers) and <strong>12,000,000 ETB</strong> (Directors).
            </p>
            <div className="text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
              Authority Threshold: &le; 12,000,000 ETB
            </div>
          </div>

          <div className="p-4 rounded-xl bg-gray-50 dark:bg-slate-800/60 border border-gray-100 dark:border-slate-800 space-y-2">
            <div className="font-bold text-gray-900 dark:text-white flex items-center gap-1.5">
              <DollarSign className="w-4 h-4 text-indigo-600" /> Level 5: Managing Director &amp; Board
            </div>
            <p className="text-[11px] leading-relaxed">
              Statutory final approval for contract tenders, foreign exchange Letters of Credit (LC), banking commitments, and major capital disbursements <strong>exceeding 12,000,000 ETB</strong>.
            </p>
            <div className="text-[10px] font-semibold text-indigo-600 dark:text-indigo-400">
              Authority Threshold: Unlimited Board Authority
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

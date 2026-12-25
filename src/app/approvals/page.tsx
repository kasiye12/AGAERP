import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { canUserAccessRoute } from "@/lib/rbac";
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
  DollarSign,
  ShieldCheck,
  BadgeCheck,
  Inbox,
  GitMerge,
  ArrowRight,
  Activity,
  Laptop,
  Receipt,
  ClipboardCheck,
  ArrowRightLeft,
  Lock,
} from "lucide-react";
import { ApprovalButtons, BatchApproveButton } from "./ApprovalButtons";
import { formatDeterministicDate } from "@/lib/dateUtils";
import { formatAssigneeLabel, normalizeEntityType } from "@/lib/workflowCatalog";
import { getWorkflowActor } from "@/lib/workflowEngine";
import { ApprovalStatusBadge } from "@/components/common/ApprovalStatusBadge";
import { AdminGovernanceNav } from "@/components/common/AdminGovernanceNav";

export const dynamic = "force-dynamic";

export default async function ApprovalsPage({
  searchParams,
}: {
  searchParams: Promise<{ type?: string }>;
}) {
  const resolvedParams = await searchParams;
  const type = resolvedParams.type || "PAYMENT";

  const norm = normalizeEntityType(type);

  const session = await getServerSession(authOptions);
  if (!session?.user) {
    redirect("/login");
  }

  const accessCheck = canUserAccessRoute(session.user as any, "/approvals");
  if (!accessCheck.allowed) {
    redirect("/unauthorized?from=/approvals&module=MANAGEMENT_APPROVALS");
  }

  const actor = await getWorkflowActor();
  const userId = (session.user as any)?.id;
  const accessibleProjectIds = userId
    ? await getUserAccessibleProjectIds(userId)
    : null;

  const certWhere =
    accessibleProjectIds !== null
      ? { status: "PENDING", subContractor: { projectId: { in: accessibleProjectIds } } }
      : { status: "PENDING" };

  const voucherWhere =
    accessibleProjectIds !== null
      ? {
          status: { in: ["DRAFT", "AUDITED"] },
          OR: [{ projectId: { in: accessibleProjectIds } }, { projectId: null }],
        }
      : { status: { in: ["DRAFT", "AUDITED"] } };

  const materialWhere =
    accessibleProjectIds !== null
      ? {
          status: { in: ["PENDING_PM", "PENDING_FINANCE", "PENDING"] },
          projectId: { in: accessibleProjectIds },
        }
      : { status: { in: ["PENDING_PM", "PENDING_FINANCE", "PENDING"] } };

  const prWhere =
    accessibleProjectIds !== null
      ? {
          status: "PENDING_APPROVAL",
          OR: [{ projectId: { in: accessibleProjectIds } }, { projectId: null }],
        }
      : { status: "PENDING_APPROVAL" };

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
          OR: [{ projectId: { in: accessibleProjectIds } }, { projectId: null }],
        }
      : { status: { in: ["PENDING" as any, "REVIEWED" as any] } };

  const ictWhere =
    accessibleProjectIds !== null
      ? {
          status: { in: ["NEW", "ASSIGNED", "IN_PROGRESS", "PENDING"] },
          OR: [{ projectId: { in: accessibleProjectIds } }, { projectId: null }],
        }
      : { status: { in: ["NEW", "ASSIGNED", "IN_PROGRESS", "PENDING"] } };

  const nipWhere =
    accessibleProjectIds !== null
      ? {
          status: { in: ["PENDING_AUDIT", "PENDING_APPROVAL"] },
          OR: [{ projectId: { in: accessibleProjectIds } }, { projectId: null }],
        }
      : { status: { in: ["PENDING_AUDIT", "PENDING_APPROVAL"] } };

  const [
    certCount,
    voucherCount,
    claimCount,
    materialCount,
    prCount,
    poCount,
    paCount,
    leaveCount,
    jobCount,
    loanCount,
    ictCount,
    nipCount,
    activeWorkflow,
    recentApprovalActions,
  ] = await Promise.all([
    prisma.paymentCertificate.count({ where: certWhere }),
    prisma.paymentVoucher.count({ where: voucherWhere }),
    prisma.medicalClaim.count({ where: { status: "SUBMITTED" } }),
    prisma.materialRequest.count({ where: materialWhere }),
    prisma.purchaseRequisition.count({ where: prWhere }),
    prisma.purchaseOrder.count({ where: poWhere }),
    prisma.personnelAction.count({ where: { status: "PENDING" } }),
    prisma.leaveRequest.count({ where: { status: "PENDING" } }),
    prisma.jobCard.count({ where: { status: { in: ["OPEN", "IN_PROGRESS"] } } }),
    prisma.employeeLoan.count({ where: loanWhere }),
    prisma.ictTicket.count({ where: ictWhere }),
    prisma.nonInventoryPayment.count({ where: nipWhere }),
    prisma.approvalWorkflowDefinition.findFirst({
      where: {
        OR: [{ code: norm.defaultCode }, { entityType: norm.entityType }],
      },
      include: {
        steps: {
          orderBy: [{ stageOrder: "asc" }, { stepNumber: "asc" }],
        },
      },
    }),
    prisma.approvalActionLog.findMany({
      orderBy: { createdAt: "desc" },
      take: 10,
    }),
  ]);

  const totalPending =
    certCount +
    voucherCount +
    claimCount +
    materialCount +
    prCount +
    poCount +
    paCount +
    leaveCount +
    jobCount +
    loanCount +
    ictCount +
    nipCount;

  let data: any[] = [];
  let currentCount = 0;

  if (type === "PAYMENT") {
    currentCount = certCount;
    data = await prisma.paymentCertificate.findMany({
      where: certWhere,
      include: { subContractor: { include: { project: true } } },
      orderBy: { certificateNo: "asc" },
    });
  } else if (type === "PAYMENT_VOUCHER") {
    currentCount = voucherCount;
    data = await prisma.paymentVoucher.findMany({
      where: voucherWhere,
      include: { project: true, supplier: true },
      orderBy: { voucherDate: "desc" },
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
  } else if (type === "PURCHASE_REQ") {
    currentCount = prCount;
    data = await prisma.purchaseRequisition.findMany({
      where: prWhere,
      include: { project: true, requestedBy: true, items: true },
      orderBy: { requisitionDate: "desc" },
    });
  } else if (type === "PO") {
    currentCount = poCount;
    data = await prisma.purchaseOrder.findMany({
      where: poWhere,
      include: { supplier: true, project: true },
      orderBy: { orderDate: "desc" },
    });
  } else if (type === "PERSONNEL_ACTION") {
    currentCount = paCount;
    data = await prisma.personnelAction.findMany({
      where: { status: "PENDING" },
      include: { employee: { include: { project: true } } },
      orderBy: { createdAt: "desc" },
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
      where: { status: { in: ["OPEN", "IN_PROGRESS"] } },
      include: { equipment: true, vehicle: true },
      orderBy: { issueDate: "desc" },
    });
  } else if (type === "LOAN") {
    currentCount = loanCount;
    data = await prisma.employeeLoan.findMany({
      where: loanWhere,
      include: { employee: true, project: true },
      orderBy: { requestedAt: "desc" },
    });
  } else if (type === "ICT") {
    currentCount = ictCount;
    data = await prisma.ictTicket.findMany({
      where: ictWhere,
      include: { asset: true, project: true, requester: true },
      orderBy: [{ priority: "desc" }, { createdAt: "desc" }],
    });
  } else if (type === "NON_INVENTORY") {
    currentCount = nipCount;
    data = await prisma.nonInventoryPayment.findMany({
      where: nipWhere,
      include: { project: true },
      orderBy: { requestDate: "desc" },
    });
  }

  // Fetch pinned workflow instances for all displayed documents in batch
  const entityIds = data.map((d) => d.id);
  const instances =
    entityIds.length > 0
      ? await prisma.approvalWorkflowInstance.findMany({
          where: {
            entityType: norm.entityType,
            entityId: { in: entityIds },
          },
          include: {
            steps: { orderBy: [{ stageOrder: "asc" }, { stepNumber: "asc" }] },
          },
        })
      : [];
  const instanceMap = new Map(instances.map((inst) => [inst.entityId, inst]));

  const getRequiredDoaLevel = (
    amount: number | null
  ): { level: number; label: string; badge: string } => {
    if (amount === null || isNaN(amount) || amount <= 0) {
      return {
        level: 1,
        label: "L1: Standard Clearance",
        badge: "bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300",
      };
    }
    if (amount <= 50000) {
      return {
        level: 1,
        label: "L1: <= 50k ETB",
        badge: "bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300",
      };
    }
    if (amount <= 500000) {
      return {
        level: 2,
        label: "L2: <= 500k ETB",
        badge: "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300",
      };
    }
    if (amount <= 5000000) {
      return {
        level: 3,
        label: "L3: <= 5M ETB",
        badge: "bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300",
      };
    }
    if (amount <= 12000000) {
      return {
        level: 4,
        label: "L4: <= 12M ETB",
        badge: "bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300",
      };
    }
    return {
      level: 5,
      label: "L5: Executive (> 12M)",
      badge: "bg-purple-100 text-purple-700 dark:bg-purple-950 dark:text-purple-300",
    };
  };

  const tabItems = [
    { key: "PAYMENT", label: "Subcontract IPCs", count: certCount, icon: FileCheck2 },
    { key: "PAYMENT_VOUCHER", label: "Payment Vouchers", count: voucherCount, icon: Receipt },
    { key: "MATERIAL", label: "Material Requests", count: materialCount, icon: Package },
    { key: "PURCHASE_REQ", label: "Purchase Requests (PR)", count: prCount, icon: ClipboardCheck },
    { key: "PO", label: "Purchase Orders", count: poCount, icon: ShoppingCart },
    { key: "PERSONNEL_ACTION", label: "Employee Transfers & HR", count: paCount, icon: ArrowRightLeft },
    { key: "LEAVE", label: "Leave Requests", count: leaveCount, icon: Calendar },
    { key: "CLAIM", label: "Medical & OSH Claims", count: claimCount, icon: HeartPulse },
    { key: "JOB_CARD", label: "Machinery Job Cards", count: jobCount, icon: Wrench },
    { key: "LOAN", label: "Employee Loans", count: loanCount, icon: DollarSign },
    { key: "NON_INVENTORY", label: "Non-Inventory Payments", count: nipCount, icon: DollarSign },
    { key: "ICT", label: "ICT Requests", count: ictCount, icon: Laptop },
  ];

  // Group active workflow steps by stage for header strip
  const wfStageEntries = activeWorkflow
    ? Array.from(
        activeWorkflow.steps.reduce((acc, s) => {
          if (!acc.has(s.stageOrder)) acc.set(s.stageOrder, []);
          acc.get(s.stageOrder)!.push(s);
          return acc;
        }, new Map<number, typeof activeWorkflow.steps>())
      ).sort((a, b) => a[0] - b[0])
    : [];

  return (
    <div className="max-w-[1440px] mx-auto p-4 sm:p-6 space-y-6">
      <AdminGovernanceNav />

      {/* Executive Command Header */}
      <div className="bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950 text-white p-6 rounded-2xl border border-slate-800 shadow-lg space-y-5">
        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider bg-indigo-500/20 text-indigo-300 border border-indigo-400/30 flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-indigo-400" />
                Dynamic Workflow &amp; Approval Engine
              </span>
              <span className="text-[11px] text-slate-400 font-mono">
                Sequential &bull; Parallel Quorum &bull; Conditional DoA &bull; Version-Pinned
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-white mt-2 tracking-tight">
              Executive Approvals Command Center
            </h1>
            <p className="mt-1 text-xs sm:text-sm text-slate-300 max-w-3xl">
              Unified cross-departmental sign-off workspace governed by role-based Delegation of Authority ceilings, Segregation of Duties (SoD), and version-locked workflow audit trails.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {/* Active Officer DoA Credential Pill */}
            <div className="px-3.5 py-2 rounded-xl bg-slate-900/90 border border-slate-700/80 text-left">
              <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                <span>Signed-in Authority</span>
                <span className="px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30 font-mono">
                  Tier L{actor.approvalLevel}
                </span>
              </div>
              <div className="text-xs font-bold text-white mt-0.5 flex items-center gap-2">
                <span>{actor.name}</span>
                <span className="text-slate-500">&bull;</span>
                <span className="font-mono text-[11px] text-emerald-400">
                  {actor.financialLimit !== null && actor.financialLimit !== undefined
                    ? `Limit: ${Number(actor.financialLimit).toLocaleString()} ETB`
                    : "Unlimited DoA"}
                </span>
              </div>
            </div>

            <Link
              href="/settings/workflows"
              className="px-3.5 py-2.5 text-xs font-bold rounded-xl border border-slate-700 bg-slate-800/80 hover:bg-slate-800 text-slate-200 transition flex items-center gap-1.5"
            >
              <GitMerge className="w-3.5 h-3.5 text-indigo-400" />
              Configure Workflows
            </Link>
            <BatchApproveButton type={type} count={currentCount} />
          </div>
        </div>

        {/* 5-Tier Delegation of Authority Threshold Reference Bar */}
        <div className="pt-3 border-t border-slate-800/90 flex flex-wrap items-center gap-2 text-[11px]">
          <span className="font-bold uppercase tracking-wider text-slate-400 mr-1">
            DoA Threshold Matrix:
          </span>
          <span className="px-2 py-0.5 rounded-md bg-slate-900 border border-slate-800 text-slate-300 font-mono">
            L1 Clerk &le; 50K
          </span>
          <span className="px-2 py-0.5 rounded-md bg-sky-950/60 border border-sky-800/60 text-sky-300 font-mono">
            L2 Engineer &le; 500K
          </span>
          <span className="px-2 py-0.5 rounded-md bg-amber-950/60 border border-amber-800/60 text-amber-300 font-mono">
            L3 Dept/PM &le; 5M
          </span>
          <span className="px-2 py-0.5 rounded-md bg-orange-950/60 border border-orange-800/60 text-orange-300 font-mono">
            L4 Director &le; 12M
          </span>
          <span className="px-2 py-0.5 rounded-md bg-rose-950/60 border border-rose-800/60 text-rose-300 font-mono">
            L5 MD / Board &gt; 12M ETB
          </span>
        </div>
      </div>

      {/* 4 Executive KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-gray-200 dark:border-slate-800 border-t-4 border-t-indigo-600 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase text-gray-500 dark:text-gray-400">
              Total Pending Inbox
            </span>
            <Inbox className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
          </div>
          <div className="mt-2 text-2xl font-black text-gray-900 dark:text-white">
            {totalPending} <span className="text-xs font-normal text-gray-500">Items</span>
          </div>
          <div className="mt-1 text-xs text-gray-500 dark:text-gray-400 flex items-center justify-between">
            <span>Awaiting Authorization</span>
            <span className="text-indigo-600 dark:text-indigo-400 font-bold">12 Doc Types</span>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-gray-200 dark:border-slate-800 border-t-4 border-t-emerald-600 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase text-gray-500 dark:text-gray-400">
              Contracts &amp; Treasury
            </span>
            <FileCheck2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
          </div>
          <div className="mt-2 text-2xl font-black text-emerald-600 dark:text-emerald-400">
            {certCount + voucherCount + nipCount}{" "}
            <span className="text-xs font-normal text-gray-500">Pending</span>
          </div>
          <div className="mt-1 text-xs text-gray-500 dark:text-gray-400 flex items-center justify-between">
            <span>IPCs: <strong>{certCount}</strong></span>
            <span>PV: <strong>{voucherCount}</strong></span>
            <span>Non-Inv: <strong>{nipCount}</strong></span>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-gray-200 dark:border-slate-800 border-t-4 border-t-blue-600 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase text-gray-500 dark:text-gray-400">
              Supply Chain &amp; Fleet
            </span>
            <ShoppingCart className="w-5 h-5 text-blue-600 dark:text-blue-400" />
          </div>
          <div className="mt-2 text-2xl font-black text-blue-600 dark:text-blue-400">
            {materialCount + prCount + poCount + jobCount}{" "}
            <span className="text-xs font-normal text-gray-500">Requests</span>
          </div>
          <div className="mt-1 text-xs text-gray-500 dark:text-gray-400 flex items-center justify-between">
            <span>MR: <strong>{materialCount}</strong></span>
            <span>PR: <strong>{prCount}</strong></span>
            <span>PO: <strong>{poCount}</strong></span>
            <span>JC: <strong>{jobCount}</strong></span>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-gray-200 dark:border-slate-800 border-t-4 border-t-rose-500 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase text-gray-500 dark:text-gray-400">
              HR, HSE &amp; ICT Support
            </span>
            <ArrowRightLeft className="w-5 h-5 text-rose-500" />
          </div>
          <div className="mt-2 text-2xl font-black text-rose-600 dark:text-rose-400">
            {paCount + leaveCount + loanCount + claimCount + ictCount}{" "}
            <span className="text-xs font-normal text-gray-500">Requests</span>
          </div>
          <div className="mt-1 text-xs text-gray-500 dark:text-gray-400 flex items-center justify-between">
            <span>HR: <strong>{paCount + leaveCount + loanCount}</strong></span>
            <span>Med: <strong>{claimCount}</strong></span>
            <span>ICT: <strong>{ictCount}</strong></span>
          </div>
        </div>
      </div>

      {/* Active Dynamic Workflow Definition Strip */}
      {activeWorkflow && (
        <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-sm flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 border border-blue-200 dark:border-blue-900">
              <GitMerge className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs font-bold text-gray-900 dark:text-white">
                  {activeWorkflow.title}
                </span>
                <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-gray-100 dark:bg-slate-800 font-bold text-gray-700 dark:text-gray-300">
                  {activeWorkflow.code} • v{activeWorkflow.currentVersion}
                </span>
                <span
                  className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                    activeWorkflow.isActive
                      ? "bg-emerald-100 text-emerald-700"
                      : "bg-slate-200 text-slate-600"
                  }`}
                >
                  {activeWorkflow.isActive ? "ACTIVE" : "PAUSED"}
                </span>
                {activeWorkflow.blockSelfApproval !== false && (
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300 border border-blue-200 dark:border-blue-800">
                    Four-Eyes SoD
                  </span>
                )}
                <span
                  className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                    activeWorkflow.isPublished !== false
                      ? "bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300"
                      : "bg-amber-50 text-amber-700"
                  }`}
                >
                  {activeWorkflow.isPublished !== false ? "Published" : "Draft"}
                </span>
                {activeWorkflow.escalationRoleCode && (
                  <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300">
                    Escalation: {activeWorkflow.escalationRoleCode}
                  </span>
                )}
              </div>
              <p className="text-[11px] text-gray-500 dark:text-gray-400">
                {activeWorkflow.description} • {wfStageEntries.length} Stage{wfStageEntries.length === 1 ? "" : "s"} ({activeWorkflow.steps.length} Approver Steps)
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 flex-wrap">
            {wfStageEntries.map(([stNum, stList], idx) => (
              <div key={stNum} className="flex items-center gap-1.5">
                <div className="px-2.5 py-1 rounded-lg bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-[11px] font-semibold text-gray-700 dark:text-gray-300 flex items-center gap-1.5">
                  <span className="w-4 h-4 rounded-full bg-blue-600 text-white text-[9px] font-black flex items-center justify-center">
                    {stNum}
                  </span>
                  <span>
                    {stList.map((s) => s.stepName).join(" + ")}
                  </span>
                  {stList.length > 1 && (
                    <span className="text-[9px] font-bold px-1 rounded bg-indigo-100 text-indigo-700">
                      PARALLEL
                    </span>
                  )}
                </div>
                {idx < wfStageEntries.length - 1 && (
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
        <div className="border-b border-gray-200 dark:border-slate-800 bg-gray-50/70 dark:bg-slate-800/40 px-4 flex space-x-2 overflow-x-auto">
          {tabItems.map((tab) => {
            const Icon = tab.icon;
            const active = type === tab.key;
            return (
              <Link
                key={tab.key}
                href={`?type=${tab.key}`}
                className={`py-3.5 px-3 border-b-2 font-semibold text-xs whitespace-nowrap flex items-center gap-1.5 transition ${
                  active
                    ? "border-blue-600 text-blue-600 dark:text-blue-400"
                    : "border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200"
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
                {tab.count > 0 && (
                  <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300">
                    {tab.count}
                  </span>
                )}
              </Link>
            );
          })}
        </div>

        {/* Content Table */}
        <div className="overflow-x-auto p-4">
          <table className="min-w-full text-xs text-left">
            <thead className="bg-gray-50 dark:bg-slate-800/70 text-gray-600 dark:text-gray-300 font-semibold border-b border-gray-200 dark:border-slate-700 uppercase tracking-wider">
              <tr>
                <th className="py-3 px-4">Reference / Document</th>
                <th className="py-3 px-4">Originator / Counterparty</th>
                <th className="py-3 px-4">Project / Dept</th>
                <th className="py-3 px-4">Active Workflow Stage</th>
                <th className="py-3 px-4 text-right">Amount / Metric</th>
                <th className="py-3 px-4 text-right">Workflow Decision</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
              {data.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-gray-500 dark:text-gray-400 italic">
                    <CheckCircle className="w-8 h-8 text-emerald-500 mx-auto mb-2" />
                    No pending items in this category.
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
                  } else if (type === "PAYMENT_VOUCHER") {
                    ref = item.voucherNo;
                    entity = item.payeeName;
                    proj = item.project?.name || "Corporate Treasury";
                    date = formatDeterministicDate(item.voucherDate);
                    details = `${item.category.replace("_", " ")} • ${item.status}`;
                    amountNum = Number(item.netPayable || item.totalInvoiceAmount);
                    amountDisplay = `${amountNum.toLocaleString()} ETB`;
                  } else if (type === "CLAIM") {
                    ref = item.claimNumber;
                    entity = `${item.employee.firstName} ${item.employee.lastName}`;
                    proj = item.facility?.name || item.employee.department;
                    date = formatDeterministicDate(item.filingDate);
                    details = item.description;
                    amountNum = Number(item.amountClaimed);
                    amountDisplay = `${amountNum.toLocaleString()} ETB`;
                  } else if (type === "MATERIAL") {
                    ref = item.requestNo;
                    entity = `${item.requestor.firstName} ${item.requestor.lastName}`;
                    proj = item.project?.name || "Depot Stock";
                    date = formatDeterministicDate(item.requestDate);
                    details = `${item.items?.length || 0} Items • ${item.status}`;
                    amountDisplay = item.requestType || "GENERAL";
                  } else if (type === "PURCHASE_REQ") {
                    ref = item.prNumber;
                    entity = `${item.requestedBy.firstName} ${item.requestedBy.lastName}`;
                    proj = item.project?.name || item.department;
                    date = formatDeterministicDate(item.requisitionDate);
                    const total = (item.items || []).reduce(
                      (s: number, it: any) => s + Number(it.estimatedTotalPrice || 0),
                      0
                    );
                    amountNum = total;
                    amountDisplay = total > 0 ? `${total.toLocaleString()} ETB` : item.urgency;
                    details = `${item.items?.length || 0} Lines • ${item.urgency}`;
                  } else if (type === "PO") {
                    ref = item.poNumber;
                    entity = item.supplier?.name || "Supplier";
                    proj = item.project?.name || "General Stock";
                    date = formatDeterministicDate(item.orderDate);
                    amountNum = Number(item.totalAmount);
                    amountDisplay = `${amountNum.toLocaleString()} ETB`;
                  } else if (type === "PERSONNEL_ACTION") {
                    ref = item.actionNumber;
                    entity = `${item.employee.firstName} ${item.employee.lastName}`;
                    proj = item.toProjectName || item.employee.department;
                    date = formatDeterministicDate(item.effectiveDate);
                    details = `${item.actionType.replace("_", " ")} • ${item.title}`;
                    amountNum = Number(item.transferAllowance || item.newSalary || 0);
                    amountDisplay = amountNum > 0 ? `${amountNum.toLocaleString()} ETB` : item.actionType;
                  } else if (type === "LEAVE") {
                    ref = item.certificateNo || `LV-${item.id.slice(-6)}`;
                    entity = `${item.employee.firstName} ${item.employee.lastName}`;
                    proj = item.employee.department || "Corporate";
                    const days =
                      Math.ceil(
                        (new Date(item.endDate).getTime() - new Date(item.startDate).getTime()) /
                          86400000
                      ) + 1;
                    date = formatDeterministicDate(item.startDate);
                    details = `${days} Days • ${item.leaveType}`;
                    amountDisplay = `${days} Days`;
                  } else if (type === "JOB_CARD") {
                    ref = item.jobNumber;
                    entity = item.equipment?.name || item.vehicle?.plateNumber || "Machinery";
                    proj = item.maintenanceType || "Workshop";
                    date = formatDeterministicDate(item.issueDate);
                    details = item.description;
                    amountDisplay = "Job Card";
                  } else if (type === "LOAN") {
                    ref = item.loanNo;
                    entity = `${item.employee?.firstName} ${item.employee?.lastName}`;
                    proj = item.project?.name || item.employee?.department || "Corporate";
                    date = formatDeterministicDate(item.requestedAt);
                    amountNum = Number(item.principalAmount);
                    amountDisplay = `${amountNum.toLocaleString()} ETB`;
                  } else if (type === "ICT") {
                    ref = item.ticketNumber;
                    entity = item.requester?.firstName
                      ? `${item.requester.firstName} ${item.requester.lastName}`
                      : item.requesterName || "ICT Requester";
                    proj = item.project?.name || "IT Operations";
                    date = formatDeterministicDate(item.createdAt);
                    details = `${item.category} • ${item.title}`;
                    amountDisplay = item.priority;
                  } else if (type === "NON_INVENTORY") {
                    ref = item.requestNo;
                    entity = item.payeeName;
                    proj = item.project?.name || item.department || "Operations";
                    date = formatDeterministicDate(item.requestDate);
                    details = `${item.category.replace(/_/g, " ")} • ${item.title}`;
                    amountNum = Number(item.netPayable || item.amount);
                    amountDisplay = `${amountNum.toLocaleString()} ETB`;
                  }

                  const doaInfo = getRequiredDoaLevel(amountNum);
                  const inst = instanceMap.get(item.id);
                  const pendingSteps = inst
                    ? inst.steps.filter((s) => s.status === "PENDING")
                    : [];
                  const firstPending = pendingSteps[0];

                  return (
                    <tr key={item.id} className="hover:bg-gray-50 dark:hover:bg-slate-800/50 transition">
                      <td className="py-3 px-4">
                        <div className="font-bold text-gray-900 dark:text-white font-mono text-sm flex items-center gap-1.5">
                          <span>{ref}</span>
                          {inst && (
                            <span className="text-[9px] px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300 font-bold flex items-center gap-0.5">
                              <Lock className="w-2.5 h-2.5" /> v{inst.workflowVersion}
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-gray-500 mt-0.5 line-clamp-1">
                          {details || date}
                        </div>
                      </td>

                      <td className="py-3 px-4 font-medium text-gray-900 dark:text-white">
                        {entity}
                      </td>

                      <td className="py-3 px-4 text-gray-600 dark:text-gray-300">
                        <div className="line-clamp-1">{proj}</div>
                        <div className="text-[10px] text-gray-400">{date}</div>
                      </td>

                      <td className="py-3 px-4">
                        <ApprovalStatusBadge
                          entityType={type}
                          entityId={item.id}
                          entityTitle={ref}
                          currentStatus={item.status || "PENDING"}
                          amount={amountNum}
                          className="text-left block w-full p-1.5 rounded-lg border border-transparent hover:border-blue-200 dark:hover:border-slate-700 hover:bg-blue-50/50 dark:hover:bg-slate-800/40 transition group cursor-pointer"
                        >
                          {inst && firstPending ? (
                            <div className="space-y-0.5">
                              <div className="flex items-center gap-1.5">
                                <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 text-[10px] font-bold group-hover:bg-amber-200">
                                  Stage {inst.currentStage}
                                </span>
                                {pendingSteps.length > 1 && (
                                  <span className="px-1.5 py-0.5 rounded bg-indigo-100 text-indigo-700 text-[9px] font-bold">
                                    {pendingSteps.length} Parallel
                                  </span>
                                )}
                                {firstPending.isOptional && (
                                  <span className="px-1.5 py-0.5 rounded bg-purple-100 text-purple-700 text-[9px] font-bold">
                                    Optional
                                  </span>
                                )}
                              </div>
                              <div className="text-[11px] font-semibold text-gray-800 dark:text-gray-200 group-hover:text-blue-600 transition-colors">
                                {firstPending.stepName}
                              </div>
                              <div className="text-[10px] font-mono text-gray-400">
                                {formatAssigneeLabel(firstPending)}
                              </div>
                            </div>
                          ) : (
                            <span className={`px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-wider ${doaInfo.badge}`}>
                              {activeWorkflow?.steps[0]?.stepName || doaInfo.label}
                            </span>
                          )}
                        </ApprovalStatusBadge>
                      </td>

                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="font-bold font-mono text-gray-900 dark:text-white text-sm">
                          {amountDisplay}
                        </div>
                        <span className={`inline-block mt-0.5 px-1.5 py-0.2 rounded text-[9px] font-black uppercase tracking-wider ${doaInfo.badge}`}>
                          Tier L{doaInfo.level}
                        </span>
                      </td>

                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="flex justify-end">
                          <ApprovalButtons
                            type={type}
                            id={item.id}
                            entityTitle={ref}
                            amount={amountNum}
                            requiredTier={firstPending?.approvalLevel || doaInfo.level}
                            hasOptionalPending={pendingSteps.some((s) => s.isOptional)}
                            pendingStepId={firstPending?.id}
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
                Complete audit history across submitted, approved, rejected, returned, cancelled, skipped, and delegated transitions.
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
              <div
                key={log.id}
                className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
              >
                <div className="flex items-center gap-2.5 flex-wrap">
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-wider ${
                      log.action === "APPROVED"
                        ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                        : log.action === "RETURNED" || log.action === "REVISION_REQUESTED"
                        ? "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300"
                        : log.action === "REJECTED" || log.action === "CANCELLED"
                        ? "bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300"
                        : log.action === "SUBMITTED"
                        ? "bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300"
                        : "bg-indigo-100 text-indigo-800 dark:bg-indigo-950 dark:text-indigo-300"
                    }`}
                  >
                    {log.action.replace("_", " ")}
                  </span>
                  {log.stepName && (
                    <span className="text-[11px] font-semibold text-blue-700 dark:text-blue-300">
                      [{log.stepName}]
                    </span>
                  )}
                  <div>
                    <span className="font-bold text-gray-900 dark:text-white">
                      {log.entityTitle || log.entityId}
                    </span>
                    <span className="text-[11px] text-gray-500 dark:text-gray-400 ml-2">
                      by <strong className="text-gray-700 dark:text-gray-300">{log.actorName}</strong> (
                      {log.actorRole}
                      {log.workflowVersion ? ` • v${log.workflowVersion}` : ""})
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

      {/* DoA Reference Cards */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-gray-200 dark:border-slate-800 shadow-sm">
        <h3 className="text-sm font-bold uppercase tracking-wider text-gray-900 dark:text-white mb-4 flex items-center gap-2">
          <BadgeCheck className="w-4 h-4 text-blue-600" />
          Dynamic Workflow Governance Summary
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs text-gray-600 dark:text-gray-300">
          <div className="p-4 rounded-xl bg-gray-50 dark:bg-slate-800/60 border border-gray-100 dark:border-slate-800 space-y-2">
            <div className="font-bold text-gray-900 dark:text-white flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-blue-600" /> Configurable Sequential &amp; Parallel Stages
            </div>
            <p className="text-[11px] leading-relaxed">
              Every approval path is dynamically configured in System Workflow Settings—supporting linear sequences and concurrent parallel sign-offs (All or Any quorum).
            </p>
          </div>

          <div className="p-4 rounded-xl bg-gray-50 dark:bg-slate-800/60 border border-gray-100 dark:border-slate-800 space-y-2">
            <div className="font-bold text-gray-900 dark:text-white flex items-center gap-1.5">
              <FileCheck2 className="w-4 h-4 text-emerald-600" /> Conditional &amp; Optional Rules
            </div>
            <p className="text-[11px] leading-relaxed">
              Approval steps evaluate transaction amounts, projects, departments, and document categories dynamically at submission without hardcoding rules in modules.
            </p>
          </div>

          <div className="p-4 rounded-xl bg-gray-50 dark:bg-slate-800/60 border border-gray-100 dark:border-slate-800 space-y-2">
            <div className="font-bold text-gray-900 dark:text-white flex items-center gap-1.5">
              <Lock className="w-4 h-4 text-indigo-600" /> Immutable Version Control
            </div>
            <p className="text-[11px] leading-relaxed">
              Documents remain pinned to the exact workflow version active when submitted while future transactions immediately adopt newly published versions.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

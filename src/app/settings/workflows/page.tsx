import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { canUserAccessRoute } from "@/lib/rbac";
import { WorkflowsClientView } from "./WorkflowsClientView";
import { WorkflowStudioClient } from "./WorkflowStudioClient";

export const dynamic = "force-dynamic";

export default async function WorkflowSettingsPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    redirect("/login");
  }

  const user = session.user as any;
  const accessCheck = canUserAccessRoute(user, "/settings/workflows");
  if (!accessCheck.allowed) {
    redirect("/unauthorized?from=/settings/workflows&module=SYSTEM");
  }

  const [workflowsRaw, instancesRaw, delegationsRaw, rolesRaw, usersRaw, departmentsRaw, projectsRaw] =
    await Promise.all([
      prisma.approvalWorkflowDefinition.findMany({
        include: {
          steps: { orderBy: [{ stageOrder: "asc" }, { stepNumber: "asc" }] },
          versions: { orderBy: { versionNumber: "desc" } },
          _count: { select: { instances: true } },
        },
        orderBy: [{ module: "asc" }, { title: "asc" }],
      }),
      prisma.approvalWorkflowInstance.findMany({
        include: { _count: { select: { steps: true } } },
        orderBy: { submittedAt: "desc" },
        take: 40,
      }),
      prisma.approvalDelegation.findMany({
        include: { workflow: { select: { title: true } } },
        orderBy: { createdAt: "desc" },
        take: 25,
      }),
      prisma.role.findMany({
        select: { id: true, code: true, name: true, approvalLevel: true, financialLimit: true },
        orderBy: { approvalLevel: "desc" },
      }),
      prisma.user.findMany({
        where: { isActive: true },
        select: {
          id: true,
          username: true,
          firstName: true,
          lastName: true,
          jobTitle: true,
          department: true,
          role: { select: { code: true } },
        },
        orderBy: { firstName: "asc" },
      }),
      prisma.department.findMany({
        where: { isActive: true },
        select: { id: true, code: true, name: true },
        orderBy: { name: "asc" },
      }),
      prisma.project.findMany({
        select: { id: true, code: true, name: true },
        orderBy: { code: "asc" },
        take: 150,
      }),
    ]);

  const workflows = workflowsRaw.map((w) => ({
    id: w.id,
    code: w.code,
    module: w.module,
    title: w.title,
    description: w.description,
    entityType: w.entityType,
    documentCategory: w.documentCategory,
    currentVersion: w.currentVersion,
    isActive: w.isActive,
    isPublished: w.isPublished,
    blockSelfApproval: w.blockSelfApproval,
    escalationRoleCode: w.escalationRoleCode,
    statesJson: w.statesJson,
    transitionsJson: w.transitionsJson,
    slaHours: w.slaHours,
    instanceCount: w._count.instances,
    steps: w.steps.map((s) => ({
      id: s.id,
      workflowId: s.workflowId,
      stepNumber: s.stepNumber,
      stageOrder: s.stageOrder,
      executionMode: s.executionMode,
      parallelQuorum: s.parallelQuorum,
      stepName: s.stepName,
      assigneeType: s.assigneeType,
      requiredRoleCode: s.requiredRoleCode,
      assigneeUserId: s.assigneeUserId,
      assigneeUserName: s.assigneeUserName,
      assigneePosition: s.assigneePosition,
      responsibleDepartment: s.responsibleDepartment,
      managementLevel: s.managementLevel,
      approvalLevel: s.approvalLevel,
      slaHours: s.slaHours,
      isMandatory: s.isMandatory,
      isOptional: s.isOptional,
      conditionType: s.conditionType,
      minAmount: s.minAmount,
      maxAmount: s.maxAmount,
      projectIdsJson: s.projectIdsJson,
      departmentsJson: s.departmentsJson,
      categoriesJson: s.categoriesJson,
      conditionExpression: s.conditionExpression,
      allowRevision: s.allowRevision,
      allowDelegation: s.allowDelegation,
    })),
    versions: w.versions.map((v) => {
      let parsedSnapshot: any = v.snapshotJson;
      if (typeof v.snapshotJson === "string") {
        try {
          parsedSnapshot = JSON.parse(v.snapshotJson);
        } catch {
          parsedSnapshot = null;
        }
      }
      return {
        id: v.id,
        workflowId: v.workflowId,
        versionNumber: v.versionNumber,
        changeSummary: v.changeSummary,
        createdByName: v.createdByName,
        createdAt: v.createdAt.toISOString(),
        snapshotJson: parsedSnapshot,
      };
    }),
  }));

  const recentInstances = instancesRaw.map((i) => ({
    id: i.id,
    workflowId: i.workflowId,
    workflowCode: i.workflowCode,
    workflowVersion: i.workflowVersion,
    entityType: i.entityType,
    entityId: i.entityId,
    entityRef: i.entityRef,
    entityTitle: i.entityTitle,
    amount: i.amount,
    currentStage: i.currentStage,
    status: i.status,
    submittedAt: i.submittedAt.toISOString(),
    submittedByName: i.submittedByName,
    stepCount: i._count.steps,
  }));

  const delegations = delegationsRaw.map((d) => ({
    id: d.id,
    workflowId: d.workflowId,
    workflowTitle: d.workflow?.title || null,
    delegatorRole: d.delegatorRole,
    assigneeRole: d.assigneeRole,
    reason: d.reason,
    startDate: d.startDate.toISOString(),
    endDate: d.endDate.toISOString(),
    maxAmount: d.maxAmount,
    status: d.status,
  }));

  const users = usersRaw.map((u) => ({
    id: u.id,
    username: u.username,
    firstName: u.firstName,
    lastName: u.lastName,
    jobTitle: u.jobTitle,
    department: u.department,
    roleCode: u.role.code,
  }));

  return (
    <div className="p-4 sm:p-6 max-w-[1440px] mx-auto">
      <WorkflowStudioClient
        workflows={workflows}
        recentInstances={recentInstances}
        delegations={delegations}
        roles={rolesRaw}
        users={users}
        departments={departmentsRaw}
        projects={projectsRaw}
      />
    </div>
  );
}

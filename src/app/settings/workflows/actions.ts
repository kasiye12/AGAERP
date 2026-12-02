"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { recordWorkflowVersionSnapshot } from "@/lib/workflowEngine";
import { CANONICAL_WORKFLOWS } from "@/lib/rbac-defaults";

/**
 * Strictly verify that the calling session belongs to an authorized System Administrator.
 */
async function requireAdminWorkflowAccess(): Promise<{
  allowed: boolean;
  userId: string | null;
  username: string;
  fullName: string;
  message?: string;
}> {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return {
      allowed: false,
      userId: null,
      username: "anonymous",
      fullName: "Anonymous",
      message: "Authentication required to manage workflow configurations.",
    };
  }

  const user = session.user as any;
  const userId = user.id || null;
  const dbUser = userId
    ? await prisma.user.findUnique({
        where: { id: userId },
        include: { role: { include: { permissions: true } } },
      })
    : null;

  const roleCode = dbUser?.role?.code || user.roleCode || "";
  const roleName = (dbUser?.role?.name || user.role || "").toLowerCase();
  const permNames = new Set((dbUser?.role?.permissions || []).map((p) => p.name));

  const isAdmin =
    roleCode === "ROLE_SYS_ADMIN" ||
    roleName.includes("administrator") ||
    permNames.has("SYS_SECURITY_GOVERNANCE") ||
    permNames.has("MANAGE_WORKFLOWS");

  if (!isAdmin) {
    return {
      allowed: false,
      userId,
      username: dbUser?.username || user.username || "unknown",
      fullName: dbUser ? `${dbUser.firstName} ${dbUser.lastName}` : user.name || "User",
      message: "Access Denied: Only authorized Administrators may create, modify, or delete approval workflows.",
    };
  }

  return {
    allowed: true,
    userId,
    username: dbUser?.username || user.username || "admin",
    fullName: dbUser ? `${dbUser.firstName} ${dbUser.lastName}` : user.name || "System Administrator",
  };
}

function revalidateWorkflowPaths() {
  revalidatePath("/settings/workflows");
  revalidatePath("/settings/roles");
  revalidatePath("/approvals");
  revalidatePath("/materials/requests");
  revalidatePath("/procurement/requisitions");
  revalidatePath("/procurement/orders");
  revalidatePath("/finance/payables");
  revalidatePath("/hr/actions");
  revalidatePath("/hr/leave");
  revalidatePath("/hr/loans");
  revalidatePath("/contracts/certificates");
}

/**
 * Re-sequence stepNumbers cleanly (1..N) and compact stageOrders (1..M) preserving relative order.
 */
async function reindexWorkflowSteps(workflowId: string) {
  const steps = await prisma.approvalWorkflowStep.findMany({
    where: { workflowId },
    orderBy: [{ stageOrder: "asc" }, { stepNumber: "asc" }],
  });

  if (steps.length === 0) return;

  // Map existing distinct stageOrders monotonically to 1..M
  const distinctStages = Array.from(new Set(steps.map((s) => s.stageOrder))).sort((a, b) => a - b);
  const stageMap = new Map<number, number>();
  distinctStages.forEach((orig, idx) => stageMap.set(orig, idx + 1));

  // Count members per normalized stage to keep executionMode coherent
  const stageMemberCount = new Map<number, number>();
  for (const s of steps) {
    const newSt = stageMap.get(s.stageOrder) || 1;
    stageMemberCount.set(newSt, (stageMemberCount.get(newSt) || 0) + 1);
  }

  // Temporarily shift stepNumbers to negative values to avoid unique constraint collision on (workflowId, stepNumber)
  for (let i = 0; i < steps.length; i++) {
    await prisma.approvalWorkflowStep.update({
      where: { id: steps[i].id },
      data: { stepNumber: -(i + 1000) },
    });
  }

  for (let i = 0; i < steps.length; i++) {
    const s = steps[i];
    const normalizedStage = stageMap.get(s.stageOrder) || 1;
    const countInStage = stageMemberCount.get(normalizedStage) || 1;
    await prisma.approvalWorkflowStep.update({
      where: { id: s.id },
      data: {
        stepNumber: i + 1,
        stageOrder: normalizedStage,
        executionMode: countInStage > 1 ? "PARALLEL" : s.executionMode === "PARALLEL" ? "PARALLEL" : "SEQUENTIAL",
      },
    });
  }
}

export async function createWorkflowDefinition(data: {
  code: string;
  title: string;
  module: string;
  entityType: string;
  documentCategory?: string;
  description?: string;
  slaHours?: number;
  isActive?: boolean;
}): Promise<{ success: boolean; message?: string; workflowId?: string }> {
  try {
    const auth = await requireAdminWorkflowAccess();
    if (!auth.allowed) return { success: false, message: auth.message };

    const code = data.code.trim().toUpperCase().replace(/[^A-Z0-9_]+/g, "_");
    if (!code || !data.title.trim() || !data.entityType.trim()) {
      return { success: false, message: "Workflow Code, Title, and Document Type are required." };
    }

    const dup = await prisma.approvalWorkflowDefinition.findUnique({ where: { code } });
    if (dup) {
      return { success: false, message: `A workflow with code "${code}" already exists.` };
    }

    const created = await prisma.approvalWorkflowDefinition.create({
      data: {
        code,
        title: data.title.trim(),
        module: data.module || "GENERAL",
        entityType: data.entityType.trim(),
        documentCategory: data.documentCategory?.trim() || "ALL",
        description: data.description?.trim() || null,
        slaHours: Number(data.slaHours) || 48,
        isActive: data.isActive ?? true,
        currentVersion: 1,
      },
    });

    await prisma.approvalWorkflowVersion.create({
      data: {
        workflowId: created.id,
        versionNumber: 1,
        changeSummary: "Workflow created by administrator",
        createdById: auth.userId,
        createdByName: auth.fullName,
        snapshotJson: {
          code: created.code,
          module: created.module,
          title: created.title,
          description: created.description,
          entityType: created.entityType,
          documentCategory: created.documentCategory,
          isActive: created.isActive,
          slaHours: created.slaHours,
          steps: [],
        } as any,
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "CREATE_WORKFLOW_DEFINITION",
        entity: "ApprovalWorkflowDefinition",
        entityId: created.id,
        userId: auth.userId,
        changes: { code: created.code, entityType: created.entityType, title: created.title },
      },
    });

    revalidateWorkflowPaths();
    return { success: true, message: `Workflow ${created.title} (${created.code}) created.`, workflowId: created.id };
  } catch (error: any) {
    return { success: false, message: error?.message || "Failed to create workflow definition." };
  }
}

export async function updateWorkflowDefinition(
  workflowId: string,
  data: {
    title: string;
    module: string;
    entityType: string;
    documentCategory?: string;
    description?: string;
    slaHours: number;
    isActive: boolean;
  }
): Promise<{ success: boolean; message?: string }> {
  try {
    const auth = await requireAdminWorkflowAccess();
    if (!auth.allowed) return { success: false, message: auth.message };

    const wf = await prisma.approvalWorkflowDefinition.findUnique({ where: { id: workflowId } });
    if (!wf) return { success: false, message: "Workflow definition not found." };

    await prisma.approvalWorkflowDefinition.update({
      where: { id: workflowId },
      data: {
        title: data.title.trim(),
        module: data.module,
        entityType: data.entityType.trim(),
        documentCategory: data.documentCategory?.trim() || "ALL",
        description: data.description?.trim() || null,
        slaHours: Number(data.slaHours) || 48,
        isActive: data.isActive,
      },
    });

    const newVer = await recordWorkflowVersionSnapshot(
      workflowId,
      `Updated workflow settings (${data.isActive ? "ACTIVE" : "PAUSED"}, Category: ${data.documentCategory || "ALL"}, SLA: ${data.slaHours}h)`,
      { id: auth.userId, name: auth.fullName }
    );

    await prisma.auditLog.create({
      data: {
        action: "UPDATE_WORKFLOW_DEFINITION",
        entity: "ApprovalWorkflowDefinition",
        entityId: workflowId,
        userId: auth.userId,
        changes: { code: wf.code, newVersion: newVer, ...data },
      },
    });

    revalidateWorkflowPaths();
    return { success: true, message: `Workflow updated and published as Version v${newVer}.` };
  } catch (error: any) {
    return { success: false, message: error?.message || "Failed to update workflow definition." };
  }
}

export async function deleteWorkflowDefinition(
  workflowId: string
): Promise<{ success: boolean; message?: string }> {
  try {
    const auth = await requireAdminWorkflowAccess();
    if (!auth.allowed) return { success: false, message: auth.message };

    const wf = await prisma.approvalWorkflowDefinition.findUnique({ where: { id: workflowId } });
    if (!wf) return { success: false, message: "Workflow definition not found." };

    await prisma.approvalWorkflowDefinition.delete({ where: { id: workflowId } });

    await prisma.auditLog.create({
      data: {
        action: "DELETE_WORKFLOW_DEFINITION",
        entity: "ApprovalWorkflowDefinition",
        entityId: workflowId,
        userId: auth.userId,
        changes: { code: wf.code, title: wf.title, entityType: wf.entityType },
      },
    });

    revalidateWorkflowPaths();
    return { success: true, message: `Workflow "${wf.title}" deleted. Historical submitted instances remain preserved.` };
  } catch (error: any) {
    return { success: false, message: error?.message || "Failed to delete workflow definition." };
  }
}

export interface StepInputPayload {
  stepName: string;
  stageOrder?: number;
  insertMode?: "NEW_STAGE" | "PARALLEL_IN_STAGE";
  executionMode: "SEQUENTIAL" | "PARALLEL";
  parallelQuorum: "ALL" | "ANY";
  assigneeType: string;
  requiredRoleCode: string;
  assigneeUserId?: string | null;
  assigneeUserName?: string | null;
  assigneePosition?: string | null;
  responsibleDepartment?: string | null;
  managementLevel?: number | null;
  approvalLevel: number;
  slaHours: number;
  isMandatory: boolean;
  isOptional: boolean;
  conditionType: string;
  minAmount?: number | null;
  maxAmount?: number | null;
  projectIdsJson?: string | null;
  departmentsJson?: string | null;
  categoriesJson?: string | null;
  conditionExpression?: string | null;
  allowRevision: boolean;
  allowDelegation: boolean;
}

export async function addWorkflowStep(
  workflowId: string,
  data: StepInputPayload
): Promise<{ success: boolean; message?: string }> {
  try {
    const auth = await requireAdminWorkflowAccess();
    if (!auth.allowed) return { success: false, message: auth.message };

    const wf = await prisma.approvalWorkflowDefinition.findUnique({
      where: { id: workflowId },
      include: { steps: { orderBy: [{ stageOrder: "asc" }, { stepNumber: "asc" }] } },
    });
    if (!wf) return { success: false, message: "Workflow not found." };

    const maxStepNum = wf.steps.reduce((m, s) => Math.max(m, s.stepNumber), 0);
    const maxStageOrder = wf.steps.reduce((m, s) => Math.max(m, s.stageOrder), 0);

    let targetStageOrder = maxStageOrder + 1;
    let execMode = data.executionMode || "SEQUENTIAL";

    if (data.insertMode === "PARALLEL_IN_STAGE" && data.stageOrder) {
      targetStageOrder = data.stageOrder;
      execMode = "PARALLEL";
      // Upgrade existing steps in this stage to PARALLEL mode + same quorum
      await prisma.approvalWorkflowStep.updateMany({
        where: { workflowId, stageOrder: targetStageOrder },
        data: {
          executionMode: "PARALLEL",
          parallelQuorum: data.parallelQuorum || "ALL",
        },
      });
    } else if (data.stageOrder && data.stageOrder <= maxStageOrder) {
      // Shift stages >= data.stageOrder forward by 1 to insert new sequential stage cleanly
      targetStageOrder = data.stageOrder;
      await prisma.approvalWorkflowStep.updateMany({
        where: { workflowId, stageOrder: { gte: targetStageOrder } },
        data: { stageOrder: { increment: 1 } },
      });
    }

    await prisma.approvalWorkflowStep.create({
      data: {
        workflowId,
        stepNumber: maxStepNum + 1,
        stageOrder: targetStageOrder,
        executionMode: execMode,
        parallelQuorum: data.parallelQuorum || "ALL",
        stepName: data.stepName.trim(),
        assigneeType: data.assigneeType || "ROLE",
        requiredRoleCode: data.requiredRoleCode || "ROLE_PMO_MGR",
        assigneeUserId: data.assigneeUserId || null,
        assigneeUserName: data.assigneeUserName || null,
        assigneePosition: data.assigneePosition?.trim() || null,
        responsibleDepartment: data.responsibleDepartment?.trim() || null,
        managementLevel: data.managementLevel ?? null,
        approvalLevel: Number(data.approvalLevel) || 2,
        slaHours: Number(data.slaHours) || 24,
        isMandatory: data.isOptional ? false : data.isMandatory,
        isOptional: Boolean(data.isOptional),
        conditionType: data.conditionType || "ALWAYS",
        minAmount: data.minAmount ?? 0,
        maxAmount: data.maxAmount ?? null,
        projectIdsJson: data.projectIdsJson || null,
        departmentsJson: data.departmentsJson || null,
        categoriesJson: data.categoriesJson || null,
        conditionExpression: data.conditionExpression || null,
        allowRevision: data.allowRevision,
        allowDelegation: data.allowDelegation,
      },
    });

    await reindexWorkflowSteps(workflowId);

    const newVer = await recordWorkflowVersionSnapshot(
      workflowId,
      `Added approval step "${data.stepName}" (${execMode}, ${data.assigneeType})`,
      { id: auth.userId, name: auth.fullName }
    );

    await prisma.auditLog.create({
      data: {
        action: "ADD_WORKFLOW_STEP",
        entity: "ApprovalWorkflowStep",
        entityId: workflowId,
        userId: auth.userId,
        changes: {
          workflowCode: wf.code,
          newVersion: newVer,
          stepName: data.stepName,
          executionMode: execMode,
          assigneeType: data.assigneeType,
        },
      },
    });

    revalidateWorkflowPaths();
    return {
      success: true,
      message: `Added "${data.stepName}" and published workflow Version v${newVer}.`,
    };
  } catch (error: any) {
    return { success: false, message: error?.message || "Failed to add workflow step." };
  }
}

export async function updateWorkflowStepRule(
  stepId: string,
  data: StepInputPayload
): Promise<{ success: boolean; message?: string }> {
  try {
    const auth = await requireAdminWorkflowAccess();
    if (!auth.allowed) return { success: false, message: auth.message };

    const existing = await prisma.approvalWorkflowStep.findUnique({
      where: { id: stepId },
      include: { workflow: true },
    });
    if (!existing) return { success: false, message: "Workflow step not found." };

    const targetStage = data.stageOrder || existing.stageOrder;

    // If stageOrder is shared with others, mark peer steps in targetStage as PARALLEL cleanly
    if (data.executionMode === "PARALLEL") {
      await prisma.approvalWorkflowStep.updateMany({
        where: { workflowId: existing.workflowId, stageOrder: targetStage },
        data: {
          executionMode: "PARALLEL",
          parallelQuorum: data.parallelQuorum || "ALL",
        },
      });
    }

    await prisma.approvalWorkflowStep.update({
      where: { id: stepId },
      data: {
        stageOrder: targetStage,
        executionMode: data.executionMode || "SEQUENTIAL",
        parallelQuorum: data.parallelQuorum || "ALL",
        stepName: data.stepName.trim(),
        assigneeType: data.assigneeType || "ROLE",
        requiredRoleCode: data.requiredRoleCode || "ROLE_PMO_MGR",
        assigneeUserId: data.assigneeUserId || null,
        assigneeUserName: data.assigneeUserName || null,
        assigneePosition: data.assigneePosition?.trim() || null,
        responsibleDepartment: data.responsibleDepartment?.trim() || null,
        managementLevel: data.managementLevel ?? null,
        approvalLevel: Number(data.approvalLevel) || 2,
        slaHours: Number(data.slaHours) || 24,
        isMandatory: data.isOptional ? false : data.isMandatory,
        isOptional: Boolean(data.isOptional),
        conditionType: data.conditionType || "ALWAYS",
        minAmount: data.minAmount ?? 0,
        maxAmount: data.maxAmount ?? null,
        projectIdsJson: data.projectIdsJson || null,
        departmentsJson: data.departmentsJson || null,
        categoriesJson: data.categoriesJson || null,
        conditionExpression: data.conditionExpression || null,
        allowRevision: data.allowRevision,
        allowDelegation: data.allowDelegation,
      },
    });

    await reindexWorkflowSteps(existing.workflowId);

    const newVer = await recordWorkflowVersionSnapshot(
      existing.workflowId,
      `Modified step "${data.stepName}" rules/assignment`,
      { id: auth.userId, name: auth.fullName }
    );

    await prisma.auditLog.create({
      data: {
        action: "UPDATE_WORKFLOW_STEP_RULE",
        entity: "ApprovalWorkflowStep",
        entityId: stepId,
        userId: auth.userId,
        changes: {
          workflowCode: existing.workflow.code,
          newVersion: newVer,
          stepName: data.stepName,
          assigneeType: data.assigneeType,
          conditionType: data.conditionType,
        },
      },
    });

    revalidateWorkflowPaths();
    return {
      success: true,
      message: `Step "${data.stepName}" saved as Version v${newVer}.`,
    };
  } catch (error: any) {
    return { success: false, message: error?.message || "Failed to update step configuration." };
  }
}

export async function removeWorkflowStep(
  stepId: string
): Promise<{ success: boolean; message?: string }> {
  try {
    const auth = await requireAdminWorkflowAccess();
    if (!auth.allowed) return { success: false, message: auth.message };

    const step = await prisma.approvalWorkflowStep.findUnique({
      where: { id: stepId },
      include: { workflow: true },
    });
    if (!step) return { success: false, message: "Workflow step not found." };

    await prisma.approvalWorkflowStep.delete({ where: { id: stepId } });
    await reindexWorkflowSteps(step.workflowId);

    const newVer = await recordWorkflowVersionSnapshot(
      step.workflowId,
      `Removed approval step "${step.stepName}"`,
      { id: auth.userId, name: auth.fullName }
    );

    await prisma.auditLog.create({
      data: {
        action: "REMOVE_WORKFLOW_STEP",
        entity: "ApprovalWorkflowStep",
        entityId: stepId,
        userId: auth.userId,
        changes: {
          workflowCode: step.workflow.code,
          removedStepName: step.stepName,
          newVersion: newVer,
        },
      },
    });

    revalidateWorkflowPaths();
    return {
      success: true,
      message: `Removed step "${step.stepName}" and published Version v${newVer}.`,
    };
  } catch (error: any) {
    return { success: false, message: error?.message || "Failed to remove workflow step." };
  }
}

export async function moveWorkflowStep(
  stepId: string,
  direction: "UP" | "DOWN"
): Promise<{ success: boolean; message?: string }> {
  try {
    const auth = await requireAdminWorkflowAccess();
    if (!auth.allowed) return { success: false, message: auth.message };

    const current = await prisma.approvalWorkflowStep.findUnique({
      where: { id: stepId },
      include: { workflow: true },
    });
    if (!current) return { success: false, message: "Workflow step not found." };

    const steps = await prisma.approvalWorkflowStep.findMany({
      where: { workflowId: current.workflowId },
      orderBy: [{ stageOrder: "asc" }, { stepNumber: "asc" }],
    });

    const idx = steps.findIndex((s) => s.id === stepId);
    const swapIdx = direction === "UP" ? idx - 1 : idx + 1;
    if (idx < 0 || swapIdx < 0 || swapIdx >= steps.length) {
      return { success: false, message: "Step is already at boundary." };
    }

    const other = steps[swapIdx];
    const tmpStage = current.stageOrder;

    // Swap stageOrders if in different stages, otherwise swap stepNumbers
    if (current.stageOrder !== other.stageOrder) {
      await prisma.$transaction([
        prisma.approvalWorkflowStep.update({
          where: { id: current.id },
          data: { stageOrder: other.stageOrder },
        }),
        prisma.approvalWorkflowStep.update({
          where: { id: other.id },
          data: { stageOrder: tmpStage },
        }),
      ]);
    } else {
      await prisma.$transaction([
        prisma.approvalWorkflowStep.update({
          where: { id: current.id },
          data: { stepNumber: -9999 },
        }),
        prisma.approvalWorkflowStep.update({
          where: { id: other.id },
          data: { stepNumber: current.stepNumber },
        }),
        prisma.approvalWorkflowStep.update({
          where: { id: current.id },
          data: { stepNumber: other.stepNumber },
        }),
      ]);
    }

    await reindexWorkflowSteps(current.workflowId);

    const newVer = await recordWorkflowVersionSnapshot(
      current.workflowId,
      `Reordered step "${current.stepName}" ${direction.toLowerCase()}`,
      { id: auth.userId, name: auth.fullName }
    );

    revalidateWorkflowPaths();
    return { success: true, message: `Sequence updated to Version v${newVer}.` };
  } catch (error: any) {
    return { success: false, message: error?.message || "Failed to reorder workflow step." };
  }
}

export async function restoreWorkflowVersion(
  versionId: string
): Promise<{ success: boolean; message?: string }> {
  try {
    const auth = await requireAdminWorkflowAccess();
    if (!auth.allowed) return { success: false, message: auth.message };

    const version = await prisma.approvalWorkflowVersion.findUnique({
      where: { id: versionId },
      include: { workflow: true },
    });
    if (!version) return { success: false, message: "Version snapshot not found." };

    let snapshot: any = version.snapshotJson;
    if (typeof version.snapshotJson === "string") {
      try {
        snapshot = JSON.parse(version.snapshotJson);
      } catch {
        snapshot = null;
      }
    }
    const steps: any[] = Array.isArray(snapshot?.steps) ? snapshot.steps : [];

    await prisma.$transaction(async (tx) => {
      await tx.approvalWorkflowDefinition.update({
        where: { id: version.workflowId },
        data: {
          title: snapshot.title || version.workflow.title,
          description: snapshot.description ?? version.workflow.description,
          slaHours: snapshot.slaHours ?? version.workflow.slaHours,
          documentCategory: snapshot.documentCategory ?? version.workflow.documentCategory,
        },
      });

      await tx.approvalWorkflowStep.deleteMany({
        where: { workflowId: version.workflowId },
      });

      for (let i = 0; i < steps.length; i++) {
        const s = steps[i];
        await tx.approvalWorkflowStep.create({
          data: {
            workflowId: version.workflowId,
            stepNumber: i + 1,
            stageOrder: s.stageOrder ?? i + 1,
            executionMode: s.executionMode || "SEQUENTIAL",
            parallelQuorum: s.parallelQuorum || "ALL",
            stepName: s.stepName,
            assigneeType: s.assigneeType || "ROLE",
            requiredRoleCode: s.requiredRoleCode || "ROLE_PMO_MGR",
            assigneeUserId: s.assigneeUserId || null,
            assigneeUserName: s.assigneeUserName || null,
            assigneePosition: s.assigneePosition || null,
            responsibleDepartment: s.responsibleDepartment || null,
            managementLevel: s.managementLevel ?? null,
            approvalLevel: s.approvalLevel ?? 2,
            slaHours: s.slaHours ?? 24,
            isMandatory: s.isMandatory ?? true,
            isOptional: s.isOptional ?? false,
            conditionType: s.conditionType || "ALWAYS",
            minAmount: s.minAmount ?? 0,
            maxAmount: s.maxAmount ?? null,
            projectIdsJson: s.projectIdsJson || null,
            departmentsJson: s.departmentsJson || null,
            categoriesJson: s.categoriesJson || null,
            conditionExpression: s.conditionExpression || null,
            allowRevision: s.allowRevision ?? true,
            allowDelegation: s.allowDelegation ?? true,
          },
        });
      }
    });

    const newVer = await recordWorkflowVersionSnapshot(
      version.workflowId,
      `Restored workflow configuration from Version v${version.versionNumber}`,
      { id: auth.userId, name: auth.fullName }
    );

    await prisma.auditLog.create({
      data: {
        action: "RESTORE_WORKFLOW_VERSION",
        entity: "ApprovalWorkflowDefinition",
        entityId: version.workflowId,
        userId: auth.userId,
        changes: {
          restoredFromVersion: version.versionNumber,
          publishedAsVersion: newVer,
        },
      },
    });

    revalidateWorkflowPaths();
    return {
      success: true,
      message: `Restored v${version.versionNumber} snapshot and published as Version v${newVer}.`,
    };
  } catch (error: any) {
    return { success: false, message: error?.message || "Failed to restore workflow version." };
  }
}

export async function createWorkflowDelegation(data: {
  workflowId?: string | null;
  delegatorRole: string;
  assigneeRole: string;
  reason: string;
  startDate: string;
  endDate: string;
  maxAmount?: number | null;
}): Promise<{ success: boolean; message?: string }> {
  try {
    const auth = await requireAdminWorkflowAccess();
    if (!auth.allowed) return { success: false, message: auth.message };

    const created = await prisma.approvalDelegation.create({
      data: {
        workflowId: data.workflowId || null,
        delegatorId: auth.userId || "admin",
        delegatorRole: data.delegatorRole,
        assigneeId: data.assigneeRole,
        assigneeRole: data.assigneeRole,
        reason: data.reason.trim(),
        startDate: new Date(data.startDate),
        endDate: new Date(data.endDate),
        maxAmount: data.maxAmount ?? null,
        status: "ACTIVE",
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "CREATE_WORKFLOW_DELEGATION",
        entity: "ApprovalDelegation",
        entityId: created.id,
        userId: auth.userId,
        changes: data,
      },
    });

    revalidateWorkflowPaths();
    return { success: true, message: "Delegation proxy activated." };
  } catch (error: any) {
    return { success: false, message: error?.message || "Failed to create delegation." };
  }
}

export async function revokeWorkflowDelegation(
  id: string
): Promise<{ success: boolean; message?: string }> {
  try {
    const auth = await requireAdminWorkflowAccess();
    if (!auth.allowed) return { success: false, message: auth.message };

    await prisma.approvalDelegation.update({
      where: { id },
      data: { status: "REVOKED" },
    });

    await prisma.auditLog.create({
      data: {
        action: "REVOKE_WORKFLOW_DELEGATION",
        entity: "ApprovalDelegation",
        entityId: id,
        userId: auth.userId,
      },
    });

    revalidateWorkflowPaths();
    return { success: true, message: "Delegation proxy revoked." };
  } catch (error: any) {
    return { success: false, message: error?.message || "Failed to revoke delegation." };
  }
}

export async function seedMissingDefaultWorkflows(): Promise<{ success: boolean; count: number; message?: string }> {
  try {
    const auth = await requireAdminWorkflowAccess();
    if (!auth.allowed) return { success: false, count: 0, message: auth.message };

    let added = 0;
    for (const wf of CANONICAL_WORKFLOWS) {
      const exists = await prisma.approvalWorkflowDefinition.findFirst({
        where: { OR: [{ code: wf.code }, { entityType: wf.entityType }] },
      });
      if (!exists) {
        const created = await prisma.approvalWorkflowDefinition.create({
          data: {
            code: wf.code,
            module: wf.module,
            title: wf.title,
            description: wf.description,
            entityType: wf.entityType,
            slaHours: wf.slaHours,
            currentVersion: 1,
            isActive: true,
          },
        });
        for (const s of wf.steps) {
          await prisma.approvalWorkflowStep.create({
            data: {
              workflowId: created.id,
              stepNumber: s.stepNumber,
              stageOrder: s.stageOrder ?? s.stepNumber,
              executionMode: s.executionMode ?? "SEQUENTIAL",
              parallelQuorum: s.parallelQuorum ?? "ALL",
              stepName: s.stepName,
              assigneeType: s.assigneeType ?? "ROLE",
              requiredRoleCode: s.requiredRoleCode,
              approvalLevel: s.approvalLevel,
              minAmount: s.minAmount ?? 0,
              maxAmount: s.maxAmount ?? null,
              conditionType: "ALWAYS",
              isOptional: s.isOptional ?? false,
              isMandatory: s.isMandatory,
              allowRevision: s.allowRevision,
              allowDelegation: s.allowDelegation,
              slaHours: s.slaHours ?? 24,
            },
          });
        }
        await recordWorkflowVersionSnapshot(created.id, "Baseline workflow created", {
          id: auth.userId,
          name: auth.fullName,
        });
        added++;
      }
    }

    revalidateWorkflowPaths();
    return {
      success: true,
      count: added,
      message: added > 0 ? `Synchronized ${added} missing baseline workflows.` : "All standard document workflows are already present.",
    };
  } catch (error: any) {
    return { success: false, count: 0, message: error?.message || "Failed to sync baseline workflows." };
  }
}

"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import {
  executeWorkflowAction,
  getWorkflowActor,
  getWorkflowTrackingDetails,
} from "@/lib/workflowEngine";
import {
  buildConditionSummary,
  formatAssigneeLabel,
  normalizeEntityType,
} from "@/lib/workflowCatalog";

function revalidateAllApprovalTargets() {
  const paths = [
    "/approvals",
    "/contracts",
    "/contracts/certificates",
    "/procurement",
    "/procurement/requisitions",
    "/procurement/orders",
    "/finance/payables",
    "/finance",
    "/materials/requests",
    "/general-service/health",
    "/hr",
    "/hr/actions",
    "/hr/leave",
    "/hr/loans",
    "/finance/non-inventory",
    "/finance/checks",
    "/ict",
    "/settings/workflows",
  ];
  for (const p of paths) {
    try {
      revalidatePath(p);
    } catch {}
  }
}

async function requireAuthenticatedActor() {
  const actor = await getWorkflowActor();
  if (!actor || actor.id === "system-actor") {
    throw new Error("Authentication required to perform workflow actions.");
  }
  return actor;
}

export async function approveItem(
  type: string,
  id: string,
  remarks?: string,
  stepId?: string
): Promise<{ success: boolean; message?: string }> {
  try {
    const actor = await requireAuthenticatedActor();
    const res = await executeWorkflowAction({
      entityType: type,
      entityId: id,
      action: "APPROVE",
      stepId,
      comments: remarks || "Approved via Workflow Engine",
      actorOverride: actor,
    });

    if (!res.success) {
      return { success: false, message: res.message };
    }

    await prisma.auditLog.create({
      data: {
        action: `APPROVE_${type}`,
        entity: normalizeEntityType(type).entityType,
        entityId: id,
        userId: actor.id === "system-actor" ? null : actor.id,
        changes: {
          outcome: res.instanceStatus,
          completed: res.completed,
          actor: actor.name,
          role: actor.roleCode,
          remarks: remarks || null,
        },
      },
    });

    revalidateAllApprovalTargets();
    return { success: true, message: res.message };
  } catch (error: any) {
    return { success: false, message: error?.message || "Failed to approve item." };
  }
}

export async function skipOptionalStepItem(
  type: string,
  id: string,
  remarks?: string,
  stepId?: string
): Promise<{ success: boolean; message?: string }> {
  try {
    const actor = await requireAuthenticatedActor();
    const res = await executeWorkflowAction({
      entityType: type,
      entityId: id,
      action: "SKIP",
      stepId,
      comments: remarks || "Optional approval step bypassed",
      actorOverride: actor,
    });

    if (!res.success) return { success: false, message: res.message };
    revalidateAllApprovalTargets();
    return { success: true, message: res.message };
  } catch (error: any) {
    return { success: false, message: error?.message || "Failed to skip optional step." };
  }
}

export async function rejectItem(
  type: string,
  id: string,
  reason?: string,
  stepId?: string
): Promise<{ success: boolean; message?: string }> {
  try {
    const actor = await requireAuthenticatedActor();
    const res = await executeWorkflowAction({
      entityType: type,
      entityId: id,
      action: "REJECT",
      stepId,
      comments: reason || "Rejected during workflow review",
      actorOverride: actor,
    });

    if (!res.success) return { success: false, message: res.message };

    await prisma.auditLog.create({
      data: {
        action: `REJECT_${type}`,
        entity: normalizeEntityType(type).entityType,
        entityId: id,
        userId: actor.id === "system-actor" ? null : actor.id,
        changes: {
          rejectionReason: reason || "Rejected during workflow review",
          actor: actor.name,
          role: actor.roleCode,
        },
      },
    });

    revalidateAllApprovalTargets();
    return { success: true, message: res.message };
  } catch (error: any) {
    return { success: false, message: error?.message || "Failed to reject item." };
  }
}

/**
 * Return document to initiator for amendments/revision (sets status RETURNED / REVISION_REQUESTED)
 */
export async function requestRevisionItem(
  type: string,
  id: string,
  remarks: string,
  stepId?: string
): Promise<{ success: boolean; message?: string }> {
  try {
    const actor = await requireAuthenticatedActor();
    const res = await executeWorkflowAction({
      entityType: type,
      entityId: id,
      action: "RETURN",
      stepId,
      comments: remarks,
      actorOverride: actor,
    });

    if (!res.success) return { success: false, message: res.message };

    await prisma.auditLog.create({
      data: {
        action: `RETURN_${type}`,
        entity: normalizeEntityType(type).entityType,
        entityId: id,
        userId: actor.id === "system-actor" ? null : actor.id,
        changes: { remarks, requestedBy: actor.name, role: actor.roleCode },
      },
    });

    revalidateAllApprovalTargets();
    return {
      success: true,
      message: res.message || "Document returned to initiator with remarks.",
    };
  } catch (error: any) {
    return { success: false, message: error?.message || "Failed to return document." };
  }
}

export async function cancelApprovalItem(
  type: string,
  id: string,
  reason?: string,
  stepId?: string
): Promise<{ success: boolean; message?: string }> {
  try {
    const actor = await requireAuthenticatedActor();
    const res = await executeWorkflowAction({
      entityType: type,
      entityId: id,
      action: "CANCEL",
      stepId,
      comments: reason || "Cancelled during approval workflow",
      actorOverride: actor,
    });

    if (!res.success) return { success: false, message: res.message };

    await prisma.auditLog.create({
      data: {
        action: `CANCEL_${type}`,
        entity: normalizeEntityType(type).entityType,
        entityId: id,
        userId: actor.id === "system-actor" ? null : actor.id,
        changes: { reason, actor: actor.name },
      },
    });

    revalidateAllApprovalTargets();
    return { success: true, message: res.message || "Workflow request cancelled." };
  } catch (error: any) {
    return { success: false, message: error?.message || "Failed to cancel request." };
  }
}

export async function resubmitApprovalItem(
  type: string,
  id: string,
  remarks?: string
): Promise<{ success: boolean; message?: string }> {
  try {
    const actor = await requireAuthenticatedActor();
    const res = await executeWorkflowAction({
      entityType: type,
      entityId: id,
      action: "RESUBMIT",
      comments: remarks || "Resubmitted after amendment",
      actorOverride: actor,
    });
    revalidateAllApprovalTargets();
    return { success: res.success, message: res.message || "Document resubmitted for approval." };
  } catch (error: any) {
    return { success: false, message: error?.message || "Failed to resubmit item." };
  }
}

export async function delegateApprovalItem(
  type: string,
  id: string,
  assigneeRole: string,
  reason: string
): Promise<{ success: boolean; message?: string }> {
  try {
    const actor = await requireAuthenticatedActor();
    const res = await executeWorkflowAction({
      entityType: type,
      entityId: id,
      action: "DELEGATE",
      targetRole: assigneeRole,
      comments: reason,
      actorOverride: actor,
    });

    await prisma.auditLog.create({
      data: {
        action: `DELEGATE_${type}`,
        entity: normalizeEntityType(type).entityType,
        entityId: id,
        userId: actor.id === "system-actor" ? null : actor.id,
        changes: { delegatedTo: assigneeRole, reason },
      },
    });

    revalidateAllApprovalTargets();
    return { success: res.success, message: res.message || `Delegated to ${assigneeRole}.` };
  } catch (error: any) {
    return { success: false, message: error?.message || "Failed to delegate approval." };
  }
}

export async function escalateApprovalItem(
  type: string,
  id: string,
  targetTier: number,
  reason: string
): Promise<{ success: boolean; message?: string }> {
  try {
    const actor = await requireAuthenticatedActor();
    const res = await executeWorkflowAction({
      entityType: type,
      entityId: id,
      action: "ESCALATE",
      targetLevel: targetTier,
      comments: reason,
      actorOverride: actor,
    });

    await prisma.auditLog.create({
      data: {
        action: `ESCALATE_${type}`,
        entity: normalizeEntityType(type).entityType,
        entityId: id,
        userId: actor.id === "system-actor" ? null : actor.id,
        changes: { escalatedToLevel: targetTier, reason },
      },
    });

    revalidateAllApprovalTargets();
    return { success: res.success, message: res.message || `Escalated to Tier L${targetTier}.` };
  } catch (error: any) {
    return { success: false, message: error?.message || "Failed to escalate item." };
  }
}

export async function batchApproveCategory(
  type: string
): Promise<{ success: boolean; message?: string; count?: number }> {
  try {
    const actor = await requireAuthenticatedActor();
    let ids: string[] = [];

    if (type === "PAYMENT") {
      ids = (await prisma.paymentCertificate.findMany({ where: { status: "PENDING" }, select: { id: true } })).map((x) => x.id);
    } else if (type === "PAYMENT_VOUCHER") {
      ids = (await prisma.paymentVoucher.findMany({ where: { status: { in: ["DRAFT", "AUDITED"] } }, select: { id: true } })).map((x) => x.id);
    } else if (type === "CLAIM") {
      ids = (await prisma.medicalClaim.findMany({ where: { status: "SUBMITTED" }, select: { id: true } })).map((x) => x.id);
    } else if (type === "MATERIAL") {
      ids = (await prisma.materialRequest.findMany({ where: { status: { in: ["PENDING_PM", "PENDING_FINANCE", "PENDING"] } }, select: { id: true } })).map((x) => x.id);
    } else if (type === "PURCHASE_REQ") {
      ids = (await prisma.purchaseRequisition.findMany({ where: { status: "PENDING_APPROVAL" }, select: { id: true } })).map((x) => x.id);
    } else if (type === "PO") {
      ids = (await prisma.purchaseOrder.findMany({ where: { status: { in: ["DRAFT", "RFQ", "PENDING"] } }, select: { id: true } })).map((x) => x.id);
    } else if (type === "PERSONNEL_ACTION") {
      ids = (await prisma.personnelAction.findMany({ where: { status: "PENDING" }, select: { id: true } })).map((x) => x.id);
    } else if (type === "LEAVE") {
      ids = (await prisma.leaveRequest.findMany({ where: { status: "PENDING" }, select: { id: true } })).map((x) => x.id);
    } else if (type === "JOB_CARD") {
      ids = (await prisma.jobCard.findMany({ where: { status: { in: ["OPEN", "IN_PROGRESS"] } }, select: { id: true } })).map((x) => x.id);
    } else if (type === "LOAN") {
      ids = (await prisma.employeeLoan.findMany({ where: { status: { in: ["PENDING", "REVIEWED"] } }, select: { id: true } })).map((x) => x.id);
    } else if (type === "ICT") {
      ids = (await prisma.ictTicket.findMany({ where: { status: { in: ["NEW", "ASSIGNED", "PENDING"] } }, select: { id: true } })).map((x) => x.id);
    } else if (type === "NON_INVENTORY") {
      ids = (await prisma.nonInventoryPayment.findMany({ where: { status: { in: ["PENDING_AUDIT", "PENDING_APPROVAL"] } }, select: { id: true } })).map((x) => x.id);
    }

    let approvedCount = 0;
    for (const id of ids) {
      const res = await executeWorkflowAction({
        entityType: type,
        entityId: id,
        action: "APPROVE",
        comments: "Batch authorized via Executive Approvals Command Center",
        actorOverride: actor,
      });
      if (res.success) approvedCount++;
    }

    await prisma.auditLog.create({
      data: {
        action: `BATCH_APPROVE_${type}`,
        entity: normalizeEntityType(type).entityType,
        entityId: "BATCH",
        userId: actor.id === "system-actor" ? null : actor.id,
        changes: {
          category: type,
          count: approvedCount,
          authorizedAt: new Date().toISOString(),
          authorizedBy: actor.name,
          role: actor.roleCode,
        },
      },
    });

    revalidateAllApprovalTargets();
    return { success: true, count: approvedCount };
  } catch (error: any) {
    return { success: false, message: error?.message || "Failed to execute batch approval." };
  }
}

export interface EntityWorkflowHistoryStep {
  id: string;
  stepNumber: number;
  stageOrder: number;
  executionMode: string;
  parallelQuorum: string;
  stepName: string;
  assigneeType: string;
  assigneeLabel: string;
  requiredRoleCode: string;
  approvalLevel: number;
  isMandatory: boolean;
  isOptional: boolean;
  allowRevision: boolean;
  allowDelegation: boolean;
  conditionSummary: string;
  status: string; // WAITING | PENDING | APPROVED | REJECTED | RETURNED | CANCELLED | SKIPPED
  actedByName: string | null;
  actedByRole: string | null;
  actedAt: string | null;
  comments: string | null;
}

export interface EntityWorkflowHistoryResponse {
  success: boolean;
  message?: string;
  isSnapshotLocked?: boolean;
  pinnedVersion?: number;
  latestDefinitionVersion?: number;
  instanceStatus?: string;
  currentStage?: number;
  submittedByName?: string | null;
  submittedAt?: string | null;
  workflow?: {
    id: string;
    code: string;
    title: string;
    module: string;
    description: string | null;
    entityType: string;
    slaHours: number;
    steps: EntityWorkflowHistoryStep[];
  } | null;
  logs: Array<{
    id: string;
    action: string;
    stepName?: string | null;
    stageOrder?: number | null;
    workflowVersion?: number | null;
    actorId: string | null;
    actorName: string | null;
    actorRole: string | null;
    approvalLevel: number;
    amount: number | null;
    thresholdValidated: boolean;
    remarks: string | null;
    createdAt: string;
  }>;
}

/**
 * Fetch complete version-pinned workflow steps, progression status, and immutable action logs
 */
export async function getEntityApprovalHistory(
  entityType: string,
  entityId: string
): Promise<EntityWorkflowHistoryResponse> {
  try {
    const details = await getWorkflowTrackingDetails(entityType, entityId);
    const { instance, definition, latestDefinitionVersion, logs } = details;

    const workflowPayload = instance
      ? {
          id: instance.workflowId || instance.id,
          code: instance.workflowCode,
          title: instance.workflowTitle,
          module: definition?.module || "WORKFLOW",
          description: definition?.description || null,
          entityType: instance.entityType,
          slaHours: definition?.slaHours || 48,
          steps: instance.steps.map((s) => ({
            id: s.id,
            stepNumber: s.stepNumber,
            stageOrder: s.stageOrder,
            executionMode: s.executionMode,
            parallelQuorum: s.parallelQuorum,
            stepName: s.stepName,
            assigneeType: s.assigneeType,
            assigneeLabel: formatAssigneeLabel(s),
            requiredRoleCode: s.requiredRoleCode || "ROLE_PMO_MGR",
            approvalLevel: s.approvalLevel,
            isMandatory: s.isMandatory,
            isOptional: s.isOptional,
            allowRevision: s.allowRevision,
            allowDelegation: s.allowDelegation,
            conditionSummary: s.conditionSummary || "Always Applies",
            status: s.status,
            actedByName: s.actedByName,
            actedByRole: s.actedByRole,
            actedAt: s.actedAt ? s.actedAt.toISOString() : null,
            comments: s.comments,
          })),
        }
      : definition
      ? {
          id: definition.id,
          code: definition.code,
          title: definition.title,
          module: definition.module,
          description: definition.description,
          entityType: definition.entityType,
          slaHours: definition.slaHours,
          steps: definition.steps.map((s) => ({
            id: s.id,
            stepNumber: s.stepNumber,
            stageOrder: s.stageOrder,
            executionMode: s.executionMode,
            parallelQuorum: s.parallelQuorum,
            stepName: s.stepName,
            assigneeType: s.assigneeType,
            assigneeLabel: formatAssigneeLabel(s),
            requiredRoleCode: s.requiredRoleCode,
            approvalLevel: s.approvalLevel,
            isMandatory: s.isMandatory,
            isOptional: s.isOptional,
            allowRevision: s.allowRevision,
            allowDelegation: s.allowDelegation,
            conditionSummary: buildConditionSummary(s),
            status: s.stageOrder === 1 ? "PENDING" : "WAITING",
            actedByName: null,
            actedByRole: null,
            actedAt: null,
            comments: null,
          })),
        }
      : null;

    return {
      success: true,
      isSnapshotLocked: Boolean(instance),
      pinnedVersion: instance?.workflowVersion || definition?.currentVersion || 1,
      latestDefinitionVersion,
      instanceStatus: instance?.status || "PENDING",
      currentStage: instance?.currentStage || 1,
      submittedByName: instance?.submittedByName || null,
      submittedAt: instance?.submittedAt ? instance.submittedAt.toISOString() : null,
      workflow: workflowPayload,
      logs: logs.map((l) => ({
        id: l.id,
        action: l.action,
        stepName: l.stepName,
        stageOrder: l.stageOrder,
        workflowVersion: l.workflowVersion,
        actorId: l.actorId,
        actorName: l.actorName || "Authorized Reviewer",
        actorRole: l.actorRole || "ROLE_OFFICER",
        approvalLevel: l.approvalLevel,
        amount: l.amount ? Number(l.amount) : null,
        thresholdValidated: l.thresholdValidated,
        remarks: l.remarks,
        createdAt: l.createdAt.toISOString(),
      })),
    };
  } catch (error: any) {
    console.error("Error in getEntityApprovalHistory:", error);
    return {
      success: false,
      message: error?.message || "Failed to load approval history.",
      workflow: null,
      logs: [],
    };
  }
}

"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { requireModulePermission } from "@/lib/permissions";
import { recordWorkflowVersionSnapshot } from "@/lib/workflowEngine";
import {
  WorkflowStateNode,
  WorkflowTransitionRule,
} from "@/lib/erpnextPermissions";

async function requireWorkflowAdmin() {
  const perm = await requireModulePermission(undefined, "SYSTEM", "UPDATE", "MANAGE_ROLES");
  if (!perm.allowed) {
    const fallback = await requireModulePermission(undefined, "SYSTEM", "UPDATE");
    if (!fallback.allowed) {
      return { allowed: false as const, message: perm.message || "Admin permission required." };
    }
    return { allowed: true as const, userId: fallback.userId, username: fallback.username };
  }
  return { allowed: true as const, userId: perm.userId, username: perm.username };
}

export async function saveWorkflowStatesAndTransitions(params: {
  workflowId: string;
  states: WorkflowStateNode[];
  transitions: WorkflowTransitionRule[];
  blockSelfApproval: boolean;
  isPublished: boolean;
  escalationRoleCode?: string | null;
  changeSummary?: string;
}): Promise<{ success: boolean; version?: number; message?: string }> {
  try {
    const auth = await requireWorkflowAdmin();
    if (!auth.allowed) return { success: false, message: auth.message };

    const wf = await prisma.approvalWorkflowDefinition.findUnique({
      where: { id: params.workflowId },
    });
    if (!wf) return { success: false, message: "Workflow not found." };

    await prisma.approvalWorkflowDefinition.update({
      where: { id: params.workflowId },
      data: {
        statesJson: JSON.stringify(params.states),
        transitionsJson: JSON.stringify(params.transitions),
        blockSelfApproval: params.blockSelfApproval,
        isPublished: params.isPublished,
        escalationRoleCode: params.escalationRoleCode || null,
      },
    });

    const nextVersion = await recordWorkflowVersionSnapshot(
      params.workflowId,
      params.changeSummary || "Updated ERPNext states, transitions & governance policies",
      { id: auth.userId || null, name: auth.username || "Admin" }
    );

    revalidatePath("/settings/workflows");
    revalidatePath("/approvals");
    return { success: true, version: nextVersion, message: `Saved & snapshotted as Version v${nextVersion}.` };
  } catch (error: any) {
    console.error("saveWorkflowStatesAndTransitions error:", error);
    return { success: false, message: error?.message || "Failed to save workflow states & transitions." };
  }
}

export async function updateWorkflowGovernanceSettings(params: {
  workflowId: string;
  blockSelfApproval: boolean;
  isPublished: boolean;
  isActive: boolean;
  slaHours: number;
  escalationRoleCode?: string | null;
}): Promise<{ success: boolean; message?: string }> {
  try {
    const auth = await requireWorkflowAdmin();
    if (!auth.allowed) return { success: false, message: auth.message };

    await prisma.approvalWorkflowDefinition.update({
      where: { id: params.workflowId },
      data: {
        blockSelfApproval: params.blockSelfApproval,
        isPublished: params.isPublished,
        isActive: params.isActive,
        slaHours: Math.max(1, Number(params.slaHours || 48)),
        escalationRoleCode: params.escalationRoleCode || null,
      },
    });

    revalidatePath("/settings/workflows");
    revalidatePath("/approvals");
    return { success: true };
  } catch (error: any) {
    return { success: false, message: error?.message || "Failed to update settings." };
  }
}

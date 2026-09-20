"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";

export async function createAuditPlan(formData: FormData): Promise<{ success: boolean; message?: string }> {
  try {
    const title = (formData.get("title") as string)?.trim();
    const purpose = (formData.get("purpose") as string)?.trim();
    const scope = (formData.get("scope") as string)?.trim();
    const targetDepartment = (formData.get("targetDepartment") as string)?.trim();
    const startDateStr = formData.get("startDate") as string;
    const endDateStr = formData.get("endDate") as string;
    const status = (formData.get("status") as string) || "PLANNED";

    if (!title || !purpose || !scope || !targetDepartment || !startDateStr || !endDateStr) {
      return { success: false, message: "All audit plan fields are required." };
    }

    const startDate = new Date(startDateStr);
    const endDate = new Date(endDateStr);

    const plan = await prisma.auditPlan.create({
      data: {
        title,
        purpose,
        scope,
        targetDepartment,
        startDate,
        endDate,
        status,
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "CREATE_AUDIT_PLAN",
        entity: "AuditPlan",
        entityId: plan.id,
        changes: {
          title,
          targetDepartment,
          purpose,
          scope,
          status,
        },
      },
    });

    revalidatePath("/audit");
    return { success: true, message: `Audit Plan "${title}" initialized successfully.` };
  } catch (error: any) {
    console.error("Error creating audit plan:", error);
    return { success: false, message: error.message || "Failed to create audit plan." };
  }
}

export async function createAuditFinding(formData: FormData): Promise<{ success: boolean; message?: string }> {
  try {
    const auditPlanId = (formData.get("auditPlanId") as string)?.trim();
    let findingCode = (formData.get("findingCode") as string)?.trim();
    const description = (formData.get("description") as string)?.trim();
    const severity = (formData.get("severity") as string) || "MEDIUM";
    const correctiveAction = (formData.get("correctiveAction") as string)?.trim() || null;
    const paymentCertId = (formData.get("paymentCertId") as string)?.trim() || null;

    if (!auditPlanId || !description) {
      return { success: false, message: "Audit Plan and Finding Description are required." };
    }

    if (!findingCode) {
      const year = new Date().getFullYear();
      const count = await prisma.auditFinding.count();
      findingCode = `AUD-${year}-F${String(count + 1).padStart(2, "0")}`;
    }

    const finding = await prisma.auditFinding.create({
      data: {
        auditPlanId,
        findingCode,
        description,
        severity,
        correctiveAction,
        paymentCertId: paymentCertId && paymentCertId !== "none" ? paymentCertId : null,
        isResolved: false,
      },
      include: { auditPlan: true },
    });

    await prisma.auditLog.create({
      data: {
        action: "LOG_AUDIT_FINDING",
        entity: "AuditFinding",
        entityId: finding.id,
        changes: {
          findingCode,
          planTitle: finding.auditPlan.title,
          severity,
          hasPaymentCertLink: !!finding.paymentCertId,
        },
      },
    });

    revalidatePath("/audit");
    return { success: true, message: `Audit Finding ${findingCode} logged.` };
  } catch (error: any) {
    console.error("Error logging audit finding:", error);
    return { success: false, message: error.message || "Failed to log finding." };
  }
}

export async function resolveAuditFinding(
  findingId: string,
  correctiveAction?: string
): Promise<{ success: boolean; message?: string }> {
  try {
    const existing = await prisma.auditFinding.findUnique({
      where: { id: findingId },
    });

    if (!existing) {
      return { success: false, message: "Audit finding not found." };
    }

    const updated = await prisma.auditFinding.update({
      where: { id: findingId },
      data: {
        isResolved: true,
        correctiveAction: correctiveAction || existing.correctiveAction,
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "RESOLVE_AUDIT_FINDING",
        entity: "AuditFinding",
        entityId: findingId,
        changes: {
          findingCode: updated.findingCode,
          isResolved: true,
          correctiveAction: updated.correctiveAction,
        },
      },
    });

    revalidatePath("/audit");
    return { success: true, message: `Finding ${updated.findingCode} verified and marked as resolved.` };
  } catch (error: any) {
    console.error("Error resolving audit finding:", error);
    return { success: false, message: error.message || "Failed to resolve finding." };
  }
}

export async function reopenAuditFinding(findingId: string): Promise<{ success: boolean; message?: string }> {
  try {
    const updated = await prisma.auditFinding.update({
      where: { id: findingId },
      data: { isResolved: false },
    });

    await prisma.auditLog.create({
      data: {
        action: "REOPEN_AUDIT_FINDING",
        entity: "AuditFinding",
        entityId: findingId,
        changes: {
          findingCode: updated.findingCode,
          isResolved: false,
        },
      },
    });

    revalidatePath("/audit");
    return { success: true, message: `Finding ${updated.findingCode} re-opened.` };
  } catch (error: any) {
    console.error("Error re-opening finding:", error);
    return { success: false, message: error.message || "Failed to re-open finding." };
  }
}

export async function updateAuditPlanStatus(
  planId: string,
  status: "PLANNED" | "IN_PROGRESS" | "COMPLETED"
): Promise<{ success: boolean; message?: string }> {
  try {
    const plan = await prisma.auditPlan.update({
      where: { id: planId },
      data: { status },
    });

    await prisma.auditLog.create({
      data: {
        action: "UPDATE_AUDIT_PLAN_STATUS",
        entity: "AuditPlan",
        entityId: planId,
        changes: {
          title: plan.title,
          status,
        },
      },
    });

    revalidatePath("/audit");
    return { success: true, message: `Audit Plan status updated to ${status}.` };
  } catch (error: any) {
    console.error("Error updating audit plan status:", error);
    return { success: false, message: error.message || "Failed to update status." };
  }
}

export async function deleteAuditFinding(findingId: string): Promise<{ success: boolean; message?: string }> {
  try {
    const finding = await prisma.auditFinding.delete({
      where: { id: findingId },
    });

    await prisma.auditLog.create({
      data: {
        action: "DELETE_AUDIT_FINDING",
        entity: "AuditFinding",
        entityId: findingId,
        changes: {
          findingCode: finding.findingCode,
          description: finding.description,
        },
      },
    });

    revalidatePath("/audit");
    return { success: true, message: `Finding ${finding.findingCode} removed.` };
  } catch (error: any) {
    console.error("Error deleting audit finding:", error);
    return { success: false, message: error.message || "Failed to delete finding." };
  }
}

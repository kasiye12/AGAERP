"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { requireModulePermission } from "@/lib/permissions";
import { requireProjectTaskAccess } from "@/lib/projectAccess";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

export async function getNextVoNumber(): Promise<string> {
  const currentYear = new Date().getFullYear();
  const prefix = `SVO/${currentYear}/`;
  
  const count = await prisma.subcontractorVariationOrder.count({
    where: {
      voNumber: {
        startsWith: prefix,
      },
    },
  });

  return `${prefix}${(count + 1).toString().padStart(4, "0")}`;
}

export async function createSubcontractorVariationOrder(formData: FormData) {
  try {
    const perm = await requireModulePermission(undefined, "CONTRACTS", "CREATE", "CON_MANAGE_VARIATIONS");
    if (!perm.allowed) {
      return { success: false, message: perm.message };
    }

    const session = await getServerSession(authOptions);
    const userEmail = session?.user?.email || "qs@agaconstruction.et";

    const subContractorId = formData.get("subContractorId") as string;
    const projectId = formData.get("projectId") as string;
    const title = formData.get("title") as string;
    const variationType = (formData.get("variationType") as string) || "ADDITION";
    const description = formData.get("description") as string;
    const boqItemRef = (formData.get("boqItemRef") as string) || null;
    const unit = (formData.get("unit") as string) || "LS";
    const quantity = parseFloat((formData.get("quantity") as string) || "1");
    const unitRate = parseFloat((formData.get("unitRate") as string) || "0");
    const eotDays = parseInt((formData.get("eotDays") as string) || "0", 10);
    const justification = (formData.get("justification") as string) || "";
    const siteInstructionRef = (formData.get("siteInstructionRef") as string) || null;
    const consultantApprovalRef = (formData.get("consultantApprovalRef") as string) || null;
    const preparedBy = (formData.get("preparedBy") as string) || "Site Quantity Surveyor";

    if (!subContractorId || !projectId || !title || !description) {
      return { success: false, message: "Missing required variation order details." };
    }

    if (projectId) {
      const taskAccess = await requireProjectTaskAccess(perm.userId || (session?.user as any)?.id || "", projectId, "SUBCONTRACTORS");
      if (!taskAccess.allowed) {
        return { success: false, message: taskAccess.message };
      }
    }

    const sub = await prisma.subContractor.findUnique({
      where: { id: subContractorId },
    });

    if (!sub) {
      return { success: false, message: "Subcontractor not found." };
    }

    // Prior approved variation sum
    const priorVos = await prisma.subcontractorVariationOrder.findMany({
      where: {
        subContractorId,
        status: "APPROVED",
      },
    });

    const previousVoSum = priorVos.reduce((acc, vo) => acc + Number(vo.amount), 0);
    const baseContractSum = Number(sub.contractSum || 0);

    // Calculate signed variation amount
    let rawAmount = quantity * unitRate;
    if (variationType === "OMISSION") {
      rawAmount = -Math.abs(rawAmount);
    } else {
      rawAmount = Math.abs(rawAmount);
    }

    const revisedSubcontractSum = baseContractSum + previousVoSum + rawAmount;
    const voNumber = await getNextVoNumber();

    const newVo = await prisma.subcontractorVariationOrder.create({
      data: {
        voNumber,
        formCode: "FORM OF-059",
        docRef: "OF/AGA/CON/059",
        issueNo: "02 • 2026",
        subContractorId,
        projectId,
        title,
        variationType,
        description,
        boqItemRef,
        unit,
        quantity,
        unitRate,
        amount: rawAmount,
        eotDays,
        baseContractSum,
        previousVoSum,
        revisedSubcontractSum,
        justification,
        siteInstructionRef,
        consultantApprovalRef,
        status: "APPROVED",
        effectiveDate: new Date(),
        preparedBy,
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "CREATE_SUBCONTRACT_VARIATION_ORDER",
        entity: "SubcontractorVariationOrder",
        entityId: newVo.id,
        changes: {
          voNumber,
          title,
          amount: rawAmount,
          variationType,
          revisedSubcontractSum,
          eotDays,
          createdBy: userEmail,
        },
      },
    });

    revalidatePath("/contracts/variations");
    revalidatePath("/contracts");
    revalidatePath(`/projects/${projectId}/subcontractors`);

    return { success: true, variation: newVo };
  } catch (error: any) {
    console.error("Create variation order error:", error);
    return { success: false, message: error?.message || "Failed to create variation order." };
  }
}

export async function updateSubcontractorVariationOrder(id: string, formData: FormData) {
  try {
    const perm = await requireModulePermission(undefined, "CONTRACTS", "UPDATE", "CON_MANAGE_VARIATIONS");
    if (!perm.allowed) {
      return { success: false, message: perm.message };
    }

    const title = formData.get("title") as string;
    const variationType = (formData.get("variationType") as string) || "ADDITION";
    const description = formData.get("description") as string;
    const boqItemRef = (formData.get("boqItemRef") as string) || null;
    const unit = (formData.get("unit") as string) || "LS";
    const quantity = parseFloat((formData.get("quantity") as string) || "1");
    const unitRate = parseFloat((formData.get("unitRate") as string) || "0");
    const eotDays = parseInt((formData.get("eotDays") as string) || "0", 10);
    const justification = (formData.get("justification") as string) || "";
    const siteInstructionRef = (formData.get("siteInstructionRef") as string) || null;
    const consultantApprovalRef = (formData.get("consultantApprovalRef") as string) || null;

    const existing = await prisma.subcontractorVariationOrder.findUnique({
      where: { id },
    });

    if (!existing) {
      return { success: false, message: "Variation order record not found." };
    }

    if (existing.projectId) {
      const taskAccess = await requireProjectTaskAccess(perm.userId || "", existing.projectId, "SUBCONTRACTORS");
      if (!taskAccess.allowed) {
        return { success: false, message: taskAccess.message };
      }
    }

    let rawAmount = quantity * unitRate;
    if (variationType === "OMISSION") {
      rawAmount = -Math.abs(rawAmount);
    } else {
      rawAmount = Math.abs(rawAmount);
    }

    const revisedSubcontractSum = Number(existing.baseContractSum) + Number(existing.previousVoSum) + rawAmount;

    const updated = await prisma.subcontractorVariationOrder.update({
      where: { id },
      data: {
        title,
        variationType,
        description,
        boqItemRef,
        unit,
        quantity,
        unitRate,
        amount: rawAmount,
        eotDays,
        revisedSubcontractSum,
        justification,
        siteInstructionRef,
        consultantApprovalRef,
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "UPDATE_SUBCONTRACT_VARIATION_ORDER",
        entity: "SubcontractorVariationOrder",
        entityId: id,
        changes: {
          voNumber: existing.voNumber,
          title,
          amount: rawAmount,
          variationType,
        },
      },
    });

    revalidatePath("/contracts/variations");
    revalidatePath("/contracts");
    return { success: true, variation: updated };
  } catch (error: any) {
    console.error("Update variation order error:", error);
    return { success: false, message: error?.message || "Failed to update variation order." };
  }
}

export async function updateVariationStatus(id: string, status: string, reviewerNotes?: string) {
  try {
    const perm = await requireModulePermission(undefined, "CONTRACTS", "UPDATE", "CON_MANAGE_VARIATIONS");
    if (!perm.allowed) {
      return { success: false, message: perm.message };
    }

    const session = await getServerSession(authOptions);
    const userEmail = session?.user?.email || "admin@agaconstruction.et";

    const existing = await prisma.subcontractorVariationOrder.findUnique({
      where: { id },
    });

    if (!existing) {
      return { success: false, message: "Variation order record not found." };
    }

    if (existing.projectId) {
      const taskAccess = await requireProjectTaskAccess(perm.userId || "", existing.projectId, "SUBCONTRACTORS");
      if (!taskAccess.allowed) {
        return { success: false, message: taskAccess.message };
      }
    }

    const updatePayload: Record<string, any> = { status };
    if (status === "APPROVED") {
      updatePayload.reviewedBy = "Resident Engineer";
      updatePayload.certifiedBy = "Commercial & Contracts Director";
      updatePayload.approvedBy = "General Manager";
    }

    const updated = await prisma.subcontractorVariationOrder.update({
      where: { id },
      data: updatePayload,
    });

    await prisma.auditLog.create({
      data: {
        action: "UPDATE_SUBCONTRACT_VARIATION_STATUS",
        entity: "SubcontractorVariationOrder",
        entityId: id,
        changes: {
          previousStatus: existing.status,
          newStatus: status,
          reviewerNotes,
          updatedBy: userEmail,
        },
      },
    });

    revalidatePath("/contracts/variations");
    return { success: true, variation: updated };
  } catch (error: any) {
    console.error("Update variation status error:", error);
    return { success: false, message: error?.message || "Failed to update status." };
  }
}

export async function deleteVariationOrder(id: string) {
  try {
    const perm = await requireModulePermission(undefined, "CONTRACTS", "DELETE", "CON_MANAGE_VARIATIONS");
    if (!perm.allowed) {
      return { success: false, message: perm.message };
    }

    const session = await getServerSession(authOptions);
    const userEmail = session?.user?.email || "admin@agaconstruction.et";

    const existing = await prisma.subcontractorVariationOrder.findUnique({
      where: { id },
      select: { projectId: true },
    });
    if (existing?.projectId) {
      const taskAccess = await requireProjectTaskAccess(perm.userId || (session?.user as any)?.id || "", existing.projectId, "SUBCONTRACTORS");
      if (!taskAccess.allowed) {
        return { success: false, message: taskAccess.message };
      }
    }

    const vo = await prisma.subcontractorVariationOrder.delete({
      where: { id },
    });

    await prisma.auditLog.create({
      data: {
        action: "DELETE_SUBCONTRACT_VARIATION_ORDER",
        entity: "SubcontractorVariationOrder",
        entityId: id,
        changes: {
          voNumber: vo.voNumber,
          title: vo.title,
          amount: Number(vo.amount),
          deletedBy: userEmail,
        },
      },
    });

    revalidatePath("/contracts/variations");
    return { success: true };
  } catch (error: any) {
    console.error("Delete variation order error:", error);
    return { success: false, message: error?.message || "Failed to delete variation order." };
  }
}

"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { Prisma } from "@prisma/client";
import { requireModulePermission } from "@/lib/permissions";
import { requireProjectTaskAccess } from "@/lib/projectAccess";

export async function getNextPenaltyNumber() {
  const year = new Date().getFullYear();
  const count = await prisma.subcontractorDelayPenalty.count();
  const seq = (count + 1).toString().padStart(4, "0");
  return `LD/${year}/${seq}`;
}

export async function issueDelayPenalty(formData: FormData) {
  try {
    const perm = await requireModulePermission(undefined, "CONTRACTS", "CREATE", "CON_MANAGE_VARIATIONS");
    if (!perm.allowed) {
      return { success: false, error: perm.message || "Permission Denied: Unauthorized to issue delay penalties." };
    }

    const subContractorId = formData.get("subContractorId") as string;
    const projectId = formData.get("projectId") as string;

    const access = await requireProjectTaskAccess(perm.userId || "", projectId, "SUBCONTRACTORS");
    if (!access.allowed) {
      return { success: false, error: access.message || "Access Restricted: You lack SUBCONTRACTORS clearance for this project." };
    }
    const milestoneTitle = (formData.get("milestoneTitle") as string)?.trim();
    const milestoneCode = (formData.get("milestoneCode") as string)?.trim() || null;
    const scheduledDateStr = formData.get("scheduledDate") as string;
    const actualDateStr = formData.get("actualDate") as string;
    const extensionOfTimeDays = parseInt(formData.get("extensionOfTimeDays") as string, 10) || 0;
    const dailyRatePercentNum = parseFloat(formData.get("dailyRatePercent") as string) || 0.1;
    const subcontractSumNum = parseFloat(formData.get("subcontractSum") as string);
    const delayJustification = (formData.get("delayJustification") as string)?.trim();
    const preparedBy = (formData.get("preparedBy") as string)?.trim() || "Lead Claims QS";
    const siteManagerApprovedBy = (formData.get("siteManagerApprovedBy") as string)?.trim() || null;
    const commercialDirectorBy = (formData.get("commercialDirectorBy") as string)?.trim() || null;
    const subcontractorRepresentative = (formData.get("subcontractorRepresentative") as string)?.trim() || null;

    if (!subContractorId || !projectId || !milestoneTitle || !scheduledDateStr || !actualDateStr || isNaN(subcontractSumNum)) {
      return { success: false, error: "Please fill in all required milestone schedule and contract fields." };
    }

    const scheduledDate = new Date(scheduledDateStr);
    const actualDate = new Date(actualDateStr);

    const elapsedDays = Math.ceil((actualDate.getTime() - scheduledDate.getTime()) / (1000 * 60 * 60 * 24));
    const netDelayDays = Math.max(0, elapsedDays - extensionOfTimeDays);

    const dailyRatePercent = new Prisma.Decimal(dailyRatePercentNum);
    const subcontractSum = new Prisma.Decimal(subcontractSumNum);
    const maxLdCapPercent = new Prisma.Decimal(10.0);
    const maxLdCapAmount = new Prisma.Decimal(subcontractSumNum * 0.1);

    const calculatedRaw = netDelayDays * (dailyRatePercentNum / 100) * subcontractSumNum;
    const calculatedLdAmount = new Prisma.Decimal(Math.max(0, calculatedRaw));
    const assessedLdAmount = new Prisma.Decimal(Math.min(calculatedRaw, subcontractSumNum * 0.1));

    const penaltyRef = await getNextPenaltyNumber();

    const penalty = await prisma.subcontractorDelayPenalty.create({
      data: {
        penaltyRef,
        formCode: "OF/AGA/CON/058",
        subContractorId,
        projectId,
        milestoneTitle,
        milestoneCode,
        scheduledDate,
        actualDate,
        extensionOfTimeDays,
        netDelayDays,
        dailyRatePercent,
        subcontractSum,
        calculatedLdAmount,
        maxLdCapPercent,
        maxLdCapAmount,
        assessedLdAmount,
        currency: "ETB",
        status: assessedLdAmount.greaterThan(0) ? "NOTIFIED" : "WAIVED_WITH_EOT",
        delayJustification: delayJustification || "Certified milestone delay under FIDIC Subcontract Clause 8.7.",
        preparedBy,
        siteManagerApprovedBy,
        commercialDirectorBy,
        subcontractorRepresentative,
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "CREATE",
        entity: "SubcontractorDelayPenalty",
        entityId: penalty.id,
        changes: {
          penaltyRef: penalty.penaltyRef,
          milestoneTitle: penalty.milestoneTitle,
          netDelayDays: penalty.netDelayDays,
          assessedLdAmount: penalty.assessedLdAmount.toString(),
        },
      },
    });

    revalidatePath("/contracts/penalties");
    return { success: true, penalty };
  } catch (error: any) {
    console.error("issueDelayPenalty error:", error);
    return { success: false, error: error.message || "Failed to issue milestone delay penalty." };
  }
}

export async function grantExtensionOfTime(formData: FormData) {
  try {
    const perm = await requireModulePermission(undefined, "CONTRACTS", "UPDATE", "CON_MANAGE_VARIATIONS");
    if (!perm.allowed) {
      return { success: false, error: perm.message || "Permission Denied: Unauthorized to grant Extension of Time." };
    }

    const penaltyId = formData.get("penaltyId") as string;
    const additionalEotDays = parseInt(formData.get("additionalEotDays") as string, 10) || 0;
    const eotJustification = (formData.get("eotJustification") as string)?.trim();

    if (!penaltyId || additionalEotDays <= 0) {
      return { success: false, error: "Please enter a positive number of Extension of Time days." };
    }

    const existing = await prisma.subcontractorDelayPenalty.findUnique({
      where: { id: penaltyId },
    });
    if (!existing) {
      return { success: false, error: "Delay penalty record not found." };
    }

    const access = await requireProjectTaskAccess(perm.userId || "", existing.projectId, "SUBCONTRACTORS");
    if (!access.allowed) {
      return { success: false, error: access.message || "Access Restricted: You lack SUBCONTRACTORS clearance for this project." };
    }

    const newEotDays = existing.extensionOfTimeDays + additionalEotDays;
    const elapsedDays = Math.ceil(
      (new Date(existing.actualDate).getTime() - new Date(existing.scheduledDate).getTime()) / (1000 * 60 * 60 * 24)
    );
    const newNetDelayDays = Math.max(0, elapsedDays - newEotDays);

    const dailyRate = Number(existing.dailyRatePercent) / 100;
    const subSum = Number(existing.subcontractSum);
    const maxCap = Number(existing.maxLdCapAmount);

    const newCalculated = newNetDelayDays * dailyRate * subSum;
    const newAssessed = Math.min(newCalculated, maxCap);

    const updated = await prisma.subcontractorDelayPenalty.update({
      where: { id: penaltyId },
      data: {
        extensionOfTimeDays: newEotDays,
        netDelayDays: newNetDelayDays,
        calculatedLdAmount: new Prisma.Decimal(newCalculated),
        assessedLdAmount: new Prisma.Decimal(newAssessed),
        status: newNetDelayDays === 0 ? "WAIVED_WITH_EOT" : existing.status,
        waivedReason:
          newNetDelayDays === 0
            ? `Full Extension of Time granted (${newEotDays} days). ${eotJustification || ""}`
            : existing.waivedReason,
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "UPDATE",
        entity: "SubcontractorDelayPenalty",
        entityId: penaltyId,
        changes: {
          penaltyRef: existing.penaltyRef,
          grantedEoTDays: additionalEotDays,
          totalEoTDays: newEotDays,
          previousAssessed: existing.assessedLdAmount.toString(),
          newAssessed: updated.assessedLdAmount.toString(),
        },
      },
    });

    revalidatePath("/contracts/penalties");
    return { success: true, penalty: updated };
  } catch (error: any) {
    console.error("grantExtensionOfTime error:", error);
    return { success: false, error: error.message || "Failed to grant Extension of Time." };
  }
}

export async function deductPenaltyFromIPC(formData: FormData) {
  try {
    const perm = await requireModulePermission(undefined, "CONTRACTS", "UPDATE", "CON_MANAGE_VARIATIONS");
    if (!perm.allowed) {
      return { success: false, error: perm.message || "Permission Denied: Unauthorized to deduct penalty from IPC." };
    }

    const penaltyId = formData.get("penaltyId") as string;
    const deductedIpcRef = (formData.get("deductedIpcRef") as string)?.trim();
    const deductionDateStr = formData.get("deductionDate") as string;

    if (!penaltyId || !deductedIpcRef) {
      return { success: false, error: "Please enter the linked Interim Payment Certificate (IPC) reference." };
    }

    const existing = await prisma.subcontractorDelayPenalty.findUnique({
      where: { id: penaltyId },
    });
    if (!existing) {
      return { success: false, error: "Delay penalty record not found." };
    }

    const access = await requireProjectTaskAccess(perm.userId || "", existing.projectId, "SUBCONTRACTORS");
    if (!access.allowed) {
      return { success: false, error: access.message || "Access Restricted: You lack SUBCONTRACTORS clearance for this project." };
    }

    const updated = await prisma.subcontractorDelayPenalty.update({
      where: { id: penaltyId },
      data: {
        deductedIpcRef,
        deductionDate: deductionDateStr ? new Date(deductionDateStr) : new Date(),
        status: "DEDUCTED_FROM_IPC",
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "DEDUCT_PENALTY_FROM_IPC",
        entity: "SubcontractorDelayPenalty",
        entityId: penaltyId,
        changes: {
          penaltyRef: existing.penaltyRef,
          deductedIpcRef,
          deductedAmount: existing.assessedLdAmount.toString(),
        },
      },
    });

    revalidatePath("/contracts/penalties");
    return { success: true, penalty: updated };
  } catch (error: any) {
    console.error("deductPenaltyFromIPC error:", error);
    return { success: false, error: error.message || "Failed to deduct penalty from IPC." };
  }
}

export async function waiveDelayPenalty(formData: FormData) {
  try {
    const perm = await requireModulePermission(undefined, "CONTRACTS", "UPDATE", "CON_MANAGE_VARIATIONS");
    if (!perm.allowed) {
      return { success: false, error: perm.message || "Permission Denied: Unauthorized to waive delay penalty." };
    }

    const penaltyId = formData.get("penaltyId") as string;
    const waivedReason = (formData.get("waivedReason") as string)?.trim();

    if (!penaltyId || !waivedReason) {
      return { success: false, error: "Please provide a formal justification for waiving the liquidated damages." };
    }

    const existing = await prisma.subcontractorDelayPenalty.findUnique({
      where: { id: penaltyId },
    });
    if (!existing) {
      return { success: false, error: "Delay penalty record not found." };
    }

    const access = await requireProjectTaskAccess(perm.userId || "", existing.projectId, "SUBCONTRACTORS");
    if (!access.allowed) {
      return { success: false, error: access.message || "Access Restricted: You lack SUBCONTRACTORS clearance for this project." };
    }

    const updated = await prisma.subcontractorDelayPenalty.update({
      where: { id: penaltyId },
      data: {
        assessedLdAmount: new Prisma.Decimal(0.0),
        status: "WAIVED_WITH_EOT",
        waivedReason,
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "WAIVE_PENALTY",
        entity: "SubcontractorDelayPenalty",
        entityId: penaltyId,
        changes: {
          penaltyRef: existing.penaltyRef,
          previousAmount: existing.assessedLdAmount.toString(),
          reason: waivedReason,
        },
      },
    });

    revalidatePath("/contracts/penalties");
    return { success: true, penalty: updated };
  } catch (error: any) {
    console.error("waiveDelayPenalty error:", error);
    return { success: false, error: error.message || "Failed to waive penalty." };
  }
}

export async function disputeDelayPenalty(formData: FormData) {
  try {
    const perm = await requireModulePermission(undefined, "CONTRACTS", "UPDATE", "CON_MANAGE_VARIATIONS");
    if (!perm.allowed) {
      return { success: false, error: perm.message || "Permission Denied: Unauthorized to dispute delay penalty." };
    }

    const penaltyId = formData.get("penaltyId") as string;
    const disputeNotes = (formData.get("disputeNotes") as string)?.trim();

    if (!penaltyId || !disputeNotes) {
      return { success: false, error: "Please provide the subcontractor's defense or dispute statement." };
    }

    const existing = await prisma.subcontractorDelayPenalty.findUnique({
      where: { id: penaltyId },
    });
    if (!existing) {
      return { success: false, error: "Delay penalty record not found." };
    }

    const access = await requireProjectTaskAccess(perm.userId || "", existing.projectId, "SUBCONTRACTORS");
    if (!access.allowed) {
      return { success: false, error: access.message || "Access Restricted: You lack SUBCONTRACTORS clearance for this project." };
    }

    const updated = await prisma.subcontractorDelayPenalty.update({
      where: { id: penaltyId },
      data: {
        status: "DISPUTED",
        disputeNotes,
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "DISPUTE_PENALTY",
        entity: "SubcontractorDelayPenalty",
        entityId: penaltyId,
        changes: {
          penaltyRef: existing.penaltyRef,
          disputeNotes,
        },
      },
    });

    revalidatePath("/contracts/penalties");
    return { success: true, penalty: updated };
  } catch (error: any) {
    console.error("disputeDelayPenalty error:", error);
    return { success: false, error: error.message || "Failed to record dispute." };
  }
}

export async function cancelDelayPenalty(penaltyId: string) {
  try {
    const perm = await requireModulePermission(undefined, "CONTRACTS", "UPDATE", "CON_MANAGE_VARIATIONS");
    if (!perm.allowed) {
      return { success: false, error: perm.message || "Permission Denied: Unauthorized to cancel delay penalty." };
    }

    const existing = await prisma.subcontractorDelayPenalty.findUnique({
      where: { id: penaltyId },
    });
    if (!existing) {
      return { success: false, error: "Delay penalty record not found." };
    }

    const access = await requireProjectTaskAccess(perm.userId || "", existing.projectId, "SUBCONTRACTORS");
    if (!access.allowed) {
      return { success: false, error: access.message || "Access Restricted: You lack SUBCONTRACTORS clearance for this project." };
    }

    const updated = await prisma.subcontractorDelayPenalty.update({
      where: { id: penaltyId },
      data: {
        status: "CANCELLED",
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "CANCEL_PENALTY",
        entity: "SubcontractorDelayPenalty",
        entityId: penaltyId,
        changes: { penaltyRef: existing.penaltyRef },
      },
    });

    revalidatePath("/contracts/penalties");
    return { success: true, penalty: updated };
  } catch (error: any) {
    console.error("cancelDelayPenalty error:", error);
    return { success: false, error: error.message || "Failed to cancel penalty." };
  }
}

export async function deleteDelayPenalty(penaltyId: string) {
  try {
    const perm = await requireModulePermission(undefined, "CONTRACTS", "DELETE", "CON_MANAGE_VARIATIONS");
    if (!perm.allowed) {
      return { success: false, error: perm.message || "Permission Denied: Unauthorized to delete delay penalty." };
    }

    const existing = await prisma.subcontractorDelayPenalty.findUnique({
      where: { id: penaltyId },
      include: { subContractor: true },
    });
    if (!existing) {
      return { success: false, error: "Delay penalty record not found." };
    }

    const access = await requireProjectTaskAccess(perm.userId || "", existing.projectId, "SUBCONTRACTORS");
    if (!access.allowed) {
      return { success: false, error: access.message || "Access Restricted: You lack SUBCONTRACTORS clearance for this project." };
    }

    if (existing.status === "DEDUCTED_FROM_IPC") {
      return {
        success: false,
        error: `Cannot delete liquidated damages record already deducted from IPC (${existing.deductedIpcRef || "IPC"}). Reverse the IPC deduction first.`,
      };
    }

    await prisma.subcontractorDelayPenalty.delete({
      where: { id: penaltyId },
    });

    await prisma.auditLog.create({
      data: {
        action: "DELETE_PENALTY",
        entity: "SubcontractorDelayPenalty",
        entityId: penaltyId,
        changes: {
          penaltyRef: existing.penaltyRef,
          subcontractor: existing.subContractor?.name,
          assessedLdAmount: existing.assessedLdAmount.toString(),
        },
      },
    });

    revalidatePath("/contracts/penalties");
    return { success: true };
  } catch (error: any) {
    console.error("deleteDelayPenalty error:", error);
    return { success: false, error: error.message || "Failed to delete delay penalty." };
  }
}

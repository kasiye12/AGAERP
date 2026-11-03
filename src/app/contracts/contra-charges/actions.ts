"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { requireModulePermission } from "@/lib/permissions";
import { requireProjectTaskAccess } from "@/lib/projectAccess";

export async function getNextContraChargeNumber() {
  try {
    const count = await prisma.subcontractorContraCharge.count();
    return `CC/2026/${String(count + 1).padStart(4, "0")}`;
  } catch (error) {
    console.error("Error generating contra-charge number:", error);
    return `CC/2026/0001`;
  }
}

export async function issueContraCharge(formData: {
  subContractorId: string;
  projectId: string;
  chargeCategory: string; // MATERIAL_SUPPLY, EQUIPMENT_HIRE, FUEL_DISPENSE, DEFECT_RECTIFICATION, SAFETY_PENALTY, LABOUR_SUPPLY, OTHER
  description: string;
  supportingDocRef?: string;
  quantity?: number;
  unitOfMeasure?: string;
  unitRate?: number;
  grossAmount?: number;
  administrativeMarkup?: number;
  issuedBy: string;
  subcontractorRepresentative?: string;
  pmApprovedBy?: string;
  remarks?: string;
}) {
  try {
    const perm = await requireModulePermission(undefined, "CONTRACTS", "CREATE", "CON_MANAGE_VARIATIONS");
    if (!perm.allowed) {
      return { success: false, error: perm.message || "Permission Denied: Unauthorized to issue contra-charges." };
    }
    const access = await requireProjectTaskAccess(perm.userId || "", formData.projectId, "SUBCONTRACTORS");
    if (!access.allowed) {
      return { success: false, error: access.message || "Access Restricted: You lack SUBCONTRACTORS clearance for this project." };
    }

    const sub = await prisma.subContractor.findUnique({
      where: { id: formData.subContractorId },
    });
    if (!sub) return { success: false, error: "Subcontractor not found." };

    const project = await prisma.project.findUnique({
      where: { id: formData.projectId },
    });
    if (!project) return { success: false, error: "Project not found." };

    const qty = formData.quantity || 1;
    const rate = formData.unitRate || 0;
    const gross =
      formData.grossAmount !== undefined && formData.grossAmount > 0
        ? formData.grossAmount
        : qty * rate;
    const markupRate = formData.administrativeMarkup || 0;
    const markup = (gross * markupRate) / 100;
    const total = gross + markup;

    const chargeRef = await getNextContraChargeNumber();

    const record = await prisma.subcontractorContraCharge.create({
      data: {
        chargeRef,
        docRef: "OF/AGA/CON/056",
        subContractorId: formData.subContractorId,
        projectId: formData.projectId,
        chargeCategory: formData.chargeCategory,
        chargeDate: new Date(),
        description: formData.description,
        supportingDocRef: formData.supportingDocRef || null,
        quantity: qty,
        unitOfMeasure: formData.unitOfMeasure || "LS",
        unitRate: rate,
        grossAmount: gross,
        administrativeMarkup: markupRate,
        markupAmount: markup,
        totalChargeAmount: total,
        status: "NOTIFIED",
        issuedBy: formData.issuedBy,
        subcontractorRepresentative: formData.subcontractorRepresentative || null,
        pmApprovedBy: formData.pmApprovedBy || null,
        remarks: formData.remarks || null,
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "CREATE",
        entity: "SubcontractorContraCharge",
        entityId: record.id,
        changes: {
          summary: `Issued Contra-Charge Debit Note ${chargeRef} (${total.toLocaleString()} ETB) to ${sub.name} for ${formData.chargeCategory}.`,
          grossAmount: gross,
          totalChargeAmount: total,
          chargeCategory: formData.chargeCategory,
        },
      },
    });

    revalidatePath("/contracts/contra-charges");
    return { success: true, record };
  } catch (error: any) {
    console.error("Error issuing contra-charge:", error);
    return { success: false, error: error.message || "Failed to issue contra-charge." };
  }
}

export async function agreeContraCharge(formData: {
  chargeId: string;
  subcontractorRepresentative: string;
  remarks?: string;
}) {
  try {
    const perm = await requireModulePermission(undefined, "CONTRACTS", "UPDATE", "CON_MANAGE_VARIATIONS");
    if (!perm.allowed) {
      return { success: false, error: perm.message || "Permission Denied: Unauthorized to agree contra-charge." };
    }

    const existing = await prisma.subcontractorContraCharge.findUnique({
      where: { id: formData.chargeId },
      include: { subContractor: true },
    });
    if (!existing) return { success: false, error: "Contra-charge not found." };

    const access = await requireProjectTaskAccess(perm.userId || "", existing.projectId, "SUBCONTRACTORS");
    if (!access.allowed) {
      return { success: false, error: access.message || "Access Restricted: You lack SUBCONTRACTORS clearance for this project." };
    }

    const updated = await prisma.subcontractorContraCharge.update({
      where: { id: formData.chargeId },
      data: {
        status: "AGREED",
        subcontractorRepresentative: formData.subcontractorRepresentative,
        agreedDate: new Date(),
        remarks: formData.remarks
          ? `${existing.remarks || ""}\nAgreement Note: ${formData.remarks}`.trim()
          : existing.remarks,
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "UPDATE",
        entity: "SubcontractorContraCharge",
        entityId: updated.id,
        changes: {
          summary: `Subcontractor representative ${formData.subcontractorRepresentative} agreed to Contra-Charge ${existing.chargeRef} (${Number(existing.totalChargeAmount).toLocaleString()} ETB).`,
          status: "AGREED",
          representative: formData.subcontractorRepresentative,
        },
      },
    });

    revalidatePath("/contracts/contra-charges");
    return { success: true, record: updated };
  } catch (error: any) {
    console.error("Error agreeing contra-charge:", error);
    return { success: false, error: error.message || "Failed to agree contra-charge." };
  }
}

export async function deductFromIPC(formData: {
  chargeId: string;
  ipcReference: string;
  remarks?: string;
}) {
  try {
    const perm = await requireModulePermission(undefined, "CONTRACTS", "UPDATE", "CON_MANAGE_VARIATIONS");
    if (!perm.allowed) {
      return { success: false, error: perm.message || "Permission Denied: Unauthorized to agree contra-charge." };
    }

    const existing = await prisma.subcontractorContraCharge.findUnique({
      where: { id: formData.chargeId },
      include: { subContractor: true },
    });
    if (!existing) return { success: false, error: "Contra-charge not found." };

    const access = await requireProjectTaskAccess(perm.userId || "", existing.projectId, "SUBCONTRACTORS");
    if (!access.allowed) {
      return { success: false, error: access.message || "Access Restricted: You lack SUBCONTRACTORS clearance for this project." };
    }

    const updated = await prisma.subcontractorContraCharge.update({
      where: { id: formData.chargeId },
      data: {
        status: "DEDUCTED_FROM_IPC",
        deductedFromIpcRef: formData.ipcReference,
        remarks: formData.remarks
          ? `${existing.remarks || ""}\nDeduction Note: ${formData.remarks}`.trim()
          : existing.remarks,
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "UPDATE",
        entity: "SubcontractorContraCharge",
        entityId: updated.id,
        changes: {
          summary: `Contra-Charge ${existing.chargeRef} (${Number(existing.totalChargeAmount).toLocaleString()} ETB) deducted from ${formData.ipcReference} for ${existing.subContractor.name}.`,
          deductedFromIpcRef: formData.ipcReference,
          status: "DEDUCTED_FROM_IPC",
        },
      },
    });

    revalidatePath("/contracts/contra-charges");
    return { success: true, record: updated };
  } catch (error: any) {
    console.error("Error recording IPC deduction:", error);
    return { success: false, error: error.message || "Failed to record IPC deduction." };
  }
}

export async function disputeContraCharge(formData: {
  chargeId: string;
  disputeNotes: string;
}) {
  try {
    const perm = await requireModulePermission(undefined, "CONTRACTS", "UPDATE", "CON_MANAGE_VARIATIONS");
    if (!perm.allowed) {
      return { success: false, error: perm.message || "Permission Denied: Unauthorized to dispute contra-charge." };
    }

    const existing = await prisma.subcontractorContraCharge.findUnique({
      where: { id: formData.chargeId },
    });
    if (!existing) return { success: false, error: "Contra-charge not found." };

    const access = await requireProjectTaskAccess(perm.userId || "", existing.projectId, "SUBCONTRACTORS");
    if (!access.allowed) {
      return { success: false, error: access.message || "Access Restricted: You lack SUBCONTRACTORS clearance for this project." };
    }

    const updated = await prisma.subcontractorContraCharge.update({
      where: { id: formData.chargeId },
      data: {
        status: "DISPUTED",
        disputeNotes: formData.disputeNotes,
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "UPDATE",
        entity: "SubcontractorContraCharge",
        entityId: updated.id,
        changes: {
          summary: `Contra-Charge ${existing.chargeRef} marked DISPUTED: ${formData.disputeNotes}`,
          status: "DISPUTED",
        },
      },
    });

    revalidatePath("/contracts/contra-charges");
    return { success: true, record: updated };
  } catch (error: any) {
    console.error("Error disputing contra-charge:", error);
    return { success: false, error: error.message || "Failed to dispute contra-charge." };
  }
}

export async function cancelContraCharge(formData: {
  chargeId: string;
  reason: string;
}) {
  try {
    const perm = await requireModulePermission(undefined, "CONTRACTS", "UPDATE", "CON_MANAGE_VARIATIONS");
    if (!perm.allowed) {
      return { success: false, error: perm.message || "Permission Denied: Unauthorized to cancel contra-charge." };
    }

    const existing = await prisma.subcontractorContraCharge.findUnique({
      where: { id: formData.chargeId },
    });
    if (!existing) return { success: false, error: "Contra-charge not found." };

    const access = await requireProjectTaskAccess(perm.userId || "", existing.projectId, "SUBCONTRACTORS");
    if (!access.allowed) {
      return { success: false, error: access.message || "Access Restricted: You lack SUBCONTRACTORS clearance for this project." };
    }

    const updated = await prisma.subcontractorContraCharge.update({
      where: { id: formData.chargeId },
      data: {
        status: "CANCELLED",
        remarks: `${existing.remarks || ""}\nCancelled Reason: ${formData.reason}`.trim(),
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "UPDATE",
        entity: "SubcontractorContraCharge",
        entityId: updated.id,
        changes: {
          summary: `Cancelled Contra-Charge ${existing.chargeRef}: ${formData.reason}`,
          status: "CANCELLED",
        },
      },
    });

    revalidatePath("/contracts/contra-charges");
    return { success: true, record: updated };
  } catch (error: any) {
    console.error("Error cancelling contra-charge:", error);
    return { success: false, error: error.message || "Failed to cancel contra-charge." };
  }
}

export async function deleteContraCharge(chargeId: string) {
  try {
    const perm = await requireModulePermission(undefined, "CONTRACTS", "DELETE", "CON_MANAGE_VARIATIONS");
    if (!perm.allowed) {
      return { success: false, error: perm.message || "Permission Denied: Unauthorized to delete contra-charge." };
    }

    const existing = await prisma.subcontractorContraCharge.findUnique({
      where: { id: chargeId },
      include: { subContractor: true },
    });
    if (!existing) return { success: false, error: "Contra-charge not found." };

    const access = await requireProjectTaskAccess(perm.userId || "", existing.projectId, "SUBCONTRACTORS");
    if (!access.allowed) {
      return { success: false, error: access.message || "Access Restricted: You lack SUBCONTRACTORS clearance for this project." };
    }

    if (existing.status === "DEDUCTED_FROM_IPC") {
      return {
        success: false,
        error: `Cannot delete contra-charge already deducted from IPC (${existing.deductedFromIpcRef || "IPC"}). Reverse the IPC deduction before deleting.`,
      };
    }

    await prisma.subcontractorContraCharge.delete({
      where: { id: chargeId },
    });

    await prisma.auditLog.create({
      data: {
        action: "DELETE",
        entity: "SubcontractorContraCharge",
        entityId: chargeId,
        changes: {
          summary: `Deleted Contra-Charge ${existing.chargeRef} (${Number(existing.totalChargeAmount).toLocaleString()} ETB) for ${existing.subContractor?.name || "Subcontractor"}.`,
          chargeRef: existing.chargeRef,
          totalChargeAmount: existing.totalChargeAmount,
        },
      },
    });

    revalidatePath("/contracts/contra-charges");
    return { success: true };
  } catch (error: any) {
    console.error("Error deleting contra-charge:", error);
    return { success: false, error: error.message || "Failed to delete contra-charge." };
  }
}

"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { requireModulePermission } from "@/lib/permissions";
import { requireProjectTaskAccess } from "@/lib/projectAccess";
import {
  validateFormData,
  CreateContractSchema,
  UpdateContractSchema,
  RecordVariationOrderSchema,
} from "@/lib/validation";

export async function createContract(formData: FormData): Promise<{ success: boolean; message?: string }> {
  try {
    const perm = await requireModulePermission(undefined, "CONTRACTS", "CREATE", "CON_MANAGE_VARIATIONS");
    if (!perm.allowed) {
      return { success: false, message: perm.message };
    }

    const validation = validateFormData(CreateContractSchema, formData);
    if (!validation.success) {
      return { success: false, message: validation.error };
    }

    const {
      contractNo: rawContractNo,
      title,
      clientName,
      contractType,
      projectId,
      contractValue,
      signingDate: signingDateStr,
      startDate: startDateStr,
      completionDate: completionDateStr,
      clientTin,
      clientContact,
      consultantName,
      advancePayment,
      advancePaymentCpo,
      retentionPercent = 5.0,
      performanceBondNo,
      performanceBondExpiry: performanceBondExpiryStr,
      scopeDescription,
      status = "ACTIVE",
    } = validation.data;

    let contractNo = rawContractNo;
    const signingDate = signingDateStr ? new Date(signingDateStr) : new Date();
    const startDate = startDateStr ? new Date(startDateStr) : null;
    const completionDate = completionDateStr ? new Date(completionDateStr) : null;
    const performanceBondExpiry = performanceBondExpiryStr ? new Date(performanceBondExpiryStr) : null;

    if (!contractNo) {
      const year = new Date().getFullYear();
      const count = await prisma.contract.count();
      contractNo = `CON-${year}-${String(count + 1).padStart(3, "0")}`;
    }

    if (projectId) {
      const taskAccess = await requireProjectTaskAccess(perm.userId || "", projectId, "VIEW_FINANCIALS");
      if (!taskAccess.allowed) {
        return { success: false, message: taskAccess.message };
      }
    }

    const contract = await prisma.contract.create({
      data: {
        contractNo,
        title,
        clientName,
        contractType,
        projectId,
        contractValue,
        revisedValue: contractValue,
        signingDate,
        startDate,
        completionDate,
        revisedCompletionDate: completionDate,
        clientTin,
        clientContact,
        consultantName,
        advancePayment,
        advancePaymentCpo,
        retentionPercent,
        performanceBondNo,
        performanceBondExpiry,
        scopeDescription,
        status,
      },
      include: { project: true },
    });

    await prisma.auditLog.create({
      data: {
        action: "CREATE_CONTRACT",
        entity: "Contract",
        entityId: contract.id,
        changes: {
          contractNo,
          title,
          clientName,
          contractValue,
          contractType,
          projectName: contract.project?.name || null,
        },
      },
    });

    revalidatePath("/contracts");
    if (projectId) {
      revalidatePath(`/projects/${projectId}`);
    }
    return { success: true, message: `Contract ${contractNo} created successfully.` };
  } catch (error: any) {
    console.error("Error creating contract:", error);
    return { success: false, message: error.message || "Failed to create contract." };
  }
}

export async function updateContract(formData: FormData): Promise<{ success: boolean; message?: string }> {
  try {
    const perm = await requireModulePermission(undefined, "CONTRACTS", "UPDATE", "CON_MANAGE_VARIATIONS");
    if (!perm.allowed) {
      return { success: false, message: perm.message };
    }

    const validation = validateFormData(UpdateContractSchema, formData);
    if (!validation.success) {
      return { success: false, message: validation.error };
    }

    const {
      contractId,
      title,
      clientName,
      contractType,
      projectId,
      contractValue: rawContractValue,
      signingDate: signingDateStr,
      startDate: startDateStr,
      completionDate: completionDateStr,
      clientTin,
      clientContact,
      consultantName,
      advancePayment: rawAdvancePayment,
      advancePaymentCpo,
      retentionPercent: rawRetentionPercent,
      performanceBondNo,
      scopeDescription,
      status = "ACTIVE",
    } = validation.data;

    const existing = await prisma.contract.findUnique({
      where: { id: contractId },
      include: { variationOrders: true },
    });

    if (!existing) {
      return { success: false, message: "Contract not found." };
    }

    const targetProjId = projectId || existing.projectId;
    if (targetProjId) {
      const taskAccess = await requireProjectTaskAccess(perm.userId || "", targetProjId, "VIEW_FINANCIALS");
      if (!taskAccess.allowed) {
        return { success: false, message: taskAccess.message };
      }
    }

    const contractValue = rawContractValue != null ? rawContractValue : Number(existing.contractValue);
    const advancePayment = rawAdvancePayment != null ? rawAdvancePayment : (existing.advancePayment ? Number(existing.advancePayment) : null);
    const retentionPercent = rawRetentionPercent != null ? rawRetentionPercent : (existing.retentionPercent ? Number(existing.retentionPercent) : 5.0);

    const approvedVOSum = existing.variationOrders
      .filter((v) => v.status === "APPROVED")
      .reduce((acc, v) => acc + Number(v.amount), 0);

    const totalEotDays = existing.variationOrders
      .filter((v) => v.status === "APPROVED")
      .reduce((acc, v) => acc + v.eotDays, 0);

    const completionDate = completionDateStr ? new Date(completionDateStr) : existing.completionDate;
    let revisedCompletionDate = completionDate;
    if (completionDate && totalEotDays > 0) {
      revisedCompletionDate = new Date(completionDate.getTime() + totalEotDays * 86400000);
    }

    const updated = await prisma.contract.update({
      where: { id: contractId },
      data: {
        title,
        clientName,
        contractType,
        projectId,
        contractValue,
        revisedValue: contractValue + approvedVOSum,
        signingDate: signingDateStr ? new Date(signingDateStr) : existing.signingDate,
        startDate: startDateStr ? new Date(startDateStr) : existing.startDate,
        completionDate,
        revisedCompletionDate,
        clientTin,
        clientContact,
        consultantName,
        advancePayment,
        advancePaymentCpo,
        retentionPercent,
        performanceBondNo,
        scopeDescription,
        status,
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "UPDATE_CONTRACT",
        entity: "Contract",
        entityId: contractId,
        changes: {
          contractNo: updated.contractNo,
          title,
          clientName,
          contractValue,
          status,
        },
      },
    });

    revalidatePath("/contracts");
    if (projectId) revalidatePath(`/projects/${projectId}`);
    return { success: true, message: `Contract ${updated.contractNo} updated successfully.` };
  } catch (error: any) {
    console.error("Error updating contract:", error);
    return { success: false, message: error.message || "Failed to update contract." };
  }
}

export async function recordVariationOrder(formData: FormData): Promise<{ success: boolean; message?: string }> {
  try {
    const perm = await requireModulePermission(undefined, "CONTRACTS", "CREATE", "CON_MANAGE_VARIATIONS");
    if (!perm.allowed) {
      return { success: false, message: perm.message };
    }

    const validation = validateFormData(RecordVariationOrderSchema, formData);
    if (!validation.success) {
      return { success: false, message: validation.error };
    }

    const {
      contractId,
      voNumber: rawVoNumber,
      title,
      description,
      amount,
      eotDays = 0,
      approvalDate: approvalDateStr,
      approvedBy,
      justification,
      status = "APPROVED",
    } = validation.data;

    const contract = await prisma.contract.findUnique({
      where: { id: contractId },
      include: { variationOrders: true },
    });

    if (!contract) {
      return { success: false, message: "Associated contract not found." };
    }

    if (contract.projectId) {
      const taskAccess = await requireProjectTaskAccess(perm.userId || "", contract.projectId, "VIEW_FINANCIALS");
      if (!taskAccess.allowed) {
        return { success: false, message: taskAccess.message };
      }
    }

    let voNumber = rawVoNumber;
    if (!voNumber) {
      const voCount = contract.variationOrders.length;
      voNumber = `VO-${String(voCount + 1).padStart(3, "0")}`;
    }

    const approvalDate = approvalDateStr ? new Date(approvalDateStr) : new Date();

    const vo = await prisma.variationOrder.create({
      data: {
        contractId,
        voNumber,
        title: title || `Variation Order ${voNumber}`,
        description,
        amount,
        eotDays: eotDays ?? undefined,
        approvalDate,
        approvedBy: approvedBy || "Supervising Engineer",
        status,
        justification,
      },
    });

    // Update parent contract revised sum and revised completion date
    if (status === "APPROVED") {
      const allApproved = [...contract.variationOrders.filter((v) => v.status === "APPROVED"), vo];
      const newVOSum = allApproved.reduce((acc, v) => acc + Number(v.amount), 0);
      const totalEot = allApproved.reduce((acc, v) => acc + v.eotDays, 0);

      const baseValue = Number(contract.contractValue);
      const newRevisedValue = baseValue + newVOSum;

      let newRevisedCompletion = contract.completionDate;
      if (contract.completionDate && totalEot > 0) {
        newRevisedCompletion = new Date(contract.completionDate.getTime() + totalEot * 86400000);
      }

      await prisma.contract.update({
        where: { id: contractId },
        data: {
          revisedValue: newRevisedValue,
          revisedCompletionDate: newRevisedCompletion,
        },
      });
    }

    await prisma.auditLog.create({
      data: {
        action: "RECORD_VARIATION_ORDER",
        entity: "VariationOrder",
        entityId: vo.id,
        changes: {
          contractNo: contract.contractNo,
          voNumber,
          title: title || `Variation Order ${voNumber}`,
          amount,
          eotDays,
          approvedBy,
          fidicClause: "FIDIC Red Book Clause 13.1 & 13.3",
        },
      },
    });

    revalidatePath("/contracts");
    if (contract.projectId) {
      revalidatePath(`/projects/${contract.projectId}`);
      revalidatePath(`/projects/${contract.projectId}/closure`);
    }
    return { success: true, message: `Variation Order ${voNumber} (+ETB ${amount.toLocaleString()}) recorded successfully.` };
  } catch (error: any) {
    console.error("Error recording variation order:", error);
    return { success: false, message: error.message || "Failed to record variation order." };
  }
}

export async function toggleContractStatus(
  contractId: string,
  newStatus: "ACTIVE" | "PENDING_SIGNING" | "ON_HOLD" | "COMPLETED" | "TERMINATED"
): Promise<{ success: boolean; message?: string }> {
  try {
    const perm = await requireModulePermission(undefined, "CONTRACTS", "UPDATE", "CON_MANAGE_VARIATIONS");
    if (!perm.allowed) {
      return { success: false, message: perm.message };
    }

    const validStatuses = ["ACTIVE", "PENDING_SIGNING", "ON_HOLD", "COMPLETED", "TERMINATED"];
    if (!contractId || !newStatus || !validStatuses.includes(newStatus)) {
      return { success: false, message: "Valid contract ID and status are required." };
    }

    const existing = await prisma.contract.findUnique({
      where: { id: contractId },
      select: { projectId: true },
    });
    if (existing?.projectId) {
      const taskAccess = await requireProjectTaskAccess(perm.userId || "", existing.projectId, "VIEW_FINANCIALS");
      if (!taskAccess.allowed) {
        return { success: false, message: taskAccess.message };
      }
    }

    const contract = await prisma.contract.update({
      where: { id: contractId },
      data: { status: newStatus },
    });

    await prisma.auditLog.create({
      data: {
        action: "TOGGLE_CONTRACT_STATUS",
        entity: "Contract",
        entityId: contractId,
        changes: {
          contractNo: contract.contractNo,
          newStatus,
        },
      },
    });

    revalidatePath("/contracts");
    if (contract.projectId) {
      revalidatePath(`/projects/${contract.projectId}`);
    }
    return { success: true, message: `Contract ${contract.contractNo} status updated to ${newStatus}.` };
  } catch (error: any) {
    console.error("Error toggling contract status:", error);
    return { success: false, message: error.message || "Failed to update status." };
  }
}

export async function deleteVariationOrder(
  voId: string,
  contractId: string
): Promise<{ success: boolean; message?: string }> {
  try {
    const perm = await requireModulePermission(undefined, "CONTRACTS", "DELETE", "CON_MANAGE_VARIATIONS");
    if (!perm.allowed) {
      return { success: false, message: perm.message };
    }

    if (!voId || !contractId) {
      return { success: false, message: "Variation Order ID and Contract ID are required." };
    }

    const contractCheck = await prisma.contract.findUnique({
      where: { id: contractId },
      select: { projectId: true },
    });
    if (contractCheck?.projectId) {
      const taskAccess = await requireProjectTaskAccess(perm.userId || "", contractCheck.projectId, "VIEW_FINANCIALS");
      if (!taskAccess.allowed) {
        return { success: false, message: taskAccess.message };
      }
    }

    const vo = await prisma.variationOrder.delete({
      where: { id: voId },
    });

    // Recompute contract revised sum
    const remainingVOs = await prisma.variationOrder.findMany({
      where: { contractId, status: "APPROVED" },
    });

    const contract = await prisma.contract.findUnique({
      where: { id: contractId },
    });

    if (contract) {
      const voSum = remainingVOs.reduce((acc, v) => acc + Number(v.amount), 0);
      const totalEot = remainingVOs.reduce((acc, v) => acc + v.eotDays, 0);
      const baseVal = Number(contract.contractValue);

      let newRevCompletion = contract.completionDate;
      if (contract.completionDate && totalEot > 0) {
        newRevCompletion = new Date(contract.completionDate.getTime() + totalEot * 86400000);
      }

      await prisma.contract.update({
        where: { id: contractId },
        data: {
          revisedValue: baseVal + voSum,
          revisedCompletionDate: newRevCompletion,
        },
      });
    }

    await prisma.auditLog.create({
      data: {
        action: "DELETE_VARIATION_ORDER",
        entity: "VariationOrder",
        entityId: voId,
        changes: {
          voNumber: vo.voNumber,
          amount: Number(vo.amount),
        },
      },
    });

    revalidatePath("/contracts");
    return { success: true, message: `Variation Order ${vo.voNumber} removed.` };
  } catch (error: any) {
    console.error("Error deleting variation order:", error);
    return { success: false, message: error.message || "Failed to delete variation order." };
  }
}

export async function deleteContract(
  id: string
): Promise<{ success: boolean; message?: string }> {
  try {
    const perm = await requireModulePermission(undefined, "CONTRACTS", "DELETE", "CON_MANAGE_VARIATIONS");
    if (!perm.allowed) {
      return { success: false, message: perm.message };
    }

    if (!id || typeof id !== "string") {
      return { success: false, message: "Valid Contract ID is required." };
    }

    const contract = await prisma.contract.findUnique({
      where: { id },
      include: {
        variationOrders: true,
        bankGuarantees: true,
        clientInvoices: true,
      },
    });

    if (!contract) {
      return { success: false, message: "Contract record not found." };
    }

    if (contract.projectId) {
      const taskAccess = await requireProjectTaskAccess(perm.userId || "", contract.projectId, "VIEW_FINANCIALS");
      if (!taskAccess.allowed) {
        return { success: false, message: taskAccess.message };
      }
    }

    if (
      contract.variationOrders.length > 0 ||
      contract.bankGuarantees.length > 0 ||
      contract.clientInvoices.length > 0
    ) {
      return {
        success: false,
        message: `Cannot delete contract ${contract.contractNo}: It has linked variation orders (${contract.variationOrders.length}), bank guarantees (${contract.bankGuarantees.length}), or client billing invoices (${contract.clientInvoices.length}).`,
      };
    }

    await prisma.contract.delete({ where: { id } });

    await prisma.auditLog.create({
      data: {
        action: "DELETE_CONTRACT",
        entity: "Contract",
        entityId: id,
        changes: {
          contractNo: contract.contractNo,
          title: contract.title,
          contractValue: Number(contract.contractValue),
        },
      },
    });

    revalidatePath("/contracts");
    if (contract.projectId) {
      revalidatePath(`/projects/${contract.projectId}`);
    }
    return { success: true, message: `Contract ${contract.contractNo} deleted successfully.` };
  } catch (error: any) {
    console.error("Error deleting contract:", error);
    return { success: false, message: error.message || "Failed to delete contract." };
  }
}

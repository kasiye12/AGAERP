"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";

export async function createContract(formData: FormData): Promise<{ success: boolean; message?: string }> {
  try {
    let contractNo = (formData.get("contractNo") as string)?.trim();
    const title = (formData.get("title") as string)?.trim();
    const clientName = (formData.get("clientName") as string)?.trim();
    const contractType = (formData.get("contractType") as string) || "PRIME_CONTRACT";
    const projectId = (formData.get("projectId") as string)?.trim() || null;
    const contractValueStr = formData.get("contractValue") as string;
    const signingDateStr = formData.get("signingDate") as string;
    const startDateStr = formData.get("startDate") as string;
    const completionDateStr = formData.get("completionDate") as string;
    const clientTin = (formData.get("clientTin") as string)?.trim() || null;
    const clientContact = (formData.get("clientContact") as string)?.trim() || null;
    const consultantName = (formData.get("consultantName") as string)?.trim() || null;
    const advancePaymentStr = formData.get("advancePayment") as string;
    const advancePaymentCpo = (formData.get("advancePaymentCpo") as string)?.trim() || null;
    const retentionPercentStr = formData.get("retentionPercent") as string;
    const performanceBondNo = (formData.get("performanceBondNo") as string)?.trim() || null;
    const performanceBondExpiryStr = formData.get("performanceBondExpiry") as string;
    const scopeDescription = (formData.get("scopeDescription") as string)?.trim() || null;
    const status = (formData.get("status") as string) || "ACTIVE";

    if (!title || !clientName || !contractValueStr) {
      return { success: false, message: "Contract title, client name, and contract value are required." };
    }

    const contractValue = parseFloat(contractValueStr);
    const advancePayment = advancePaymentStr ? parseFloat(advancePaymentStr) : null;
    const retentionPercent = retentionPercentStr ? parseFloat(retentionPercentStr) : 5.0;

    const signingDate = signingDateStr ? new Date(signingDateStr) : new Date();
    const startDate = startDateStr ? new Date(startDateStr) : null;
    const completionDate = completionDateStr ? new Date(completionDateStr) : null;
    const performanceBondExpiry = performanceBondExpiryStr ? new Date(performanceBondExpiryStr) : null;

    if (!contractNo) {
      const year = new Date().getFullYear();
      const count = await prisma.contract.count();
      contractNo = `CON-${year}-${String(count + 1).padStart(3, "0")}`;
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
    const contractId = (formData.get("contractId") as string)?.trim();
    const title = (formData.get("title") as string)?.trim();
    const clientName = (formData.get("clientName") as string)?.trim();
    const contractType = (formData.get("contractType") as string) || "PRIME_CONTRACT";
    const projectId = (formData.get("projectId") as string)?.trim() || null;
    const contractValueStr = formData.get("contractValue") as string;
    const signingDateStr = formData.get("signingDate") as string;
    const startDateStr = formData.get("startDate") as string;
    const completionDateStr = formData.get("completionDate") as string;
    const clientTin = (formData.get("clientTin") as string)?.trim() || null;
    const clientContact = (formData.get("clientContact") as string)?.trim() || null;
    const consultantName = (formData.get("consultantName") as string)?.trim() || null;
    const advancePaymentStr = formData.get("advancePayment") as string;
    const advancePaymentCpo = (formData.get("advancePaymentCpo") as string)?.trim() || null;
    const retentionPercentStr = formData.get("retentionPercent") as string;
    const performanceBondNo = (formData.get("performanceBondNo") as string)?.trim() || null;
    const scopeDescription = (formData.get("scopeDescription") as string)?.trim() || null;
    const status = (formData.get("status") as string) || "ACTIVE";

    if (!contractId || !title || !clientName) {
      return { success: false, message: "Contract ID, title, and client name are required." };
    }

    const existing = await prisma.contract.findUnique({
      where: { id: contractId },
      include: { variationOrders: true },
    });

    if (!existing) {
      return { success: false, message: "Contract not found." };
    }

    const contractValue = contractValueStr ? parseFloat(contractValueStr) : Number(existing.contractValue);
    const advancePayment = advancePaymentStr ? parseFloat(advancePaymentStr) : (existing.advancePayment ? Number(existing.advancePayment) : null);
    const retentionPercent = retentionPercentStr ? parseFloat(retentionPercentStr) : (existing.retentionPercent ? Number(existing.retentionPercent) : 5.0);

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
    const contractId = (formData.get("contractId") as string)?.trim();
    let voNumber = (formData.get("voNumber") as string)?.trim();
    const title = (formData.get("title") as string)?.trim();
    const description = (formData.get("description") as string)?.trim();
    const amountStr = formData.get("amount") as string;
    const eotDaysStr = formData.get("eotDays") as string;
    const approvalDateStr = formData.get("approvalDate") as string;
    const approvedBy = (formData.get("approvedBy") as string)?.trim();
    const justification = (formData.get("justification") as string)?.trim() || null;
    const status = (formData.get("status") as string) || "APPROVED";

    if (!contractId || !title || !description || !amountStr || !approvedBy) {
      return { success: false, message: "Contract, title, description, amount, and approving engineer are required." };
    }

    const contract = await prisma.contract.findUnique({
      where: { id: contractId },
      include: { variationOrders: true },
    });

    if (!contract) {
      return { success: false, message: "Associated contract not found." };
    }

    if (!voNumber) {
      const voCount = contract.variationOrders.length;
      voNumber = `VO-${String(voCount + 1).padStart(3, "0")}`;
    }

    const amount = parseFloat(amountStr);
    const eotDays = eotDaysStr ? parseInt(eotDaysStr, 10) : 0;
    const approvalDate = approvalDateStr ? new Date(approvalDateStr) : new Date();

    const vo = await prisma.variationOrder.create({
      data: {
        contractId,
        voNumber,
        title,
        description,
        amount,
        eotDays,
        approvalDate,
        approvedBy,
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
          title,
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

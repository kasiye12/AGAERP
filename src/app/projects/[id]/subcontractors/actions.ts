"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";

export async function registerSubContractor(formData: FormData): Promise<{ success: boolean; message?: string }> {
  try {
    const projectId = (formData.get("projectId") as string)?.trim();
    const name = (formData.get("name") as string)?.trim();
    const trade = (formData.get("trade") as string)?.trim();
    const agreementDateStr = formData.get("agreementDate") as string;
    const contractSumStr = formData.get("contractSum") as string;
    const tinNumber = (formData.get("tinNumber") as string)?.trim() || null;
    const contactPerson = (formData.get("contactPerson") as string)?.trim() || null;
    const contactPhone = (formData.get("contactPhone") as string)?.trim() || null;
    const status = (formData.get("status") as string) || "ACTIVE";
    const performanceRatingStr = formData.get("performanceRating") as string;
    const adequateManpower = formData.get("adequateManpower") === "true" || formData.get("adequateManpower") === "on";
    const qualityOfWork = (formData.get("qualityOfWork") as string) || "GOOD";
    const evaluationNotes = (formData.get("evaluationNotes") as string)?.trim() || null;

    if (!projectId || !name || !trade) {
      return { success: false, message: "Project ID, subcontractor name, and trade specialization are required." };
    }

    const agreementDate = agreementDateStr ? new Date(agreementDateStr) : new Date();
    const agreementNo = (formData.get("agreementNo") as string)?.trim() || null;
    const vatNumber = (formData.get("vatNumber") as string)?.trim() || null;
    const contractSum = contractSumStr ? parseFloat(contractSumStr) : null;
    const advancePayment = formData.get("advancePayment") ? parseFloat(formData.get("advancePayment") as string) : 0;
    const advanceRecoveryRate = formData.get("advanceRecoveryRate") ? parseFloat(formData.get("advanceRecoveryRate") as string) : 20.0;
    const retentionRate = formData.get("retentionRate") ? parseFloat(formData.get("retentionRate") as string) : 5.0;
    const performanceRating = performanceRatingStr ? parseInt(performanceRatingStr, 10) : 4;

    const subContractor = await prisma.subContractor.create({
      data: {
        projectId,
        name,
        trade,
        agreementNo,
        agreementDate,
        contractSum,
        tinNumber,
        vatNumber,
        advancePayment,
        advanceRecoveryRate,
        retentionRate,
        contactPerson,
        contactPhone,
        status,
        performanceRating,
        adequateManpower,
        qualityOfWork,
        evaluationNotes,
      },
      include: { project: true },
    });

    await prisma.auditLog.create({
      data: {
        action: "REGISTER_SUBCONTRACTOR",
        entity: "SubContractor",
        entityId: subContractor.id,
        changes: {
          name,
          trade,
          agreementNo,
          projectName: subContractor.project.name,
          contractSum,
          advancePayment,
          advanceRecoveryRate,
          retentionRate,
          tinNumber,
          vatNumber,
          status,
        },
      },
    });

    revalidatePath(`/projects/${projectId}/subcontractors`);
    revalidatePath(`/projects/${projectId}`);
    return { success: true, message: `Subcontractor "${name}" registered successfully.` };
  } catch (error: any) {
    console.error("Error registering subcontractor:", error);
    return { success: false, message: error.message || "Failed to register subcontractor." };
  }
}

export async function updateSubContractorAgreement(formData: FormData): Promise<{ success: boolean; message?: string }> {
  try {
    const subContractorId = (formData.get("subContractorId") as string)?.trim();
    const projectId = (formData.get("projectId") as string)?.trim();
    const name = (formData.get("name") as string)?.trim();
    const trade = (formData.get("trade") as string)?.trim();
    const agreementNo = (formData.get("agreementNo") as string)?.trim() || null;
    const tinNumber = (formData.get("tinNumber") as string)?.trim() || null;
    const vatNumber = (formData.get("vatNumber") as string)?.trim() || null;
    const contractSumStr = formData.get("contractSum") as string;
    const advancePaymentStr = formData.get("advancePayment") as string;
    const advanceRecoveryRateStr = formData.get("advanceRecoveryRate") as string;
    const retentionRateStr = formData.get("retentionRate") as string;
    const contactPerson = (formData.get("contactPerson") as string)?.trim() || null;
    const contactPhone = (formData.get("contactPhone") as string)?.trim() || null;

    if (!subContractorId) {
      return { success: false, message: "Subcontractor ID is required." };
    }

    const contractSum = contractSumStr ? parseFloat(contractSumStr) : null;
    const advancePayment = advancePaymentStr ? parseFloat(advancePaymentStr) : 0;
    const advanceRecoveryRate = advanceRecoveryRateStr ? parseFloat(advanceRecoveryRateStr) : 20.0;
    const retentionRate = retentionRateStr ? parseFloat(retentionRateStr) : 5.0;

    const updated = await prisma.subContractor.update({
      where: { id: subContractorId },
      data: {
        ...(name ? { name } : {}),
        ...(trade ? { trade } : {}),
        agreementNo,
        tinNumber,
        vatNumber,
        contractSum,
        advancePayment,
        advanceRecoveryRate,
        retentionRate,
        contactPerson,
        contactPhone,
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "UPDATE_SUBCONTRACTOR_AGREEMENT",
        entity: "SubContractor",
        entityId: subContractorId,
        changes: {
          name: updated.name,
          agreementNo,
          contractSum,
          advancePayment,
          advanceRecoveryRate,
          retentionRate,
        },
      },
    });

    if (projectId) {
      revalidatePath(`/projects/${projectId}/subcontractors`);
    }
    return { success: true, message: `Agreement terms for "${updated.name}" updated successfully.` };
  } catch (error: any) {
    console.error("Error updating subcontractor agreement:", error);
    return { success: false, message: error.message || "Failed to update subcontractor agreement." };
  }
}

export async function rateSubContractorPerformance(formData: FormData): Promise<{ success: boolean; message?: string }> {
  try {
    const subContractorId = (formData.get("subContractorId") as string)?.trim();
    const projectId = (formData.get("projectId") as string)?.trim();
    const performanceRatingStr = formData.get("performanceRating") as string;
    const adequateManpower = formData.get("adequateManpower") === "true" || formData.get("adequateManpower") === "on";
    const qualityOfWork = (formData.get("qualityOfWork") as string) || "GOOD";
    const evaluationNotes = (formData.get("evaluationNotes") as string)?.trim() || null;

    if (!subContractorId) {
      return { success: false, message: "Subcontractor ID is required." };
    }

    const performanceRating = performanceRatingStr ? parseInt(performanceRatingStr, 10) : 4;

    const updated = await prisma.subContractor.update({
      where: { id: subContractorId },
      data: {
        performanceRating,
        adequateManpower,
        qualityOfWork,
        evaluationNotes,
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "RATE_SUBCONTRACTOR_PERFORMANCE",
        entity: "SubContractor",
        entityId: subContractorId,
        changes: {
          subContractorName: updated.name,
          performanceRating,
          adequateManpower,
          qualityOfWork,
        },
      },
    });

    if (projectId) {
      revalidatePath(`/projects/${projectId}/subcontractors`);
    }
    return { success: true, message: `Performance evaluation for "${updated.name}" updated successfully.` };
  } catch (error: any) {
    console.error("Error rating subcontractor:", error);
    return { success: false, message: error.message || "Failed to update performance rating." };
  }
}

export async function toggleSubContractorStatus(
  subContractorId: string,
  projectId: string,
  newStatus: "ACTIVE" | "COMPLETED" | "TERMINATED"
): Promise<{ success: boolean; message?: string }> {
  try {
    const updated = await prisma.subContractor.update({
      where: { id: subContractorId },
      data: { status: newStatus },
    });

    await prisma.auditLog.create({
      data: {
        action: "TOGGLE_SUBCONTRACTOR_STATUS",
        entity: "SubContractor",
        entityId: subContractorId,
        changes: {
          subContractorName: updated.name,
          newStatus,
        },
      },
    });

    revalidatePath(`/projects/${projectId}/subcontractors`);
    return { success: true, message: `Status for "${updated.name}" updated to ${newStatus}.` };
  } catch (error: any) {
    console.error("Error toggling subcontractor status:", error);
    return { success: false, message: error.message || "Failed to update status." };
  }
}

export async function deleteSubContractor(
  subContractorId: string,
  projectId: string
): Promise<{ success: boolean; message?: string }> {
  try {
    const existing = await prisma.subContractor.findUnique({
      where: { id: subContractorId },
      include: { paymentCertificates: true },
    });

    if (!existing) {
      return { success: false, message: "Subcontractor not found." };
    }

    if (existing.paymentCertificates.length > 0) {
      return {
        success: false,
        message: `Cannot delete subcontractor: ${existing.paymentCertificates.length} payment certificate(s) are linked to this record. Terminate status instead.`,
      };
    }

    await prisma.subContractor.delete({
      where: { id: subContractorId },
    });

    await prisma.auditLog.create({
      data: {
        action: "DELETE_SUBCONTRACTOR",
        entity: "SubContractor",
        entityId: subContractorId,
        changes: {
          name: existing.name,
          trade: existing.trade,
        },
      },
    });

    revalidatePath(`/projects/${projectId}/subcontractors`);
    return { success: true, message: `Subcontractor "${existing.name}" removed.` };
  } catch (error: any) {
    console.error("Error deleting subcontractor:", error);
    return { success: false, message: error.message || "Failed to delete subcontractor." };
  }
}

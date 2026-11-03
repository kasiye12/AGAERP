"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { requireProjectTaskAccess } from "@/lib/projectAccess";
import {
  validateFormData,
  RegisterSubContractorSchema,
  UpdateSubContractorAgreementSchema,
} from "@/lib/validation";

export async function registerSubContractor(formData: FormData): Promise<{ success: boolean; message?: string }> {
  try {
    const vResult = validateFormData(RegisterSubContractorSchema, formData);
    if (!vResult.success) {
      return { success: false, message: vResult.error };
    }

    const {
      projectId,
      name,
      trade,
      agreementNo,
      agreementDate: agreementDateStr,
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
    } = vResult.data;

    const agreementDate = agreementDateStr ? new Date(agreementDateStr) : new Date();

    const session = await getServerSession(authOptions);
    const actorId = (session?.user as any)?.id;
    if (actorId && projectId) {
      const access = await requireProjectTaskAccess(actorId, projectId, "SUBCONTRACTORS");
      if (!access.allowed) {
        return { success: false, message: access.message || "Access Restricted: You lack SUBCONTRACTORS clearance for this project." };
      }
    }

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
          projectName: (subContractor as any).project?.name || projectId,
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
    const vResult = validateFormData(UpdateSubContractorAgreementSchema, formData);
    if (!vResult.success) {
      return { success: false, message: vResult.error };
    }

    const {
      subContractorId,
      projectId,
      name,
      trade,
      agreementNo,
      tinNumber,
      vatNumber,
      contractSum,
      advancePayment,
      advanceRecoveryRate,
      retentionRate,
      contactPerson,
      contactPhone,
    } = vResult.data;

    const session = await getServerSession(authOptions);
    const actorId = (session?.user as any)?.id;
    if (actorId && projectId) {
      const access = await requireProjectTaskAccess(actorId, projectId, "SUBCONTRACTORS");
      if (!access.allowed) {
        return { success: false, message: access.message || "Access Restricted: You lack SUBCONTRACTORS clearance for this project." };
      }
    }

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

    const session = await getServerSession(authOptions);
    const actorId = (session?.user as any)?.id;
    if (actorId && projectId) {
      const access = await requireProjectTaskAccess(actorId, projectId, "SUBCONTRACTORS");
      if (!access.allowed) {
        return { success: false, message: access.message || "Access Restricted: You lack SUBCONTRACTORS clearance for this project." };
      }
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
    const session = await getServerSession(authOptions);
    const actorId = (session?.user as any)?.id;
    if (actorId && projectId) {
      const access = await requireProjectTaskAccess(actorId, projectId, "SUBCONTRACTORS");
      if (!access.allowed) {
        return { success: false, message: access.message || "Access Restricted: You lack SUBCONTRACTORS clearance for this project." };
      }
    }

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
    const session = await getServerSession(authOptions);
    const actorId = (session?.user as any)?.id;
    if (actorId && projectId) {
      const access = await requireProjectTaskAccess(actorId, projectId, "SUBCONTRACTORS");
      if (!access.allowed) {
        return { success: false, message: access.message || "Access Restricted: You lack SUBCONTRACTORS clearance for this project." };
      }
    }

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

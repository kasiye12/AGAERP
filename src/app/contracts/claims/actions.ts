"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { requireModulePermission } from "@/lib/permissions";
import { requireProjectTaskAccess } from "@/lib/projectAccess";

export async function getNextClaimNumber(): Promise<string> {
  const currentYear = new Date().getFullYear();
  const count = await prisma.contractClaim.count();
  const nextSeq = String(count + 1).padStart(4, "0");
  return `CLM-${currentYear}-${nextSeq}`;
}

export async function createContractClaim(formData: FormData) {
  try {
    const perm = await requireModulePermission(undefined, "CONTRACTS", "CREATE", "CON_MANAGE_VARIATIONS");
    if (!perm.allowed) {
      return { success: false, error: perm.message };
    }

    const contractId = formData.get("contractId") as string;
    const projectId = formData.get("projectId") as string;

    if (projectId) {
      const taskAccess = await requireProjectTaskAccess(perm.userId || "", projectId, "VIEW_FINANCIALS");
      if (!taskAccess.allowed) {
        return { success: false, error: taskAccess.message };
      }
    }
    const claimTitle = (formData.get("claimTitle") as string)?.trim();
    const clauseReference = (formData.get("clauseReference") as string)?.trim() || "FIDIC Red Book 1999 Cl. 20.1 & 8.4";
    const claimCategory = formData.get("claimCategory") as string;

    const eventStartDateStr = formData.get("eventStartDate") as string;
    const eventEndDateStr = formData.get("eventEndDate") as string;
    const noticeDateStr = formData.get("noticeDate") as string;
    const noticeRef = (formData.get("noticeRef") as string)?.trim() || null;
    const detailedSubmissionDateStr = formData.get("detailedSubmissionDate") as string;

    const eotDaysClaimed = parseInt(formData.get("eotDaysClaimed") as string, 10) || 0;
    const financialAmountClaimed = parseFloat(formData.get("financialAmountClaimed") as string) || 0;

    const justification = (formData.get("justification") as string)?.trim();
    const contemporaryRecords = (formData.get("contemporaryRecords") as string)?.trim() || null;
    const leadClaimEngineer = (formData.get("leadClaimEngineer") as string)?.trim() || "Senior Claims & Contracts Specialist";
    const approvedBy = (formData.get("approvedBy") as string)?.trim() || "Project Director & Legal Counsel";

    if (!contractId || !projectId || !claimTitle || !eventStartDateStr || !noticeDateStr || !justification) {
      return { success: false, error: "Contract, Project, Title, Event Start Date, Notice Date, and Justification are required." };
    }

    const claimNo = await getNextClaimNumber();

    const claim = await prisma.contractClaim.create({
      data: {
        claimNo,
        formCode: "MODEL CL-01",
        docRef: "OF/AGA/CONT/025",
        issueNo: "01 • 2026",
        contractId,
        projectId,
        claimTitle,
        clauseReference,
        claimCategory,
        eventStartDate: new Date(eventStartDateStr),
        eventEndDate: eventEndDateStr ? new Date(eventEndDateStr) : null,
        noticeDate: new Date(noticeDateStr),
        noticeRef,
        detailedSubmissionDate: detailedSubmissionDateStr ? new Date(detailedSubmissionDateStr) : null,
        eotDaysClaimed,
        financialAmountClaimed,
        eotDaysApproved: 0,
        financialAmountApproved: 0.00,
        status: detailedSubmissionDateStr ? "DETAILED_CLAIM_FILED" : "NOTICE_SUBMITTED",
        justification,
        contemporaryRecords,
        leadClaimEngineer,
        approvedBy,
      },
    });

    revalidatePath("/contracts/claims");
    revalidatePath("/contracts");
    return { success: true, id: claim.id, claimNo };
  } catch (err: any) {
    console.error("Error creating contract claim:", err);
    return { success: false, error: err.message || "Failed to create claim record." };
  }
}

export async function addClaimCostItem(formData: FormData) {
  try {
    const perm = await requireModulePermission(undefined, "CONTRACTS", "CREATE", "CON_MANAGE_VARIATIONS");
    if (!perm.allowed) {
      return { success: false, error: perm.message };
    }
    const claimId = formData.get("claimId") as string;

    const claim = await prisma.contractClaim.findUnique({
      where: { id: claimId },
      select: { projectId: true },
    });
    if (claim?.projectId) {
      const taskAccess = await requireProjectTaskAccess(perm.userId || "", claim.projectId, "VIEW_FINANCIALS");
      if (!taskAccess.allowed) {
        return { success: false, error: taskAccess.message };
      }
    }
    const costCategory = formData.get("costCategory") as string;
    const description = (formData.get("description") as string)?.trim();
    const quantity = parseFloat(formData.get("quantity") as string) || 1;
    const unit = (formData.get("unit") as string)?.trim() || "Lump Sum";
    const unitRate = parseFloat(formData.get("unitRate") as string) || 0;
    const remarks = (formData.get("remarks") as string)?.trim() || null;

    if (!claimId || !costCategory || !description || unitRate <= 0) {
      return { success: false, error: "All cost fields with positive rate are required." };
    }

    const claimedTotal = Math.round(quantity * unitRate * 100) / 100;

    await prisma.contractClaimCostItem.create({
      data: {
        claimId,
        costCategory,
        description,
        quantity,
        unit,
        unitRate,
        claimedTotal,
        approvedTotal: 0.00,
        remarks,
      },
    });

    // Update parent claim total financial claimed
    const allCosts = await prisma.contractClaimCostItem.findMany({
      where: { claimId },
    });
    const totalClaimed = allCosts.reduce((s, c) => s + Number(c.claimedTotal), 0);

    await prisma.contractClaim.update({
      where: { id: claimId },
      data: {
        financialAmountClaimed: totalClaimed,
      },
    });

    revalidatePath("/contracts/claims");
    return { success: true };
  } catch (err: any) {
    console.error("Error adding claim cost item:", err);
    return { success: false, error: err.message || "Failed to add cost line item." };
  }
}

export async function updateContractClaim(claimId: string, formData: FormData) {
  try {
    const perm = await requireModulePermission(undefined, "CONTRACTS", "UPDATE", "CON_MANAGE_VARIATIONS");
    if (!perm.allowed) {
      return { success: false, error: perm.message };
    }

    const claim = await prisma.contractClaim.findUnique({
      where: { id: claimId },
      select: { projectId: true },
    });
    if (claim?.projectId) {
      const taskAccess = await requireProjectTaskAccess(perm.userId || "", claim.projectId, "VIEW_FINANCIALS");
      if (!taskAccess.allowed) {
        return { success: false, error: taskAccess.message };
      }
    }
    const claimTitle = (formData.get("claimTitle") as string)?.trim();
    const clauseReference = (formData.get("clauseReference") as string)?.trim();
    const claimCategory = formData.get("claimCategory") as string;
    const eventStartDateStr = formData.get("eventStartDate") as string;
    const eventEndDateStr = formData.get("eventEndDate") as string;
    const noticeDateStr = formData.get("noticeDate") as string;
    const noticeRef = (formData.get("noticeRef") as string)?.trim() || null;
    const detailedSubmissionDateStr = formData.get("detailedSubmissionDate") as string;
    const eotDaysClaimed = parseInt(formData.get("eotDaysClaimed") as string, 10) || 0;
    const financialAmountClaimed = parseFloat(formData.get("financialAmountClaimed") as string) || 0;
    const justification = (formData.get("justification") as string)?.trim();
    const contemporaryRecords = (formData.get("contemporaryRecords") as string)?.trim() || null;

    const updated = await prisma.contractClaim.update({
      where: { id: claimId },
      data: {
        claimTitle: claimTitle || undefined,
        clauseReference: clauseReference || undefined,
        claimCategory: claimCategory || undefined,
        eventStartDate: eventStartDateStr ? new Date(eventStartDateStr) : undefined,
        eventEndDate: eventEndDateStr ? new Date(eventEndDateStr) : null,
        noticeDate: noticeDateStr ? new Date(noticeDateStr) : undefined,
        noticeRef,
        detailedSubmissionDate: detailedSubmissionDateStr ? new Date(detailedSubmissionDateStr) : null,
        eotDaysClaimed,
        financialAmountClaimed,
        justification: justification || undefined,
        contemporaryRecords,
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "UPDATE",
        entity: "ContractClaim",
        entityId: claimId,
        changes: { summary: `Updated claim ${updated.claimNo}.` },
      },
    });

    revalidatePath("/contracts/claims");
    return { success: true };
  } catch (err: any) {
    console.error("Error updating claim:", err);
    return { success: false, error: err.message || "Failed to update claim." };
  }
}

export async function recordEngineerDetermination(formData: FormData) {
  try {
    const perm = await requireModulePermission(undefined, "CONTRACTS", "UPDATE", "CON_MANAGE_VARIATIONS");
    if (!perm.allowed) {
      return { success: false, error: perm.message };
    }
    const claimId = formData.get("claimId") as string;

    const claim = await prisma.contractClaim.findUnique({
      where: { id: claimId },
      select: { projectId: true },
    });
    if (claim?.projectId) {
      const taskAccess = await requireProjectTaskAccess(perm.userId || "", claim.projectId, "VIEW_FINANCIALS");
      if (!taskAccess.allowed) {
        return { success: false, error: taskAccess.message };
      }
    }
    const eotDaysApproved = parseInt(formData.get("eotDaysApproved") as string, 10) || 0;
    const financialAmountApproved = parseFloat(formData.get("financialAmountApproved") as string) || 0;
    const engineerDeterminationRef = (formData.get("engineerDeterminationRef") as string)?.trim();
    const engineerDeterminationNotes = (formData.get("engineerDeterminationNotes") as string)?.trim();
    const status = formData.get("status") as string || "DETERMINED_PARTIAL";

    if (!claimId || !engineerDeterminationRef) {
      return { success: false, error: "Claim ID and Engineer Evaluation Reference are required." };
    }

    await prisma.contractClaim.update({
      where: { id: claimId },
      data: {
        eotDaysApproved,
        financialAmountApproved,
        engineerDeterminationRef,
        engineerDeterminationNotes,
        status,
      },
    });

    revalidatePath("/contracts/claims");
    return { success: true };
  } catch (err: any) {
    console.error("Error recording Engineer determination:", err);
    return { success: false, error: err.message || "Failed to record determination." };
  }
}

export async function updateClaimStatus(claimId: string, status: string) {
  try {
    const perm = await requireModulePermission(undefined, "CONTRACTS", "UPDATE", "CON_MANAGE_VARIATIONS");
    if (!perm.allowed) {
      return { success: false, error: perm.message };
    }

    const claim = await prisma.contractClaim.findUnique({
      where: { id: claimId },
      select: { projectId: true },
    });
    if (claim?.projectId) {
      const taskAccess = await requireProjectTaskAccess(perm.userId || "", claim.projectId, "VIEW_FINANCIALS");
      if (!taskAccess.allowed) {
        return { success: false, error: taskAccess.message };
      }
    }

    await prisma.contractClaim.update({
      where: { id: claimId },
      data: { status },
    });

    revalidatePath("/contracts/claims");
    return { success: true };
  } catch (err: any) {
    console.error("Error updating claim status:", err);
    return { success: false, error: err.message || "Failed to update status." };
  }
}

export async function deleteContractClaim(claimId: string) {
  try {
    await requireModulePermission(undefined, "CONTRACTS", "DELETE", "CON_MANAGE_VARIATIONS");
    const claim = await prisma.contractClaim.findUnique({
      where: { id: claimId },
    });

    if (!claim) {
      return { success: false, error: "Claim not found." };
    }

    await prisma.contractClaim.delete({
      where: { id: claimId },
    });

    await prisma.auditLog.create({
      data: {
        action: "DELETE",
        entity: "ContractClaim",
        entityId: claimId,
        changes: { summary: `Deleted contract claim ${claim.claimNo}.` },
      },
    });

    revalidatePath("/contracts/claims");
    return { success: true };
  } catch (err: any) {
    console.error("Error deleting claim:", err);
    return { success: false, error: err.message || "Failed to delete claim." };
  }
}

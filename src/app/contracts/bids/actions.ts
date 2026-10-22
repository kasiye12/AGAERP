"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { requireModulePermission } from "@/lib/permissions";
import {
  validateFormData,
  CreateBidProposalSchema,
  UpdateBidProposalSchema,
} from "@/lib/validation";

export async function createBidProposal(formData: FormData): Promise<{ success: boolean; message?: string }> {
  try {
    const perm = await requireModulePermission(undefined, "CONTRACTS", "CREATE", "CON_MANAGE_VARIATIONS");
    if (!perm.allowed) {
      return { success: false, message: perm.message };
    }

    const validation = validateFormData(CreateBidProposalSchema, formData);
    if (!validation.success) {
      return { success: false, message: validation.error };
    }

    const {
      projectName,
      clientName,
      submissionDate: submissionDateStr,
      boqAmount,
      bidCode: rawBidCode,
      status = "PREPARATION",
      bankGuarantee,
      technicalPass,
      siteVisitDone,
    } = validation.data;

    let bidCode = rawBidCode;
    if (!bidCode) {
      const currentYear = new Date().getFullYear();
      const count = await prisma.bidProposal.count();
      bidCode = `BID-${currentYear}-${String(count + 1).padStart(3, "0")}`;
    }

    const submissionDate = new Date(submissionDateStr);

    const bid = await prisma.bidProposal.create({
      data: {
        bidCode,
        clientName,
        projectName,
        submissionDate,
        status,
        boqAmount,
        bankGuarantee,
        technicalPass,
        siteVisitDone,
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "CREATE_BID_PROPOSAL",
        entity: "BidProposal",
        entityId: bid.id,
        changes: {
          bidCode,
          clientName,
          projectName,
          submissionDate: submissionDate.toISOString(),
          boqAmount,
          status,
          bankGuarantee,
          technicalPass,
          siteVisitDone,
        },
      },
    });

    revalidatePath("/contracts/bids");
    return { success: true, message: `Bid proposal ${bidCode} created successfully.` };
  } catch (error: any) {
    return { success: false, message: error?.message || "Failed to create bid proposal." };
  }
}

export async function updateBidStatus(formData: FormData): Promise<{ success: boolean; message?: string }> {
  try {
    const perm = await requireModulePermission(undefined, "CONTRACTS", "UPDATE", "CON_MANAGE_VARIATIONS");
    if (!perm.allowed) {
      return { success: false, message: perm.message };
    }

    const bidId = (formData.get("bidId") as string)?.trim();
    const status = (formData.get("status") as string)?.trim();

    const validStatuses = ["PREPARATION", "SUBMITTED", "UNDER_EVALUATION", "AWARDED", "LOST", "CANCELLED", "WON"];
    if (!bidId || !status || !validStatuses.includes(status)) {
      return { success: false, message: `Valid bid ID and status (${validStatuses.join(", ")}) are required.` };
    }

    const bid = await prisma.bidProposal.update({
      where: { id: bidId },
      data: { status },
    });

    await prisma.auditLog.create({
      data: {
        action: "UPDATE_BID_STATUS",
        entity: "BidProposal",
        entityId: bid.id,
        changes: {
          bidCode: bid.bidCode,
          projectName: bid.projectName,
          previousStatus: bid.status,
          newStatus: status,
        },
      },
    });

    revalidatePath("/contracts/bids");
    return { success: true, message: `Bid ${bid.bidCode} updated to ${status}.` };
  } catch (error: any) {
    return { success: false, message: error?.message || "Failed to update bid status." };
  }
}

export async function toggleBidMilestone(formData: FormData): Promise<{ success: boolean; message?: string }> {
  try {
    const perm = await requireModulePermission(undefined, "CONTRACTS", "UPDATE", "CON_MANAGE_VARIATIONS");
    if (!perm.allowed) {
      return { success: false, message: perm.message };
    }

    const bidId = (formData.get("bidId") as string)?.trim();
    const field = (formData.get("field") as string)?.trim();
    const value = formData.get("value") === "true";

    if (!bidId || !field) {
      return { success: false, message: "Bid ID and milestone field are required." };
    }

    const allowedFields = ["bankGuarantee", "technicalPass", "siteVisitDone"];
    if (!allowedFields.includes(field)) {
      return { success: false, message: "Invalid milestone field." };
    }

    const updateData: Record<string, boolean> = {
      [field]: value,
    };

    const bid = await prisma.bidProposal.update({
      where: { id: bidId },
      data: updateData,
    });

    await prisma.auditLog.create({
      data: {
        action: "UPDATE_BID_MILESTONE",
        entity: "BidProposal",
        entityId: bid.id,
        changes: {
          bidCode: bid.bidCode,
          field,
          newValue: value,
        },
      },
    });

    revalidatePath("/contracts/bids");
    return { success: true };
  } catch (error: any) {
    return { success: false, message: error?.message || "Failed to update bid milestone." };
  }
}

export async function updateBidProposal(formData: FormData): Promise<{ success: boolean; message?: string }> {
  try {
    const perm = await requireModulePermission(undefined, "CONTRACTS", "UPDATE", "CON_MANAGE_VARIATIONS");
    if (!perm.allowed) {
      return { success: false, message: perm.message };
    }

    const validation = validateFormData(UpdateBidProposalSchema, formData);
    if (!validation.success) {
      return { success: false, message: validation.error };
    }

    const {
      bidId,
      projectName,
      clientName,
      submissionDate: submissionDateStr,
      boqAmount,
      status = "PREPARATION",
      bankGuarantee,
      technicalPass,
      siteVisitDone,
    } = validation.data;

    const submissionDate = new Date(submissionDateStr);

    const bid = await prisma.bidProposal.update({
      where: { id: bidId },
      data: {
        projectName,
        clientName,
        submissionDate,
        boqAmount,
        status,
        bankGuarantee,
        technicalPass,
        siteVisitDone,
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "UPDATE_BID_PROPOSAL",
        entity: "BidProposal",
        entityId: bid.id,
        changes: {
          bidCode: bid.bidCode,
          projectName,
          clientName,
          boqAmount,
          status,
          bankGuarantee,
          technicalPass,
          siteVisitDone,
        },
      },
    });

    revalidatePath("/contracts/bids");
    return { success: true, message: `Bid ${bid.bidCode} updated successfully.` };
  } catch (error: any) {
    return { success: false, message: error?.message || "Failed to update bid proposal." };
  }
}

export async function deleteBidProposal(
  id: string
): Promise<{ success: boolean; message?: string }> {
  try {
    const perm = await requireModulePermission(undefined, "CONTRACTS", "DELETE", "CON_MANAGE_VARIATIONS");
    if (!perm.allowed) {
      return { success: false, message: perm.message };
    }

    if (!id || typeof id !== "string") {
      return { success: false, message: "Valid Bid Proposal ID is required." };
    }

    const bid = await prisma.bidProposal.findUnique({
      where: { id },
    });

    if (!bid) {
      return { success: false, message: "Bid proposal record not found." };
    }

    if (bid.status === "WON" || bid.status === "AWARDED") {
      return {
        success: false,
        message: `Cannot delete tender bid ${bid.bidCode}: It has already been marked as WON / AWARDED. Cancel or archive the record instead.`,
      };
    }

    await prisma.bidProposal.delete({ where: { id } });

    await prisma.auditLog.create({
      data: {
        action: "DELETE_BID_PROPOSAL",
        entity: "BidProposal",
        entityId: id,
        changes: {
          bidCode: bid.bidCode,
          projectName: bid.projectName,
          clientName: bid.clientName,
          boqAmount: bid.boqAmount ? Number(bid.boqAmount) : null,
          status: bid.status,
        },
      },
    });

    revalidatePath("/contracts/bids");
    return { success: true, message: `Bid proposal ${bid.bidCode} deleted successfully.` };
  } catch (error: any) {
    console.error("Error deleting bid proposal:", error);
    return { success: false, message: error?.message || "Failed to delete bid proposal." };
  }
}

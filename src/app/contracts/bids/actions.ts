"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";

export async function createBidProposal(formData: FormData): Promise<{ success: boolean; message?: string }> {
  try {
    const projectName = (formData.get("projectName") as string)?.trim();
    const clientName = (formData.get("clientName") as string)?.trim();
    const submissionDateStr = formData.get("submissionDate") as string;
    const boqAmountStr = formData.get("boqAmount") as string;
    let bidCode = (formData.get("bidCode") as string)?.trim();
    const status = (formData.get("status") as string) || "PREPARATION";
    const bankGuarantee = formData.get("bankGuarantee") === "true" || formData.get("bankGuarantee") === "on";
    const technicalPass = formData.get("technicalPass") === "true" || formData.get("technicalPass") === "on";
    const siteVisitDone = formData.get("siteVisitDone") === "true" || formData.get("siteVisitDone") === "on";

    if (!projectName || !clientName || !submissionDateStr) {
      return { success: false, message: "Project title, client organization, and submission date are required." };
    }

    if (!bidCode) {
      const currentYear = new Date().getFullYear();
      const count = await prisma.bidProposal.count();
      bidCode = `BID-${currentYear}-${String(count + 1).padStart(3, "0")}`;
    }

    const boqAmount = boqAmountStr ? parseFloat(boqAmountStr) : null;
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
    return { success: true };
  } catch (error: any) {
    return { success: false, message: error?.message || "Failed to create bid proposal." };
  }
}

export async function updateBidStatus(formData: FormData): Promise<{ success: boolean; message?: string }> {
  try {
    const bidId = formData.get("bidId") as string;
    const status = formData.get("status") as string;

    if (!bidId || !status) {
      return { success: false, message: "Bid ID and status are required." };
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
    return { success: true };
  } catch (error: any) {
    return { success: false, message: error?.message || "Failed to update bid status." };
  }
}

export async function toggleBidMilestone(formData: FormData): Promise<{ success: boolean; message?: string }> {
  try {
    const bidId = formData.get("bidId") as string;
    const field = formData.get("field") as string;
    const value = formData.get("value") === "true";

    if (!bidId || !field) {
      return { success: false, message: "Bid ID and milestone field are required." };
    }

    const updateData: Record<string, boolean> = {};
    if (field === "bankGuarantee" || field === "technicalPass" || field === "siteVisitDone") {
      updateData[field] = value;
    } else {
      return { success: false, message: "Invalid milestone field." };
    }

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
    const bidId = formData.get("bidId") as string;
    const projectName = (formData.get("projectName") as string)?.trim();
    const clientName = (formData.get("clientName") as string)?.trim();
    const submissionDateStr = formData.get("submissionDate") as string;
    const boqAmountStr = formData.get("boqAmount") as string;
    const status = (formData.get("status") as string) || "PREPARATION";
    const bankGuarantee = formData.get("bankGuarantee") === "true" || formData.get("bankGuarantee") === "on";
    const technicalPass = formData.get("technicalPass") === "true" || formData.get("technicalPass") === "on";
    const siteVisitDone = formData.get("siteVisitDone") === "true" || formData.get("siteVisitDone") === "on";

    if (!bidId || !projectName || !clientName || !submissionDateStr) {
      return { success: false, message: "Please fill in all mandatory fields." };
    }

    const boqAmount = boqAmountStr ? parseFloat(boqAmountStr) : null;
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
    return { success: true };
  } catch (error: any) {
    return { success: false, message: error?.message || "Failed to update bid proposal." };
  }
}

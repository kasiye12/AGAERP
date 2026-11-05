"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { formatEthiopianDate } from "@/lib/ethiopianCalendar";
import {
  generateIctTicketNumber,
  generateIctAssetCode,
  generateIctJobNumber,
  generateIctItemCode,
  generateIctGrnNumber,
  generateIctSivNumber,
  generateIctInstallationNumber,
} from "@/lib/ictManager";

/**
 * =========================================================================
 * 1. HELP DESK & TECHNICAL SUPPORT ACTIONS
 * =========================================================================
 */

export async function createIctTicket(formData: FormData): Promise<{ success: boolean; message?: string; ticket?: any }> {
  try {
    const session = await getServerSession(authOptions);
    const title = (formData.get("title") as string)?.trim();
    const description = (formData.get("description") as string)?.trim();
    const category = (formData.get("category") as string)?.trim() || "HARDWARE";
    const priority = (formData.get("priority") as string)?.trim() || "MEDIUM";

    if (!title || !description) {
      return { success: false, message: "Please provide both problem summary title and detailed description." };
    }

    const requesterName = (formData.get("requesterName") as string)?.trim() || (session?.user as any)?.name || "Staff Member";
    const requesterEmail = (formData.get("requesterEmail") as string)?.trim() || session?.user?.email || null;
    const requesterPhone = (formData.get("requesterPhone") as string)?.trim() || null;
    const department = (formData.get("department") as string)?.trim() || null;
    const location = (formData.get("location") as string)?.trim() || "Head Office";
    const projectId = (formData.get("projectId") as string)?.trim() || null;
    const assetId = (formData.get("assetId") as string)?.trim() || null;

    const ticketNumber = await generateIctTicketNumber();
    const ethiopianDate = formatEthiopianDate(new Date());

    const ticket = await prisma.ictTicket.create({
      data: {
        ticketNumber,
        title,
        description,
        category,
        priority,
        status: "NEW",
        requesterId: (session?.user as any)?.id || null,
        requesterName,
        requesterEmail,
        requesterPhone,
        department,
        location,
        projectId,
        assetId,
        ethiopianDate,
      },
    });

    revalidatePath("/ict");
    return { success: true, message: `Ticket ${ticketNumber} created successfully.`, ticket };
  } catch (error: any) {
    console.error("Error creating ICT ticket:", error);
    return { success: false, message: error.message || "Failed to create support ticket." };
  }
}

export async function updateIctTicketStatus(
  ticketId: string,
  status: string,
  diagnosis?: string,
  resolutionNotes?: string
): Promise<{ success: boolean; message?: string }> {
  try {
    const updateData: any = { status };

    if (diagnosis) updateData.diagnosis = diagnosis;
    if (resolutionNotes) updateData.resolutionNotes = resolutionNotes;

    if (status === "RESOLVED") {
      updateData.resolvedAt = new Date();
    } else if (status === "CLOSED") {
      updateData.closedAt = new Date();
    } else if (status === "IN_PROGRESS") {
      updateData.firstResponseAt = new Date();
    }

    await prisma.ictTicket.update({
      where: { id: ticketId },
      data: updateData,
    });

    revalidatePath("/ict");
    return { success: true, message: `Ticket status updated to ${status}.` };
  } catch (error: any) {
    console.error("Error updating ticket status:", error);
    return { success: false, message: error.message || "Failed to update ticket status." };
  }
}

export async function assignIctTicket(
  ticketId: string,
  assignedToId?: string | null,
  assignedToName?: string | null
): Promise<{ success: boolean; message?: string }> {
  try {
    await prisma.ictTicket.update({
      where: { id: ticketId },
      data: {
        assignedToId: assignedToId || null,
        assignedToName: assignedToName || null,
        assignedAt: new Date(),
        status: "ASSIGNED",
      },
    });

    revalidatePath("/ict");
    return { success: true, message: `Ticket successfully assigned to ${assignedToName || "technician"}.` };
  } catch (error: any) {
    console.error("Error assigning ticket:", error);
    return { success: false, message: error.message || "Failed to assign ticket." };
  }
}

export async function resolveIctTicket(
  ticketId: string,
  diagnosis: string,
  resolutionNotes: string
): Promise<{ success: boolean; message?: string }> {
  try {
    await prisma.ictTicket.update({
      where: { id: ticketId },
      data: {
        diagnosis,
        resolutionNotes,
        status: "RESOLVED",
        resolvedAt: new Date(),
      },
    });

    revalidatePath("/ict");
    return { success: true, message: "Ticket marked as resolved." };
  } catch (error: any) {
    console.error("Error resolving ticket:", error);
    return { success: false, message: error.message || "Failed to resolve ticket." };
  }
}

export async function closeIctTicket(
  ticketId: string,
  userConfirmation: boolean,
  feedbackRating?: number
): Promise<{ success: boolean; message?: string }> {
  try {
    await prisma.ictTicket.update({
      where: { id: ticketId },
      data: {
        userConfirmation,
        feedbackRating: feedbackRating || 5,
        status: "CLOSED",
        closedAt: new Date(),
      },
    });

    revalidatePath("/ict");
    return { success: true, message: "Ticket confirmed and closed." };
  } catch (error: any) {
    console.error("Error closing ticket:", error);
    return { success: false, message: error.message || "Failed to close ticket." };
  }
}

/**
 * =========================================================================
 * 2. IT ASSET MANAGEMENT ACTIONS
 * =========================================================================
 */

export async function createIctAsset(formData: FormData): Promise<{ success: boolean; message?: string; asset?: any }> {
  try {
    const name = (formData.get("name") as string)?.trim();
    const category = (formData.get("category") as string)?.trim();
    if (!name || !category) {
      return { success: false, message: "Asset name and category are required." };
    }

    const brand = (formData.get("brand") as string)?.trim() || null;
    const model = (formData.get("model") as string)?.trim() || null;
    const serialNumber = (formData.get("serialNumber") as string)?.trim() || null;
    const ipAddress = (formData.get("ipAddress") as string)?.trim() || null;
    const macAddress = (formData.get("macAddress") as string)?.trim() || null;
    const specs = (formData.get("specs") as string)?.trim() || null;
    const purchaseCost = parseFloat(formData.get("purchaseCost") as string) || 0;
    const supplierName = (formData.get("supplierName") as string)?.trim() || null;
    const condition = (formData.get("condition") as string)?.trim() || "GOOD";
    const status = (formData.get("status") as string)?.trim() || "ACTIVE";
    const currentLocation = (formData.get("currentLocation") as string)?.trim() || "Head Office";
    const department = (formData.get("department") as string)?.trim() || null;
    const projectId = (formData.get("projectId") as string)?.trim() || null;
    const assignedEmployeeId = (formData.get("assignedEmployeeId") as string)?.trim() || null;
    const notes = (formData.get("notes") as string)?.trim() || null;

    const purchaseDateStr = formData.get("purchaseDate") as string;
    const purchaseDate = purchaseDateStr ? new Date(purchaseDateStr) : null;
    const warrantyExpiryStr = formData.get("warrantyExpiry") as string;
    const warrantyExpiry = warrantyExpiryStr ? new Date(warrantyExpiryStr) : null;

    const assetCode = await generateIctAssetCode();

    const asset = await prisma.ictAsset.create({
      data: {
        assetCode,
        name,
        category,
        brand,
        model,
        serialNumber,
        ipAddress,
        macAddress,
        specs,
        purchaseDate,
        purchaseCost,
        supplierName,
        warrantyExpiry,
        condition,
        status,
        currentLocation,
        department,
        projectId,
        assignedEmployeeId,
        notes,
      },
    });

    revalidatePath("/ict");
    return { success: true, message: `Asset ${assetCode} registered successfully.`, asset };
  } catch (error: any) {
    console.error("Error creating ICT asset:", error);
    return { success: false, message: error.message || "Failed to register ICT asset." };
  }
}

export async function updateIctAsset(assetId: string, formData: FormData): Promise<{ success: boolean; message?: string }> {
  try {
    const name = (formData.get("name") as string)?.trim();
    const category = (formData.get("category") as string)?.trim();
    const condition = (formData.get("condition") as string)?.trim();
    const status = (formData.get("status") as string)?.trim();
    const currentLocation = (formData.get("currentLocation") as string)?.trim();
    const department = (formData.get("department") as string)?.trim() || null;
    const assignedEmployeeId = (formData.get("assignedEmployeeId") as string)?.trim() || null;
    const projectId = (formData.get("projectId") as string)?.trim() || null;
    const ipAddress = (formData.get("ipAddress") as string)?.trim() || null;
    const specs = (formData.get("specs") as string)?.trim() || null;
    const notes = (formData.get("notes") as string)?.trim() || null;

    await prisma.ictAsset.update({
      where: { id: assetId },
      data: {
        name,
        category,
        condition,
        status,
        currentLocation,
        department,
        assignedEmployeeId,
        projectId,
        ipAddress,
        specs,
        notes,
      },
    });

    revalidatePath("/ict");
    return { success: true, message: "Asset details updated successfully." };
  } catch (error: any) {
    console.error("Error updating ICT asset:", error);
    return { success: false, message: error.message || "Failed to update asset." };
  }
}

export async function transferIctAsset(
  assetId: string,
  newLocation: string,
  newEmployeeId?: string | null,
  newDepartment?: string | null,
  newProjectId?: string | null
): Promise<{ success: boolean; message?: string }> {
  try {
    await prisma.ictAsset.update({
      where: { id: assetId },
      data: {
        currentLocation: newLocation,
        assignedEmployeeId: newEmployeeId || null,
        department: newDepartment || null,
        projectId: newProjectId || null,
        status: newEmployeeId ? "IN_USE" : "ACTIVE",
      },
    });

    revalidatePath("/ict");
    return { success: true, message: `Asset transferred to ${newLocation}.` };
  } catch (error: any) {
    console.error("Error transferring asset:", error);
    return { success: false, message: error.message || "Failed to transfer asset." };
  }
}

/**
 * =========================================================================
 * 3. ICT MAINTENANCE & REPAIR MANAGEMENT ACTIONS
 * =========================================================================
 */

export async function createIctMaintenanceJob(formData: FormData): Promise<{ success: boolean; message?: string; job?: any }> {
  try {
    const title = (formData.get("title") as string)?.trim();
    const type = (formData.get("type") as string)?.trim() || "CORRECTIVE";
    const priority = (formData.get("priority") as string)?.trim() || "MEDIUM";

    if (!title) {
      return { success: false, message: "Maintenance title / objective is required." };
    }

    const frequency = (formData.get("frequency") as string)?.trim() || null;
    const description = (formData.get("description") as string)?.trim() || null;
    const assetId = (formData.get("assetId") as string)?.trim() || null;
    const ticketId = (formData.get("ticketId") as string)?.trim() || null;
    const projectId = (formData.get("projectId") as string)?.trim() || null;
    const assignedTechnicianName = (formData.get("assignedTechnicianName") as string)?.trim() || null;

    const scheduledDateStr = formData.get("scheduledDate") as string;
    const scheduledDate = scheduledDateStr ? new Date(scheduledDateStr) : new Date();

    const jobNumber = await generateIctJobNumber();
    const ethiopianDate = formatEthiopianDate(scheduledDate);

    // If linked to an asset, update asset condition to UNDER_MAINTENANCE if corrective/emergency
    if (assetId && (type === "CORRECTIVE" || type === "EMERGENCY")) {
      await prisma.ictAsset.update({
        where: { id: assetId },
        data: { condition: "UNDER_MAINTENANCE", status: "UNDER_MAINTENANCE" },
      });
    }

    const job = await prisma.ictMaintenanceJob.create({
      data: {
        jobNumber,
        type,
        frequency,
        title,
        description,
        status: "SCHEDULED",
        priority,
        assetId,
        ticketId,
        projectId,
        assignedTechnicianName,
        scheduledDate,
        ethiopianDate,
      },
    });

    revalidatePath("/ict");
    return { success: true, message: `Maintenance Job Card ${jobNumber} scheduled.`, job };
  } catch (error: any) {
    console.error("Error creating maintenance job:", error);
    return { success: false, message: error.message || "Failed to schedule maintenance job." };
  }
}

export async function completeIctMaintenanceJob(
  jobId: string,
  findings: string,
  actionsTaken: string,
  downtimeHours: number = 0,
  laborCost: number = 0,
  partsCost: number = 0,
  newAssetCondition: string = "GOOD"
): Promise<{ success: boolean; message?: string }> {
  try {
    const totalCost = Number(laborCost) + Number(partsCost);

    const job = await prisma.ictMaintenanceJob.update({
      where: { id: jobId },
      data: {
        status: "COMPLETED",
        completedDate: new Date(),
        findings,
        actionsTaken,
        downtimeHours,
        laborCost,
        partsCost,
        totalCost,
      },
    });

    // If job was linked to an asset, restore asset to working condition
    if (job.assetId) {
      await prisma.ictAsset.update({
        where: { id: job.assetId },
        data: {
          condition: newAssetCondition,
          status: "ACTIVE",
        },
      });
    }

    // If linked to a ticket, resolve ticket automatically
    if (job.ticketId) {
      await prisma.ictTicket.update({
        where: { id: job.ticketId },
        data: {
          status: "RESOLVED",
          resolvedAt: new Date(),
          diagnosis: findings,
          resolutionNotes: actionsTaken,
        },
      });
    }

    revalidatePath("/ict");
    return { success: true, message: `Job ${job.jobNumber} marked as completed.` };
  } catch (error: any) {
    console.error("Error completing maintenance job:", error);
    return { success: false, message: error.message || "Failed to complete maintenance job." };
  }
}

/**
 * =========================================================================
 * 4. ICT MATERIALS, CONSUMABLES & SPARE PARTS INVENTORY ACTIONS
 * =========================================================================
 */

export async function createIctInventoryItem(formData: FormData): Promise<{ success: boolean; message?: string; item?: any }> {
  try {
    const name = (formData.get("name") as string)?.trim();
    const category = (formData.get("category") as string)?.trim();
    if (!name || !category) {
      return { success: false, message: "Item name and category are required." };
    }

    const subCategory = (formData.get("subCategory") as string)?.trim() || null;
    const unit = (formData.get("unit") as string)?.trim() || "PCS";
    const quantityOnHand = parseFloat(formData.get("quantityOnHand") as string) || 0;
    const minStockLevel = parseFloat(formData.get("minStockLevel") as string) || 5;
    const unitCost = parseFloat(formData.get("unitCost") as string) || 0;
    const storeLocation = (formData.get("storeLocation") as string)?.trim() || "Main ICT Store - Head Office";
    const description = (formData.get("description") as string)?.trim() || null;
    const compatibleWith = (formData.get("compatibleWith") as string)?.trim() || null;

    const itemCode = await generateIctItemCode();

    const item = await prisma.ictInventoryItem.create({
      data: {
        itemCode,
        name,
        category,
        subCategory,
        unit,
        quantityOnHand,
        minStockLevel,
        unitCost,
        storeLocation,
        description,
        compatibleWith,
      },
    });

    revalidatePath("/ict");
    return { success: true, message: `Item ${name} (${itemCode}) added to ICT catalog.`, item };
  } catch (error: any) {
    console.error("Error creating ICT inventory item:", error);
    return { success: false, message: error.message || "Failed to register ICT material item." };
  }
}

export async function receiveIctStock(formData: FormData): Promise<{ success: boolean; message?: string }> {
  try {
    const itemId = (formData.get("itemId") as string)?.trim();
    const quantity = parseFloat(formData.get("quantity") as string);
    const unitCost = parseFloat(formData.get("unitCost") as string);

    if (!itemId || isNaN(quantity) || quantity <= 0) {
      return { success: false, message: "Valid item and received quantity are required." };
    }

    const supplierName = (formData.get("supplierName") as string)?.trim() || null;
    const invoiceNumber = (formData.get("invoiceNumber") as string)?.trim() || null;
    const receivedBy = (formData.get("receivedBy") as string)?.trim() || "ICT Storekeeper";
    const remarks = (formData.get("remarks") as string)?.trim() || null;

    const totalCost = quantity * (isNaN(unitCost) ? 0 : unitCost);
    const grnNumber = await generateIctGrnNumber();
    const ethiopianDate = formatEthiopianDate(new Date());

    await prisma.$transaction(async (tx) => {
      // 1. Create Goods Receiving Note
      await tx.ictStockReceipt.create({
        data: {
          grnNumber,
          itemId,
          quantity,
          unitCost: isNaN(unitCost) ? 0 : unitCost,
          totalCost,
          supplierName,
          invoiceNumber,
          receivedDate: new Date(),
          ethiopianDate,
          receivedBy,
          remarks,
        },
      });

      // 2. Increment stock balance and update latest unit cost
      await tx.ictInventoryItem.update({
        where: { id: itemId },
        data: {
          quantityOnHand: { increment: quantity },
          unitCost: isNaN(unitCost) || unitCost <= 0 ? undefined : unitCost,
        },
      });
    });

    revalidatePath("/ict");
    return { success: true, message: `Received ${quantity} units under GRN ${grnNumber}.` };
  } catch (error: any) {
    console.error("Error receiving ICT stock:", error);
    return { success: false, message: error.message || "Failed to receive stock." };
  }
}

export async function issueIctStock(formData: FormData): Promise<{ success: boolean; message?: string }> {
  try {
    const itemId = (formData.get("itemId") as string)?.trim();
    const quantity = parseFloat(formData.get("quantity") as string);

    if (!itemId || isNaN(quantity) || quantity <= 0) {
      return { success: false, message: "Valid item and issue quantity are required." };
    }

    const item = await prisma.ictInventoryItem.findUnique({ where: { id: itemId } });
    if (!item) {
      return { success: false, message: "ICT material item not found." };
    }

    if (Number(item.quantityOnHand) < quantity) {
      return {
        success: false,
        message: `Insufficient stock! Available: ${item.quantityOnHand} ${item.unit}, requested: ${quantity} ${item.unit}.`,
      };
    }

    const issuedTo = (formData.get("issuedTo") as string)?.trim() || "Technician / Staff";
    const department = (formData.get("department") as string)?.trim() || null;
    const projectId = (formData.get("projectId") as string)?.trim() || null;
    const ticketId = (formData.get("ticketId") as string)?.trim() || null;
    const maintenanceJobId = (formData.get("maintenanceJobId") as string)?.trim() || null;
    const purpose = (formData.get("purpose") as string)?.trim() || null;
    const issuedBy = (formData.get("issuedBy") as string)?.trim() || "ICT Storekeeper";

    const unitCost = Number(item.unitCost);
    const totalCost = quantity * unitCost;
    const sivNumber = await generateIctSivNumber();
    const ethiopianDate = formatEthiopianDate(new Date());

    await prisma.$transaction(async (tx) => {
      // 1. Create Store Issue Voucher
      await tx.ictStockIssue.create({
        data: {
          sivNumber,
          itemId,
          quantity,
          unitCost,
          totalCost,
          issuedTo,
          department,
          projectId,
          ticketId,
          maintenanceJobId,
          purpose,
          issuedDate: new Date(),
          ethiopianDate,
          issuedBy,
        },
      });

      // 2. Decrement stock balance
      await tx.ictInventoryItem.update({
        where: { id: itemId },
        data: {
          quantityOnHand: { decrement: quantity },
        },
      });

      // 3. If tied to a maintenance job, add to partsCost
      if (maintenanceJobId) {
        await tx.ictMaintenanceJob.update({
          where: { id: maintenanceJobId },
          data: {
            partsCost: { increment: totalCost },
            totalCost: { increment: totalCost },
          },
        });
      }
    });

    revalidatePath("/ict");
    return { success: true, message: `Issued ${quantity} ${item.unit} under SIV ${sivNumber}.` };
  } catch (error: any) {
    console.error("Error issuing ICT stock:", error);
    return { success: false, message: error.message || "Failed to issue stock." };
  }
}

/**
 * =========================================================================
 * 5. ICT INSTALLATIONS & SITE INFRASTRUCTURE ACTIONS
 * =========================================================================
 */

export async function createIctInstallation(formData: FormData): Promise<{ success: boolean; message?: string; installation?: any }> {
  try {
    const title = (formData.get("title") as string)?.trim();
    const type = (formData.get("type") as string)?.trim() || "CCTV_SYSTEM";
    if (!title) {
      return { success: false, message: "Installation work order title is required." };
    }

    const projectId = (formData.get("projectId") as string)?.trim() || null;
    const location = (formData.get("location") as string)?.trim() || "Project Site Camp";
    const leadTechnician = (formData.get("leadTechnician") as string)?.trim() || null;
    const scopeOfWork = (formData.get("scopeOfWork") as string)?.trim() || null;
    const materialsSummary = (formData.get("materialsSummary") as string)?.trim() || null;

    const scheduledDateStr = formData.get("scheduledDate") as string;
    const scheduledDate = scheduledDateStr ? new Date(scheduledDateStr) : new Date();

    const installationNumber = await generateIctInstallationNumber();
    const ethiopianDate = formatEthiopianDate(scheduledDate);

    const installation = await prisma.ictInstallation.create({
      data: {
        installationNumber,
        title,
        type,
        projectId,
        location,
        leadTechnician,
        status: "PLANNED",
        scheduledDate,
        scopeOfWork,
        materialsSummary,
        ethiopianDate,
      },
    });

    revalidatePath("/ict");
    return { success: true, message: `Installation Work Order ${installationNumber} created.`, installation };
  } catch (error: any) {
    console.error("Error creating ICT installation work order:", error);
    return { success: false, message: error.message || "Failed to create installation work order." };
  }
}

export async function completeIctInstallation(
  installationId: string,
  commissioningNotes: string,
  signOffBy: string
): Promise<{ success: boolean; message?: string }> {
  try {
    await prisma.ictInstallation.update({
      where: { id: installationId },
      data: {
        status: "COMPLETED",
        completionDate: new Date(),
        commissioningNotes,
        signOffBy,
      },
    });

    revalidatePath("/ict");
    return { success: true, message: "Installation successfully commissioned and completed." };
  } catch (error: any) {
    console.error("Error completing installation:", error);
    return { success: false, message: error.message || "Failed to complete installation." };
  }
}

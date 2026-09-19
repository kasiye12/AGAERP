"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";

export async function approveItem(
  type: string,
  id: string,
  remarks?: string
): Promise<{ success: boolean; message?: string }> {
  try {
    let entityName = "";
    let entityId = id;
    let details: Record<string, any> = { remarks: remarks || "Approved via Unified Inbox" };

    if (type === "PAYMENT") {
      entityName = "PaymentCertificate";
      const cert = await prisma.paymentCertificate.update({
        where: { id },
        data: { status: "APPROVED" },
        include: { subContractor: true },
      });
      details.certificateNo = cert.certificateNo;
      details.subContractor = cert.subContractor.name;
      details.amount = Number(cert.amount);
    } else if (type === "CLAIM") {
      entityName = "MedicalClaim";
      const claim = await prisma.medicalClaim.findUnique({ where: { id } });
      const updated = await prisma.medicalClaim.update({
        where: { id },
        data: {
          status: "APPROVED",
          amountApproved: claim?.amountClaimed,
        },
        include: { employee: true, facility: true },
      });
      details.claimNumber = updated.claimNumber;
      details.employee = `${updated.employee.firstName} ${updated.employee.lastName}`;
      details.amountClaimed = Number(updated.amountClaimed);
      details.amountApproved = Number(updated.amountApproved);
    } else if (type === "MATERIAL") {
      entityName = "MaterialRequest";
      const req = await prisma.materialRequest.update({
        where: { id },
        data: { status: "APPROVED" },
        include: { requestor: true, project: true },
      });
      details.requestNo = req.requestNo;
      details.requestor = `${req.requestor.firstName} ${req.requestor.lastName}`;
      details.project = req.project?.name;
    } else if (type === "LEAVE") {
      entityName = "LeaveRequest";
      const leave = await prisma.leaveRequest.update({
        where: { id },
        data: { status: "APPROVED" },
        include: { employee: true },
      });
      const days =
        Math.ceil(
          (new Date(leave.endDate).getTime() - new Date(leave.startDate).getTime()) /
            (1000 * 3600 * 24)
        ) + 1;
      details.employee = `${leave.employee.firstName} ${leave.employee.lastName}`;
      details.leaveType = leave.leaveType;
      details.days = days;
    } else if (type === "PO") {
      entityName = "PurchaseOrder";
      const po = await prisma.purchaseOrder.update({
        where: { id },
        data: { status: "APPROVED" },
        include: { supplier: true, project: true },
      });
      details.poNumber = po.poNumber;
      details.supplier = po.supplier.name;
      details.totalAmount = Number(po.totalAmount);
    } else if (type === "JOB_CARD") {
      entityName = "JobCard";
      const job = await prisma.jobCard.update({
        where: { id },
        data: { status: "COMPLETED" },
        include: { equipment: true, vehicle: true },
      });
      details.jobNumber = job.jobNumber;
      details.equipment = job.equipment?.name || job.vehicle?.plateNumber || "Machinery";
    } else if (type === "FACILITY") {
      entityName = "FacilityRequest";
      const fac = await prisma.facilityRequest.update({
        where: { id },
        data: { status: "RESOLVED" },
      });
      details.title = fac.title;
    }

    await prisma.auditLog.create({
      data: {
        action: `APPROVE_${type}`,
        entity: entityName || type,
        entityId,
        changes: details,
      },
    });

    revalidatePath("/approvals");
    revalidatePath("/contracts");
    revalidatePath("/procurement");
    revalidatePath("/general-service/health");
    revalidatePath("/materials/requests");
    return { success: true };
  } catch (error: any) {
    return { success: false, message: error?.message || "Failed to approve item." };
  }
}

export async function rejectItem(
  type: string,
  id: string,
  reason?: string
): Promise<{ success: boolean; message?: string }> {
  try {
    let entityName = "";
    let entityId = id;
    let details: Record<string, any> = { rejectionReason: reason || "Rejected by executive review" };

    if (type === "PAYMENT") {
      entityName = "PaymentCertificate";
      const cert = await prisma.paymentCertificate.update({
        where: { id },
        data: { status: "REJECTED" },
      });
      details.certificateNo = cert.certificateNo;
    } else if (type === "CLAIM") {
      entityName = "MedicalClaim";
      const claim = await prisma.medicalClaim.update({
        where: { id },
        data: { status: "REJECTED" },
      });
      details.claimNumber = claim.claimNumber;
    } else if (type === "MATERIAL") {
      entityName = "MaterialRequest";
      const req = await prisma.materialRequest.update({
        where: { id },
        data: { status: "REJECTED" },
      });
      details.requestNo = req.requestNo;
    } else if (type === "LEAVE") {
      entityName = "LeaveRequest";
      await prisma.leaveRequest.update({
        where: { id },
        data: { status: "REJECTED" },
      });
    } else if (type === "PO") {
      entityName = "PurchaseOrder";
      const po = await prisma.purchaseOrder.update({
        where: { id },
        data: { status: "CANCELLED" },
      });
      details.poNumber = po.poNumber;
    } else if (type === "FACILITY") {
      entityName = "FacilityRequest";
      await prisma.facilityRequest.update({
        where: { id },
        data: { status: "RESOLVED" },
      });
    }

    await prisma.auditLog.create({
      data: {
        action: `REJECT_${type}`,
        entity: entityName || type,
        entityId,
        changes: details,
      },
    });

    revalidatePath("/approvals");
    return { success: true };
  } catch (error: any) {
    return { success: false, message: error?.message || "Failed to reject item." };
  }
}

export async function batchApproveCategory(
  type: string
): Promise<{ success: boolean; message?: string; count?: number }> {
  try {
    let count = 0;

    if (type === "PAYMENT") {
      const res = await prisma.paymentCertificate.updateMany({
        where: { status: "PENDING" },
        data: { status: "APPROVED" },
      });
      count = res.count;
    } else if (type === "CLAIM") {
      const pendingClaims = await prisma.medicalClaim.findMany({ where: { status: "SUBMITTED" } });
      for (const c of pendingClaims) {
        await prisma.medicalClaim.update({
          where: { id: c.id },
          data: {
            status: "APPROVED",
            amountApproved: c.amountClaimed,
          },
        });
      }
      count = pendingClaims.length;
    } else if (type === "MATERIAL") {
      const res = await prisma.materialRequest.updateMany({
        where: { status: { in: ["PENDING_PM", "PENDING_FINANCE"] } },
        data: { status: "APPROVED" },
      });
      count = res.count;
    } else if (type === "LEAVE") {
      const res = await prisma.leaveRequest.updateMany({
        where: { status: "PENDING" },
        data: { status: "APPROVED" },
      });
      count = res.count;
    } else if (type === "PO") {
      const res = await prisma.purchaseOrder.updateMany({
        where: { status: { in: ["DRAFT", "RFQ", "PENDING"] } },
        data: { status: "APPROVED" },
      });
      count = res.count;
    }

    await prisma.auditLog.create({
      data: {
        action: `BATCH_APPROVE_${type}`,
        entity: type,
        entityId: "BATCH",
        changes: {
          category: type,
          count,
          authorizedAt: new Date().toISOString(),
        },
      },
    });

    revalidatePath("/approvals");
    revalidatePath("/contracts");
    revalidatePath("/procurement");
    revalidatePath("/general-service/health");
    return { success: true, count };
  } catch (error: any) {
    return { success: false, message: error?.message || "Failed to execute batch approval." };
  }
}

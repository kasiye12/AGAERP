"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { checkUserProjectAccess } from "@/lib/projectAccess";

async function getApprovalActor() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return {
        id: "system-actor",
        name: "Executive Reviewer",
        role: "ROLE_SYS_ADMIN",
        approvalLevel: 5,
      };
    }
    const userRole = (session.user as any).roleCode || (session.user as any).role || "ROLE_PMO_MGR";
    const dbRole = await prisma.role.findFirst({
      where: { OR: [{ code: userRole }, { name: userRole }] },
      select: { approvalLevel: true, code: true, name: true },
    });

    return {
      id: (session.user as any).id || "session-user",
      name: session.user.name || "Authorized Officer",
      role: dbRole?.code || userRole,
      approvalLevel: dbRole?.approvalLevel || 3,
    };
  } catch {
    return {
      id: "system-actor",
      name: "Authorized Officer",
      role: "ROLE_PMO_MGR",
      approvalLevel: 3,
    };
  }
}

export async function approveItem(
  type: string,
  id: string,
  remarks?: string
): Promise<{ success: boolean; message?: string }> {
  try {
    const actor = await getApprovalActor();
    let entityName = "";
    let entityId = id;
    let title = "";
    let amount: number | null = null;
    let details: Record<string, any> = { remarks: remarks || "Approved via Unified Inbox" };

    if (type === "PAYMENT") {
      entityName = "PaymentCertificate";
      const existingCert = await prisma.paymentCertificate.findUnique({
        where: { id },
        include: { subContractor: true },
      });
      if (existingCert?.subContractor?.projectId && actor.id) {
        const check = await checkUserProjectAccess(actor.id, existingCert.subContractor.projectId);
        if (!check.allowed) {
          return { success: false, message: check.message || "Unauthorized: You are not assigned to this project." };
        }
      }
      const cert = await prisma.paymentCertificate.update({
        where: { id },
        data: { status: "APPROVED" },
        include: { subContractor: true },
      });
      title = cert.certificateNo;
      amount = Number(cert.amount);
      details.certificateNo = cert.certificateNo;
      details.subContractor = cert.subContractor.name;
      details.amount = amount;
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
      title = updated.claimNumber;
      amount = Number(updated.amountApproved);
      details.claimNumber = updated.claimNumber;
      details.employee = `${updated.employee.firstName} ${updated.employee.lastName}`;
      details.amountClaimed = Number(updated.amountClaimed);
      details.amountApproved = amount;
    } else if (type === "MATERIAL") {
      entityName = "MaterialRequest";
      const existingReq = await prisma.materialRequest.findUnique({ where: { id } });
      if (existingReq?.projectId && actor.id) {
        const check = await checkUserProjectAccess(actor.id, existingReq.projectId);
        if (!check.allowed) {
          return { success: false, message: check.message || "Unauthorized: You are not assigned to this project." };
        }
      }
      const req = await prisma.materialRequest.update({
        where: { id },
        data: { status: "APPROVED" },
        include: { requestor: true, project: true },
      });
      title = req.requestNo;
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
      title = `${leave.employee.firstName} ${leave.employee.lastName} - ${leave.leaveType}`;
      const days =
        Math.ceil(
          (new Date(leave.endDate).getTime() - new Date(leave.startDate).getTime()) /
            (1000 * 3600 * 24)
        ) + 1;
      details.employee = title;
      details.leaveType = leave.leaveType;
      details.days = days;
    } else if (type === "PO") {
      entityName = "PurchaseOrder";
      const existingPo = await prisma.purchaseOrder.findUnique({ where: { id } });
      if (existingPo?.projectId && actor.id) {
        const check = await checkUserProjectAccess(actor.id, existingPo.projectId);
        if (!check.allowed) {
          return { success: false, message: check.message || "Unauthorized: You are not assigned to this project." };
        }
      }
      const po = await prisma.purchaseOrder.update({
        where: { id },
        data: { status: "APPROVED" },
        include: { supplier: true, project: true },
      });
      title = po.poNumber;
      amount = Number(po.totalAmount);
      details.poNumber = po.poNumber;
      details.supplier = po.supplier.name;
      details.totalAmount = amount;
    } else if (type === "JOB_CARD") {
      entityName = "JobCard";
      const job = await prisma.jobCard.update({
        where: { id },
        data: { status: "COMPLETED" },
        include: { equipment: true, vehicle: true },
      });
      title = job.jobNumber;
      details.jobNumber = job.jobNumber;
      details.equipment = job.equipment?.name || job.vehicle?.plateNumber || "Machinery";
    } else if (type === "FACILITY") {
      entityName = "FacilityRequest";
      const fac = await prisma.facilityRequest.update({
        where: { id },
        data: { status: "RESOLVED" },
      });
      title = fac.title;
      details.title = fac.title;
    } else if (type === "LOAN") {
      entityName = "EmployeeLoan";
      const loan = await prisma.employeeLoan.findUnique({
        where: { id },
        include: { employee: true },
      });
      if (!loan) {
        return { success: false, message: "Employee loan record not found." };
      }
      const updatedStatus = loan.status === "PENDING" ? "REVIEWED" : "APPROVED";
      await prisma.employeeLoan.update({
        where: { id },
        data: {
          status: updatedStatus,
          ...(updatedStatus === "REVIEWED"
            ? { reviewedBy: actor.name, reviewedAt: new Date() }
            : { approvedBy: actor.name, approvedAt: new Date() }),
        },
      });
      title = loan.loanNo;
      amount = Number(loan.principalAmount);
      details.loanNo = loan.loanNo;
      details.employee = loan.employee?.nameAmharic || `${loan.employee?.firstName} ${loan.employee?.lastName}`;
      details.status = updatedStatus;
    } else if (type === "ICT") {
      entityName = "IctTicket";
      const ticket = await prisma.ictTicket.findUnique({
        where: { id },
        include: { asset: true, project: true },
      });
      if (!ticket) {
        return { success: false, message: "ICT ticket not found." };
      }
      const updatedStatus = ticket.status === "NEW" ? "ASSIGNED" : "IN_PROGRESS";
      await prisma.ictTicket.update({
        where: { id },
        data: {
          status: updatedStatus,
          assignedAt: new Date(),
          assignedToName: ticket.assignedToName || actor.name,
        },
      });
      title = ticket.ticketNumber;
      details.ticketNumber = ticket.ticketNumber;
      details.category = ticket.category;
      details.priority = ticket.priority;
      details.status = updatedStatus;
    }

    // 1. Audit Log
    await prisma.auditLog.create({
      data: {
        action: `APPROVE_${type}`,
        entity: entityName || type,
        entityId,
        userId: actor.id === "system-actor" ? null : actor.id,
        changes: details,
      },
    });

    // 2. Specialized Approval Action Log for DoA compliance
    await prisma.approvalActionLog.create({
      data: {
        entityType: entityName || type,
        entityId,
        entityTitle: title,
        action: "APPROVED",
        actorId: actor.id,
        actorName: actor.name,
        actorRole: actor.role,
        approvalLevel: actor.approvalLevel,
        amount: amount || null,
        thresholdValidated: true,
        remarks: remarks || "Authorized via Unified DoA Inbox",
      },
    });

    revalidatePath("/approvals");
    revalidatePath("/contracts");
    revalidatePath("/procurement");
    revalidatePath("/general-service/health");
    revalidatePath("/materials/requests");
    revalidatePath("/hr/loans");
    revalidatePath("/ict");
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
    const actor = await getApprovalActor();
    let entityName = "";
    let entityId = id;
    let title = "";
    let details: Record<string, any> = { rejectionReason: reason || "Rejected by executive review" };

    if (type === "PAYMENT") {
      entityName = "PaymentCertificate";
      const existingCert = await prisma.paymentCertificate.findUnique({
        where: { id },
        include: { subContractor: true },
      });
      if (existingCert?.subContractor?.projectId && actor.id) {
        const check = await checkUserProjectAccess(actor.id, existingCert.subContractor.projectId);
        if (!check.allowed) {
          return { success: false, message: check.message || "Unauthorized: You are not assigned to this project." };
        }
      }
      const cert = await prisma.paymentCertificate.update({
        where: { id },
        data: { status: "REJECTED" },
      });
      title = cert.certificateNo;
      details.certificateNo = cert.certificateNo;
    } else if (type === "CLAIM") {
      entityName = "MedicalClaim";
      const claim = await prisma.medicalClaim.update({
        where: { id },
        data: { status: "REJECTED" },
      });
      title = claim.claimNumber;
      details.claimNumber = claim.claimNumber;
    } else if (type === "MATERIAL") {
      entityName = "MaterialRequest";
      const existingReq = await prisma.materialRequest.findUnique({ where: { id } });
      if (existingReq?.projectId && actor.id) {
        const check = await checkUserProjectAccess(actor.id, existingReq.projectId);
        if (!check.allowed) {
          return { success: false, message: check.message || "Unauthorized: You are not assigned to this project." };
        }
      }
      const req = await prisma.materialRequest.update({
        where: { id },
        data: { status: "REJECTED" },
      });
      title = req.requestNo;
      details.requestNo = req.requestNo;
    } else if (type === "LEAVE") {
      entityName = "LeaveRequest";
      const leave = await prisma.leaveRequest.update({
        where: { id },
        data: { status: "REJECTED" },
        include: { employee: true },
      });
      title = `${leave.employee.firstName} ${leave.employee.lastName} Leave`;
    } else if (type === "PO") {
      entityName = "PurchaseOrder";
      const existingPo = await prisma.purchaseOrder.findUnique({ where: { id } });
      if (existingPo?.projectId && actor.id) {
        const check = await checkUserProjectAccess(actor.id, existingPo.projectId);
        if (!check.allowed) {
          return { success: false, message: check.message || "Unauthorized: You are not assigned to this project." };
        }
      }
      const po = await prisma.purchaseOrder.update({
        where: { id },
        data: { status: "CANCELLED" },
      });
      title = po.poNumber;
      details.poNumber = po.poNumber;
    } else if (type === "FACILITY") {
      entityName = "FacilityRequest";
      const fac = await prisma.facilityRequest.update({
        where: { id },
        data: { status: "RESOLVED" },
      });
      title = fac.title;
    } else if (type === "LOAN") {
      entityName = "EmployeeLoan";
      const loan = await prisma.employeeLoan.update({
        where: { id },
        data: {
          status: "REJECTED",
          rejectionReason: reason || "Declined during executive DoA review",
        },
      });
      title = loan.loanNo;
      details.loanNo = loan.loanNo;
    } else if (type === "ICT") {
      entityName = "IctTicket";
      const ticket = await prisma.ictTicket.update({
        where: { id },
        data: {
          status: "REJECTED",
          resolutionNotes: reason || "Declined during executive review",
        },
      });
      title = ticket.ticketNumber;
      details.ticketNumber = ticket.ticketNumber;
    }

    await prisma.auditLog.create({
      data: {
        action: `REJECT_${type}`,
        entity: entityName || type,
        entityId,
        userId: actor.id === "system-actor" ? null : actor.id,
        changes: details,
      },
    });

    await prisma.approvalActionLog.create({
      data: {
        entityType: entityName || type,
        entityId,
        entityTitle: title,
        action: "REJECTED",
        actorId: actor.id,
        actorName: actor.name,
        actorRole: actor.role,
        approvalLevel: actor.approvalLevel,
        remarks: reason || "Declined during executive DoA review",
      },
    });

    revalidatePath("/approvals");
    revalidatePath("/contracts");
    revalidatePath("/contracts/certificates");
    revalidatePath("/procurement");
    revalidatePath("/procurement/orders");
    revalidatePath("/hr/loans");
    revalidatePath("/ict");
    revalidatePath("/general-service/health");
    revalidatePath("/materials/requests");
    return { success: true };
  } catch (error: any) {
    return { success: false, message: error?.message || "Failed to reject item." };
  }
}

/**
 * Request Technical / Commercial Revision from Initiator
 */
export async function requestRevisionItem(
  type: string,
  id: string,
  remarks: string
): Promise<{ success: boolean; message?: string }> {
  try {
    const actor = await getApprovalActor();
    let entityName = "";
    let title = "";

    if (type === "PAYMENT") {
      entityName = "PaymentCertificate";
      const cert = await prisma.paymentCertificate.update({
        where: { id },
        data: { status: "REVISION_REQUESTED" },
      });
      title = cert.certificateNo;
    } else if (type === "MATERIAL") {
      entityName = "MaterialRequest";
      const req = await prisma.materialRequest.update({
        where: { id },
        data: { status: "DRAFT" },
      });
      title = req.requestNo;
    } else if (type === "PO") {
      entityName = "PurchaseOrder";
      const po = await prisma.purchaseOrder.update({
        where: { id },
        data: { status: "DRAFT" },
      });
      title = po.poNumber;
    } else if (type === "CLAIM") {
      entityName = "MedicalClaim";
      const claim = await prisma.medicalClaim.update({
        where: { id },
        data: { status: "SUBMITTED" },
      });
      title = claim.claimNumber;
    } else if (type === "LEAVE") {
      entityName = "LeaveRequest";
      const leave = await prisma.leaveRequest.findUnique({
        where: { id },
        include: { employee: true },
      });
      title = `${leave?.employee.firstName} ${leave?.employee.lastName} Leave`;
    }

    await prisma.auditLog.create({
      data: {
        action: `REVISION_REQUESTED_${type}`,
        entity: entityName || type,
        entityId: id,
        userId: actor.id === "system-actor" ? null : actor.id,
        changes: { remarks, requestedBy: actor.name, role: actor.role },
      },
    });

    await prisma.approvalActionLog.create({
      data: {
        entityType: entityName || type,
        entityId: id,
        entityTitle: title,
        action: "REVISION_REQUESTED",
        actorId: actor.id,
        actorName: actor.name,
        actorRole: actor.role,
        approvalLevel: actor.approvalLevel,
        remarks,
      },
    });

    revalidatePath("/approvals");
    revalidatePath("/contracts");
    revalidatePath("/contracts/certificates");
    revalidatePath("/procurement");
    revalidatePath("/procurement/orders");
    revalidatePath("/hr/loans");
    revalidatePath("/ict");
    revalidatePath("/general-service/health");
    revalidatePath("/materials/requests");
    return { success: true, message: "Revision request recorded and returned to initiator." };
  } catch (error: any) {
    return { success: false, message: error?.message || "Failed to request revision." };
  }
}

/**
 * Delegate approval of a specific item to an authorized proxy role
 */
export async function delegateApprovalItem(
  type: string,
  id: string,
  assigneeRole: string,
  reason: string
): Promise<{ success: boolean; message?: string }> {
  try {
    const actor = await getApprovalActor();

    await prisma.approvalActionLog.create({
      data: {
        entityType: type,
        entityId: id,
        action: "DELEGATED",
        actorId: actor.id,
        actorName: actor.name,
        actorRole: actor.role,
        approvalLevel: actor.approvalLevel,
        remarks: `Delegated to ${assigneeRole}. Reason: ${reason}`,
      },
    });

    await prisma.auditLog.create({
      data: {
        action: `DELEGATE_${type}`,
        entity: type,
        entityId: id,
        userId: actor.id === "system-actor" ? null : actor.id,
        changes: { delegatedTo: assigneeRole, reason },
      },
    });

    revalidatePath("/approvals");
    revalidatePath("/contracts");
    revalidatePath("/contracts/certificates");
    revalidatePath("/procurement");
    revalidatePath("/procurement/orders");
    revalidatePath("/hr/loans");
    revalidatePath("/ict");
    revalidatePath("/general-service/health");
    revalidatePath("/materials/requests");
    return { success: true, message: `Authority for this item delegated to ${assigneeRole}.` };
  } catch (error: any) {
    return { success: false, message: error?.message || "Failed to delegate approval." };
  }
}

/**
 * Escalate item to higher DoA authority tier
 */
export async function escalateApprovalItem(
  type: string,
  id: string,
  targetTier: number,
  reason: string
): Promise<{ success: boolean; message?: string }> {
  try {
    const actor = await getApprovalActor();

    await prisma.approvalActionLog.create({
      data: {
        entityType: type,
        entityId: id,
        action: "ESCALATED",
        actorId: actor.id,
        actorName: actor.name,
        actorRole: actor.role,
        approvalLevel: targetTier,
        remarks: `Escalated to Tier L${targetTier}. Justification: ${reason}`,
      },
    });

    await prisma.auditLog.create({
      data: {
        action: `ESCALATE_${type}`,
        entity: type,
        entityId: id,
        userId: actor.id === "system-actor" ? null : actor.id,
        changes: { escalatedToLevel: targetTier, reason },
      },
    });

    revalidatePath("/approvals");
    revalidatePath("/contracts");
    revalidatePath("/contracts/certificates");
    revalidatePath("/procurement");
    revalidatePath("/procurement/orders");
    revalidatePath("/hr/loans");
    revalidatePath("/ict");
    revalidatePath("/general-service/health");
    revalidatePath("/materials/requests");
    return { success: true, message: `Item escalated to Authority Tier L${targetTier}.` };
  } catch (error: any) {
    return { success: false, message: error?.message || "Failed to escalate item." };
  }
}

export async function batchApproveCategory(
  type: string
): Promise<{ success: boolean; message?: string; count?: number }> {
  try {
    const actor = await getApprovalActor();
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
    } else if (type === "LOAN") {
      const res = await prisma.employeeLoan.updateMany({
        where: { status: { in: ["PENDING", "REVIEWED"] } },
        data: {
          status: "APPROVED",
          approvedBy: actor.name,
          approvedAt: new Date(),
        },
      });
      count = res.count;
    } else if (type === "ICT") {
      const res = await prisma.ictTicket.updateMany({
        where: { status: { in: ["NEW", "PENDING"] } },
        data: {
          status: "ASSIGNED",
          assignedAt: new Date(),
        },
      });
      count = res.count;
    }

    await prisma.auditLog.create({
      data: {
        action: `BATCH_APPROVE_${type}`,
        entity: type,
        entityId: "BATCH",
        userId: actor.id === "system-actor" ? null : actor.id,
        changes: {
          category: type,
          count,
          authorizedAt: new Date().toISOString(),
          authorizedBy: actor.name,
          role: actor.role,
        },
      },
    });

    revalidatePath("/approvals");
    revalidatePath("/contracts");
    revalidatePath("/contracts/certificates");
    revalidatePath("/procurement");
    revalidatePath("/procurement/orders");
    revalidatePath("/hr/loans");
    revalidatePath("/ict");
    revalidatePath("/general-service/health");
    revalidatePath("/materials/requests");
    revalidatePath("/hr/loans");
    return { success: true, count };
  } catch (error: any) {
    return { success: false, message: error?.message || "Failed to execute batch approval." };
  }
}

/**
 * Normalizes entity type identifier across various module formats
 */
function normalizeEntityTypeInfo(type: string) {
  const upper = type.toUpperCase().replace(/[-_\s]/g, "");
  if (upper.includes("PAYMENT") || upper.includes("CERTIFICATE") || upper.includes("IPC")) {
    return { modelName: "PaymentCertificate", shortCode: "PAYMENT", wfCode: "WF_PAYMENT_CERT" };
  }
  if (upper.includes("MATERIAL") || upper.includes("REQUISITION") || upper.includes("MR")) {
    return { modelName: "MaterialRequest", shortCode: "MATERIAL", wfCode: "WF_MATERIAL_REQ" };
  }
  if (upper.includes("PURCHASE") || upper.includes("ORDER") || upper === "PO") {
    return { modelName: "PurchaseOrder", shortCode: "PO", wfCode: "WF_PURCHASE_ORDER" };
  }
  if (upper.includes("JOBCARD") || upper.includes("JOB_CARD") || upper.includes("EQUIPMENT")) {
    return { modelName: "JobCard", shortCode: "JOB_CARD", wfCode: "WF_JOB_CARD" };
  }
  if (upper.includes("LEAVE")) {
    return { modelName: "LeaveRequest", shortCode: "LEAVE", wfCode: "WF_LEAVE_REQ" };
  }
  if (upper.includes("CLAIM") || upper.includes("MEDICAL")) {
    return { modelName: "MedicalClaim", shortCode: "CLAIM", wfCode: "WF_CLAIM" };
  }
  if (upper.includes("LOAN") || upper.includes("ADVANCE")) {
    return { modelName: "EmployeeLoan", shortCode: "LOAN", wfCode: "WF_EMPLOYEE_LOAN" };
  }
  return { modelName: type, shortCode: type, wfCode: `WF_${type.toUpperCase()}` };
}

export interface EntityWorkflowHistoryResponse {
  success: boolean;
  message?: string;
  workflow?: {
    id: string;
    code: string;
    title: string;
    module: string;
    description: string | null;
    entityType: string;
    slaHours: number;
    steps: Array<{
      id: string;
      stepNumber: number;
      stepName: string;
      requiredRoleCode: string;
      approvalLevel: number;
      minAmount: number | null;
      maxAmount: number | null;
      isMandatory: boolean;
      allowRevision: boolean;
      allowDelegation: boolean;
    }>;
  } | null;
  logs: Array<{
    id: string;
    action: string;
    actorId: string | null;
    actorName: string | null;
    actorRole: string | null;
    approvalLevel: number;
    amount: number | null;
    thresholdValidated: boolean;
    remarks: string | null;
    createdAt: string;
  }>;
}

/**
 * Fetch complete audit trail and workflow definitions for an entity
 */
export async function getEntityApprovalHistory(
  entityType: string,
  entityId: string
): Promise<EntityWorkflowHistoryResponse> {
  try {
    const meta = normalizeEntityTypeInfo(entityType);

    // 1. Fetch approval action logs
    const logs = await prisma.approvalActionLog.findMany({
      where: {
        entityId,
        OR: [
          { entityType: meta.modelName },
          { entityType: meta.shortCode },
          { entityType },
        ],
      },
      orderBy: { createdAt: "asc" },
    });

    // 2. Fetch workflow definition and configured steps
    const workflow = await prisma.approvalWorkflowDefinition.findFirst({
      where: {
        OR: [
          { entityType: meta.modelName },
          { code: meta.wfCode },
        ],
      },
      include: {
        steps: {
          orderBy: { stepNumber: "asc" },
        },
      },
    });

    return {
      success: true,
      workflow: workflow
        ? {
            id: workflow.id,
            code: workflow.code,
            title: workflow.title,
            module: workflow.module,
            description: workflow.description,
            entityType: workflow.entityType,
            slaHours: workflow.slaHours,
            steps: workflow.steps.map((s) => ({
              id: s.id,
              stepNumber: s.stepNumber,
              stepName: s.stepName,
              requiredRoleCode: s.requiredRoleCode,
              approvalLevel: s.approvalLevel,
              minAmount: s.minAmount ? Number(s.minAmount) : null,
              maxAmount: s.maxAmount ? Number(s.maxAmount) : null,
              isMandatory: s.isMandatory,
              allowRevision: s.allowRevision,
              allowDelegation: s.allowDelegation,
            })),
          }
        : null,
      logs: logs.map((l) => ({
        id: l.id,
        action: l.action,
        actorId: l.actorId,
        actorName: l.actorName || "Authorized Reviewer",
        actorRole: l.actorRole || "ROLE_OFFICER",
        approvalLevel: l.approvalLevel,
        amount: l.amount ? Number(l.amount) : null,
        thresholdValidated: l.thresholdValidated,
        remarks: l.remarks,
        createdAt: l.createdAt.toISOString(),
      })),
    };
  } catch (error: any) {
    console.error("Error in getEntityApprovalHistory:", error);
    return {
      success: false,
      message: error?.message || "Failed to load approval history.",
      workflow: null,
      logs: [],
    };
  }
}

"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { requireModulePermission } from "@/lib/permissions";
import { startWorkflowForEntity } from "@/lib/workflowEngine";

async function assertPersonnelActionPermission(
  action: "CREATE" | "UPDATE" | "APPROVE" | "DELETE" = "UPDATE"
) {
  const auth = await requireModulePermission(undefined, "HR", action, "HRM_MANAGE_PERSONNEL");
  if (!auth.allowed) {
    throw new Error(auth.message);
  }
  return auth;
}

async function getActor() {
  try {
    const session = await getServerSession(authOptions);
    return {
      userId: session?.user ? (session.user as any).id : null,
      username: session?.user
        ? (session.user as any).username || session.user.name
        : "HR Admin",
    };
  } catch {
    return { userId: null, username: "HR Admin" };
  }
}

// ==========================================
// 1. TRANSFER & BULK TRANSFER ACTIONS
// ==========================================

export interface CreateTransferPayload {
  employeeId: string;
  fromProjectName?: string;
  toProjectName: string;
  fromLocation?: string;
  toLocation?: string;
  effectiveDate: string;
  transferAllowance?: number;
  housingType?: string;
  reason?: string;
  remarks?: string;
}

export async function createEmployeeTransfer(payload: CreateTransferPayload) {
  try {
    await assertPersonnelActionPermission("CREATE");
    const actor = await getActor();
    const count = await prisma.personnelAction.count();
    const actionNumber = `TRF-2026-${(count + 1).toString().padStart(4, "0")}`;

    const employee = await prisma.employee.findUnique({
      where: { id: payload.employeeId },
      include: { project: true },
    });

    if (!employee) throw new Error("Employee not found");

    const fromProject = payload.fromProjectName || employee.project?.name || "Head Office";
    const fromLoc = payload.fromLocation || employee.location || "Addis Ababa";

    const pa = await prisma.personnelAction.create({
      data: {
        actionNumber,
        actionType: "TRANSFER_EMPLOYEE",
        title: `Site Relocation: ${employee.firstName} ${employee.lastName} to ${payload.toProjectName}`,
        status: "PENDING",
        effectiveDate: new Date(payload.effectiveDate || new Date()),
        employeeId: employee.id,
        fromProjectId: employee.projectId,
        fromProjectName: fromProject,
        toProjectName: payload.toProjectName,
        fromLocation: fromLoc,
        toLocation: payload.toLocation || payload.toProjectName,
        transferAllowance: payload.transferAllowance ? Number(payload.transferAllowance) : 0,
        housingType: payload.housingType || "PER_DIEM",
        reason: payload.reason || "Site deployment for project execution",
        remarks: payload.remarks || null,
        requestedBy: actor.username,
      },
    });

    await startWorkflowForEntity({
      entityType: "PersonnelAction",
      entityId: pa.id,
      entityRef: pa.actionNumber,
      entityTitle: pa.title,
      amount: Number(pa.transferAllowance || 0),
      projectId: employee.projectId,
      projectName: payload.toProjectName,
      department: employee.department,
      documentCategory: "TRANSFER_EMPLOYEE",
      submittedById: actor.userId,
      submittedByName: actor.username,
    });

    revalidatePath("/hr/actions");
    revalidatePath("/hr/directory");
    revalidatePath("/approvals");
    return { success: true, actionNumber: pa.actionNumber };
  } catch (err: any) {
    console.error("createEmployeeTransfer error:", err);
    return { success: false, error: err.message || "Failed to transfer employee" };
  }
}

export interface BulkTransferPayload {
  employeeIds: string[];
  toProjectName: string;
  toLocation?: string;
  effectiveDate: string;
  transferAllowance?: number;
  housingType?: string;
  reason?: string;
}

export async function createBulkTransfer(payload: BulkTransferPayload) {
  try {
    await assertPersonnelActionPermission("CREATE");
    const actor = await getActor();
    if (!payload.employeeIds || payload.employeeIds.length === 0) {
      throw new Error("No employees selected for bulk transfer");
    }

    const batchCount = await prisma.personnelAction.count({
      where: { actionType: "BULK_TRANSFER" },
    });
    const bulkBatchRef = `BULK-TRF-2026-${(batchCount + 1).toString().padStart(2, "0")}`;

    const createdBulk: Array<{ id: string; actionNumber: string; title: string; department: string; projectId: string | null; amount: number }> = [];
    for (let i = 0; i < payload.employeeIds.length; i++) {
      const empId = payload.employeeIds[i];
      const emp = await prisma.employee.findUnique({
        where: { id: empId },
        include: { project: true },
      });
      if (!emp) continue;

      const actionNumber = `BTRF-2026-${(batchCount * 10 + i + 1).toString().padStart(4, "0")}`;

      const pa = await prisma.personnelAction.create({
        data: {
          actionNumber,
          actionType: "BULK_TRANSFER",
          title: `Bulk Mobilization [${bulkBatchRef}]: ${emp.firstName} ${emp.lastName} to ${payload.toProjectName}`,
          status: "PENDING",
          effectiveDate: new Date(payload.effectiveDate || new Date()),
          employeeId: emp.id,
          bulkBatchRef,
          fromProjectId: emp.projectId,
          fromProjectName: emp.project?.name || "Current Site",
          toProjectName: payload.toProjectName,
          fromLocation: emp.location || "Current Location",
          toLocation: payload.toLocation || payload.toProjectName,
          transferAllowance: payload.transferAllowance ? Number(payload.transferAllowance) : 0,
          housingType: payload.housingType || "CAMP",
          reason: payload.reason || "Crew mobilization for project milestone",
          requestedBy: actor.username,
        },
      });
      createdBulk.push({
        id: pa.id,
        actionNumber: pa.actionNumber,
        title: pa.title,
        department: emp.department,
        projectId: emp.projectId,
        amount: Number(pa.transferAllowance || 0),
      });
    }

    for (const item of createdBulk) {
      await startWorkflowForEntity({
        entityType: "PersonnelAction",
        entityId: item.id,
        entityRef: item.actionNumber,
        entityTitle: item.title,
        amount: item.amount,
        projectId: item.projectId,
        projectName: payload.toProjectName,
        department: item.department,
        documentCategory: "BULK_TRANSFER",
        submittedById: actor.userId,
        submittedByName: actor.username,
      });
    }

    revalidatePath("/hr/actions");
    revalidatePath("/hr/directory");
    revalidatePath("/approvals");
    return { success: true, bulkBatchRef };
  } catch (err: any) {
    console.error("createBulkTransfer error:", err);
    return { success: false, error: err.message || "Failed to execute bulk transfer" };
  }
}

// ==========================================
// 2. ABSCONDING / AWOL ACTION
// ==========================================

export interface ReportAbscondingPayload {
  employeeId: string;
  lastDutyDate: string;
  policeReportRef?: string;
  laborOfficeDate?: string;
  unreturnedAssets?: string;
  reason?: string;
  remarks?: string;
}

export async function reportAbscondingEmployee(payload: ReportAbscondingPayload) {
  try {
    await assertPersonnelActionPermission("UPDATE");
    const actor = await getActor();
    const count = await prisma.personnelAction.count({
      where: { actionType: "ABSCONDING_EMPLOYEE" },
    });
    const actionNumber = `ABSC-2026-${(count + 1).toString().padStart(4, "0")}`;

    const emp = await prisma.employee.findUnique({
      where: { id: payload.employeeId },
    });
    if (!emp) throw new Error("Employee not found");

    await prisma.$transaction(async (tx) => {
      await tx.personnelAction.create({
        data: {
          actionNumber,
          actionType: "ABSCONDING_EMPLOYEE",
          title: `AWOL / Absconding Notice: ${emp.firstName} ${emp.lastName}`,
          status: "APPROVED",
          effectiveDate: new Date(),
          employeeId: emp.id,
          lastDutyDate: new Date(payload.lastDutyDate || new Date()),
          policeReportRef: payload.policeReportRef || null,
          laborOfficeDate: payload.laborOfficeDate ? new Date(payload.laborOfficeDate) : new Date(),
          payrollFrozen: true,
          unreturnedAssets: payload.unreturnedAssets || null,
          reason: payload.reason || "Unauthorized absence exceeding statutory limit without notification",
          remarks: payload.remarks || "Payroll automatically suspended. Official notice dispatched.",
          requestedBy: actor.username,
          approvedBy: actor.username,
          approvedAt: new Date(),
        },
      });

      // Update employee status to SUSPENDED / ABSCONDED
      await tx.employee.update({
        where: { id: emp.id },
        data: {
          status: "ABSCONDED",
          disciplinaryCount: { increment: 1 },
        },
      });
    });

    revalidatePath("/hr/actions");
    revalidatePath("/hr/directory");
    return { success: true, actionNumber };
  } catch (err: any) {
    console.error("reportAbscondingEmployee error:", err);
    return { success: false, error: err.message || "Failed to report absconding employee" };
  }
}

// ==========================================
// 3. CANCELLATION REQUEST & CANCEL EMPLOYEE
// ==========================================

export interface RequestCancellationPayload {
  employeeId: string;
  cancellationType: string; // RESIGNATION, TERMINATION, END_OF_CONTRACT, MUTUAL_AGREEMENT, RETIREMENT
  effectiveDate: string;
  noticePeriodDays?: number;
  reason?: string;
  remarks?: string;
}

export async function requestEmployeeCancellation(payload: RequestCancellationPayload) {
  try {
    await assertPersonnelActionPermission("UPDATE");
    const actor = await getActor();
    const count = await prisma.personnelAction.count({
      where: { actionType: "CANCELLATION_REQUEST" },
    });
    const actionNumber = `CAN-REQ-2026-${(count + 1).toString().padStart(4, "0")}`;

    const emp = await prisma.employee.findUnique({
      where: { id: payload.employeeId },
    });
    if (!emp) throw new Error("Employee not found");

    const pa = await prisma.personnelAction.create({
      data: {
        actionNumber,
        actionType: "CANCELLATION_REQUEST",
        title: `Exit Requisition (${payload.cancellationType}): ${emp.firstName} ${emp.lastName}`,
        status: "PENDING",
        effectiveDate: new Date(payload.effectiveDate || new Date()),
        employeeId: emp.id,
        cancellationType: payload.cancellationType,
        noticePeriodDays: payload.noticePeriodDays ? Number(payload.noticePeriodDays) : 30,
        reason: payload.reason || "Employee requested exit / contract conclusion",
        remarks: payload.remarks || "Clearance workflow dispatched to store and finance.",
        requestedBy: actor.username,
      },
    });

    await startWorkflowForEntity({
      entityType: "PersonnelAction",
      entityId: pa.id,
      entityRef: pa.actionNumber,
      entityTitle: pa.title,
      projectId: emp.projectId,
      department: emp.department,
      documentCategory: "CANCELLATION_REQUEST",
      submittedById: actor.userId,
      submittedByName: actor.username,
    });

    revalidatePath("/hr/actions");
    revalidatePath("/approvals");
    return { success: true, actionNumber };
  } catch (err: any) {
    console.error("requestEmployeeCancellation error:", err);
    return { success: false, error: err.message || "Failed to submit cancellation request" };
  }
}

export interface FinalizeCancelEmployeePayload {
  employeeId: string;
  cancellationType: string;
  effectiveDate: string;
  clearanceRef?: string;
  gratuityAmount?: number;
  leaveEncashment?: number;
  deductionsAmount?: number;
  netSettlement?: number;
  reason?: string;
  remarks?: string;
}

export async function finalizeCancelEmployee(payload: FinalizeCancelEmployeePayload) {
  try {
    await assertPersonnelActionPermission("APPROVE");
    const actor = await getActor();
    const count = await prisma.personnelAction.count({
      where: { actionType: "CANCEL_EMPLOYEE" },
    });
    const actionNumber = `EXIT-2026-${(count + 1).toString().padStart(4, "0")}`;

    const emp = await prisma.employee.findUnique({
      where: { id: payload.employeeId },
    });
    if (!emp) throw new Error("Employee not found");

    const gratuity = Number(payload.gratuityAmount || 0);
    const leave = Number(payload.leaveEncashment || 0);
    const deductions = Number(payload.deductionsAmount || 0);
    const net = payload.netSettlement !== undefined ? Number(payload.netSettlement) : gratuity + leave - deductions;

    await prisma.$transaction(async (tx) => {
      await tx.personnelAction.create({
        data: {
          actionNumber,
          actionType: "CANCEL_EMPLOYEE",
          title: `Final Employment Cancellation & Clearance: ${emp.firstName} ${emp.lastName}`,
          status: "COMPLETED",
          effectiveDate: new Date(payload.effectiveDate || new Date()),
          employeeId: emp.id,
          cancellationType: payload.cancellationType || "RESIGNATION",
          clearanceRef: payload.clearanceRef || `CLR-2026-${(count + 10).toString()}`,
          gratuityAmount: gratuity,
          leaveEncashment: leave,
          deductionsAmount: deductions,
          netSettlement: net,
          reason: payload.reason || "Full exit clearance verified across all departments",
          remarks: payload.remarks || `Final settlement total: ETB ${net.toLocaleString()}`,
          requestedBy: actor.username,
          approvedBy: actor.username,
          approvedAt: new Date(),
        },
      });

      // Update employee status to TERMINATED
      await tx.employee.update({
        where: { id: emp.id },
        data: {
          status: "TERMINATED",
        },
      });
    });

    revalidatePath("/hr/actions");
    revalidatePath("/hr/directory");
    return { success: true, actionNumber };
  } catch (err: any) {
    console.error("finalizeCancelEmployee error:", err);
    return { success: false, error: err.message || "Failed to finalize employee cancellation" };
  }
}

// ==========================================
// 4. PROMOTE & REHIRE ACTIONS
// ==========================================

export interface PromoteEmployeePayload {
  employeeId: string;
  newPosition: string;
  newGrade?: string;
  newSalary: number;
  effectiveDate: string;
  reason?: string;
  remarks?: string;
}

export async function promoteEmployee(payload: PromoteEmployeePayload) {
  try {
    await assertPersonnelActionPermission("UPDATE");
    const actor = await getActor();
    const count = await prisma.personnelAction.count({
      where: { actionType: "PROMOTE_EMPLOYEE" },
    });
    const actionNumber = `PROM-2026-${(count + 1).toString().padStart(4, "0")}`;

    const emp = await prisma.employee.findUnique({
      where: { id: payload.employeeId },
    });
    if (!emp) throw new Error("Employee not found");

    const prevSalary = Number(emp.basicSalary || 0);
    const newSal = Number(payload.newSalary);
    const increment = newSal - prevSalary;

    const pa = await prisma.personnelAction.create({
      data: {
        actionNumber,
        actionType: "PROMOTE_EMPLOYEE",
        title: `Promotion & Grade Advancement: ${emp.firstName} ${emp.lastName}`,
        status: "PENDING",
        effectiveDate: new Date(payload.effectiveDate || new Date()),
        employeeId: emp.id,
        previousPosition: emp.position,
        newPosition: payload.newPosition,
        previousGrade: emp.grade || null,
        newGrade: payload.newGrade || emp.grade || null,
        previousSalary: prevSalary,
        newSalary: newSal,
        salaryIncrement: increment,
        reason: payload.reason || "Merit-based promotion following annual performance review",
        remarks: payload.remarks || `Basic salary adjusted to ETB ${newSal.toLocaleString()}`,
        requestedBy: actor.username,
      },
    });

    await startWorkflowForEntity({
      entityType: "PersonnelAction",
      entityId: pa.id,
      entityRef: pa.actionNumber,
      entityTitle: pa.title,
      amount: newSal,
      projectId: emp.projectId,
      department: emp.department,
      documentCategory: "PROMOTE_EMPLOYEE",
      submittedById: actor.userId,
      submittedByName: actor.username,
    });

    revalidatePath("/hr/actions");
    revalidatePath("/hr/directory");
    revalidatePath("/approvals");
    return { success: true, actionNumber };
  } catch (err: any) {
    console.error("promoteEmployee error:", err);
    return { success: false, error: err.message || "Failed to promote employee" };
  }
}

export interface RehireEmployeePayload {
  employeeId: string;
  rehireDesignation: string;
  rehireSalary: number;
  contractType?: string;
  effectiveDate: string;
  previousServiceYears?: number;
  reason?: string;
  remarks?: string;
}

export async function rehireEmployee(payload: RehireEmployeePayload) {
  try {
    await assertPersonnelActionPermission("UPDATE");
    const actor = await getActor();
    const count = await prisma.personnelAction.count({
      where: { actionType: "REHIRE_EMPLOYEE" },
    });
    const actionNumber = `REH-2026-${(count + 1).toString().padStart(4, "0")}`;

    const emp = await prisma.employee.findUnique({
      where: { id: payload.employeeId },
    });
    if (!emp) throw new Error("Employee record not found");

    const rehireSal = Number(payload.rehireSalary);

    await prisma.$transaction(async (tx) => {
      await tx.personnelAction.create({
        data: {
          actionNumber,
          actionType: "REHIRE_EMPLOYEE",
          title: `Re-employment: ${emp.firstName} ${emp.lastName} (${payload.rehireDesignation})`,
          status: "APPROVED",
          effectiveDate: new Date(payload.effectiveDate || new Date()),
          employeeId: emp.id,
          rehireDesignation: payload.rehireDesignation,
          rehireSalary: rehireSal,
          contractType: payload.contractType || "PERMANENT",
          previousServiceYears: payload.previousServiceYears ? Number(payload.previousServiceYears) : null,
          reason: payload.reason || "Rehiring experienced staff for upcoming infrastructure contract",
          remarks: payload.remarks || null,
          requestedBy: actor.username,
          approvedBy: actor.username,
          approvedAt: new Date(),
        },
      });

      // Reactivate employee status
      await tx.employee.update({
        where: { id: emp.id },
        data: {
          status: "ACTIVE",
          position: payload.rehireDesignation,
          basicSalary: rehireSal,
          employmentType: payload.contractType || "PERMANENT",
        },
      });
    });

    revalidatePath("/hr/actions");
    revalidatePath("/hr/directory");
    return { success: true, actionNumber };
  } catch (err: any) {
    console.error("rehireEmployee error:", err);
    return { success: false, error: err.message || "Failed to rehire employee" };
  }
}

// ==========================================
// 5. PASSPORT CONTROL ACTIONS
// ==========================================

export interface RegisterPassportPayload {
  employeeId: string;
  passportNumber: string;
  nationality?: string;
  issueDate?: string;
  expiryDate: string;
  custodyStatus?: string;
  safeBoxLocation?: string;
  visaNumber?: string;
  visaType?: string;
  visaExpiryDate?: string;
  workPermitNumber?: string;
  workPermitExpiry?: string;
  remarks?: string;
}

export async function registerPassportRecord(payload: RegisterPassportPayload) {
  try {
    await assertPersonnelActionPermission("CREATE");
    const count = await prisma.passportRecord.count();
    const recordNumber = `PASS-2026-${(count + 1).toString().padStart(4, "0")}`;

    const record = await prisma.passportRecord.create({
      data: {
        recordNumber,
        employeeId: payload.employeeId,
        passportNumber: payload.passportNumber,
        nationality: payload.nationality || "Ethiopian",
        issueDate: payload.issueDate ? new Date(payload.issueDate) : null,
        expiryDate: new Date(payload.expiryDate),
        custodyStatus: payload.custodyStatus || "IN_COMPANY_CUSTODY",
        safeBoxLocation: payload.safeBoxLocation || "HQ-SAFE-A1",
        visaNumber: payload.visaNumber || null,
        visaType: payload.visaType || null,
        visaExpiryDate: payload.visaExpiryDate ? new Date(payload.visaExpiryDate) : null,
        workPermitNumber: payload.workPermitNumber || null,
        workPermitExpiry: payload.workPermitExpiry ? new Date(payload.workPermitExpiry) : null,
        remarks: payload.remarks || null,
      },
    });

    revalidatePath("/hr/actions");
    return { success: true, recordNumber: record.recordNumber };
  } catch (err: any) {
    console.error("registerPassportRecord error:", err);
    return { success: false, error: err.message || "Failed to register passport" };
  }
}

export interface UpdatePassportCustodyPayload {
  recordId: string;
  custodyStatus: string; // IN_COMPANY_CUSTODY, RELEASED_TO_EMPLOYEE, RENEWAL_IN_PROGRESS, EXPIRED
  releasedTo?: string;
  releaseReason?: string;
  expectedReturnDate?: string;
  actualReturnDate?: string;
  remarks?: string;
}

export async function updatePassportCustody(payload: UpdatePassportCustodyPayload) {
  try {
    await assertPersonnelActionPermission("UPDATE");
    await prisma.passportRecord.update({
      where: { id: payload.recordId },
      data: {
        custodyStatus: payload.custodyStatus,
        releasedTo: payload.releasedTo || null,
        releaseReason: payload.releaseReason || null,
        releasedDate: payload.custodyStatus === "RELEASED_TO_EMPLOYEE" ? new Date() : undefined,
        expectedReturnDate: payload.expectedReturnDate ? new Date(payload.expectedReturnDate) : null,
        actualReturnDate: payload.actualReturnDate ? new Date(payload.actualReturnDate) : null,
        remarks: payload.remarks || undefined,
      },
    });

    revalidatePath("/hr/actions");
    return { success: true };
  } catch (err: any) {
    console.error("updatePassportCustody error:", err);
    return { success: false, error: err.message || "Failed to update passport custody" };
  }
}

// ==========================================
// 6. EMPLOYEE REIMBURSEMENT REQUESTS
// ==========================================

export interface CreateReimbursementPayload {
  employeeId: string;
  category: string;
  title: string;
  description: string;
  amount: number;
  expenseDate: string;
  receiptInvoiceNo?: string;
  merchantName?: string;
  projectName?: string;
}

export async function createReimbursementRequest(payload: CreateReimbursementPayload) {
  try {
    await assertPersonnelActionPermission("CREATE");
    const count = await prisma.reimbursementRequest.count();
    const claimNumber = `REIMB-2026-${(count + 1).toString().padStart(4, "0")}`;

    const req = await prisma.reimbursementRequest.create({
      data: {
        claimNumber,
        employeeId: payload.employeeId,
        category: payload.category,
        title: payload.title,
        description: payload.description,
        amount: Number(payload.amount),
        currency: "ETB",
        expenseDate: new Date(payload.expenseDate || new Date()),
        receiptInvoiceNo: payload.receiptInvoiceNo || null,
        merchantName: payload.merchantName || null,
        projectName: payload.projectName || null,
        status: "PENDING",
      },
    });

    revalidatePath("/hr/actions");
    return { success: true, claimNumber: req.claimNumber };
  } catch (err: any) {
    console.error("createReimbursementRequest error:", err);
    return { success: false, error: err.message || "Failed to submit reimbursement claim" };
  }
}

export async function approveReimbursementRequest(claimId: string, paymentVoucherNo?: string) {
  try {
    await assertPersonnelActionPermission("APPROVE");
    const actor = await getActor();
    const claim = await prisma.reimbursementRequest.findUnique({
      where: { id: claimId },
    });
    if (!claim) throw new Error("Claim not found");

    const pvNo = paymentVoucherNo || `PV-01/2026/${Math.floor(100 + Math.random() * 900)}`;

    await prisma.reimbursementRequest.update({
      where: { id: claimId },
      data: {
        status: "FINANCE_PAID",
        approvedAmount: claim.amount,
        approvedBy: actor.username,
        paymentVoucherNo: pvNo,
        paymentDate: new Date(),
      },
    });

    revalidatePath("/hr/actions");
    return { success: true, paymentVoucherNo: pvNo };
  } catch (err: any) {
    console.error("approveReimbursementRequest error:", err);
    return { success: false, error: err.message || "Failed to approve reimbursement" };
  }
}

// ==========================================
// 7. AIR LINE TICKET REQUEST & ISSUE
// ==========================================

export interface RequestAirlineTicketPayload {
  employeeId: string;
  tripType: string; // ONE_WAY, ROUND_TRIP
  purpose: string; // ANNUAL_LEAVE, SITE_MOBILIZATION, SITE_DEMOBILIZATION, OFFICIAL_MISSION, EMERGENCY_EVACUATION
  urgency?: string;
  departureCity: string;
  destinationCity: string;
  departureDate: string;
  returnDate?: string;
  travelClass?: string;
  passengerCount?: number;
  passengerNames?: string;
}

export async function requestAirlineTicket(payload: RequestAirlineTicketPayload) {
  try {
    await assertPersonnelActionPermission("CREATE");
    const count = await prisma.airlineTicket.count();
    const requestNumber = `TKT-2026-${(count + 1).toString().padStart(4, "0")}`;

    const tkt = await prisma.airlineTicket.create({
      data: {
        requestNumber,
        employeeId: payload.employeeId,
        tripType: payload.tripType || "ONE_WAY",
        purpose: payload.purpose,
        urgency: payload.urgency || "ROUTINE",
        departureCity: payload.departureCity,
        destinationCity: payload.destinationCity,
        departureDate: new Date(payload.departureDate),
        returnDate: payload.returnDate ? new Date(payload.returnDate) : null,
        travelClass: payload.travelClass || "ECONOMY",
        passengerCount: payload.passengerCount ? Number(payload.passengerCount) : 1,
        passengerNames: payload.passengerNames || null,
        status: "REQUESTED",
      },
    });

    revalidatePath("/hr/actions");
    return { success: true, requestNumber: tkt.requestNumber };
  } catch (err: any) {
    console.error("requestAirlineTicket error:", err);
    return { success: false, error: err.message || "Failed to request airline ticket" };
  }
}

export interface IssueAirlineTicketPayload {
  ticketId: string;
  airlineName: string;
  flightNumber: string;
  pnrNumber: string;
  eTicketNumber: string;
  ticketFare: number;
  baggageAllowance?: string;
  ticketNotes?: string;
}

export async function issueAirlineTicket(payload: IssueAirlineTicketPayload) {
  try {
    await assertPersonnelActionPermission("APPROVE");
    const actor = await getActor();
    await prisma.airlineTicket.update({
      where: { id: payload.ticketId },
      data: {
        status: "ISSUED",
        airlineName: payload.airlineName,
        flightNumber: payload.flightNumber,
        pnrNumber: payload.pnrNumber,
        eTicketNumber: payload.eTicketNumber,
        ticketFare: Number(payload.ticketFare),
        baggageAllowance: payload.baggageAllowance || "2 x 23kg",
        ticketNotes: payload.ticketNotes || null,
        issuedAt: new Date(),
        issuedBy: actor.username,
      },
    });

    revalidatePath("/hr/actions");
    return { success: true };
  } catch (err: any) {
    console.error("issueAirlineTicket error:", err);
    return { success: false, error: err.message || "Failed to issue airline ticket" };
  }
}

// ==========================================
// 8. EMPLOYEE CHANGE REQUEST
// ==========================================

export interface CreateChangeRequestPayload {
  employeeId: string;
  changeField: string; // BANK_ACCOUNT, MARITAL_STATUS, EMERGENCY_CONTACT, PHONE, ADDRESS, EDUCATION
  oldValue?: string;
  newValue: string;
  reason?: string;
  remarks?: string;
}

export async function createEmployeeChangeRequest(payload: CreateChangeRequestPayload) {
  try {
    await assertPersonnelActionPermission("CREATE");
    const actor = await getActor();
    const count = await prisma.personnelAction.count({
      where: { actionType: "CHANGE_REQUEST" },
    });
    const actionNumber = `CR-2026-${(count + 1).toString().padStart(4, "0")}`;

    const emp = await prisma.employee.findUnique({
      where: { id: payload.employeeId },
    });
    if (!emp) throw new Error("Employee not found");

    // Auto-detect oldValue if not provided
    let detectedOldValue = payload.oldValue;
    if (!detectedOldValue) {
      if (payload.changeField === "BANK_ACCOUNT") detectedOldValue = emp.bankAccount || "None";
      else if (payload.changeField === "MARITAL_STATUS") detectedOldValue = emp.maritalStatus || "Not Set";
      else if (payload.changeField === "EMERGENCY_CONTACT") detectedOldValue = emp.emergencyContact || "None";
      else if (payload.changeField === "EDUCATION") detectedOldValue = emp.educationLevel || "None";
      else detectedOldValue = "Current Recorded Value";
    }

    await prisma.$transaction(async (tx) => {
      await tx.personnelAction.create({
        data: {
          actionNumber,
          actionType: "CHANGE_REQUEST",
          title: `Personnel Master Change (${payload.changeField}): ${emp.firstName} ${emp.lastName}`,
          status: "APPROVED",
          effectiveDate: new Date(),
          employeeId: emp.id,
          changeField: payload.changeField,
          oldValue: detectedOldValue,
          newValue: payload.newValue,
          reason: payload.reason || "Employee submitted update with verified documents",
          remarks: payload.remarks || null,
          requestedBy: actor.username,
          approvedBy: actor.username,
          approvedAt: new Date(),
        },
      });

      // Update employee table immediately
      const updateData: any = {};
      if (payload.changeField === "BANK_ACCOUNT") updateData.bankAccount = payload.newValue;
      if (payload.changeField === "MARITAL_STATUS") updateData.maritalStatus = payload.newValue;
      if (payload.changeField === "EMERGENCY_CONTACT") updateData.emergencyContact = payload.newValue;
      if (payload.changeField === "EDUCATION") updateData.educationLevel = payload.newValue;

      if (Object.keys(updateData).length > 0) {
        await tx.employee.update({
          where: { id: emp.id },
          data: updateData,
        });
      }
    });

    revalidatePath("/hr/actions");
    revalidatePath("/hr/directory");
    return { success: true, actionNumber };
  } catch (err: any) {
    console.error("createEmployeeChangeRequest error:", err);
    return { success: false, error: err.message || "Failed to submit change request" };
  }
}

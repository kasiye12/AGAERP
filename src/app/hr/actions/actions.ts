"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { requireModulePermission } from "@/lib/permissions";
import { startWorkflowForEntity } from "@/lib/workflowEngine";
import { formatEthiopianDate } from "@/lib/ethiopianCalendar";
import {
  TNT_LETTER_TEMPLATES,
  computeAmharicSalaryBreakdownText,
  type LetterEmployeeContext,
  type LetterTemplateOptions,
} from "@/lib/hrLetterTemplates";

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
    if (emp.status === "TERMINATED") {
      throw new Error("Employee is already terminated.");
    }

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

      // Mark open cancellation requests for this employee as COMPLETED
      await tx.personnelAction.updateMany({
        where: {
          employeeId: emp.id,
          actionType: "CANCELLATION_REQUEST",
          status: { in: ["PENDING", "APPROVED"] },
        },
        data: {
          status: "COMPLETED",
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
    revalidatePath("/hr/clearance");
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
  department?: string;
  projectId?: string;
  rehireSalary: number;
  transportAllowance?: number;
  perDiemDailyRate?: number;
  perDiemDays?: number;
  contractType?: string;
  effectiveDate: string;
  previousTerminationDate?: string;
  previousServiceYears?: number;
  reason?: string;
  remarks?: string;
  issueOfficialLetter?: boolean;
}

async function createLinkedOfficialLetter(
  tx: Parameters<Parameters<typeof prisma.$transaction>[0]>[0],
  params: {
    emp: {
      id: string;
      employeeCode: string;
      firstName: string;
      lastName: string;
      nameAmharic: string | null;
      department: string;
      departmentAmharic: string | null;
      position: string;
      positionAmharic: string | null;
      basicSalary: unknown;
      hireDate: Date;
      status: string;
      location: string | null;
      employmentType: string;
      isPensionExempt: boolean;
      pensionExemptReason: string | null;
      hasOtherCompanyPension: boolean;
    };
    templateId: string;
    refPrefix: string;
    effectiveDate: Date;
    options?: LetterTemplateOptions;
    overridePosition?: string;
    overrideSalary?: number;
    overrideDepartment?: string;
    signatoryName: string;
  }
) {
  const tmpl = TNT_LETTER_TEMPLATES.find((t) => t.id === params.templateId);
  if (!tmpl) return null;

  const dateEt = formatEthiopianDate(params.effectiveDate);
  const ctx: LetterEmployeeContext = {
    id: params.emp.id,
    employeeCode: params.emp.employeeCode,
    firstName: params.emp.firstName,
    lastName: params.emp.lastName,
    nameAmharic: params.emp.nameAmharic,
    department: params.overrideDepartment || params.emp.department,
    departmentAmharic: params.emp.departmentAmharic,
    position: params.overridePosition || params.emp.position,
    positionAmharic:
      params.overridePosition && params.overridePosition !== params.emp.position
        ? null
        : params.emp.positionAmharic,
    previousPosition: params.emp.positionAmharic || params.emp.position,
    basicSalary: params.overrideSalary ?? Number(params.emp.basicSalary || 0),
    hireDate: params.emp.hireDate.toISOString(),
    status: params.emp.status,
    location: params.emp.location,
    employmentType: params.emp.employmentType,
    isPensionExempt: params.emp.isPensionExempt,
    pensionExemptReason: params.emp.pensionExemptReason,
    hasOtherCompanyPension: params.emp.hasOtherCompanyPension,
  };

  const count = await tx.officialLetter.count();
  const referenceNo = `OF/TNT/HR/${params.refPrefix}-${(count + 1).toString().padStart(4, "0")}`;
  const recipientName = params.emp.nameAmharic || `${params.emp.firstName} ${params.emp.lastName}`;
  const bodyText = tmpl.generateBody(ctx, { dateEt, ...params.options });

  const safeSignatoryName =
    params.signatoryName &&
    !["admin", "hr admin", "system"].includes(params.signatoryName.trim().toLowerCase())
      ? params.signatoryName
      : "የሰው ኃይል አስተዳደርና ልማት መምሪያ";

  const letter = await tx.officialLetter.create({
    data: {
      referenceNo,
      date: params.effectiveDate,
      dateEt,
      employeeId: params.emp.id,
      recipientName,
      recipientAddress: params.emp.location || "አዲስ አበባ",
      letterType: tmpl.id,
      subject: tmpl.subject,
      bodyText,
      signatoryName: safeSignatoryName,
      signatoryTitle: "የሰው ኃይል አስተዳደርና ልማት መምሪያ ኃላፊ",
      ccRecipients: JSON.stringify(tmpl.defaultCcs),
      status: "ISSUED",
    },
  });

  return letter;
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
      include: { project: true },
    });
    if (!emp) throw new Error("Employee record not found");

    const selectedProject = payload.projectId
      ? await prisma.project.findUnique({
          where: { id: payload.projectId },
          select: { id: true, name: true, location: true },
        })
      : null;

    const rehireSal = Number(payload.rehireSalary);
    const transport = Math.max(0, Number(payload.transportAllowance) || 0);
    const pdDays = Math.max(0, Number(payload.perDiemDays) || 0);
    const pdRate = Math.max(0, Number(payload.perDiemDailyRate) || 0);
    const totalPerDiem = Math.round(pdDays * pdRate * 100) / 100;
    const effectiveDt = new Date(payload.effectiveDate || new Date());

    const { calc } = computeAmharicSalaryBreakdownText({
      basicSalary: rehireSal,
      transportAllowance: transport,
      perDiemDays: pdDays,
      perDiemDailyRate: pdRate,
      isPensionExempt: emp.isPensionExempt,
      pensionExemptReason: emp.pensionExemptReason,
      hasOtherCompanyPension: emp.hasOtherCompanyPension,
    });

    const result = await prisma.$transaction(async (tx) => {
      let letterId: string | null = null;
      if (payload.issueOfficialLetter !== false) {
        const prevTermEt = payload.previousTerminationDate
          ? `ከ${formatEthiopianDate(new Date(payload.previousTerminationDate))}`
          : undefined;
        const letter = await createLinkedOfficialLetter(tx, {
          emp,
          templateId: "REHIRE",
          refPrefix: "REH",
          effectiveDate: effectiveDt,
          overridePosition: payload.rehireDesignation,
          overrideSalary: rehireSal,
          overrideDepartment: payload.department || emp.department,
          signatoryName: actor.username,
          options: {
            projectName: selectedProject?.name || emp.project?.name || emp.location || undefined,
            departmentName: payload.department || emp.department,
            previousPosition: emp.positionAmharic || emp.position,
            transportAllowance: transport,
            perDiemDays: pdDays,
            perDiemDailyRate: pdRate,
            previousTerminationDateEt: prevTermEt,
          },
        });
        letterId = letter?.id || null;
      }

      const remarksCombined = [
        payload.remarks?.trim(),
        `Comp Breakdown -> Gross: ETB ${calc.grossEarnings.toFixed(2)}, Tax: ETB ${calc.incomeTax.toFixed(2)}, 7% Pension: ETB ${calc.employeePension7.toFixed(2)}, Net Pay: ETB ${calc.netPay.toFixed(2)}`,
      ]
        .filter(Boolean)
        .join(" | ");

      await tx.personnelAction.create({
        data: {
          actionNumber,
          actionType: "REHIRE_EMPLOYEE",
          title: `Re-employment: ${emp.firstName} ${emp.lastName} (${payload.rehireDesignation})`,
          status: "APPROVED",
          effectiveDate: effectiveDt,
          employeeId: emp.id,
          previousPosition: emp.position,
          newPosition: payload.rehireDesignation,
          previousSalary: Number(emp.basicSalary || 0),
          newSalary: rehireSal,
          toProjectId: selectedProject?.id || emp.projectId,
          toProjectName: selectedProject?.name || emp.project?.name || null,
          toLocation: selectedProject?.location || emp.location || null,
          transferAllowance: transport + totalPerDiem,
          rehireDesignation: payload.rehireDesignation,
          rehireSalary: rehireSal,
          contractType: payload.contractType || "PERMANENT",
          previousServiceYears: payload.previousServiceYears ? Number(payload.previousServiceYears) : null,
          reason: payload.reason || "Rehiring experienced former staff for open project assignment",
          remarks: remarksCombined,
          officialLetterRef: letterId,
          requestedBy: actor.username,
          approvedBy: actor.username,
          approvedAt: new Date(),
        },
      });

      // Reactivate employee master record
      await tx.employee.update({
        where: { id: emp.id },
        data: {
          status: "ACTIVE",
          position: payload.rehireDesignation,
          department: payload.department || emp.department,
          basicSalary: rehireSal,
          employmentType: payload.contractType || "PERMANENT",
          ...(selectedProject ? { projectId: selectedProject.id, location: selectedProject.location || selectedProject.name } : {}),
        },
      });

      return { letterId };
    });

    revalidatePath("/hr/actions");
    revalidatePath("/hr/directory");
    revalidatePath(`/hr/employee/${emp.id}`);
    revalidatePath("/hr/letters");
    return { success: true, actionNumber, letterId: result.letterId };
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

// ==========================================
// 9. TNT SALARY ADJUSTMENT, ACTING DELEGATION & SUSPENSION/REINSTATEMENT
// ==========================================

export interface AdjustSalaryPayload {
  employeeId: string;
  newBasicSalary: number;
  transportAllowance?: number;
  perDiemDailyRate?: number;
  perDiemDays?: number;
  effectiveDate: string;
  reason?: string;
  issueOfficialLetter?: boolean;
}

export async function adjustEmployeeSalary(payload: AdjustSalaryPayload) {
  try {
    await assertPersonnelActionPermission("UPDATE");
    const actor = await getActor();
    const emp = await prisma.employee.findUnique({
      where: { id: payload.employeeId },
      include: { project: true },
    });
    if (!emp) throw new Error("Employee not found");

    const count = await prisma.personnelAction.count({
      where: { actionType: "SALARY_ADJUSTMENT" },
    });
    const actionNumber = `SAL-2026-${(count + 1).toString().padStart(4, "0")}`;

    const prevSalary = Number(emp.basicSalary || 0);
    const newSalary = Number(payload.newBasicSalary);
    const increment = Math.round((newSalary - prevSalary) * 100) / 100;
    const transport = Math.max(0, Number(payload.transportAllowance) || 0);
    const pdDays = Math.max(0, Number(payload.perDiemDays) || 0);
    const pdRate = Math.max(0, Number(payload.perDiemDailyRate) || 0);
    const totalPerDiem = Math.round(pdDays * pdRate * 100) / 100;
    const effectiveDt = new Date(payload.effectiveDate || new Date());

    const { calc } = computeAmharicSalaryBreakdownText({
      basicSalary: newSalary,
      transportAllowance: transport,
      perDiemDays: pdDays,
      perDiemDailyRate: pdRate,
      isPensionExempt: emp.isPensionExempt,
      pensionExemptReason: emp.pensionExemptReason,
      hasOtherCompanyPension: emp.hasOtherCompanyPension,
    });

    const result = await prisma.$transaction(async (tx) => {
      let letterId: string | null = null;
      if (payload.issueOfficialLetter !== false) {
        const letter = await createLinkedOfficialLetter(tx, {
          emp,
          templateId: "SALARY_ADJUSTMENT",
          refPrefix: "SAL",
          effectiveDate: effectiveDt,
          overrideSalary: newSalary,
          signatoryName: actor.username,
          options: {
            projectName: emp.project?.name || emp.location || undefined,
            incrementAmount: Math.max(0, increment),
            transportAllowance: transport,
            perDiemDays: pdDays,
            perDiemDailyRate: pdRate,
          },
        });
        letterId = letter?.id || null;
      }

      await tx.personnelAction.create({
        data: {
          actionNumber,
          actionType: "SALARY_ADJUSTMENT",
          title: `Salary Adjustment: ${emp.firstName} ${emp.lastName} (${increment >= 0 ? "+" : ""}${increment.toLocaleString()} ETB)`,
          status: "APPROVED",
          effectiveDate: effectiveDt,
          employeeId: emp.id,
          previousPosition: emp.position,
          newPosition: emp.position,
          previousSalary: prevSalary,
          newSalary,
          salaryIncrement: increment,
          transferAllowance: transport + totalPerDiem,
          reason: payload.reason || "Management performance review & salary/per-diem adjustment",
          remarks: `Gross: ETB ${calc.grossEarnings.toFixed(2)} | Tax: ETB ${calc.incomeTax.toFixed(2)} | 7% Pension: ETB ${calc.employeePension7.toFixed(2)} | Net Pay: ETB ${calc.netPay.toFixed(2)}`,
          officialLetterRef: letterId,
          requestedBy: actor.username,
          approvedBy: actor.username,
          approvedAt: new Date(),
        },
      });

      await tx.employee.update({
        where: { id: emp.id },
        data: { basicSalary: newSalary },
      });

      return { letterId };
    });

    revalidatePath("/hr/actions");
    revalidatePath("/hr/directory");
    revalidatePath(`/hr/employee/${emp.id}`);
    revalidatePath("/hr/letters");
    return { success: true, actionNumber, letterId: result.letterId };
  } catch (err: any) {
    console.error("adjustEmployeeSalary error:", err);
    return { success: false, error: err.message || "Failed to adjust salary" };
  }
}

export interface ActingDelegationPayload {
  employeeId: string;
  actingRole: string;
  targetProjectName?: string;
  effectiveDate: string;
  responsibilityAllowance?: number;
  reason?: string;
  issueOfficialLetter?: boolean;
}

export async function createActingDelegation(payload: ActingDelegationPayload) {
  try {
    await assertPersonnelActionPermission("UPDATE");
    const actor = await getActor();
    const emp = await prisma.employee.findUnique({
      where: { id: payload.employeeId },
      include: { project: true },
    });
    if (!emp) throw new Error("Employee not found");

    const count = await prisma.personnelAction.count({
      where: { actionType: "ACTING_DELEGATION" },
    });
    const actionNumber = `ACT-2026-${(count + 1).toString().padStart(4, "0")}`;
    const effectiveDt = new Date(payload.effectiveDate || new Date());
    const allowance = Math.max(0, Number(payload.responsibilityAllowance) || 0);

    const result = await prisma.$transaction(async (tx) => {
      let letterId: string | null = null;
      if (payload.issueOfficialLetter !== false) {
        const letter = await createLinkedOfficialLetter(tx, {
          emp,
          templateId: "DELEGATION",
          refPrefix: "DEL",
          effectiveDate: effectiveDt,
          signatoryName: actor.username,
          options: {
            actingRole: payload.actingRole,
            projectName: payload.targetProjectName || emp.project?.name || emp.location || undefined,
          },
        });
        letterId = letter?.id || null;
      }

      await tx.personnelAction.create({
        data: {
          actionNumber,
          actionType: "ACTING_DELEGATION",
          title: `Acting Delegation: ${emp.firstName} ${emp.lastName} as ${payload.actingRole}`,
          status: "APPROVED",
          effectiveDate: effectiveDt,
          employeeId: emp.id,
          previousPosition: emp.position,
          newPosition: `Acting ${payload.actingRole}`,
          toProjectName: payload.targetProjectName || emp.project?.name || null,
          transferAllowance: allowance,
          reason: payload.reason || "Temporary acting assignment and administrative signatory delegation",
          officialLetterRef: letterId,
          requestedBy: actor.username,
          approvedBy: actor.username,
          approvedAt: new Date(),
        },
      });

      return { letterId };
    });

    revalidatePath("/hr/actions");
    revalidatePath(`/hr/employee/${emp.id}`);
    revalidatePath("/hr/letters");
    return { success: true, actionNumber, letterId: result.letterId };
  } catch (err: any) {
    console.error("createActingDelegation error:", err);
    return { success: false, error: err.message || "Failed to record acting delegation" };
  }
}

export interface SuspendOrReinstatePayload {
  employeeId: string;
  mode: "SUSPENSION" | "REINSTATEMENT";
  effectiveDate: string;
  reason: string;
  issueOfficialLetter?: boolean;
}

export async function suspendOrReinstateEmployee(payload: SuspendOrReinstatePayload) {
  try {
    await assertPersonnelActionPermission("UPDATE");
    const actor = await getActor();
    const emp = await prisma.employee.findUnique({
      where: { id: payload.employeeId },
      include: { project: true },
    });
    if (!emp) throw new Error("Employee not found");

    const isSuspension = payload.mode === "SUSPENSION";
    const actionType = isSuspension ? "SUSPENSION" : "REINSTATEMENT";
    const count = await prisma.personnelAction.count({ where: { actionType } });
    const actionNumber = `${isSuspension ? "SUSP" : "REIN"}-2026-${(count + 1).toString().padStart(4, "0")}`;
    const effectiveDt = new Date(payload.effectiveDate || new Date());

    const result = await prisma.$transaction(async (tx) => {
      let letterId: string | null = null;
      if (payload.issueOfficialLetter !== false) {
        const letter = await createLinkedOfficialLetter(tx, {
          emp,
          templateId: isSuspension ? "SUSPENSION" : "REINSTATEMENT",
          refPrefix: isSuspension ? "SUSP" : "REIN",
          effectiveDate: effectiveDt,
          signatoryName: actor.username,
          options: {
            projectName: emp.project?.name || emp.location || undefined,
          },
        });
        letterId = letter?.id || null;
      }

      await tx.personnelAction.create({
        data: {
          actionNumber,
          actionType,
          title: isSuspension
            ? `Disciplinary Suspension (Art. 27.4): ${emp.firstName} ${emp.lastName}`
            : `Return to Duty / Reinstatement: ${emp.firstName} ${emp.lastName}`,
          status: "APPROVED",
          effectiveDate: effectiveDt,
          employeeId: emp.id,
          payrollFrozen: isSuspension,
          reason: payload.reason,
          officialLetterRef: letterId,
          requestedBy: actor.username,
          approvedBy: actor.username,
          approvedAt: new Date(),
        },
      });

      await tx.employee.update({
        where: { id: emp.id },
        data: { status: isSuspension ? "SUSPENDED" : "ACTIVE" },
      });

      return { letterId };
    });

    revalidatePath("/hr/actions");
    revalidatePath("/hr/directory");
    revalidatePath(`/hr/employee/${emp.id}`);
    revalidatePath("/hr/letters");
    return { success: true, actionNumber, letterId: result.letterId };
  } catch (err: any) {
    console.error("suspendOrReinstateEmployee error:", err);
    return { success: false, error: err.message || "Failed to update employee duty status" };
  }
}

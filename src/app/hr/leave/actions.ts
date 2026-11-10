"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import {
  LEAVE_REGULATIONS_PROCLAMATION_1156,
  calculateAnnualLeaveEntitlement,
  calculateSickLeavePayTiers,
  calculateTerminationLeavePayout,
  calculateInpatientAnnualLeaveSuspension,
  generateLeaveCertificateNumber,
  validateLeaveApplication,
} from "@/lib/statutoryLeave";
import {
  validateInput,
  validateFormData,
  SubmitLeaveRequestSchema,
  ReviewLeaveRequestSchema,
  SuspendAnnualLeaveSchema,
  UpdateLeaveRequestSchema,
} from "@/lib/validation";
import { requireModulePermission } from "@/lib/permissions";
import { checkUserProjectAccess } from "@/lib/projectAccess";
import { startWorkflowForEntity, executeWorkflowAction } from "@/lib/workflowEngine";

function safeRevalidate(path: string) {
  try {
    revalidatePath(path);
  } catch {
    // Ignore outside request context
  }
}

export async function submitLeaveRequest(
  formData: FormData
): Promise<{ success: boolean; message?: string; certificateNo?: string }> {
  try {
    const auth = await requireModulePermission(undefined, "HR", "CREATE", "HRM_MANAGE_LEAVE");
    if (!auth.allowed) {
      return { success: false, message: auth.message };
    }

    const vResult = validateFormData(SubmitLeaveRequestSchema, formData);
    if (!vResult.success) {
      return { success: false, message: vResult.error };
    }

    const {
      employeeId,
      leaveType,
      startDate: startDateStr,
      endDate: endDateStr,
      reason,
      medicalCertNo,
      hospitalName,
    } = vResult.data;

    const startDate = new Date(startDateStr);
    const endDate = new Date(endDateStr);

    const employee = await prisma.employee.findUnique({
      where: { id: employeeId },
      include: {
        leaveRequests: {
          where: { status: "APPROVED" },
        },
      },
    });

    if (!employee) {
      return { success: false, message: "Selected employee does not exist." };
    }

    if (employee.projectId && auth.userId) {
      const hasAccess = await checkUserProjectAccess(auth.userId, employee.projectId);
      if (!hasAccess) {
        return { success: false, message: "Unauthorized: You do not have clearance to request leave for employees on this project." };
      }
    }

    // Compute prior sick days in last 12 months for sick leave tier calculation
    const oneYearAgo = new Date();
    oneYearAgo.setFullYear(oneYearAgo.getFullYear() - 1);
    let priorSickDays = 0;
    let priorAnnualDays = 0;

    employee.leaveRequests.forEach((req) => {
      const s = new Date(req.startDate);
      const e = new Date(req.endDate);
      const days = Math.ceil((e.getTime() - s.getTime()) / (1000 * 3600 * 24)) + 1;
      if (req.leaveType === "SICK" && e >= oneYearAgo) {
        priorSickDays += days;
      }
      if (req.leaveType === "ANNUAL") {
        priorAnnualDays += days;
      }
    });

    const tenure = calculateAnnualLeaveEntitlement(employee.hireDate, startDate);
    const annualBalanceRemaining = Math.max(0, tenure.statutoryDays - priorAnnualDays);

    // Statutory Validation
    const validation = validateLeaveApplication(
      {
        id: employee.id,
        gender: employee.gender,
        hireDate: employee.hireDate,
        basicSalary: Number(employee.basicSalary),
      },
      leaveType,
      startDate,
      endDate,
      {
        medicalCertNo,
        hospitalName,
        priorSickDaysInLast12Months: priorSickDays,
        annualLeaveBalanceRemaining: annualBalanceRemaining,
      }
    );

    if (!validation.isValid) {
      return {
        success: false,
        message: validation.errors.join(" "),
      };
    }

    // Sequence for Certificate Number
    const count = await prisma.leaveRequest.count();
    const certificateNo = generateLeaveCertificateNumber(count + 1);

    const category = LEAVE_REGULATIONS_PROCLAMATION_1156[leaveType];
    let payTierBreakdown: string | null = null;
    if (leaveType === "SICK") {
      const sickTiers = calculateSickLeavePayTiers(priorSickDays, validation.durationDays, Number(employee.basicSalary));
      payTierBreakdown = sickTiers.explanation;
    } else {
      payTierBreakdown = `${category?.payPercentage || 100}% Statutory Remuneration`;
    }

    const leave = await prisma.leaveRequest.create({
      data: {
        employeeId,
        leaveType,
        startDate,
        endDate,
        reason,
        status: "PENDING",
        certificateNo,
        medicalCertNo,
        hospitalName,
        payTierBreakdown,
        statutoryArticle: category?.legalArticle || "Labour Proclamation No. 1156/2019",
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "SUBMIT_LEAVE_REQUEST",
        entity: "LeaveRequest",
        entityId: leave.id,
        changes: {
          certificateNo,
          employee: `${employee.firstName} ${employee.lastName} (${employee.employeeCode})`,
          department: employee.department,
          leaveType,
          startDate: startDateStr,
          endDate: endDateStr,
          durationDays: validation.durationDays,
          reason,
          medicalCertNo,
          hospitalName,
          payTierBreakdown,
          warnings: validation.warnings,
        },
      },
    });

    await startWorkflowForEntity({
      entityType: "LeaveRequest",
      entityId: leave.id,
      entityRef: certificateNo,
      entityTitle: `${employee.firstName} ${employee.lastName} - ${leaveType}`,
      projectId: employee.projectId,
      department: employee.department,
      documentCategory: leaveType,
      submittedByName: `${employee.firstName} ${employee.lastName}`,
    });

    safeRevalidate("/hr/leave");
    safeRevalidate("/hr");
    safeRevalidate(`/hr/employee/${employeeId}`);
    safeRevalidate("/approvals");

    return {
      success: true,
      certificateNo,
      message: `Statutory leave request (${certificateNo}) submitted for ${employee.firstName} ${employee.lastName}.${
        validation.warnings.length > 0 ? " Note: " + validation.warnings.join(" ") : ""
      }`,
    };
  } catch (error: any) {
    console.error("Error submitting leave request:", error);
    return { success: false, message: error.message || "Failed to submit leave request." };
  }
}

export async function reviewLeaveRequest(
  id: string,
  status: "APPROVED" | "REJECTED",
  remarks?: string,
  reviewerName: string = "HR Manager"
): Promise<{ success: boolean; message?: string }> {
  try {
    const auth = await requireModulePermission(undefined, "HR", "APPROVE", "HRM_APPROVE_LEAVE");
    if (!auth.allowed) {
      return { success: false, message: auth.message };
    }

    const validation = validateInput(ReviewLeaveRequestSchema, {
      id,
      status,
      remarks,
      reviewerName,
    });
    if (!validation.success) {
      return { success: false, message: validation.error };
    }

    const leave = await prisma.leaveRequest.findUnique({
      where: { id },
      include: { employee: true },
    });

    if (!leave) {
      return { success: false, message: "Leave request not found." };
    }

    if (leave.employee.projectId && auth.userId) {
      const hasAccess = await checkUserProjectAccess(auth.userId, leave.employee.projectId);
      if (!hasAccess) {
        return { success: false, message: "Unauthorized: You do not have clearance to review leave for this project." };
      }
    }

    const wfAction =
      status === "APPROVED"
        ? "APPROVE"
        : status === "REJECTED"
        ? "REJECT"
        : status === "REVISION_REQUESTED"
        ? "RETURN"
        : status === "CANCELLED"
        ? "CANCEL"
        : "APPROVE";

    const wfRes = await executeWorkflowAction({
      entityType: "LeaveRequest",
      entityId: id,
      action: wfAction,
      comments: remarks || `Leave review (${status}) by ${reviewerName}`,
    });

    if (!wfRes.success) {
      return { success: false, message: wfRes.message || "Workflow review authorization failed." };
    }

    if (remarks || reviewerName) {
      await prisma.leaveRequest.update({
        where: { id },
        data: {
          ...(reviewerName ? { reviewedBy: reviewerName } : {}),
          ...(remarks ? { remarks } : {}),
        },
      });
    }

    await prisma.auditLog.create({
      data: {
        action: "REVIEW_LEAVE_REQUEST",
        entity: "LeaveRequest",
        entityId: id,
        changes: {
          certificateNo: leave.certificateNo,
          employee: `${leave.employee.firstName} ${leave.employee.lastName}`,
          status: wfRes.completed ? status : "IN_PROGRESS",
          reviewedBy: reviewerName,
          remarks: remarks || null,
        },
      },
    });

    safeRevalidate("/hr/leave");
    safeRevalidate("/hr");
    safeRevalidate(`/hr/employee/${leave.employeeId}`);
    safeRevalidate("/approvals");
    safeRevalidate("/approvals");

    return {
      success: true,
      message: `Leave request ${leave.certificateNo || id} ${status.toLowerCase()} for ${leave.employee.firstName} ${leave.employee.lastName}.`,
    };
  } catch (error: any) {
    console.error("Error reviewing leave request:", error);
    return { success: false, message: error.message || "Failed to review leave request." };
  }
}

/**
 * Suspends an active Annual Leave due to Inpatient Sickness under Ethiopian Labour Proclamation No. 1156/2019 Article 84.
 * Converts the overlapping hospitalization days to Sick Leave and restores remaining annual leave.
 */
export async function suspendAnnualLeaveForInpatientSickness(
  leaveId: string,
  hospitalizationStartDateStr: string,
  hospitalizationEndDateStr: string,
  medicalCertNo: string,
  hospitalName: string,
  justificationNotes?: string
): Promise<{ success: boolean; message?: string }> {
  try {
    const auth = await requireModulePermission(undefined, "HR", "APPROVE", "HRM_APPROVE_LEAVE");
    if (!auth.allowed) {
      return { success: false, message: auth.message };
    }

    const validation = validateInput(SuspendAnnualLeaveSchema, {
      leaveId,
      hospitalizationStartDateStr,
      hospitalizationEndDateStr,
      medicalCertNo,
      hospitalName,
      justificationNotes,
    });
    if (!validation.success) {
      return { success: false, message: validation.error };
    }

    const leave = await prisma.leaveRequest.findUnique({
      where: { id: leaveId },
      include: { employee: true },
    });

    if (!leave) {
      return { success: false, message: "Leave request not found." };
    }

    if (leave.employee.projectId && auth.userId) {
      const hasAccess = await checkUserProjectAccess(auth.userId, leave.employee.projectId);
      if (!hasAccess) {
        return { success: false, message: "Unauthorized: You do not have clearance to review leave for this project." };
      }
    }

    if (leave.leaveType !== "ANNUAL") {
      return { success: false, message: "Article 84 suspension applies strictly to Annual Vacation Leave." };
    }

    if (leave.status !== "APPROVED") {
      return { success: false, message: "Only approved annual leaves can be suspended for inpatient hospitalization." };
    }

    const suspension = calculateInpatientAnnualLeaveSuspension(
      leave.startDate,
      leave.endDate,
      hospitalizationStartDateStr,
      hospitalizationEndDateStr
    );

    if (!suspension.isValidSuspension) {
      return { success: false, message: suspension.explanation };
    }

    const hospStart = new Date(hospitalizationStartDateStr);
    const hospEnd = new Date(hospitalizationEndDateStr);

    // Update current annual leave as suspended
    await prisma.leaveRequest.update({
      where: { id: leaveId },
      data: {
        isSuspended: true,
        suspendedDate: hospStart,
        suspensionRemarks: `Article 84 Inpatient Suspension: Hospitalized at ${hospitalName} (Cert #${medicalCertNo}). ${justificationNotes || ""}`,
      },
    });

    // Create converted SICK leave for the hospitalization window
    const count = await prisma.leaveRequest.count();
    const sickCertNo = generateLeaveCertificateNumber(count + 1);

    await prisma.leaveRequest.create({
      data: {
        employeeId: leave.employeeId,
        leaveType: "SICK",
        startDate: hospStart,
        endDate: hospEnd,
        reason: `Article 84 Inpatient Hospitalization conversion from Annual Leave ${leave.certificateNo || leave.id}. Facility: ${hospitalName}`,
        status: "APPROVED",
        certificateNo: sickCertNo,
        medicalCertNo,
        hospitalName,
        payTierBreakdown: "100% Full Wages (Article 86(2)(a) Inpatient)",
        statutoryArticle: "Article 84 & 85–86",
        reviewedBy: "Chief Medical Officer / HR Director",
        reviewedAt: new Date(),
        remarks: "Approved under Labour Proclamation No. 1156/2019 Article 84.",
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "SUSPEND_ANNUAL_LEAVE_ARTICLE_84",
        entity: "LeaveRequest",
        entityId: leaveId,
        changes: {
          employee: `${leave.employee.firstName} ${leave.employee.lastName}`,
          hospitalName,
          medicalCertNo,
          hospitalizationDates: `${hospitalizationStartDateStr} to ${hospitalizationEndDateStr}`,
          convertedSickLeaveCertNo: sickCertNo,
          suspensionAnalysis: suspension.explanation,
        },
      },
    });

    safeRevalidate("/hr/leave");
    safeRevalidate("/hr");
    safeRevalidate(`/hr/employee/${leave.employeeId}`);

    return {
      success: true,
      message: `Annual leave successfully suspended under Article 84. ${suspension.explanation} New Sick Leave certificate: ${sickCertNo}.`,
    };
  } catch (error: any) {
    console.error("Error suspending annual leave:", error);
    return { success: false, message: error.message || "Failed to suspend annual leave." };
  }
}

/**
 * Calculates statutory payout in lieu of unused annual leave upon final employment contract termination under Article 80(2).
 */
export async function calculateTerminationLeavePayoutAction(
  employeeId: string,
  asOfDateStr?: string
): Promise<{
  success: boolean;
  message?: string;
  data?: {
    employeeName: string;
    employeeCode: string;
    basicSalary: number;
    dailyWage: number;
    tenureYears: number;
    statutoryQuotaDays: number;
    annualLeaveTakenDays: number;
    unusedAccruedDays: number;
    grossPayout: number;
    formula: string;
    legalNotice: string;
  };
}> {
  try {
    if (!employeeId || typeof employeeId !== "string" || !employeeId.trim()) {
      return { success: false, message: "Valid employee ID is required." };
    }

    const employee = await prisma.employee.findUnique({
      where: { id: employeeId.trim() },
      include: {
        leaveRequests: {
          where: { status: "APPROVED", leaveType: "ANNUAL" },
        },
      },
    });

    if (!employee) {
      return { success: false, message: "Employee not found." };
    }

    const asOfDate = asOfDateStr ? new Date(asOfDateStr) : new Date();
    const tenure = calculateAnnualLeaveEntitlement(employee.hireDate, asOfDate);

    let annualLeaveTakenDays = 0;
    employee.leaveRequests.forEach((req) => {
      const s = new Date(req.startDate);
      const e = new Date(req.endDate);
      const days = Math.ceil((e.getTime() - s.getTime()) / (1000 * 3600 * 24)) + 1;
      annualLeaveTakenDays += days;
    });

    const unusedAccruedDays = Math.max(0, tenure.statutoryDays - annualLeaveTakenDays);
    const payout = calculateTerminationLeavePayout(Number(employee.basicSalary), unusedAccruedDays);

    return {
      success: true,
      data: {
        employeeName: `${employee.firstName} ${employee.lastName}`,
        employeeCode: employee.employeeCode,
        basicSalary: Number(employee.basicSalary),
        dailyWage: payout.dailyWage,
        tenureYears: tenure.tenureYears,
        statutoryQuotaDays: tenure.statutoryDays,
        annualLeaveTakenDays,
        unusedAccruedDays,
        grossPayout: payout.grossPayout,
        formula: payout.formula,
        legalNotice: payout.legalCondition,
      },
    };
  } catch (error: any) {
    console.error("Error calculating termination payout:", error);
    return { success: false, message: error.message || "Failed to calculate termination payout." };
  }
}

export async function updateLeaveRequest(
  formData: FormData
): Promise<{ success: boolean; message?: string }> {
  try {
    const auth = await requireModulePermission(undefined, "HR", "UPDATE", "HRM_MANAGE_LEAVE");
    if (!auth.allowed) {
      return { success: false, message: auth.message };
    }

    const vResult = validateFormData(UpdateLeaveRequestSchema, formData);
    if (!vResult.success) {
      return { success: false, message: vResult.error };
    }

    const {
      id,
      leaveType,
      startDate: startDateStr,
      endDate: endDateStr,
      reason,
      medicalCertNo,
      hospitalName,
    } = vResult.data;

    const existing = await prisma.leaveRequest.findUnique({
      where: { id },
      include: {
        employee: {
          include: {
            leaveRequests: {
              where: { status: "APPROVED", id: { not: id } },
            },
          },
        },
      },
    });

    if (!existing) {
      return { success: false, message: "Leave request not found." };
    }

    if (existing.employee.projectId && auth.userId) {
      const hasAccess = await checkUserProjectAccess(auth.userId, existing.employee.projectId);
      if (!hasAccess) {
        return { success: false, message: "Unauthorized: You do not have clearance to modify leave for this project." };
      }
    }

    if (existing.status === "APPROVED") {
      return {
        success: false,
        message: "Cannot edit an approved leave certificate. Contact HR Admin to cancel or review.",
      };
    }

    const startDate = new Date(startDateStr);
    const endDate = new Date(endDateStr);
    const employee = existing.employee;

    // Recalculate prior days
    const oneYearAgo = new Date();
    oneYearAgo.setFullYear(oneYearAgo.getFullYear() - 1);
    let priorSickDays = 0;
    let priorAnnualDays = 0;

    employee.leaveRequests.forEach((req) => {
      const s = new Date(req.startDate);
      const e = new Date(req.endDate);
      const days = Math.ceil((e.getTime() - s.getTime()) / (1000 * 3600 * 24)) + 1;
      if (req.leaveType === "SICK" && e >= oneYearAgo) {
        priorSickDays += days;
      }
      if (req.leaveType === "ANNUAL") {
        priorAnnualDays += days;
      }
    });

    const tenure = calculateAnnualLeaveEntitlement(employee.hireDate, startDate);
    const annualBalanceRemaining = Math.max(0, tenure.statutoryDays - priorAnnualDays);

    const validation = validateLeaveApplication(
      {
        id: employee.id,
        gender: employee.gender,
        hireDate: employee.hireDate,
        basicSalary: Number(employee.basicSalary),
      },
      leaveType,
      startDate,
      endDate,
      {
        medicalCertNo,
        hospitalName,
        priorSickDaysInLast12Months: priorSickDays,
        annualLeaveBalanceRemaining: annualBalanceRemaining,
      }
    );

    if (!validation.isValid) {
      return {
        success: false,
        message: validation.errors.join(" "),
      };
    }

    const category = LEAVE_REGULATIONS_PROCLAMATION_1156[leaveType];
    let payTierBreakdown: string | null = null;
    if (leaveType === "SICK") {
      const sickTiers = calculateSickLeavePayTiers(priorSickDays, validation.durationDays, Number(employee.basicSalary));
      payTierBreakdown = sickTiers.explanation;
    } else {
      payTierBreakdown = `${category?.payPercentage || 100}% Statutory Remuneration`;
    }

    await prisma.leaveRequest.update({
      where: { id },
      data: {
        leaveType,
        startDate,
        endDate,
        reason,
        medicalCertNo,
        hospitalName,
        payTierBreakdown,
        statutoryArticle: category?.legalArticle || "Labour Proclamation No. 1156/2019",
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "UPDATE_LEAVE_REQUEST",
        entity: "LeaveRequest",
        entityId: id,
        changes: {
          certificateNo: existing.certificateNo,
          leaveType,
          startDate: startDateStr,
          endDate: endDateStr,
          reason,
          medicalCertNo,
          hospitalName,
          payTierBreakdown,
        },
      },
    });

    safeRevalidate("/hr/leave");
    safeRevalidate("/hr");
    safeRevalidate(`/hr/employee/${existing.employeeId}`);
    return {
      success: true,
      message: `Leave request (${existing.certificateNo}) updated successfully.`,
    };
  } catch (error: any) {
    console.error("Error updating leave request:", error);
    return { success: false, message: error.message || "Failed to update leave request." };
  }
}

export async function deleteLeaveRequest(
  id: string
): Promise<{ success: boolean; message?: string }> {
  try {
    const auth = await requireModulePermission(undefined, "HR", "DELETE", "HRM_MANAGE_LEAVE");
    if (!auth.allowed) {
      return { success: false, message: auth.message };
    }

    if (!id || typeof id !== "string" || !id.trim()) {
      return { success: false, message: "Valid leave request ID is required." };
    }

    const leave = await prisma.leaveRequest.findUnique({
      where: { id: id.trim() },
      include: { employee: true },
    });

    if (!leave) {
      return { success: false, message: "Leave request not found." };
    }

    if (leave.employee.projectId && auth.userId) {
      const hasAccess = await checkUserProjectAccess(auth.userId, leave.employee.projectId);
      if (!hasAccess) {
        return { success: false, message: "Unauthorized: You do not have clearance to review leave for this project." };
      }
    }

    if (leave.status === "APPROVED") {
      return { success: false, message: "Cannot delete an approved leave request. Contact HR Admin." };
    }

    await prisma.leaveRequest.delete({
      where: { id },
    });

    await prisma.auditLog.create({
      data: {
        action: "DELETE_LEAVE_REQUEST",
        entity: "LeaveRequest",
        entityId: id,
        changes: {
          certificateNo: leave.certificateNo,
          employee: `${leave.employee.firstName} ${leave.employee.lastName}`,
          leaveType: leave.leaveType,
        },
      },
    });

    safeRevalidate("/hr/leave");
    safeRevalidate("/hr");
    safeRevalidate(`/hr/employee/${leave.employeeId}`);

    return { success: true, message: "Leave request cancelled and removed." };
  } catch (error: any) {
    console.error("Error deleting leave request:", error);
    return { success: false, message: error.message || "Failed to cancel leave request." };
  }
}

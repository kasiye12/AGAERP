"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";

function safeRevalidate(path: string) {
  try {
    revalidatePath(path);
  } catch {
    // Ignore outside request context
  }
}

export async function submitLeaveRequest(
  formData: FormData
): Promise<{ success: boolean; message?: string }> {
  try {
    const employeeId = (formData.get("employeeId") as string)?.trim();
    const leaveType = (formData.get("leaveType") as string)?.trim() || "ANNUAL";
    const startDateStr = formData.get("startDate") as string;
    const endDateStr = formData.get("endDate") as string;
    const reason = (formData.get("reason") as string)?.trim() || null;

    if (!employeeId || !startDateStr || !endDateStr) {
      return { success: false, message: "Employee, start date, and end date are required." };
    }

    const startDate = new Date(startDateStr);
    const endDate = new Date(endDateStr);

    if (isNaN(startDate.getTime()) || isNaN(endDate.getTime())) {
      return { success: false, message: "Invalid date format." };
    }

    if (endDate < startDate) {
      return { success: false, message: "End date cannot precede start date." };
    }

    const employee = await prisma.employee.findUnique({
      where: { id: employeeId },
      select: { employeeCode: true, firstName: true, lastName: true, department: true },
    });

    if (!employee) {
      return { success: false, message: "Selected employee does not exist." };
    }

    const leave = await prisma.leaveRequest.create({
      data: {
        employeeId,
        leaveType,
        startDate,
        endDate,
        reason,
        status: "PENDING",
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "SUBMIT_LEAVE_REQUEST",
        entity: "LeaveRequest",
        entityId: leave.id,
        changes: {
          employee: `${employee.firstName} ${employee.lastName} (${employee.employeeCode})`,
          department: employee.department,
          leaveType,
          startDate: startDateStr,
          endDate: endDateStr,
          reason,
        },
      },
    });

    safeRevalidate("/hr/leave");
    safeRevalidate("/hr");
    safeRevalidate(`/hr/employee/${employeeId}`);
    safeRevalidate("/approvals");

    return {
      success: true,
      message: `Leave request submitted successfully for ${employee.firstName} ${employee.lastName}.`,
    };
  } catch (error: any) {
    console.error("Error submitting leave request:", error);
    return { success: false, message: error.message || "Failed to submit leave request." };
  }
}

export async function reviewLeaveRequest(
  id: string,
  status: "APPROVED" | "REJECTED",
  remarks?: string
): Promise<{ success: boolean; message?: string }> {
  try {
    const leave = await prisma.leaveRequest.findUnique({
      where: { id },
      include: { employee: true },
    });

    if (!leave) {
      return { success: false, message: "Leave request not found." };
    }

    await prisma.leaveRequest.update({
      where: { id },
      data: { status },
    });

    // If approved and current date is within the leave range, update employee status to ON_LEAVE
    const now = new Date();
    if (status === "APPROVED" && now >= leave.startDate && now <= leave.endDate) {
      await prisma.employee.update({
        where: { id: leave.employeeId },
        data: { status: "ON_LEAVE" },
      });
    }

    await prisma.auditLog.create({
      data: {
        action: "REVIEW_LEAVE_REQUEST",
        entity: "LeaveRequest",
        entityId: id,
        changes: {
          employee: `${leave.employee.firstName} ${leave.employee.lastName}`,
          status,
          remarks: remarks || null,
        },
      },
    });

    safeRevalidate("/hr/leave");
    safeRevalidate("/hr");
    safeRevalidate(`/hr/employee/${leave.employeeId}`);
    safeRevalidate("/approvals");

    return {
      success: true,
      message: `Leave request ${status.toLowerCase()} for ${leave.employee.firstName} ${leave.employee.lastName}.`,
    };
  } catch (error: any) {
    console.error("Error reviewing leave request:", error);
    return { success: false, message: error.message || "Failed to review leave request." };
  }
}

export async function deleteLeaveRequest(
  id: string
): Promise<{ success: boolean; message?: string }> {
  try {
    const leave = await prisma.leaveRequest.findUnique({
      where: { id },
      include: { employee: true },
    });

    if (!leave) {
      return { success: false, message: "Leave request not found." };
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

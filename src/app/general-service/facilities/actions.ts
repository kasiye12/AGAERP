"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import {
  validateFormData,
  LogUtilityBillSchema,
  UpdateUtilityBillSchema,
  UpdateFacilityRequestSchema,
} from "@/lib/validation";
import { requireModulePermission } from "@/lib/permissions";

function safeRevalidate(path: string) {
  try {
    revalidatePath(path);
  } catch {
    // Ignore outside request context
  }
}

export async function logUtilityBill(formData: FormData): Promise<{ success: boolean; message?: string }> {
  try {
    const authCheck = await requireModulePermission(undefined, "GENERAL_SERVICE", "CREATE");
    if (!authCheck.allowed) {
      return { success: false, message: authCheck.message || "Unauthorized to log utility bill." };
    }

    const vResult = validateFormData(LogUtilityBillSchema, formData);
    if (!vResult.success) {
      return { success: false, message: vResult.error };
    }

    const { utilityType, billingPeriod, amount, dueDate: dueDateStr } = vResult.data;
    const dueDate = new Date(dueDateStr);

    const bill = await prisma.utilityBill.create({
      data: {
        utilityType,
        billingPeriod,
        amount,
        dueDate,
        isPaid: false,
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "LOG_UTILITY_BILL",
        entity: "UtilityBill",
        entityId: bill.id,
        changes: {
          utilityType,
          billingPeriod,
          amount,
          dueDate: dueDate.toISOString(),
          isPaid: false,
        },
      },
    });

    safeRevalidate("/general-service/facilities");
    safeRevalidate("/general-service");
    return { success: true };
  } catch (error: any) {
    return { success: false, message: error?.message || "Failed to log utility bill." };
  }
}

export async function payUtilityBill(formData: FormData): Promise<{ success: boolean; message?: string }> {
  try {
    const authCheck = await requireModulePermission(undefined, "GENERAL_SERVICE", "UPDATE");
    if (!authCheck.allowed) {
      return { success: false, message: authCheck.message || "Unauthorized to settle utility bill." };
    }

    const billId = formData.get("billId") as string;
    if (!billId) {
      return { success: false, message: "Utility bill ID is required." };
    }

    const bill = await prisma.utilityBill.update({
      where: { id: billId },
      data: { isPaid: true },
    });

    await prisma.auditLog.create({
      data: {
        action: "SETTLE_UTILITY_BILL",
        entity: "UtilityBill",
        entityId: bill.id,
        changes: {
          utilityType: bill.utilityType,
          billingPeriod: bill.billingPeriod,
          amount: Number(bill.amount),
          isPaid: true,
          settledAt: new Date().toISOString(),
        },
      },
    });

    safeRevalidate("/general-service/facilities");
    safeRevalidate("/general-service");
    return { success: true };
  } catch (error: any) {
    return { success: false, message: error?.message || "Failed to settle utility bill." };
  }
}

export async function updateUtilityBill(formData: FormData): Promise<{ success: boolean; message?: string }> {
  try {
    const authCheck = await requireModulePermission(undefined, "GENERAL_SERVICE", "UPDATE");
    if (!authCheck.allowed) {
      return { success: false, message: authCheck.message || "Unauthorized to update utility bill." };
    }

    const vResult = validateFormData(UpdateUtilityBillSchema, formData);
    if (!vResult.success) {
      return { success: false, message: vResult.error };
    }

    const { billId, utilityType, billingPeriod, amount, dueDate: dueDateStr, isPaid } = vResult.data;
    const dueDate = new Date(dueDateStr);

    const bill = await prisma.utilityBill.update({
      where: { id: billId },
      data: {
        utilityType,
        billingPeriod,
        amount,
        dueDate,
        isPaid,
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "UPDATE_UTILITY_BILL",
        entity: "UtilityBill",
        entityId: bill.id,
        changes: {
          utilityType,
          billingPeriod,
          amount,
          dueDate: dueDate.toISOString(),
          isPaid,
        },
      },
    });

    safeRevalidate("/general-service/facilities");
    safeRevalidate("/general-service");
    return { success: true };
  } catch (error: any) {
    return { success: false, message: error?.message || "Failed to update utility bill." };
  }
}

export async function deleteUtilityBill(billId: string): Promise<{ success: boolean; message?: string }> {
  try {
    const authCheck = await requireModulePermission(undefined, "GENERAL_SERVICE", "DELETE");
    if (!authCheck.allowed) {
      return { success: false, message: authCheck.message || "Unauthorized to delete utility bill." };
    }

    if (!billId) {
      return { success: false, message: "Utility bill ID is required." };
    }

    const bill = await prisma.utilityBill.delete({
      where: { id: billId },
    });

    await prisma.auditLog.create({
      data: {
        action: "DELETE_UTILITY_BILL",
        entity: "UtilityBill",
        entityId: bill.id,
        changes: {
          utilityType: bill.utilityType,
          billingPeriod: bill.billingPeriod,
          amount: Number(bill.amount),
        },
      },
    });

    safeRevalidate("/general-service/facilities");
    safeRevalidate("/general-service");
    return { success: true };
  } catch (error: any) {
    return { success: false, message: error?.message || "Failed to delete utility bill." };
  }
}

export async function registerServiceStaff(formData: FormData): Promise<{ success: boolean; message?: string }> {
  try {
    const authCheck = await requireModulePermission(undefined, "GENERAL_SERVICE", "CREATE");
    if (!authCheck.allowed) {
      return { success: false, message: authCheck.message || "Unauthorized to register service staff." };
    }

    const firstName = (formData.get("firstName") as string)?.trim();
    const lastName = (formData.get("lastName") as string)?.trim();
    const role = (formData.get("role") as string) || "SECURITY_GUARD";
    const employmentType = (formData.get("employmentType") as string) || "IN_HOUSE";
    const agencyName = (formData.get("agencyName") as string)?.trim() || null;

    if (!firstName || !lastName) {
      return { success: false, message: "First name and last name are required." };
    }

    const count = await prisma.serviceStaff.count();
    const prefix = role === "SECURITY_GUARD" ? "SEC" : role === "CLEANER" ? "CLN" : "MNT";
    const staffCode = `${prefix}-${String(count + 1).padStart(3, "0")}`;

    const staff = await prisma.serviceStaff.create({
      data: {
        staffCode,
        firstName,
        lastName,
        role,
        employmentType,
        agencyName: employmentType === "OUTSOURCED" ? agencyName : null,
        status: "ACTIVE",
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "REGISTER_SERVICE_STAFF",
        entity: "ServiceStaff",
        entityId: staff.id,
        changes: {
          staffCode,
          name: `${firstName} ${lastName}`,
          role,
          employmentType,
          agencyName,
        },
      },
    });

    safeRevalidate("/general-service/facilities");
    safeRevalidate("/general-service");
    return { success: true };
  } catch (error: any) {
    return { success: false, message: error?.message || "Failed to register service staff." };
  }
}

export async function deleteServiceStaff(staffId: string): Promise<{ success: boolean; message?: string }> {
  try {
    const authCheck = await requireModulePermission(undefined, "GENERAL_SERVICE", "DELETE");
    if (!authCheck.allowed) {
      return { success: false, message: authCheck.message || "Unauthorized to delete service staff." };
    }

    if (!staffId) {
      return { success: false, message: "Service staff ID is required." };
    }

    // Cascade delete any shifts assigned to staff
    await prisma.shiftAssignment.deleteMany({
      where: { staffId },
    });

    const staff = await prisma.serviceStaff.delete({
      where: { id: staffId },
    });

    await prisma.auditLog.create({
      data: {
        action: "DELETE_SERVICE_STAFF",
        entity: "ServiceStaff",
        entityId: staff.id,
        changes: {
          staffCode: staff.staffCode,
          name: `${staff.firstName} ${staff.lastName}`,
          role: staff.role,
        },
      },
    });

    safeRevalidate("/general-service/facilities");
    safeRevalidate("/general-service");
    return { success: true };
  } catch (error: any) {
    return { success: false, message: error?.message || "Failed to delete service staff." };
  }
}

export async function assignShift(formData: FormData): Promise<{ success: boolean; message?: string }> {
  try {
    const authCheck = await requireModulePermission(undefined, "GENERAL_SERVICE", "CREATE");
    if (!authCheck.allowed) {
      return { success: false, message: authCheck.message || "Unauthorized to assign shift." };
    }

    const staffId = formData.get("staffId") as string;
    const location = (formData.get("location") as string)?.trim();
    const shiftType = (formData.get("shiftType") as string) || "DAY";
    const startTimeStr = formData.get("startTime") as string;
    const endTimeStr = formData.get("endTime") as string;

    if (!staffId || !location || !startTimeStr || !endTimeStr) {
      return { success: false, message: "Please provide staff, location, start and end dates." };
    }

    const startTime = new Date(startTimeStr);
    const endTime = new Date(endTimeStr);

    const shift = await prisma.shiftAssignment.create({
      data: {
        staffId,
        location,
        shiftType,
        startTime,
        endTime,
        status: "SCHEDULED",
      },
      include: {
        staff: true,
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "ASSIGN_FACILITY_SHIFT",
        entity: "ShiftAssignment",
        entityId: shift.id,
        changes: {
          staff: `${shift.staff.firstName} ${shift.staff.lastName}`,
          staffCode: shift.staff.staffCode,
          location,
          shiftType,
          startTime: startTime.toISOString(),
          endTime: endTime.toISOString(),
        },
      },
    });

    safeRevalidate("/general-service/facilities");
    safeRevalidate("/general-service");
    return { success: true };
  } catch (error: any) {
    return { success: false, message: error?.message || "Failed to assign shift." };
  }
}

export async function completeShift(formData: FormData): Promise<{ success: boolean; message?: string }> {
  try {
    const authCheck = await requireModulePermission(undefined, "GENERAL_SERVICE", "UPDATE");
    if (!authCheck.allowed) {
      return { success: false, message: authCheck.message || "Unauthorized to update shift." };
    }

    const shiftId = formData.get("shiftId") as string;
    const status = (formData.get("status") as string) || "COMPLETED";

    if (!shiftId) {
      return { success: false, message: "Shift assignment ID is required." };
    }

    const shift = await prisma.shiftAssignment.update({
      where: { id: shiftId },
      data: { status },
      include: { staff: true },
    });

    await prisma.auditLog.create({
      data: {
        action: "UPDATE_SHIFT_STATUS",
        entity: "ShiftAssignment",
        entityId: shift.id,
        changes: {
          staff: `${shift.staff.firstName} ${shift.staff.lastName}`,
          location: shift.location,
          status,
        },
      },
    });

    safeRevalidate("/general-service/facilities");
    safeRevalidate("/general-service");
    return { success: true };
  } catch (error: any) {
    return { success: false, message: error?.message || "Failed to update shift status." };
  }
}

export async function deleteShiftAssignment(shiftId: string): Promise<{ success: boolean; message?: string }> {
  try {
    const authCheck = await requireModulePermission(undefined, "GENERAL_SERVICE", "DELETE");
    if (!authCheck.allowed) {
      return { success: false, message: authCheck.message || "Unauthorized to delete shift." };
    }

    if (!shiftId) {
      return { success: false, message: "Shift assignment ID is required." };
    }

    const shift = await prisma.shiftAssignment.delete({
      where: { id: shiftId },
    });

    await prisma.auditLog.create({
      data: {
        action: "DELETE_SHIFT_ASSIGNMENT",
        entity: "ShiftAssignment",
        entityId: shift.id,
        changes: {
          location: shift.location,
          shiftType: shift.shiftType,
        },
      },
    });

    safeRevalidate("/general-service/facilities");
    safeRevalidate("/general-service");
    return { success: true };
  } catch (error: any) {
    return { success: false, message: error?.message || "Failed to delete shift assignment." };
  }
}

export async function createFacilityRequest(formData: FormData): Promise<{ success: boolean; message?: string }> {
  try {
    const authCheck = await requireModulePermission(undefined, "GENERAL_SERVICE", "CREATE");
    if (!authCheck.allowed) {
      return { success: false, message: authCheck.message || "Unauthorized to create facility request." };
    }

    const title = (formData.get("title") as string)?.trim();
    const description = (formData.get("description") as string)?.trim();
    const category = (formData.get("category") as string) || "OFFICE_MAINTENANCE";
    let requestorId = (formData.get("requestorId") as string)?.trim();

    if (!title || !description) {
      return { success: false, message: "Title and description are required." };
    }

    if (!requestorId) {
      const firstUser = await prisma.user.findFirst();
      if (!firstUser) {
        return { success: false, message: "No registered system users found to assign as requestor." };
      }
      requestorId = firstUser.id;
    }

    const request = await prisma.facilityRequest.create({
      data: {
        title,
        description,
        category,
        requestorId,
        status: "OPEN",
      },
      include: {
        requestor: true,
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "CREATE_FACILITY_REQUEST",
        entity: "FacilityRequest",
        entityId: request.id,
        changes: {
          title,
          category,
          requestor: `${request.requestor.firstName} ${request.requestor.lastName}`,
          status: "OPEN",
        },
      },
    });

    safeRevalidate("/general-service/facilities");
    safeRevalidate("/general-service");
    return { success: true };
  } catch (error: any) {
    return { success: false, message: error?.message || "Failed to create facility request." };
  }
}

export async function updateFacilityRequest(formData: FormData): Promise<{ success: boolean; message?: string }> {
  try {
    const authCheck = await requireModulePermission(undefined, "GENERAL_SERVICE", "UPDATE");
    if (!authCheck.allowed) {
      return { success: false, message: authCheck.message || "Unauthorized to update facility request." };
    }

    const vResult = validateFormData(UpdateFacilityRequestSchema, formData);
    if (!vResult.success) {
      return { success: false, message: vResult.error };
    }

    const { requestId, title, description, category, status } = vResult.data;

    const request = await prisma.facilityRequest.update({
      where: { id: requestId },
      data: {
        title,
        description,
        category,
        status,
      },
      include: { requestor: true },
    });

    await prisma.auditLog.create({
      data: {
        action: "UPDATE_FACILITY_REQUEST",
        entity: "FacilityRequest",
        entityId: request.id,
        changes: {
          title,
          description,
          category,
          status,
          updatedAt: new Date().toISOString(),
        },
      },
    });

    safeRevalidate("/general-service/facilities");
    safeRevalidate("/general-service");
    return { success: true };
  } catch (error: any) {
    return { success: false, message: error?.message || "Failed to update facility request." };
  }
}

export async function updateFacilityRequestStatus(formData: FormData): Promise<{ success: boolean; message?: string }> {
  try {
    const authCheck = await requireModulePermission(undefined, "GENERAL_SERVICE", "UPDATE");
    if (!authCheck.allowed) {
      return { success: false, message: authCheck.message || "Unauthorized to update facility request status." };
    }

    const requestId = formData.get("requestId") as string;
    const status = formData.get("status") as string;

    if (!requestId || !status) {
      return { success: false, message: "Request ID and status are required." };
    }

    const request = await prisma.facilityRequest.update({
      where: { id: requestId },
      data: { status },
      include: { requestor: true },
    });

    await prisma.auditLog.create({
      data: {
        action: "UPDATE_FACILITY_REQUEST_STATUS",
        entity: "FacilityRequest",
        entityId: request.id,
        changes: {
          title: request.title,
          status,
          updatedAt: new Date().toISOString(),
        },
      },
    });

    safeRevalidate("/general-service/facilities");
    safeRevalidate("/general-service");
    return { success: true };
  } catch (error: any) {
    return { success: false, message: error?.message || "Failed to update facility request." };
  }
}

export async function deleteFacilityRequest(requestId: string): Promise<{ success: boolean; message?: string }> {
  try {
    const authCheck = await requireModulePermission(undefined, "GENERAL_SERVICE", "DELETE");
    if (!authCheck.allowed) {
      return { success: false, message: authCheck.message || "Unauthorized to delete facility request." };
    }

    if (!requestId) {
      return { success: false, message: "Facility request ID is required." };
    }

    const request = await prisma.facilityRequest.delete({
      where: { id: requestId },
    });

    await prisma.auditLog.create({
      data: {
        action: "DELETE_FACILITY_REQUEST",
        entity: "FacilityRequest",
        entityId: request.id,
        changes: {
          title: request.title,
          category: request.category,
        },
      },
    });

    safeRevalidate("/general-service/facilities");
    safeRevalidate("/general-service");
    return { success: true };
  } catch (error: any) {
    return { success: false, message: error?.message || "Failed to delete facility request." };
  }
}

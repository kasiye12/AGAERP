"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { validateFormData, CreateEmployeeSchema, UpdateEmployeeSchema } from "@/lib/validation";
import { requireModulePermission } from "@/lib/permissions";
import { checkUserProjectAccess } from "@/lib/projectAccess";
import { calculateRetirementInfo } from "@/lib/ethiopianPayrollTax";

function safeRevalidate(path: string) {
  try {
    revalidatePath(path);
  } catch {
    // Ignore outside request context
  }
}

export async function createEmployee(
  formData: FormData
): Promise<{ success: boolean; message?: string; employeeId?: string }> {
  try {
    const authCheck = await requireModulePermission(undefined, "HR", "CREATE", "HRM_MANAGE_PERSONNEL");
    if (!authCheck.allowed) {
      return { success: false, message: authCheck.message };
    }

    const vResult = validateFormData(CreateEmployeeSchema, formData);
    if (!vResult.success) {
      return { success: false, message: vResult.error };
    }
    const data = vResult.data;

    const existing = await prisma.employee.findUnique({
      where: { employeeCode: data.employeeCode },
    });

    if (existing) {
      return {
        success: false,
        message: `Employee with code "${data.employeeCode}" already exists (${existing.firstName} ${existing.lastName}).`,
      };
    }

    const basicSalary = Number(data.basicSalary) || 0;
    const hireDate = data.hireDate ? new Date(String(data.hireDate)) : new Date();
    const dateOfBirth = data.dateOfBirth ? new Date(String(data.dateOfBirth)) : null;
    const retirementAge = Number(data.retirementAge) || 60;
    const retInfo = calculateRetirementInfo(dateOfBirth, retirementAge);
    const empRate = retInfo.isRetirementReached ? 0 : Math.min(30, Math.max(0, Number(data.employeePensionRate ?? 7)));
    const orgRate = retInfo.isRetirementReached ? 0 : Math.min(30, Math.max(0, Number(data.employerPensionRate ?? 11)));
    const isPensionExempt = retInfo.isRetirementReached ? true : Boolean(data.isPensionExempt);
    const pensionExemptReason = retInfo.isRetirementReached
      ? "OVER_60"
      : data.pensionExemptReason || (isPensionExempt ? "MANUAL_DISABLED" : null);

    const emp = await prisma.employee.create({
      data: {
        employeeCode: data.employeeCode,
        firstName: data.firstName,
        lastName: data.lastName,
        nameAmharic: data.nameAmharic,
        division: data.division,
        department: data.department,
        departmentAmharic: data.departmentAmharic,
        position: data.position,
        positionAmharic: data.positionAmharic,
        basicSalary,
        hireDate,
        dateOfBirth,
        maritalStatus: data.maritalStatus,
        employmentType: data.employmentType,
        gender: data.gender,
        grade: data.grade,
        scale: data.scale,
        tinNumber: data.tinNumber,
        pensionId: data.pensionId,
        isPensionExempt,
        pensionExemptReason,
        hasOtherCompanyPension: Boolean(data.hasOtherCompanyPension),
        employeePensionRate: empRate,
        employerPensionRate: orgRate,
        retirementAge,
        bankAccount: data.bankAccount,
        educationLevel: data.educationLevel,
        fieldOfStudy: data.fieldOfStudy,
        emergencyContact: data.emergencyContact,
        status: "ACTIVE",
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "CREATE_EMPLOYEE",
        entity: "Employee",
        entityId: emp.id,
        changes: {
          employeeCode: data.employeeCode,
          name: `${data.firstName} ${data.lastName}`,
          division: data.division,
          department: data.department,
          position: data.position,
          basicSalary,
          tinNumber: data.tinNumber,
          pensionId: data.pensionId,
        },
      },
    });

    safeRevalidate("/hr");
    safeRevalidate("/hr/directory");
    safeRevalidate("/hr/payroll");
    safeRevalidate(`/hr/employee/${emp.id}`);
    return {
      success: true,
      message: `Employee "${data.firstName} ${data.lastName}" (${data.employeeCode}) onboarded successfully.`,
      employeeId: emp.id,
    };
  } catch (error: any) {
    console.error("Error creating employee:", error);
    return { success: false, message: error.message || "Failed to create employee." };
  }
}

export async function updateEmployee(
  id: string,
  formData: FormData
): Promise<{ success: boolean; message?: string }> {
  try {
    const authCheck = await requireModulePermission(undefined, "HR", "UPDATE", "HRM_MANAGE_PERSONNEL");
    if (!authCheck.allowed) {
      return { success: false, message: authCheck.message };
    }

    if (!id || typeof id !== "string" || !id.trim()) {
      return { success: false, message: "Valid employee ID is required." };
    }

    const vResult = validateFormData(UpdateEmployeeSchema, formData);
    if (!vResult.success) {
      return { success: false, message: vResult.error };
    }
    const data = vResult.data;

    const existingEmp = await prisma.employee.findUnique({
      where: { id: id.trim() },
      select: { projectId: true, dateOfBirth: true, retirementAge: true },
    });

    if (!existingEmp) {
      return { success: false, message: "Employee not found." };
    }

    if (existingEmp.projectId && authCheck.userId) {
      const hasAccess = await checkUserProjectAccess(authCheck.userId, existingEmp.projectId);
      if (!hasAccess) {
        return { success: false, message: "Unauthorized: You do not have clearance to modify employees on this project." };
      }
    }

    const basicSalary = Number(data.basicSalary) || 0;
    const hireDate = data.hireDate ? new Date(String(data.hireDate)) : undefined;
    const dateOfBirth = data.dateOfBirth ? new Date(String(data.dateOfBirth)) : undefined;
    const effectiveDob = dateOfBirth ?? existingEmp.dateOfBirth;
    const retirementAge = Number(data.retirementAge) || existingEmp.retirementAge || 60;
    const retInfo = calculateRetirementInfo(effectiveDob, retirementAge);
    const empRate = retInfo.isRetirementReached ? 0 : Math.min(30, Math.max(0, Number(data.employeePensionRate ?? 7)));
    const orgRate = retInfo.isRetirementReached ? 0 : Math.min(30, Math.max(0, Number(data.employerPensionRate ?? 11)));
    const isPensionExempt = retInfo.isRetirementReached ? true : Boolean(data.isPensionExempt);
    const pensionExemptReason = retInfo.isRetirementReached
      ? "OVER_60"
      : data.pensionExemptReason || (isPensionExempt ? "MANUAL_DISABLED" : null);

    const updated = await prisma.employee.update({
      where: { id: id.trim() },
      data: {
        firstName: data.firstName,
        lastName: data.lastName,
        nameAmharic: data.nameAmharic,
        division: data.division,
        department: data.department,
        departmentAmharic: data.departmentAmharic,
        position: data.position,
        positionAmharic: data.positionAmharic,
        basicSalary,
        ...(hireDate && { hireDate }),
        ...(dateOfBirth && { dateOfBirth }),
        maritalStatus: data.maritalStatus,
        employmentType: data.employmentType,
        gender: data.gender,
        grade: data.grade,
        scale: data.scale,
        tinNumber: data.tinNumber,
        pensionId: data.pensionId,
        isPensionExempt,
        pensionExemptReason,
        hasOtherCompanyPension: Boolean(data.hasOtherCompanyPension),
        employeePensionRate: empRate,
        employerPensionRate: orgRate,
        retirementAge,
        bankAccount: data.bankAccount,
        educationLevel: data.educationLevel,
        fieldOfStudy: data.fieldOfStudy,
        emergencyContact: data.emergencyContact,
        ...(data.status && { status: data.status }),
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "UPDATE_EMPLOYEE",
        entity: "Employee",
        entityId: id,
        changes: {
          name: `${data.firstName} ${data.lastName}`,
          department: data.department,
          position: data.position,
          basicSalary,
          tinNumber: data.tinNumber,
          pensionId: data.pensionId,
          bankAccount: data.bankAccount,
        },
      },
    });

    safeRevalidate("/hr");
    safeRevalidate("/hr/directory");
    safeRevalidate(`/hr/employee/${id}`);
    safeRevalidate("/hr/payroll");
    return {
      success: true,
      message: `Employee record for "${data.firstName} ${data.lastName}" updated successfully.`,
    };
  } catch (error: any) {
    console.error("Error updating employee:", error);
    return { success: false, message: error.message || "Failed to update employee." };
  }
}

export async function toggleEmployeeStatus(
  id: string,
  newStatus: string
): Promise<{ success: boolean; message?: string }> {
  try {
    const authCheck = await requireModulePermission(undefined, "HR", "UPDATE", "HRM_MANAGE_PERSONNEL");
    if (!authCheck.allowed) {
      return { success: false, message: authCheck.message };
    }

    if (!id || typeof id !== "string" || !id.trim() || !newStatus || typeof newStatus !== "string") {
      return { success: false, message: "Valid employee ID and new status are required." };
    }

    const emp = await prisma.employee.findUnique({
      where: { id: id.trim() },
      select: { employeeCode: true, firstName: true, lastName: true, status: true, projectId: true },
    });

    if (!emp) {
      return { success: false, message: "Employee not found." };
    }

    if (emp.projectId && authCheck.userId) {
      const hasAccess = await checkUserProjectAccess(authCheck.userId, emp.projectId);
      if (!hasAccess) {
        return { success: false, message: "Unauthorized: You do not have clearance to delete employees on this project." };
      }
    }

    if (emp.projectId && authCheck.userId) {
      const hasAccess = await checkUserProjectAccess(authCheck.userId, emp.projectId);
      if (!hasAccess) {
        return { success: false, message: "Unauthorized: You do not have clearance to modify status for this employee." };
      }
    }

    await prisma.employee.update({
      where: { id: id.trim() },
      data: { status: newStatus },
    });

    await prisma.auditLog.create({
      data: {
        action: "UPDATE_EMPLOYEE_STATUS",
        entity: "Employee",
        entityId: id,
        changes: {
          previousStatus: emp.status,
          newStatus,
        },
      },
    });

    safeRevalidate("/hr");
    safeRevalidate("/hr/directory");
    safeRevalidate(`/hr/employee/${id}`);
    safeRevalidate("/hr/payroll");
    return {
      success: true,
      message: `Status of ${emp.firstName} ${emp.lastName} changed to ${newStatus}.`,
    };
  } catch (error: any) {
    console.error("Error updating employee status:", error);
    return { success: false, message: error.message || "Failed to update status." };
  }
}

export async function recordEmployeeTransfer(
  id: string,
  formData: FormData
): Promise<{ success: boolean; message?: string }> {
  try {
    const authCheck = await requireModulePermission(undefined, "HR", "UPDATE", "HRM_MANAGE_PERSONNEL");
    if (!authCheck.allowed) {
      return { success: false, message: authCheck.message };
    }

    const newDepartment = (formData.get("newDepartment") as string)?.trim();
    const newPosition = (formData.get("newPosition") as string)?.trim();
    const notes = (formData.get("notes") as string)?.trim();

    if (!id || typeof id !== "string" || !id.trim() || !newDepartment) {
      return { success: false, message: "Valid employee ID and new department/site are required." };
    }

    const emp = await prisma.employee.findUnique({
      where: { id },
      select: { employeeCode: true, firstName: true, lastName: true, department: true, position: true, transferCount: true, projectId: true },
    });

    if (!emp) {
      return { success: false, message: "Employee not found." };
    }

    if (emp.projectId && authCheck.userId) {
      const hasAccess = await checkUserProjectAccess(authCheck.userId, emp.projectId);
      if (!hasAccess) {
        return { success: false, message: "Unauthorized: You do not have clearance to delete employees on this project." };
      }
    }

    if (emp.projectId && authCheck.userId) {
      const hasAccess = await checkUserProjectAccess(authCheck.userId, emp.projectId);
      if (!hasAccess) {
        return { success: false, message: "Unauthorized: You do not have clearance to transfer employees from this project." };
      }
    }

    await prisma.employee.update({
      where: { id },
      data: {
        department: newDepartment,
        ...(newPosition && { position: newPosition }),
        transferCount: { increment: 1 },
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "TRANSFER_EMPLOYEE",
        entity: "Employee",
        entityId: id,
        changes: {
          fromDepartment: emp.department,
          toDepartment: newDepartment,
          fromPosition: emp.position,
          toPosition: newPosition || emp.position,
          notes,
          transferNumber: emp.transferCount + 1,
        },
      },
    });

    safeRevalidate("/hr");
    safeRevalidate("/hr/directory");
    safeRevalidate(`/hr/employee/${id}`);
    safeRevalidate("/hr/payroll");
    return {
      success: true,
      message: `Transfer recorded: ${emp.firstName} transferred from ${emp.department} to ${newDepartment}.`,
    };
  } catch (error: any) {
    console.error("Error transferring employee:", error);
    return { success: false, message: error.message || "Failed to record transfer." };
  }
}

export async function recordDisciplinaryAction(
  id: string,
  formData: FormData
): Promise<{ success: boolean; message?: string }> {
  try {
    const authCheck = await requireModulePermission(undefined, "HR", "UPDATE", "HRM_MANAGE_PERSONNEL");
    if (!authCheck.allowed) {
      return { success: false, message: authCheck.message };
    }

    const sanctionType = (formData.get("sanctionType") as string)?.trim();
    const incidentDetails = (formData.get("incidentDetails") as string)?.trim();

    if (!id || typeof id !== "string" || !id.trim() || !sanctionType || !incidentDetails) {
      return { success: false, message: "Valid employee ID, sanction type, and incident details are required." };
    }

    const emp = await prisma.employee.findUnique({
      where: { id },
      select: { employeeCode: true, firstName: true, lastName: true, disciplinaryCount: true, projectId: true },
    });

    if (!emp) {
      return { success: false, message: "Employee not found." };
    }

    if (emp.projectId && authCheck.userId) {
      const hasAccess = await checkUserProjectAccess(authCheck.userId, emp.projectId);
      if (!hasAccess) {
        return { success: false, message: "Unauthorized: You do not have clearance to record disciplinary actions on this project." };
      }
    }

    await prisma.employee.update({
      where: { id },
      data: {
        disciplinaryCount: { increment: 1 },
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "RECORD_DISCIPLINARY",
        entity: "Employee",
        entityId: id,
        changes: {
          sanctionType,
          incidentDetails,
          offenseNumber: emp.disciplinaryCount + 1,
        },
      },
    });

    safeRevalidate("/hr");
    safeRevalidate("/hr/directory");
    safeRevalidate(`/hr/employee/${id}`);
    return {
      success: true,
      message: `Disciplinary sanction recorded for ${emp.firstName} ${emp.lastName}.`,
    };
  } catch (error: any) {
    console.error("Error recording disciplinary action:", error);
    return { success: false, message: error.message || "Failed to record disciplinary action." };
  }
}

export async function deleteEmployee(
  id: string,
  permanent: boolean = false
): Promise<{ success: boolean; message?: string }> {
  try {
    const authCheck = await requireModulePermission(undefined, "HR", "DELETE", "HRM_MANAGE_PERSONNEL");
    if (!authCheck.allowed) {
      return { success: false, message: authCheck.message };
    }

    if (!id || typeof id !== "string" || !id.trim()) {
      return { success: false, message: "Valid employee ID is required." };
    }

    const emp = await prisma.employee.findUnique({
      where: { id: id.trim() },
      include: {
        _count: {
          select: {
            payrollRecords: true,
            timesheets: true,
            leaveRequests: true,
            medicalClaims: true,
            disciplinaryRecords: true,
            clearanceRecords: true,
          },
        },
      },
    });

    if (!emp) {
      return { success: false, message: "Employee not found." };
    }

    if (emp.projectId && authCheck.userId) {
      const hasAccess = await checkUserProjectAccess(authCheck.userId, emp.projectId);
      if (!hasAccess) {
        return { success: false, message: "Unauthorized: You do not have clearance to delete employees on this project." };
      }
    }

    const linkedCount =
      emp._count.payrollRecords +
      emp._count.timesheets +
      emp._count.leaveRequests +
      emp._count.medicalClaims +
      emp._count.disciplinaryRecords +
      emp._count.clearanceRecords;

    if (linkedCount > 0 && !permanent) {
      // Soft-archive to preserve financial and statutory audit records
      await prisma.employee.update({
        where: { id: id.trim() },
        data: { status: "TERMINATED" },
      });

      await prisma.auditLog.create({
        data: {
          action: "ARCHIVE_EMPLOYEE",
          entity: "Employee",
          entityId: id,
          changes: {
            employeeCode: emp.employeeCode,
            name: `${emp.firstName} ${emp.lastName}`,
            status: "TERMINATED",
            reason: `Preserved ${linkedCount} financial/statutory records`,
          },
        },
      });

      safeRevalidate("/hr");
      safeRevalidate("/hr/directory");
      safeRevalidate(`/hr/employee/${id}`);
      return {
        success: true,
        message: `Employee "${emp.firstName} ${emp.lastName}" (${emp.employeeCode}) has ${linkedCount} historical financial/statutory records. Status has been safely set to TERMINATED.`,
      };
    }

    // If permanent deletion requested or no linked records
    if (permanent) {
      await prisma.$transaction([
        prisma.leaveRequest.deleteMany({ where: { employeeId: id } }),
        prisma.medicalClaim.deleteMany({ where: { employeeId: id } }),
        prisma.performanceReview.deleteMany({ where: { employeeId: id } }),
        prisma.officialLetter.deleteMany({ where: { employeeId: id } }),
        prisma.timeSheet.deleteMany({ where: { employeeId: id } }),
        prisma.disciplinaryRecord.deleteMany({ where: { employeeId: id } }),
        prisma.clearanceRecord.deleteMany({ where: { employeeId: id } }),
        prisma.safetyIncident.deleteMany({ where: { employeeId: id } }),
        prisma.annualLeaveRoster.deleteMany({ where: { employeeId: id } }),
        prisma.payrollRecord.deleteMany({ where: { employeeId: id } }),
        prisma.employee.delete({ where: { id } }),
      ]);
    } else {
      await prisma.employee.delete({ where: { id: id.trim() } });
    }

    await prisma.auditLog.create({
      data: {
        action: "DELETE_EMPLOYEE",
        entity: "Employee",
        entityId: id,
        changes: {
          employeeCode: emp.employeeCode,
          name: `${emp.firstName} ${emp.lastName}`,
        },
      },
    });

    safeRevalidate("/hr");
    safeRevalidate("/hr/directory");
    return {
      success: true,
      message: `Employee "${emp.firstName} ${emp.lastName}" (${emp.employeeCode}) removed successfully.`,
    };
  } catch (error: any) {
    console.error("Error deleting employee:", error);
    return { success: false, message: error.message || "Failed to delete employee." };
  }
}

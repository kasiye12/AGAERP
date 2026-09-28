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

export async function createEmployee(
  formData: FormData
): Promise<{ success: boolean; message?: string; employeeId?: string }> {
  try {
    const firstName = (formData.get("firstName") as string)?.trim();
    const lastName = (formData.get("lastName") as string)?.trim();
    const employeeCode = (formData.get("employeeCode") as string)?.trim();
    const department = (formData.get("department") as string)?.trim();
    const position = (formData.get("position") as string)?.trim();
    const basicSalaryStr = formData.get("basicSalary") as string;
    const hireDateStr = formData.get("hireDate") as string;
    const employmentType = (formData.get("employmentType") as string) || "PERMANENT";
    const gender = (formData.get("gender") as string) || null;
    const grade = (formData.get("grade") as string)?.trim() || null;
    const scale = (formData.get("scale") as string)?.trim() || null;
    const tinNumber = (formData.get("tinNumber") as string)?.trim() || null;
    const pensionId = (formData.get("pensionId") as string)?.trim() || null;
    const bankAccount = (formData.get("bankAccount") as string)?.trim() || null;
    const educationLevel = (formData.get("educationLevel") as string)?.trim() || null;
    const fieldOfStudy = (formData.get("fieldOfStudy") as string)?.trim() || null;
    const emergencyContact = (formData.get("emergencyContact") as string)?.trim() || null;

    const nameAmharic = (formData.get("nameAmharic") as string)?.trim() || null;
    const positionAmharic = (formData.get("positionAmharic") as string)?.trim() || null;
    const departmentAmharic = (formData.get("departmentAmharic") as string)?.trim() || null;
    const maritalStatus = (formData.get("maritalStatus") as string)?.trim() || null;
    const dateOfBirthStr = (formData.get("dateOfBirth") as string)?.trim() || null;
    const dateOfBirth = dateOfBirthStr ? new Date(dateOfBirthStr) : null;

    if (!firstName || !lastName || !employeeCode || !department || !position) {
      return { success: false, message: "Required fields are missing." };
    }

    const existing = await prisma.employee.findUnique({
      where: { employeeCode },
    });

    if (existing) {
      return {
        success: false,
        message: `Employee with code "${employeeCode}" already exists (${existing.firstName} ${existing.lastName}).`,
      };
    }

    const basicSalary = parseFloat(basicSalaryStr) || 0;
    const hireDate = hireDateStr ? new Date(hireDateStr) : new Date();

    const emp = await prisma.employee.create({
      data: {
        employeeCode,
        firstName,
        lastName,
        nameAmharic,
        department,
        departmentAmharic,
        position,
        positionAmharic,
        basicSalary,
        hireDate,
        dateOfBirth,
        maritalStatus,
        employmentType,
        gender,
        grade,
        scale,
        tinNumber,
        pensionId,
        bankAccount,
        educationLevel,
        fieldOfStudy,
        emergencyContact,
        status: "ACTIVE",
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "CREATE_EMPLOYEE",
        entity: "Employee",
        entityId: emp.id,
        changes: {
          employeeCode,
          name: `${firstName} ${lastName}`,
          department,
          position,
          basicSalary,
          tinNumber,
          pensionId,
        },
      },
    });

    safeRevalidate("/hr");
    safeRevalidate("/hr/directory");
    safeRevalidate("/hr/payroll");
    return {
      success: true,
      message: `Employee "${firstName} ${lastName}" (${employeeCode}) onboarded successfully.`,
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
    const firstName = (formData.get("firstName") as string)?.trim();
    const lastName = (formData.get("lastName") as string)?.trim();
    const department = (formData.get("department") as string)?.trim();
    const position = (formData.get("position") as string)?.trim();
    const basicSalaryStr = formData.get("basicSalary") as string;
    const hireDateStr = formData.get("hireDate") as string;
    const employmentType = (formData.get("employmentType") as string) || "PERMANENT";
    const gender = (formData.get("gender") as string) || null;
    const grade = (formData.get("grade") as string)?.trim() || null;
    const scale = (formData.get("scale") as string)?.trim() || null;
    const tinNumber = (formData.get("tinNumber") as string)?.trim() || null;
    const pensionId = (formData.get("pensionId") as string)?.trim() || null;
    const bankAccount = (formData.get("bankAccount") as string)?.trim() || null;
    const educationLevel = (formData.get("educationLevel") as string)?.trim() || null;
    const fieldOfStudy = (formData.get("fieldOfStudy") as string)?.trim() || null;
    const emergencyContact = (formData.get("emergencyContact") as string)?.trim() || null;

    const nameAmharic = (formData.get("nameAmharic") as string)?.trim() || null;
    const positionAmharic = (formData.get("positionAmharic") as string)?.trim() || null;
    const departmentAmharic = (formData.get("departmentAmharic") as string)?.trim() || null;
    const maritalStatus = (formData.get("maritalStatus") as string)?.trim() || null;
    const dateOfBirthStr = (formData.get("dateOfBirth") as string)?.trim() || null;
    const dateOfBirth = dateOfBirthStr ? new Date(dateOfBirthStr) : undefined;

    if (!firstName || !lastName || !department || !position) {
      return { success: false, message: "Required fields are missing." };
    }

    const basicSalary = parseFloat(basicSalaryStr) || 0;
    const hireDate = hireDateStr ? new Date(hireDateStr) : undefined;

    const updated = await prisma.employee.update({
      where: { id },
      data: {
        firstName,
        lastName,
        nameAmharic,
        department,
        departmentAmharic,
        position,
        positionAmharic,
        basicSalary,
        ...(hireDate && { hireDate }),
        ...(dateOfBirth && { dateOfBirth }),
        maritalStatus,
        employmentType,
        gender,
        grade,
        scale,
        tinNumber,
        pensionId,
        bankAccount,
        educationLevel,
        fieldOfStudy,
        emergencyContact,
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "UPDATE_EMPLOYEE",
        entity: "Employee",
        entityId: id,
        changes: {
          name: `${firstName} ${lastName}`,
          department,
          position,
          basicSalary,
          tinNumber,
          pensionId,
          bankAccount,
        },
      },
    });

    safeRevalidate("/hr");
    safeRevalidate("/hr/directory");
    safeRevalidate(`/hr/employee/${id}`);
    safeRevalidate("/hr/payroll");
    return {
      success: true,
      message: `Employee record for "${firstName} ${lastName}" updated successfully.`,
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
    const emp = await prisma.employee.findUnique({
      where: { id },
      select: { employeeCode: true, firstName: true, lastName: true, status: true },
    });

    if (!emp) {
      return { success: false, message: "Employee not found." };
    }

    await prisma.employee.update({
      where: { id },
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
    const newDepartment = (formData.get("newDepartment") as string)?.trim();
    const newPosition = (formData.get("newPosition") as string)?.trim();
    const notes = (formData.get("notes") as string)?.trim();

    if (!newDepartment) {
      return { success: false, message: "New department/project site is required." };
    }

    const emp = await prisma.employee.findUnique({
      where: { id },
      select: { employeeCode: true, firstName: true, lastName: true, department: true, position: true, transferCount: true },
    });

    if (!emp) {
      return { success: false, message: "Employee not found." };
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
    const sanctionType = (formData.get("sanctionType") as string)?.trim();
    const incidentDetails = (formData.get("incidentDetails") as string)?.trim();

    if (!sanctionType || !incidentDetails) {
      return { success: false, message: "Sanction type and incident details are required." };
    }

    const emp = await prisma.employee.findUnique({
      where: { id },
      select: { employeeCode: true, firstName: true, lastName: true, disciplinaryCount: true },
    });

    if (!emp) {
      return { success: false, message: "Employee not found." };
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

"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import {
  validateFormData,
  CreateJobPostingSchema,
  UpdateJobPostingSchema,
  CreateApplicantSchema,
  HireAndOnboardApplicantSchema,
} from "@/lib/validation";
import { requireModulePermission } from "@/lib/permissions";

function safeRevalidate(path: string) {
  try {
    revalidatePath(path);
  } catch {
    // Ignore outside request context
  }
}

export async function createJobPosting(
  formData: FormData
): Promise<{ success: boolean; message?: string; jobPostingId?: string }> {
  try {
    const auth = await requireModulePermission(undefined, "HR", "CREATE", "HRM_MANAGE_PERSONNEL");
    if (!auth.allowed) {
      return { success: false, message: auth.message };
    }

    const vResult = validateFormData(CreateJobPostingSchema, formData);
    if (!vResult.success) {
      return { success: false, message: vResult.error };
    }

    const {
      title,
      department,
      location,
      description,
      requirements,
      status,
      closingDate: closingDateStr,
    } = vResult.data;

    const closingDate = closingDateStr ? new Date(closingDateStr) : null;

    const posting = await prisma.jobPosting.create({
      data: {
        title,
        department,
        location,
        description,
        requirements,
        status,
        closingDate,
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "CREATE_JOB_POSTING",
        entity: "JobPosting",
        entityId: posting.id,
        changes: {
          title,
          department,
          location,
          status,
          closingDate: closingDate?.toISOString(),
        },
      },
    });

    safeRevalidate("/hr/recruitment");
    return { success: true, jobPostingId: posting.id };
  } catch (error: any) {
    console.error("Failed to create job posting:", error);
    return { success: false, message: error?.message || "Failed to create job posting" };
  }
}

export async function updateJobPosting(
  formData: FormData
): Promise<{ success: boolean; message?: string }> {
  try {
    const auth = await requireModulePermission(undefined, "HR", "UPDATE", "HRM_MANAGE_PERSONNEL");
    if (!auth.allowed) {
      return { success: false, message: auth.message };
    }

    const vResult = validateFormData(UpdateJobPostingSchema, formData);
    if (!vResult.success) {
      return { success: false, message: vResult.error };
    }

    const {
      id,
      title,
      department,
      location,
      description,
      requirements,
      status,
      closingDate: closingDateStr,
    } = vResult.data;

    const closingDate = closingDateStr ? new Date(closingDateStr) : null;

    const posting = await prisma.jobPosting.update({
      where: { id },
      data: {
        title,
        department,
        location,
        description,
        requirements,
        status,
        closingDate,
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "UPDATE_JOB_POSTING",
        entity: "JobPosting",
        entityId: posting.id,
        changes: {
          title,
          department,
          location,
          status,
          closingDate: closingDate?.toISOString(),
        },
      },
    });

    safeRevalidate("/hr/recruitment");
    return { success: true };
  } catch (error: any) {
    console.error("Failed to update job posting:", error);
    return { success: false, message: error?.message || "Failed to update job posting" };
  }
}

export async function updateJobPostingStatus(
  id: string,
  status: string
): Promise<{ success: boolean; message?: string }> {
  try {
    const auth = await requireModulePermission(undefined, "HR", "UPDATE", "HRM_MANAGE_PERSONNEL");
    if (!auth.allowed) {
      return { success: false, message: auth.message };
    }

    if (!id || typeof id !== "string" || !id.trim() || !status || typeof status !== "string") {
      return { success: false, message: "Valid job posting ID and status are required." };
    }

    const posting = await prisma.jobPosting.update({
      where: { id: id.trim() },
      data: { status: status.trim() },
    });

    await prisma.auditLog.create({
      data: {
        action: "UPDATE_JOB_POSTING_STATUS",
        entity: "JobPosting",
        entityId: posting.id,
        changes: { status },
      },
    });

    safeRevalidate("/hr/recruitment");
    return { success: true };
  } catch (error: any) {
    console.error("Failed to update job posting status:", error);
    return { success: false, message: error?.message || "Failed to update status" };
  }
}

export async function deleteJobPosting(
  id: string
): Promise<{ success: boolean; message?: string }> {
  try {
    const auth = await requireModulePermission(undefined, "HR", "DELETE", "HRM_MANAGE_PERSONNEL");
    if (!auth.allowed) {
      return { success: false, message: auth.message };
    }

    if (!id || typeof id !== "string" || !id.trim()) {
      return { success: false, message: "Valid job posting ID is required." };
    }

    // Delete applicants first to maintain referential integrity
    await prisma.applicant.deleteMany({
      where: { jobPostingId: id.trim() },
    });

    await prisma.jobPosting.delete({
      where: { id: id.trim() },
    });

    await prisma.auditLog.create({
      data: {
        action: "DELETE_JOB_POSTING",
        entity: "JobPosting",
        entityId: id.trim(),
        changes: { deleted: true },
      },
    });

    safeRevalidate("/hr/recruitment");
    return { success: true };
  } catch (error: any) {
    console.error("Failed to delete job posting:", error);
    return { success: false, message: error?.message || "Failed to delete job posting" };
  }
}

export async function createApplicant(
  formData: FormData
): Promise<{ success: boolean; message?: string; applicantId?: string }> {
  try {
    const vResult = validateFormData(CreateApplicantSchema, formData);
    if (!vResult.success) {
      return { success: false, message: vResult.error };
    }

    const {
      jobPostingId,
      firstName,
      lastName,
      email,
      phone,
      resumeUrl,
      status,
    } = vResult.data;

    const applicant = await prisma.applicant.create({
      data: {
        jobPostingId,
        firstName,
        lastName,
        email,
        phone,
        resumeUrl,
        status,
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "CREATE_APPLICANT",
        entity: "Applicant",
        entityId: applicant.id,
        changes: {
          jobPostingId,
          candidate: `${firstName} ${lastName}`,
          email,
          phone,
          status,
        },
      },
    });

    safeRevalidate("/hr/recruitment");
    return { success: true, applicantId: applicant.id };
  } catch (error: any) {
    console.error("Failed to register applicant:", error);
    return { success: false, message: error?.message || "Failed to register candidate" };
  }
}

export async function updateApplicantStage(
  id: string,
  status: string
): Promise<{ success: boolean; message?: string }> {
  try {
    if (!id || typeof id !== "string" || !id.trim() || !status || typeof status !== "string") {
      return { success: false, message: "Valid applicant ID and stage are required." };
    }

    const applicant = await prisma.applicant.update({
      where: { id: id.trim() },
      data: { status: status.trim() },
      include: { jobPosting: true },
    });

    await prisma.auditLog.create({
      data: {
        action: "UPDATE_APPLICANT_STAGE",
        entity: "Applicant",
        entityId: applicant.id,
        changes: {
          status,
          candidate: `${applicant.firstName} ${applicant.lastName}`,
          jobTitle: applicant.jobPosting?.title,
        },
      },
    });

    safeRevalidate("/hr/recruitment");
    return { success: true };
  } catch (error: any) {
    console.error("Failed to update candidate stage:", error);
    return { success: false, message: error?.message || "Failed to update candidate stage" };
  }
}

export async function hireAndOnboardApplicant(
  formData: FormData
): Promise<{ success: boolean; message?: string; employeeId?: string }> {
  try {
    const vResult = validateFormData(HireAndOnboardApplicantSchema, formData);
    if (!vResult.success) {
      return { success: false, message: vResult.error };
    }

    const {
      applicantId,
      employeeCode,
      firstName,
      lastName,
      division: rawDivision,
      department,
      position,
      basicSalary,
      employmentType,
      hireDate: hireDateStr,
      gender,
      grade,
      scale,
      tinNumber,
      pensionId,
      bankAccount,
      educationLevel,
      fieldOfStudy,
      emergencyContact,
    } = vResult.data;

    let division = rawDivision;
    if (!division) {
      const deptRecord = await prisma.department.findFirst({
        where: {
          OR: [
            { name: department },
            { code: department },
            { name: { contains: department, mode: "insensitive" } },
          ],
        },
        select: { division: true },
      });
      division = deptRecord?.division || null;
    }

    // Verify employeeCode uniqueness
    const existingEmp = await prisma.employee.findUnique({
      where: { employeeCode },
    });

    if (existingEmp) {
      return {
        success: false,
        message: `Employee Code "${employeeCode}" is already assigned to ${existingEmp.firstName} ${existingEmp.lastName}.`,
      };
    }

    const hireDate = hireDateStr ? new Date(hireDateStr) : new Date();

    const [emp, updatedApplicant] = await prisma.$transaction([
      prisma.employee.create({
        data: {
          employeeCode,
          firstName,
          lastName,
          gender: gender || "MALE",
          division: division || null,
          department,
          position,
          basicSalary,
          hireDate,
          employmentType,
          status: "ACTIVE",
          grade,
          scale,
          tinNumber,
          pensionId,
          bankAccount,
          educationLevel,
          fieldOfStudy,
          emergencyContact,
        },
      }),
      prisma.applicant.update({
        where: { id: applicantId },
        data: { status: "HIRED" },
      }),
    ]);

    await prisma.auditLog.create({
      data: {
        action: "HIRE_AND_ONBOARD_APPLICANT",
        entity: "Employee",
        entityId: emp.id,
        changes: {
          applicantId,
          employeeCode,
          name: `${firstName} ${lastName}`,
          department,
          position,
          basicSalary,
          employmentType,
          tinNumber,
          pensionId,
        },
      },
    });

    safeRevalidate("/hr/recruitment");
    safeRevalidate("/hr/directory");
    safeRevalidate("/hr/payroll");

    return { success: true, employeeId: emp.id };
  } catch (error: any) {
    console.error("Failed to onboard candidate:", error);
    return { success: false, message: error?.message || "Failed to onboard candidate" };
  }
}

export async function deleteApplicant(
  id: string
): Promise<{ success: boolean; message?: string }> {
  try {
    const auth = await requireModulePermission(undefined, "HR", "DELETE", "HRM_MANAGE_PERSONNEL");
    if (!auth.allowed) {
      return { success: false, message: auth.message };
    }

    if (!id || typeof id !== "string" || !id.trim()) {
      return { success: false, message: "Valid applicant ID is required." };
    }

    const applicant = await prisma.applicant.delete({
      where: { id: id.trim() },
    });

    await prisma.auditLog.create({
      data: {
        action: "DELETE_APPLICANT",
        entity: "Applicant",
        entityId: id.trim(),
        changes: {
          deleted: true,
          candidate: `${applicant.firstName} ${applicant.lastName}`,
        },
      },
    });

    safeRevalidate("/hr/recruitment");
    return { success: true };
  } catch (error: any) {
    console.error("Failed to delete applicant:", error);
    return { success: false, message: error?.message || "Failed to delete candidate" };
  }
}

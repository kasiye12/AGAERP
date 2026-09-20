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

export async function createJobPosting(
  formData: FormData
): Promise<{ success: boolean; message?: string; jobPostingId?: string }> {
  try {
    const title = (formData.get("title") as string)?.trim();
    const department = (formData.get("department") as string)?.trim();
    const location = (formData.get("location") as string)?.trim();
    const description = (formData.get("description") as string)?.trim();
    const requirements = (formData.get("requirements") as string)?.trim();
    const closingDateStr = formData.get("closingDate") as string;
    const status = (formData.get("status") as string) || "OPEN";

    if (!title || !department || !location || !description || !requirements) {
      return { success: false, message: "Please fill in all mandatory job requisition fields." };
    }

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
    const id = formData.get("id") as string;
    const title = (formData.get("title") as string)?.trim();
    const department = (formData.get("department") as string)?.trim();
    const location = (formData.get("location") as string)?.trim();
    const description = (formData.get("description") as string)?.trim();
    const requirements = (formData.get("requirements") as string)?.trim();
    const status = (formData.get("status") as string) || "OPEN";
    const closingDateStr = formData.get("closingDate") as string;

    if (!id || !title || !department || !location || !description || !requirements) {
      return { success: false, message: "Required fields cannot be empty." };
    }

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
    const posting = await prisma.jobPosting.update({
      where: { id },
      data: { status },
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
    // Delete applicants first to maintain referential integrity
    await prisma.applicant.deleteMany({
      where: { jobPostingId: id },
    });

    await prisma.jobPosting.delete({
      where: { id },
    });

    await prisma.auditLog.create({
      data: {
        action: "DELETE_JOB_POSTING",
        entity: "JobPosting",
        entityId: id,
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
    const jobPostingId = formData.get("jobPostingId") as string;
    const firstName = (formData.get("firstName") as string)?.trim();
    const lastName = (formData.get("lastName") as string)?.trim();
    const email = (formData.get("email") as string)?.trim();
    const phone = (formData.get("phone") as string)?.trim() || null;
    const resumeUrl = (formData.get("resumeUrl") as string)?.trim() || null;
    const status = (formData.get("status") as string) || "NEW";

    if (!jobPostingId || !firstName || !lastName || !email) {
      return { success: false, message: "Candidate name, email, and target position are mandatory." };
    }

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
    const applicant = await prisma.applicant.update({
      where: { id },
      data: { status },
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
    const applicantId = formData.get("applicantId") as string;
    const employeeCode = (formData.get("employeeCode") as string)?.trim();
    const firstName = (formData.get("firstName") as string)?.trim();
    const lastName = (formData.get("lastName") as string)?.trim();
    const department = (formData.get("department") as string)?.trim();
    const position = (formData.get("position") as string)?.trim();
    const basicSalaryStr = formData.get("basicSalary") as string;
    const employmentType = (formData.get("employmentType") as string) || "PERMANENT";
    const hireDateStr = formData.get("hireDate") as string;
    const gender = (formData.get("gender") as string) || "MALE";
    const grade = (formData.get("grade") as string)?.trim() || null;
    const scale = (formData.get("scale") as string)?.trim() || null;
    const tinNumber = (formData.get("tinNumber") as string)?.trim() || null;
    const pensionId = (formData.get("pensionId") as string)?.trim() || null;
    const bankAccount = (formData.get("bankAccount") as string)?.trim() || null;
    const educationLevel = (formData.get("educationLevel") as string)?.trim() || null;
    const fieldOfStudy = (formData.get("fieldOfStudy") as string)?.trim() || null;
    const emergencyContact = (formData.get("emergencyContact") as string)?.trim() || null;

    if (!applicantId || !employeeCode || !firstName || !lastName || !department || !position) {
      return { success: false, message: "Missing required onboarding credentials." };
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

    const basicSalary = parseFloat(basicSalaryStr) || 0;
    const hireDate = hireDateStr ? new Date(hireDateStr) : new Date();

    const [emp, updatedApplicant] = await prisma.$transaction([
      prisma.employee.create({
        data: {
          employeeCode,
          firstName,
          lastName,
          gender,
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
    const applicant = await prisma.applicant.delete({
      where: { id },
    });

    await prisma.auditLog.create({
      data: {
        action: "DELETE_APPLICANT",
        entity: "Applicant",
        entityId: id,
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

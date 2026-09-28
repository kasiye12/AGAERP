"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";

function safeRevalidate() {
  revalidatePath("/hr/master-data");
  revalidatePath("/hr/directory");
  revalidatePath("/hr/directory/new");
  revalidatePath("/hr");
}

// ==========================================
// 1. DEPARTMENTS ACTIONS
// ==========================================

export async function createDepartment(formData: FormData) {
  const code = formData.get("code") as string;
  const name = formData.get("name") as string;
  const nameAmharic = (formData.get("nameAmharic") as string) || null;
  const division = (formData.get("division") as string) || null;
  const headOfDepartment = (formData.get("headOfDepartment") as string) || null;
  const costCenterCode = (formData.get("costCenterCode") as string) || null;
  const description = (formData.get("description") as string) || null;

  if (!code || !name) {
    throw new Error("Department Code and Name are required");
  }

  await prisma.department.create({
    data: {
      code: code.trim().toUpperCase(),
      name: name.trim(),
      nameAmharic: nameAmharic?.trim() || null,
      division: division?.trim() || null,
      headOfDepartment: headOfDepartment?.trim() || null,
      costCenterCode: costCenterCode?.trim() || null,
      description: description?.trim() || null,
      isActive: true,
    },
  });

  safeRevalidate();
  return { success: true };
}

export async function updateDepartment(id: string, formData: FormData) {
  const code = formData.get("code") as string;
  const name = formData.get("name") as string;
  const nameAmharic = (formData.get("nameAmharic") as string) || null;
  const division = (formData.get("division") as string) || null;
  const headOfDepartment = (formData.get("headOfDepartment") as string) || null;
  const costCenterCode = (formData.get("costCenterCode") as string) || null;
  const description = (formData.get("description") as string) || null;
  const isActive = formData.get("isActive") === "true";

  await prisma.department.update({
    where: { id },
    data: {
      code: code.trim().toUpperCase(),
      name: name.trim(),
      nameAmharic: nameAmharic?.trim() || null,
      division: division?.trim() || null,
      headOfDepartment: headOfDepartment?.trim() || null,
      costCenterCode: costCenterCode?.trim() || null,
      description: description?.trim() || null,
      isActive,
    },
  });

  safeRevalidate();
  return { success: true };
}

export async function deleteDepartment(id: string) {
  // Check if position depends on this department
  const positionCount = await prisma.jobPosition.count({ where: { departmentId: id } });
  if (positionCount > 0) {
    throw new Error(`Cannot delete department: ${positionCount} job position(s) are assigned to it.`);
  }

  await prisma.department.delete({ where: { id } });
  safeRevalidate();
  return { success: true };
}

// ==========================================
// 2. JOB POSITIONS ACTIONS
// ==========================================

export async function createJobPosition(formData: FormData) {
  const code = formData.get("code") as string;
  const title = formData.get("title") as string;
  const titleAmharic = (formData.get("titleAmharic") as string) || null;
  const departmentId = (formData.get("departmentId") as string) || null;
  const gradeLevel = (formData.get("gradeLevel") as string) || null;
  const minSalary = formData.get("minSalary") ? parseFloat(formData.get("minSalary") as string) : null;
  const maxSalary = formData.get("maxSalary") ? parseFloat(formData.get("maxSalary") as string) : null;
  const educationRequirement = (formData.get("educationRequirement") as string) || null;
  const experienceYears = formData.get("experienceYears") ? parseInt(formData.get("experienceYears") as string) : 3;
  const jobType = (formData.get("jobType") as string) || "FULL_TIME";
  const description = (formData.get("description") as string) || null;

  if (!code || !title) {
    throw new Error("Position Code and Title are required");
  }

  await prisma.jobPosition.create({
    data: {
      code: code.trim().toUpperCase(),
      title: title.trim(),
      titleAmharic: titleAmharic?.trim() || null,
      departmentId: departmentId || null,
      gradeLevel: gradeLevel?.trim() || null,
      minSalary: minSalary !== null ? minSalary : null,
      maxSalary: maxSalary !== null ? maxSalary : null,
      educationRequirement: educationRequirement?.trim() || null,
      experienceYears,
      jobType,
      description: description?.trim() || null,
      isActive: true,
    },
  });

  safeRevalidate();
  return { success: true };
}

export async function updateJobPosition(id: string, formData: FormData) {
  const code = formData.get("code") as string;
  const title = formData.get("title") as string;
  const titleAmharic = (formData.get("titleAmharic") as string) || null;
  const departmentId = (formData.get("departmentId") as string) || null;
  const gradeLevel = (formData.get("gradeLevel") as string) || null;
  const minSalary = formData.get("minSalary") ? parseFloat(formData.get("minSalary") as string) : null;
  const maxSalary = formData.get("maxSalary") ? parseFloat(formData.get("maxSalary") as string) : null;
  const educationRequirement = (formData.get("educationRequirement") as string) || null;
  const experienceYears = formData.get("experienceYears") ? parseInt(formData.get("experienceYears") as string) : 3;
  const jobType = (formData.get("jobType") as string) || "FULL_TIME";
  const description = (formData.get("description") as string) || null;
  const isActive = formData.get("isActive") === "true";

  await prisma.jobPosition.update({
    where: { id },
    data: {
      code: code.trim().toUpperCase(),
      title: title.trim(),
      titleAmharic: titleAmharic?.trim() || null,
      departmentId: departmentId || null,
      gradeLevel: gradeLevel?.trim() || null,
      minSalary: minSalary !== null ? minSalary : null,
      maxSalary: maxSalary !== null ? maxSalary : null,
      educationRequirement: educationRequirement?.trim() || null,
      experienceYears,
      jobType,
      description: description?.trim() || null,
      isActive,
    },
  });

  safeRevalidate();
  return { success: true };
}

export async function deleteJobPosition(id: string) {
  await prisma.jobPosition.delete({ where: { id } });
  safeRevalidate();
  return { success: true };
}

// ==========================================
// 3. SALARY GRADES ACTIONS
// ==========================================

export async function createSalaryGrade(formData: FormData) {
  const code = formData.get("code") as string;
  const name = formData.get("name") as string;
  const minBasicSalary = parseFloat(formData.get("minBasicSalary") as string) || 0;
  const midBasicSalary = parseFloat(formData.get("midBasicSalary") as string) || 0;
  const maxBasicSalary = parseFloat(formData.get("maxBasicSalary") as string) || 0;
  const transportAllowance = parseFloat(formData.get("transportAllowance") as string) || 2200;
  const responsibilityAllowance = parseFloat(formData.get("responsibilityAllowance") as string) || 0;
  const description = (formData.get("description") as string) || null;

  if (!code || !name) {
    throw new Error("Grade Code and Name are required");
  }

  await prisma.salaryGrade.create({
    data: {
      code: code.trim().toUpperCase(),
      name: name.trim(),
      minBasicSalary,
      midBasicSalary,
      maxBasicSalary,
      transportAllowance,
      responsibilityAllowance,
      description: description?.trim() || null,
      isActive: true,
    },
  });

  safeRevalidate();
  return { success: true };
}

export async function deleteSalaryGrade(id: string) {
  await prisma.salaryGrade.delete({ where: { id } });
  safeRevalidate();
  return { success: true };
}

// ==========================================
// 4. WORK LOCATIONS ACTIONS
// ==========================================

export async function createWorkLocation(formData: FormData) {
  const code = formData.get("code") as string;
  const name = formData.get("name") as string;
  const nameAmharic = (formData.get("nameAmharic") as string) || null;
  const region = (formData.get("region") as string) || null;
  const locationType = (formData.get("locationType") as string) || "PROJECT_SITE";
  const siteAllowancePercent = parseFloat(formData.get("siteAllowancePercent") as string) || 0;
  const address = (formData.get("address") as string) || null;

  if (!code || !name) {
    throw new Error("Location Code and Name are required");
  }

  await prisma.workLocation.create({
    data: {
      code: code.trim().toUpperCase(),
      name: name.trim(),
      nameAmharic: nameAmharic?.trim() || null,
      region: region?.trim() || null,
      locationType,
      siteAllowancePercent,
      address: address?.trim() || null,
      isActive: true,
    },
  });

  safeRevalidate();
  return { success: true };
}

export async function deleteWorkLocation(id: string) {
  await prisma.workLocation.delete({ where: { id } });
  safeRevalidate();
  return { success: true };
}

// ==========================================
// 5. EMPLOYEE GROUPS ACTIONS
// ==========================================

export async function createEmployeeGroup(formData: FormData) {
  const code = formData.get("code") as string;
  const name = formData.get("name") as string;
  const nameAmharic = (formData.get("nameAmharic") as string) || null;
  const pensionApplicable = formData.get("pensionApplicable") === "true";
  const overtimeApplicable = formData.get("overtimeApplicable") === "true";
  const leaveAccrualApplicable = formData.get("leaveAccrualApplicable") === "true";
  const noticePeriodDays = parseInt(formData.get("noticePeriodDays") as string) || 30;

  if (!code || !name) {
    throw new Error("Group Code and Name are required");
  }

  await prisma.employeeGroup.create({
    data: {
      code: code.trim().toUpperCase(),
      name: name.trim(),
      nameAmharic: nameAmharic?.trim() || null,
      pensionApplicable,
      overtimeApplicable,
      leaveAccrualApplicable,
      noticePeriodDays,
      isActive: true,
    },
  });

  safeRevalidate();
  return { success: true };
}

export async function deleteEmployeeGroup(id: string) {
  await prisma.employeeGroup.delete({ where: { id } });
  safeRevalidate();
  return { success: true };
}

// ==========================================
// 6. EMPLOYEE DOCUMENT TYPES ACTIONS
// ==========================================

export async function createEmployeeDocType(formData: FormData) {
  const code = formData.get("code") as string;
  const name = formData.get("name") as string;
  const nameAmharic = (formData.get("nameAmharic") as string) || null;
  const category = (formData.get("category") as string) || "IDENTIFICATION";
  const isMandatory = formData.get("isMandatory") === "true";
  const hasExpiry = formData.get("hasExpiry") === "true";

  if (!code || !name) {
    throw new Error("Doc Type Code and Name are required");
  }

  await prisma.employeeDocType.create({
    data: {
      code: code.trim().toUpperCase(),
      name: name.trim(),
      nameAmharic: nameAmharic?.trim() || null,
      category,
      isMandatory,
      hasExpiry,
      isActive: true,
    },
  });

  safeRevalidate();
  return { success: true };
}

export async function deleteEmployeeDocType(id: string) {
  await prisma.employeeDocType.delete({ where: { id } });
  safeRevalidate();
  return { success: true };
}

// ==========================================
// 7. DISCIPLINARY TYPES ACTIONS
// ==========================================

export async function createDisciplinaryType(formData: FormData) {
  const code = formData.get("code") as string;
  const name = formData.get("name") as string;
  const nameAmharic = (formData.get("nameAmharic") as string) || null;
  const severity = (formData.get("severity") as string) || "MEDIUM";
  const labourLawArticle = (formData.get("labourLawArticle") as string) || null;
  const description = (formData.get("description") as string) || null;

  if (!code || !name) {
    throw new Error("Disciplinary Code and Name are required");
  }

  await prisma.disciplinaryType.create({
    data: {
      code: code.trim().toUpperCase(),
      name: name.trim(),
      nameAmharic: nameAmharic?.trim() || null,
      severity,
      labourLawArticle: labourLawArticle?.trim() || null,
      description: description?.trim() || null,
      isActive: true,
    },
  });

  safeRevalidate();
  return { success: true };
}

export async function deleteDisciplinaryType(id: string) {
  await prisma.disciplinaryType.delete({ where: { id } });
  safeRevalidate();
  return { success: true };
}

// ==========================================
// 8. MASTER SKILLS ACTIONS
// ==========================================

export async function createMasterSkill(formData: FormData) {
  const code = formData.get("code") as string;
  const name = formData.get("name") as string;
  const category = (formData.get("category") as string) || "TECHNICAL";
  const description = (formData.get("description") as string) || null;

  if (!code || !name) {
    throw new Error("Skill Code and Name are required");
  }

  await prisma.masterSkill.create({
    data: {
      code: code.trim().toUpperCase(),
      name: name.trim(),
      category,
      description: description?.trim() || null,
      isActive: true,
    },
  });

  safeRevalidate();
  return { success: true };
}

export async function deleteMasterSkill(id: string) {
  await prisma.masterSkill.delete({ where: { id } });
  safeRevalidate();
  return { success: true };
}

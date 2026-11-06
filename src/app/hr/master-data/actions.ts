"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import {
  validateFormData,
  CreateDepartmentSchema,
  CreateJobPositionSchema,
  CreateSalaryGradeSchema,
  CreateWorkLocationSchema,
  CreateEmployeeGroupSchema,
  CreateEmployeeDocTypeSchema,
  CreateDisciplinaryTypeSchema,
  CreateMasterSkillSchema,
} from "@/lib/validation";
import { requireModulePermission } from "@/lib/permissions";

function safeRevalidate() {
  revalidatePath("/hr/master-data");
  revalidatePath("/hr/directory");
  revalidatePath("/hr/directory/new");
  revalidatePath("/hr");
}

async function assertMasterDataPermission(action: "CREATE" | "UPDATE" | "DELETE") {
  const auth = await requireModulePermission(undefined, "HR", action, "HRM_MANAGE_PERSONNEL");
  if (!auth.allowed) {
    throw new Error(auth.message || "Permission Denied: Unauthorized to manage master data.");
  }
}

// ==========================================
// 1. DEPARTMENTS ACTIONS
// ==========================================

export async function createDepartment(formData: FormData) {
  await assertMasterDataPermission("CREATE");
  const vResult = validateFormData(CreateDepartmentSchema, formData);
  if (!vResult.success) {
    throw new Error(vResult.error);
  }
  const data = vResult.data;

  const existing = await prisma.department.findUnique({
    where: { code: data.code },
  });
  if (existing) {
    throw new Error(`Department code "${data.code}" already exists.`);
  }

  await prisma.department.create({
    data: {
      code: data.code,
      name: data.name,
      nameAmharic: data.nameAmharic || null,
      division: data.division || null,
      headOfDepartment: data.headOfDepartment || null,
      costCenterCode: data.costCenterCode || null,
      description: data.description || null,
      isActive: true,
    },
  });

  safeRevalidate();
  return { success: true };
}

export async function updateDepartment(id: string, formData: FormData) {
  await assertMasterDataPermission("UPDATE");
  if (!id || typeof id !== "string" || !id.trim()) {
    throw new Error("Valid department ID is required");
  }

  const vResult = validateFormData(CreateDepartmentSchema, formData);
  if (!vResult.success) {
    throw new Error(vResult.error);
  }
  const data = vResult.data;
  const isActive = formData.get("isActive") === "true";

  await prisma.department.update({
    where: { id: id.trim() },
    data: {
      code: data.code,
      name: data.name,
      nameAmharic: data.nameAmharic || null,
      division: data.division || null,
      headOfDepartment: data.headOfDepartment || null,
      costCenterCode: data.costCenterCode || null,
      description: data.description || null,
      isActive,
    },
  });

  safeRevalidate();
  return { success: true };
}

export async function deleteDepartment(id: string) {
  await assertMasterDataPermission("DELETE");
  if (!id || typeof id !== "string" || !id.trim()) {
    throw new Error("Valid department ID is required");
  }

  const dept = await prisma.department.findUnique({ where: { id: id.trim() } });
  if (!dept) {
    throw new Error("Department not found");
  }

  // Check if positions depend on this department
  const positionCount = await prisma.jobPosition.count({ where: { departmentId: id.trim() } });
  if (positionCount > 0) {
    throw new Error(`Cannot delete department: ${positionCount} job position(s) are assigned to it.`);
  }

  // Check if active employees depend on this department
  const employeeCount = await prisma.employee.count({
    where: {
      OR: [
        { department: dept.name },
        { department: dept.code },
      ],
    },
  });
  if (employeeCount > 0) {
    throw new Error(`Cannot delete department: ${employeeCount} employee(s) are assigned to it.`);
  }

  await prisma.department.delete({ where: { id: id.trim() } });
  safeRevalidate();
  return { success: true };
}

// ==========================================
// 1B. DIVISIONS ACTIONS
// ==========================================

export async function createDivision(formData: FormData) {
  await assertMasterDataPermission("CREATE");
  const code = (formData.get("code") as string)?.trim().toUpperCase();
  const name = (formData.get("name") as string)?.trim();
  const nameAmharic = (formData.get("nameAmharic") as string)?.trim() || null;
  const note = (formData.get("note") as string)?.trim() || null;
  const departmentCode = (formData.get("departmentCode") as string)?.trim() || null;

  if (!code || !name) {
    throw new Error("Division Code and Name are required.");
  }

  const existing = await prisma.division.findUnique({
    where: { code },
  });
  if (existing) {
    throw new Error(`Division code "${code}" already exists.`);
  }

  let departmentId: string | null = null;
  if (departmentCode) {
    const dept = await prisma.department.findUnique({ where: { code: departmentCode } });
    if (dept) departmentId = dept.id;
  }

  await prisma.division.create({
    data: {
      code,
      name,
      nameAmharic,
      note,
      departmentCode,
      departmentId,
      isActive: true,
    },
  });

  safeRevalidate();
  return { success: true };
}

export async function updateDivision(id: string, formData: FormData) {
  await assertMasterDataPermission("UPDATE");
  if (!id || typeof id !== "string" || !id.trim()) {
    throw new Error("Valid division ID is required");
  }

  const code = (formData.get("code") as string)?.trim().toUpperCase();
  const name = (formData.get("name") as string)?.trim();
  const nameAmharic = (formData.get("nameAmharic") as string)?.trim() || null;
  const note = (formData.get("note") as string)?.trim() || null;
  const departmentCode = (formData.get("departmentCode") as string)?.trim() || null;
  const isActive = formData.get("isActive") === "true";

  if (!code || !name) {
    throw new Error("Division Code and Name are required.");
  }

  let departmentId: string | null = null;
  if (departmentCode) {
    const dept = await prisma.department.findUnique({ where: { code: departmentCode } });
    if (dept) departmentId = dept.id;
  }

  await prisma.division.update({
    where: { id: id.trim() },
    data: {
      code,
      name,
      nameAmharic,
      note,
      departmentCode,
      departmentId,
      isActive,
    },
  });

  safeRevalidate();
  return { success: true };
}

export async function deleteDivision(id: string) {
  await assertMasterDataPermission("DELETE");
  if (!id || typeof id !== "string" || !id.trim()) {
    throw new Error("Valid division ID is required");
  }

  await prisma.division.delete({ where: { id: id.trim() } });
  safeRevalidate();
  return { success: true };
}


// ==========================================
// 2. JOB POSITIONS ACTIONS
// ==========================================

export async function createJobPosition(formData: FormData) {
  await assertMasterDataPermission("CREATE");
  const vResult = validateFormData(CreateJobPositionSchema, formData);
  if (!vResult.success) {
    throw new Error(vResult.error);
  }
  const data = vResult.data;

  const existing = await prisma.jobPosition.findUnique({
    where: { code: data.code },
  });
  if (existing) {
    throw new Error(`Position code "${data.code}" already exists.`);
  }

  await prisma.jobPosition.create({
    data: {
      code: data.code,
      title: data.title,
      titleAmharic: data.titleAmharic || null,
      departmentId: data.departmentId || null,
      gradeLevel: data.gradeLevel || null,
      minSalary: data.minSalary ?? null,
      maxSalary: data.maxSalary ?? null,
      educationRequirement: data.educationRequirement || null,
      experienceYears: data.experienceYears ?? 3,
      jobType: data.jobType ?? "FULL_TIME",
      description: data.description || null,
      isActive: true,
    },
  });

  safeRevalidate();
  return { success: true };
}

export async function updateJobPosition(id: string, formData: FormData) {
  await assertMasterDataPermission("UPDATE");
  if (!id || typeof id !== "string" || !id.trim()) {
    throw new Error("Valid job position ID is required");
  }

  const vResult = validateFormData(CreateJobPositionSchema, formData);
  if (!vResult.success) {
    throw new Error(vResult.error);
  }
  const data = vResult.data;
  const isActive = formData.get("isActive") === "true";

  await prisma.jobPosition.update({
    where: { id: id.trim() },
    data: {
      code: data.code,
      title: data.title,
      titleAmharic: data.titleAmharic || null,
      departmentId: data.departmentId || null,
      gradeLevel: data.gradeLevel || null,
      minSalary: data.minSalary ?? null,
      maxSalary: data.maxSalary ?? null,
      educationRequirement: data.educationRequirement || null,
      experienceYears: data.experienceYears ?? 3,
      jobType: data.jobType ?? "FULL_TIME",
      description: data.description || null,
      isActive,
    },
  });

  safeRevalidate();
  return { success: true };
}

export async function deleteJobPosition(id: string) {
  await assertMasterDataPermission("DELETE");
  if (!id || typeof id !== "string" || !id.trim()) {
    throw new Error("Valid job position ID is required");
  }

  const pos = await prisma.jobPosition.findUnique({ where: { id: id.trim() } });
  if (!pos) {
    throw new Error("Job position not found");
  }

  const empCount = await prisma.employee.count({
    where: {
      OR: [
        { position: pos.title },
        { position: pos.code },
      ],
    },
  });
  if (empCount > 0) {
    throw new Error(`Cannot delete position: ${empCount} employee(s) hold this title.`);
  }

  await prisma.jobPosition.delete({ where: { id: id.trim() } });
  safeRevalidate();
  return { success: true };
}

// ==========================================
// 3. SALARY GRADES ACTIONS
// ==========================================

export async function createSalaryGrade(formData: FormData) {
  await assertMasterDataPermission("CREATE");
  const vResult = validateFormData(CreateSalaryGradeSchema, formData);
  if (!vResult.success) {
    throw new Error(vResult.error);
  }
  const data = vResult.data;

  const existing = await prisma.salaryGrade.findUnique({
    where: { code: data.code },
  });
  if (existing) {
    throw new Error(`Salary Grade code "${data.code}" already exists.`);
  }

  await prisma.salaryGrade.create({
    data: {
      code: data.code,
      name: data.name,
      minBasicSalary: data.minBasicSalary ?? 0,
      midBasicSalary: data.midBasicSalary ?? 0,
      maxBasicSalary: data.maxBasicSalary ?? 0,
      transportAllowance: data.transportAllowance ?? 2200,
      responsibilityAllowance: data.responsibilityAllowance ?? 0,
      description: data.description || null,
      isActive: true,
    },
  });

  safeRevalidate();
  return { success: true };
}

export async function updateSalaryGrade(id: string, formData: FormData) {
  await assertMasterDataPermission("UPDATE");
  if (!id || typeof id !== "string" || !id.trim()) {
    throw new Error("Valid salary grade ID is required");
  }

  const vResult = validateFormData(CreateSalaryGradeSchema, formData);
  if (!vResult.success) {
    throw new Error(vResult.error);
  }
  const data = vResult.data;
  const isActive = formData.get("isActive") === "true";

  await prisma.salaryGrade.update({
    where: { id: id.trim() },
    data: {
      code: data.code,
      name: data.name,
      minBasicSalary: data.minBasicSalary ?? 0,
      midBasicSalary: data.midBasicSalary ?? 0,
      maxBasicSalary: data.maxBasicSalary ?? 0,
      transportAllowance: data.transportAllowance ?? 2200,
      responsibilityAllowance: data.responsibilityAllowance ?? 0,
      description: data.description || null,
      isActive,
    },
  });

  safeRevalidate();
  return { success: true };
}

export async function deleteSalaryGrade(id: string) {
  await assertMasterDataPermission("DELETE");
  if (!id || typeof id !== "string" || !id.trim()) {
    throw new Error("Valid salary grade ID is required");
  }

  const grade = await prisma.salaryGrade.findUnique({ where: { id: id.trim() } });
  if (!grade) {
    throw new Error("Salary grade not found");
  }

  const empCount = await prisma.employee.count({
    where: {
      OR: [
        { grade: grade.code },
        { grade: grade.name },
      ],
    },
  });
  if (empCount > 0) {
    throw new Error(`Cannot delete salary grade: ${empCount} employee(s) are assigned to it.`);
  }

  await prisma.salaryGrade.delete({ where: { id: id.trim() } });
  safeRevalidate();
  return { success: true };
}

// ==========================================
// 4. WORK LOCATIONS ACTIONS
// ==========================================

export async function createWorkLocation(formData: FormData) {
  await assertMasterDataPermission("CREATE");
  const vResult = validateFormData(CreateWorkLocationSchema, formData);
  if (!vResult.success) {
    throw new Error(vResult.error);
  }
  const data = vResult.data;

  const existing = await prisma.workLocation.findUnique({
    where: { code: data.code },
  });
  if (existing) {
    throw new Error(`Work Location code "${data.code}" already exists.`);
  }

  await prisma.workLocation.create({
    data: {
      code: data.code,
      name: data.name,
      nameAmharic: data.nameAmharic || null,
      region: data.region || null,
      locationType: data.locationType || "PROJECT_SITE",
      siteAllowancePercent: data.siteAllowancePercent ?? 0,
      address: data.address || null,
      isActive: true,
    },
  });

  safeRevalidate();
  return { success: true };
}

export async function updateWorkLocation(id: string, formData: FormData) {
  await assertMasterDataPermission("UPDATE");
  if (!id || typeof id !== "string" || !id.trim()) {
    throw new Error("Valid work location ID is required");
  }

  const vResult = validateFormData(CreateWorkLocationSchema, formData);
  if (!vResult.success) {
    throw new Error(vResult.error);
  }
  const data = vResult.data;
  const isActive = formData.get("isActive") === "true";

  await prisma.workLocation.update({
    where: { id: id.trim() },
    data: {
      code: data.code,
      name: data.name,
      nameAmharic: data.nameAmharic || null,
      region: data.region || null,
      locationType: data.locationType || "PROJECT_SITE",
      siteAllowancePercent: data.siteAllowancePercent ?? 0,
      address: data.address || null,
      isActive,
    },
  });

  safeRevalidate();
  return { success: true };
}

export async function deleteWorkLocation(id: string) {
  await assertMasterDataPermission("DELETE");
  if (!id || typeof id !== "string" || !id.trim()) {
    throw new Error("Valid work location ID is required");
  }

  await prisma.workLocation.delete({ where: { id: id.trim() } });
  safeRevalidate();
  return { success: true };
}

// ==========================================
// 5. EMPLOYEE GROUPS ACTIONS
// ==========================================

export async function createEmployeeGroup(formData: FormData) {
  await assertMasterDataPermission("CREATE");
  const vResult = validateFormData(CreateEmployeeGroupSchema, formData);
  if (!vResult.success) {
    throw new Error(vResult.error);
  }
  const data = vResult.data;

  const existing = await prisma.employeeGroup.findUnique({
    where: { code: data.code },
  });
  if (existing) {
    throw new Error(`Employee Group code "${data.code}" already exists.`);
  }

  await prisma.employeeGroup.create({
    data: {
      code: data.code,
      name: data.name,
      nameAmharic: data.nameAmharic || null,
      pensionApplicable: data.pensionApplicable,
      overtimeApplicable: data.overtimeApplicable,
      leaveAccrualApplicable: data.leaveAccrualApplicable,
      noticePeriodDays: data.noticePeriodDays,
      isActive: true,
    },
  });

  safeRevalidate();
  return { success: true };
}

export async function updateEmployeeGroup(id: string, formData: FormData) {
  await assertMasterDataPermission("UPDATE");
  if (!id || typeof id !== "string" || !id.trim()) {
    throw new Error("Valid employee group ID is required");
  }

  const vResult = validateFormData(CreateEmployeeGroupSchema, formData);
  if (!vResult.success) {
    throw new Error(vResult.error);
  }
  const data = vResult.data;
  const isActive = formData.get("isActive") === "true";

  await prisma.employeeGroup.update({
    where: { id: id.trim() },
    data: {
      code: data.code,
      name: data.name,
      nameAmharic: data.nameAmharic || null,
      pensionApplicable: data.pensionApplicable,
      overtimeApplicable: data.overtimeApplicable,
      leaveAccrualApplicable: data.leaveAccrualApplicable,
      noticePeriodDays: data.noticePeriodDays,
      isActive,
    },
  });

  safeRevalidate();
  return { success: true };
}

export async function deleteEmployeeGroup(id: string) {
  await assertMasterDataPermission("DELETE");
  if (!id || typeof id !== "string" || !id.trim()) {
    throw new Error("Valid employee group ID is required");
  }

  await prisma.employeeGroup.delete({ where: { id: id.trim() } });
  safeRevalidate();
  return { success: true };
}

// ==========================================
// 6. EMPLOYEE DOCUMENT TYPES ACTIONS
// ==========================================

export async function createEmployeeDocType(formData: FormData) {
  await assertMasterDataPermission("CREATE");
  const vResult = validateFormData(CreateEmployeeDocTypeSchema, formData);
  if (!vResult.success) {
    throw new Error(vResult.error);
  }
  const data = vResult.data;

  const existing = await prisma.employeeDocType.findUnique({
    where: { code: data.code },
  });
  if (existing) {
    throw new Error(`Document Type code "${data.code}" already exists.`);
  }

  await prisma.employeeDocType.create({
    data: {
      code: data.code,
      name: data.name,
      nameAmharic: data.nameAmharic || null,
      category: data.category,
      isMandatory: data.isMandatory,
      hasExpiry: data.hasExpiry,
      isActive: true,
    },
  });

  safeRevalidate();
  return { success: true };
}

export async function updateEmployeeDocType(id: string, formData: FormData) {
  await assertMasterDataPermission("UPDATE");
  if (!id || typeof id !== "string" || !id.trim()) {
    throw new Error("Valid document type ID is required");
  }

  const vResult = validateFormData(CreateEmployeeDocTypeSchema, formData);
  if (!vResult.success) {
    throw new Error(vResult.error);
  }
  const data = vResult.data;
  const isActive = formData.get("isActive") === "true";

  await prisma.employeeDocType.update({
    where: { id: id.trim() },
    data: {
      code: data.code,
      name: data.name,
      nameAmharic: data.nameAmharic || null,
      category: data.category,
      isMandatory: data.isMandatory,
      hasExpiry: data.hasExpiry,
      isActive,
    },
  });

  safeRevalidate();
  return { success: true };
}

export async function deleteEmployeeDocType(id: string) {
  await assertMasterDataPermission("DELETE");
  if (!id || typeof id !== "string" || !id.trim()) {
    throw new Error("Valid document type ID is required");
  }

  await prisma.employeeDocType.delete({ where: { id: id.trim() } });
  safeRevalidate();
  return { success: true };
}

// ==========================================
// 7. DISCIPLINARY TYPES ACTIONS
// ==========================================

export async function createDisciplinaryType(formData: FormData) {
  await assertMasterDataPermission("CREATE");
  const vResult = validateFormData(CreateDisciplinaryTypeSchema, formData);
  if (!vResult.success) {
    throw new Error(vResult.error);
  }
  const data = vResult.data;

  const existing = await prisma.disciplinaryType.findUnique({
    where: { code: data.code },
  });
  if (existing) {
    throw new Error(`Disciplinary Type code "${data.code}" already exists.`);
  }

  await prisma.disciplinaryType.create({
    data: {
      code: data.code,
      name: data.name,
      nameAmharic: data.nameAmharic || null,
      severity: data.severity,
      labourLawArticle: data.labourLawArticle || null,
      description: data.description || null,
      isActive: true,
    },
  });

  safeRevalidate();
  return { success: true };
}

export async function updateDisciplinaryType(id: string, formData: FormData) {
  await assertMasterDataPermission("UPDATE");
  if (!id || typeof id !== "string" || !id.trim()) {
    throw new Error("Valid disciplinary type ID is required");
  }

  const vResult = validateFormData(CreateDisciplinaryTypeSchema, formData);
  if (!vResult.success) {
    throw new Error(vResult.error);
  }
  const data = vResult.data;
  const isActive = formData.get("isActive") === "true";

  await prisma.disciplinaryType.update({
    where: { id: id.trim() },
    data: {
      code: data.code,
      name: data.name,
      nameAmharic: data.nameAmharic || null,
      severity: data.severity,
      labourLawArticle: data.labourLawArticle || null,
      description: data.description || null,
      isActive,
    },
  });

  safeRevalidate();
  return { success: true };
}

export async function deleteDisciplinaryType(id: string) {
  await assertMasterDataPermission("DELETE");
  if (!id || typeof id !== "string" || !id.trim()) {
    throw new Error("Valid disciplinary type ID is required");
  }

  const discType = await prisma.disciplinaryType.findUnique({ where: { id: id.trim() } });
  if (!discType) {
    throw new Error("Disciplinary type not found");
  }

  const count = await prisma.disciplinaryRecord.count({
    where: {
      OR: [
        { offenseCategory: discType.name },
        { offenseCategory: discType.code },
      ],
    },
  });
  if (count > 0) {
    throw new Error(`Cannot delete: ${count} disciplinary record(s) cite this violation type.`);
  }

  await prisma.disciplinaryType.delete({ where: { id: id.trim() } });
  safeRevalidate();
  return { success: true };
}

// ==========================================
// 8. MASTER SKILLS ACTIONS
// ==========================================

export async function createMasterSkill(formData: FormData) {
  await assertMasterDataPermission("CREATE");
  const vResult = validateFormData(CreateMasterSkillSchema, formData);
  if (!vResult.success) {
    throw new Error(vResult.error);
  }
  const data = vResult.data;

  const existing = await prisma.masterSkill.findUnique({
    where: { code: data.code },
  });
  if (existing) {
    throw new Error(`Master Skill code "${data.code}" already exists.`);
  }

  await prisma.masterSkill.create({
    data: {
      code: data.code,
      name: data.name,
      category: data.category,
      description: data.description || null,
      isActive: true,
    },
  });

  safeRevalidate();
  return { success: true };
}

export async function updateMasterSkill(id: string, formData: FormData) {
  await assertMasterDataPermission("UPDATE");
  if (!id || typeof id !== "string" || !id.trim()) {
    throw new Error("Valid master skill ID is required");
  }

  const vResult = validateFormData(CreateMasterSkillSchema, formData);
  if (!vResult.success) {
    throw new Error(vResult.error);
  }
  const data = vResult.data;
  const isActive = formData.get("isActive") === "true";

  await prisma.masterSkill.update({
    where: { id: id.trim() },
    data: {
      code: data.code,
      name: data.name,
      category: data.category,
      description: data.description || null,
      isActive,
    },
  });

  safeRevalidate();
  return { success: true };
}

export async function deleteMasterSkill(id: string) {
  await assertMasterDataPermission("DELETE");
  if (!id || typeof id !== "string" || !id.trim()) {
    throw new Error("Valid skill ID is required");
  }

  await prisma.masterSkill.delete({ where: { id: id.trim() } });
  safeRevalidate();
  return { success: true };
}

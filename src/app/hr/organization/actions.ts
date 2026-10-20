"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import {
  CreateOrganizationUnitSchema,
  CreateSalaryGradeScaleSchema,
} from "@/lib/validation";
import { requireModulePermission } from "@/lib/permissions";

function safeRevalidate(path: string) {
  try {
    revalidatePath(path);
  } catch (err) {
    console.warn(`[revalidatePath] Skipped for ${path}:`, err);
  }
}

export async function createOrganizationUnit(formData: FormData) {
  try {
    const auth = await requireModulePermission(undefined, "HR", "CREATE", "HRM_MANAGE_PERSONNEL");
    if (!auth.allowed) return { success: false, error: auth.message };

    const rawData = {
      code: formData.get("code") as string,
      name: formData.get("name") as string,
      nameAmharic: formData.get("nameAmharic") as string,
      unitType: (formData.get("unitType") as any) || "DEPARTMENT",
      parentId: (formData.get("parentId") as string) || undefined,
      headPosition: formData.get("headPosition") as string,
      headEmployeeName: (formData.get("headEmployeeName") as string) || undefined,
      totalStaffCount: formData.get("totalStaffCount") as string,
      description: (formData.get("description") as string) || undefined,
    };

    const validated = CreateOrganizationUnitSchema.parse(rawData);

    const unit = await prisma.organizationUnit.create({
      data: {
        code: validated.code,
        name: validated.name,
        nameAmharic: validated.nameAmharic,
        unitType: validated.unitType,
        parentId: validated.parentId || null,
        headPosition: validated.headPosition,
        headEmployeeName: validated.headEmployeeName || null,
        totalStaffCount: validated.totalStaffCount || 0,
        description: validated.description || null,
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "CREATE",
        entity: "OrganizationUnit",
        entityId: unit.id,
        changes: { code: unit.code, name: unit.name },
      },
    });

    safeRevalidate("/hr/organization");
    safeRevalidate("/hr");
    return { success: true, unit };
  } catch (error: any) {
    console.error("Failed to create organization unit:", error);
    return { success: false, error: error.message || "Failed to create organization unit" };
  }
}

export async function updateOrganizationUnit(id: string, formData: FormData) {
  try {
    const auth = await requireModulePermission(undefined, "HR", "UPDATE", "HRM_MANAGE_PERSONNEL");
    if (!auth.allowed) return { success: false, error: auth.message };

    const name = formData.get("name") as string;
    const nameAmharic = formData.get("nameAmharic") as string;
    const headPosition = formData.get("headPosition") as string;
    const headEmployeeName = (formData.get("headEmployeeName") as string) || null;
    const totalStaffCount = Number(formData.get("totalStaffCount") || 0);
    const description = (formData.get("description") as string) || null;

    const unit = await prisma.organizationUnit.update({
      where: { id },
      data: {
        name,
        nameAmharic,
        headPosition,
        headEmployeeName,
        totalStaffCount,
        description,
      },
    });

    safeRevalidate("/hr/organization");
    return { success: true, unit };
  } catch (error: any) {
    console.error("Failed to update organization unit:", error);
    return { success: false, error: error.message || "Failed to update unit" };
  }
}

export async function deleteOrganizationUnit(id: string) {
  try {
    const auth = await requireModulePermission(undefined, "HR", "DELETE", "HRM_MANAGE_PERSONNEL");
    if (!auth.allowed) return { success: false, error: auth.message };

    const childCount = await prisma.organizationUnit.count({ where: { parentId: id } });
    if (childCount > 0) {
      return { success: false, error: `Cannot delete: ${childCount} subsidiary unit(s) are attached to it.` };
    }

    await prisma.organizationUnit.delete({
      where: { id },
    });

    safeRevalidate("/hr/organization");
    return { success: true };
  } catch (error: any) {
    console.error("Failed to delete organization unit:", error);
    return { success: false, error: error.message || "Failed to delete unit" };
  }
}

export async function createSalaryGradeScale(formData: FormData) {
  try {
    const auth = await requireModulePermission(undefined, "HR", "CREATE", "HRM_MANAGE_PERSONNEL");
    if (!auth.allowed) return { success: false, error: auth.message };

    const rawData = {
      gradeCode: formData.get("gradeCode") as string,
      gradeName: formData.get("gradeName") as string,
      gradeNameAmharic: formData.get("gradeNameAmharic") as string,
      minimumSalary: formData.get("minimumSalary") as string,
      midpointSalary: formData.get("midpointSalary") as string,
      maximumSalary: formData.get("maximumSalary") as string,
      transportAllowance: formData.get("transportAllowance") as string,
      housingAllowance: formData.get("housingAllowance") as string,
      communicationAllowance: formData.get("communicationAllowance") as string,
      minExperienceYears: formData.get("minExperienceYears") as string,
      minimumEducation: formData.get("minimumEducation") as string,
      competencyProfile: (formData.get("competencyProfile") as string) || undefined,
    };

    const validated = CreateSalaryGradeScaleSchema.parse(rawData);

    const grade = await prisma.salaryGradeScale.create({
      data: {
        gradeCode: validated.gradeCode,
        gradeName: validated.gradeName,
        gradeNameAmharic: validated.gradeNameAmharic,
        minimumSalary: validated.minimumSalary,
        midpointSalary: validated.midpointSalary,
        maximumSalary: validated.maximumSalary,
        transportAllowance: validated.transportAllowance || 0,
        housingAllowance: validated.housingAllowance || 0,
        communicationAllowance: validated.communicationAllowance || 0,
        minExperienceYears: validated.minExperienceYears || 0,
        minimumEducation: validated.minimumEducation,
        competencyProfile: validated.competencyProfile || null,
      },
    });

    safeRevalidate("/hr/organization");
    safeRevalidate("/hr/payroll");
    return { success: true, grade };
  } catch (error: any) {
    console.error("Failed to create salary grade scale:", error);
    return { success: false, error: error.message || "Failed to create grade scale" };
  }
}

export async function updateSalaryGradeScale(id: string, formData: FormData) {
  try {
    const auth = await requireModulePermission(undefined, "HR", "UPDATE", "HRM_MANAGE_PERSONNEL");
    if (!auth.allowed) return { success: false, error: auth.message };

    const minimumSalary = Number(formData.get("minimumSalary") || 0);
    const midpointSalary = Number(formData.get("midpointSalary") || 0);
    const maximumSalary = Number(formData.get("maximumSalary") || 0);
    const transportAllowance = Number(formData.get("transportAllowance") || 0);
    const housingAllowance = Number(formData.get("housingAllowance") || 0);
    const communicationAllowance = Number(formData.get("communicationAllowance") || 0);
    const competencyProfile = (formData.get("competencyProfile") as string) || null;

    const grade = await prisma.salaryGradeScale.update({
      where: { id },
      data: {
        minimumSalary,
        midpointSalary,
        maximumSalary,
        transportAllowance,
        housingAllowance,
        communicationAllowance,
        competencyProfile,
      },
    });

    safeRevalidate("/hr/organization");
    safeRevalidate("/hr/payroll");
    return { success: true, grade };
  } catch (error: any) {
    console.error("Failed to update salary grade scale:", error);
    return { success: false, error: error.message || "Failed to update grade scale" };
  }
}

export async function deleteSalaryGradeScale(id: string) {
  try {
    const auth = await requireModulePermission(undefined, "HR", "DELETE", "HRM_MANAGE_PERSONNEL");
    if (!auth.allowed) return { success: false, error: auth.message };

    const grade = await prisma.salaryGradeScale.findUnique({ where: { id } });
    if (!grade) {
      return { success: false, error: "Salary grade scale not found" };
    }

    const empCount = await prisma.employee.count({
      where: {
        OR: [
          { grade: grade.gradeCode },
          { grade: grade.gradeName },
        ],
      },
    });
    if (empCount > 0) {
      return { success: false, error: `Cannot delete grade scale: ${empCount} employee(s) are assigned to it.` };
    }

    await prisma.salaryGradeScale.delete({ where: { id } });
    safeRevalidate("/hr/organization");
    safeRevalidate("/hr/payroll");
    return { success: true };
  } catch (error: any) {
    console.error("Failed to delete salary grade scale:", error);
    return { success: false, error: error.message || "Failed to delete grade scale" };
  }
}

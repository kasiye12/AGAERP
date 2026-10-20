"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { validateFormData, CreateEmployeeSchema } from "@/lib/validation";
import { requireModulePermission } from "@/lib/permissions";

export async function createEmployee(formData: FormData) {
  const auth = await requireModulePermission(undefined, "HR", "CREATE", "HRM_MANAGE_PERSONNEL");
  if (!auth.allowed) {
    throw new Error(auth.message);
  }

  const vResult = validateFormData(CreateEmployeeSchema, formData);
  if (!vResult.success) {
    throw new Error(vResult.error);
  }

  const data = vResult.data;

  const existing = await prisma.employee.findUnique({
    where: { employeeCode: data.employeeCode },
  });

  if (existing) {
    throw new Error(`Employee with code "${data.employeeCode}" already exists.`);
  }

  await prisma.employee.create({
    data: {
      firstName: data.firstName,
      lastName: data.lastName,
      employeeCode: data.employeeCode,
      emergencyContact: data.emergencyContact || null,
      department: data.department,
      position: data.position,
      basicSalary: Number(data.basicSalary) || 0.0,
      hireDate: data.hireDate ? new Date(String(data.hireDate)) : new Date(),
      status: "ACTIVE",
    },
  });

  revalidatePath("/hr");
  revalidatePath("/hr/directory");
  redirect("/hr/directory");
}

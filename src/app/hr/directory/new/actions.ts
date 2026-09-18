"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

export async function createEmployee(formData: FormData) {
  const firstName = formData.get("firstName") as string;
  const lastName = formData.get("lastName") as string;
  const employeeCode = formData.get("employeeCode") as string;
  const email = formData.get("email") as string;
  const phone = formData.get("phone") as string;
  const department = formData.get("department") as string;
  const position = formData.get("position") as string;
  const basicSalary = formData.get("basicSalary") as string;
  const hireDate = formData.get("hireDate") as string;

  await prisma.employee.create({
    data: {
      firstName,
      lastName,
      employeeCode,
      email: email || null,
      phone: phone || null,
      department,
      position,
      basicSalary: basicSalary ? parseFloat(basicSalary) : null,
      hireDate: hireDate ? new Date(hireDate) : new Date(),
      status: "ACTIVE"
    }
  });

  revalidatePath("/hr");
  revalidatePath("/hr/directory");
  redirect("/hr/directory");
}

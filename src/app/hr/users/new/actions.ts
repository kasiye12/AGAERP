"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import bcrypt from "bcryptjs";

export async function createUser(formData: FormData) {
  const username = formData.get("username") as string;
  const passwordRaw = formData.get("password") as string;
  const firstName = formData.get("firstName") as string;
  const lastName = formData.get("lastName") as string;
  const roleId = formData.get("roleId") as string;
  const employeeIdRaw = formData.get("employeeId") as string;
  
  if (!username || !passwordRaw || !firstName || !lastName || !roleId) {
    return { error: "Required fields missing" };
  }

  // Hash password
  const password = await bcrypt.hash(passwordRaw, 10);

  const employeeId = employeeIdRaw || null;

  await prisma.user.create({
    data: {
      username,
      password,
      firstName,
      lastName,
      roleId,
      employeeId,
      isActive: true
    }
  });

  revalidatePath("/hr");
  redirect("/hr");
}

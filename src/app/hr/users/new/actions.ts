"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import bcrypt from "bcryptjs";

import { validateFormData, CreateUserSchema } from "@/lib/validation";
import { requireModulePermission } from "@/lib/permissions";

export async function createUser(formData: FormData): Promise<void> {
  const auth = await requireModulePermission(undefined, "HR", "CREATE", "SYS_SECURITY_GOVERNANCE");
  if (!auth.allowed) {
    throw new Error(auth.message);
  }

  const vResult = validateFormData(CreateUserSchema, formData);
  if (!vResult.success) {
    throw new Error(vResult.error);
  }

  const { username, password, firstName, lastName, roleId, email } = vResult.data;

  const existing = await prisma.user.findUnique({
    where: { username },
  });
  if (existing) {
    throw new Error(`Username "${username}" is already taken.`);
  }

  // Hash password
  const passwordHash = await bcrypt.hash(password, 10);

  await prisma.user.create({
    data: {
      username,
      email: email || null,
      passwordHash,
      firstName,
      lastName,
      roleId,
      isActive: true,
    },
  });

  revalidatePath("/hr");
  redirect("/hr");
}

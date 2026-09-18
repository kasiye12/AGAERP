"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import bcrypt from "bcryptjs";

export async function createUser(formData: FormData): Promise<void> {
  const username = formData.get("username") as string;
  const passwordRaw = formData.get("password") as string;
  const firstName = formData.get("firstName") as string;
  const lastName = formData.get("lastName") as string;
  const roleId = formData.get("roleId") as string;
  const email = (formData.get("email") as string) || null;
  
  if (!username || !passwordRaw || !firstName || !lastName || !roleId) {
    throw new Error("Required fields missing");
  }

  // Hash password
  const passwordHash = await bcrypt.hash(passwordRaw, 10);

  await prisma.user.create({
    data: {
      username,
      email,
      passwordHash,
      firstName,
      lastName,
      roleId,
      isActive: true
    }
  });

  revalidatePath("/hr");
  redirect("/hr");
}

"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import crypto from "crypto";

export async function createToken(formData: FormData): Promise<void> {
  const name = formData.get("name") as string;
  if (!name) return;

  // Generate a random 32 character token
  const rawToken = crypto.randomBytes(24).toString("hex");
  const token = `tnt_${rawToken}`;

  await prisma.apiToken.create({
    data: { name, token }
  });

  revalidatePath("/developers/api");
}

export async function revokeToken(id: string) {
  await prisma.apiToken.update({
    where: { id },
    data: { isActive: false }
  });
  revalidatePath("/developers/api");
}

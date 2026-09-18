"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { logAudit } from "@/lib/audit";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

export async function createProject(formData: FormData) {
  const session = await getServerSession(authOptions);
  
  if (!session?.user) {
    throw new Error("Unauthorized");
  }

  const code = formData.get("code") as string;
  const name = formData.get("name") as string;
  const description = formData.get("description") as string;
  const location = formData.get("location") as string;
  const status = formData.get("status") as string;
  const budget = formData.get("budget") as string;
  const managerId = formData.get("managerId") as string;

  const project = await prisma.project.create({
    data: {
      code,
      name,
      description,
      location,
      status,
      budget: budget ? parseFloat(budget) : null,
      managerId: managerId || null,
    },
  });

  await logAudit(
    "CREATE",
    "Project",
    project.id,
    (session.user as any).id,
    { code, name }
  );

  revalidatePath("/projects");
  redirect("/projects");
}

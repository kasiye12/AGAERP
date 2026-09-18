"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

export async function createDocumentRecord(formData: FormData): Promise<void> {
  const title = formData.get("title") as string;
  const documentType = formData.get("documentType") as string;
  const classId = formData.get("classId") as string;
  const subClassId = (formData.get("subClassId") as string) || null;
  const referenceNumber = formData.get("referenceNumber") as string;
  const department = formData.get("department") as string;
  const tags = (formData.get("tags") as string) || null;
  const issueDateStr = formData.get("issueDate") as string;
  const issueDate = issueDateStr ? new Date(issueDateStr) : new Date();

  if (!title || !documentType || !classId || !referenceNumber || !department) {
    throw new Error("Missing required document record fields.");
  }

  await prisma.documentRecord.create({
    data: {
      title,
      documentType,
      classId,
      subClassId,
      referenceNumber,
      department,
      tags,
      issueDate,
      status: "ACTIVE"
    }
  });

  revalidatePath("/documents");
  redirect("/documents");
}

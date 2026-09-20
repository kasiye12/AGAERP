"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

function safeRevalidate(path: string) {
  try {
    revalidatePath(path);
  } catch {
    // Ignore outside request context
  }
}

export async function createDocumentRecord(formData: FormData): Promise<void> {
  const title = (formData.get("title") as string)?.trim();
  const documentType = (formData.get("documentType") as string)?.trim();
  const classId = (formData.get("classId") as string)?.trim();
  const subClassId = (formData.get("subClassId") as string)?.trim() || null;
  const referenceNumber = (formData.get("referenceNumber") as string)?.trim();
  const department = (formData.get("department") as string)?.trim();
  const tags = (formData.get("tags") as string)?.trim() || null;
  const issueDateStr = formData.get("issueDate") as string;
  const issueDate = issueDateStr ? new Date(issueDateStr) : new Date();

  if (!title || !documentType || !classId || !referenceNumber || !department) {
    throw new Error("Missing required document record fields.");
  }

  const record = await prisma.documentRecord.create({
    data: {
      title,
      documentType,
      classId,
      subClassId,
      referenceNumber,
      department,
      tags,
      issueDate,
      status: "ACTIVE",
    },
  });

  await prisma.auditLog.create({
    data: {
      action: "CREATE_DOCUMENT_RECORD",
      entity: "DocumentRecord",
      entityId: record.id,
      changes: {
        title,
        documentType,
        referenceNumber,
        classId,
        department,
      },
    },
  });

  safeRevalidate("/documents");
  redirect("/documents");
}

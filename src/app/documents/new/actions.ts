"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { validateFormData, CreateDocumentRecordSchema } from "@/lib/validation";
import { generateDocumentSecurityHash } from "@/lib/documentSecurity";
import { requireDocumentPermission } from "@/lib/permissions";

function safeRevalidate(path: string) {
  try {
    revalidatePath(path);
  } catch {
    // Ignore outside request context
  }
}

export async function createDocumentRecord(formData: FormData): Promise<void> {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    throw new Error("Unauthorized: Active session required to catalog documents.");
  }

  const authCheck = await requireDocumentPermission(
    (session.user as any).id,
    "DOC_CREATE"
  );
  if (!authCheck.allowed) {
    throw new Error(authCheck.message || "Permission Denied: Missing DOC_CREATE permission.");
  }

  const vResult = validateFormData(CreateDocumentRecordSchema, formData);
  if (!vResult.success) {
    throw new Error(vResult.error);
  }

  const {
    title,
    documentType,
    classId,
    subClassId,
    referenceNumber,
    department,
    tags,
    issueDate: issueDateStr,
    status,
  } = vResult.data;

  // Sanitize referenceNumber against illegal characters
  if (!/^[A-Za-z0-9\-_/.#\s]+$/.test(referenceNumber)) {
    throw new Error("Reference number contains illegal characters.");
  }

  const existing = await prisma.documentRecord.findUnique({
    where: { referenceNumber },
  });

  if (existing) {
    throw new Error(`A document with reference number "${referenceNumber}" already exists in the repository.`);
  }

  const issueDate = issueDateStr ? new Date(issueDateStr) : new Date();

  // Compute cryptographic SHA-256 security hash
  const sec = generateDocumentSecurityHash({
    referenceNumber,
    documentType,
    title,
    department,
    issueDate,
  });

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
      status: status || "ACTIVE",
      securityHash: sec.sha256Hash,
      securityLevel: "ENTERPRISE_AUTHENTIC",
      verifiedAt: new Date(),
      verifiedBy: (session.user as any)?.name || (session.user as any)?.email || "Authenticated User",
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
        securityToken: sec.securityToken,
        sha256Hash: sec.sha256Hash,
        performedBy: (session.user as any)?.name || "User",
      },
    },
  });

  safeRevalidate("/documents");
  redirect("/documents");
}

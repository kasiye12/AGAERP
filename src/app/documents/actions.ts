"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";

function safeRevalidate(path: string) {
  try {
    revalidatePath(path);
  } catch {
    // Ignore outside request context
  }
}

export async function createDocumentRecord(
  formData: FormData
): Promise<{ success: boolean; message?: string; documentId?: string }> {
  try {
    const title = (formData.get("title") as string)?.trim();
    const documentType = (formData.get("documentType") as string)?.trim();
    const classId = (formData.get("classId") as string)?.trim();
    const subClassId = (formData.get("subClassId") as string)?.trim() || null;
    const referenceNumber = (formData.get("referenceNumber") as string)?.trim();
    const department = (formData.get("department") as string)?.trim();
    const tags = (formData.get("tags") as string)?.trim() || null;
    const issueDateStr = formData.get("issueDate") as string;
    const status = (formData.get("status") as string) || "ACTIVE";

    if (!title || !documentType || !classId || !referenceNumber || !department) {
      return {
        success: false,
        message: "Missing mandatory fields: Title, Document Type, Class ID, Reference Number, and Department are required.",
      };
    }

    const existing = await prisma.documentRecord.findUnique({
      where: { referenceNumber },
    });

    if (existing) {
      return {
        success: false,
        message: `A document with reference number "${referenceNumber}" already exists in the repository.`,
      };
    }

    const issueDate = issueDateStr ? new Date(issueDateStr) : new Date();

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
        status,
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
          status,
        },
      },
    });

    safeRevalidate("/documents");
    return { success: true, documentId: record.id };
  } catch (error: any) {
    console.error("Failed to catalog document record:", error);
    return { success: false, message: error?.message || "Failed to create document record" };
  }
}

export async function updateDocumentRecord(
  formData: FormData
): Promise<{ success: boolean; message?: string }> {
  try {
    const id = formData.get("id") as string;
    const title = (formData.get("title") as string)?.trim();
    const documentType = (formData.get("documentType") as string)?.trim();
    const classId = (formData.get("classId") as string)?.trim();
    const subClassId = (formData.get("subClassId") as string)?.trim() || null;
    const referenceNumber = (formData.get("referenceNumber") as string)?.trim();
    const department = (formData.get("department") as string)?.trim();
    const tags = (formData.get("tags") as string)?.trim() || null;
    const issueDateStr = formData.get("issueDate") as string;
    const status = (formData.get("status") as string) || "ACTIVE";

    if (!id || !title || !documentType || !classId || !referenceNumber || !department) {
      return { success: false, message: "Required fields cannot be empty." };
    }

    // Check if referenceNumber is taken by another record
    const existing = await prisma.documentRecord.findUnique({
      where: { referenceNumber },
    });

    if (existing && existing.id !== id) {
      return {
        success: false,
        message: `Reference number "${referenceNumber}" is already in use by another document.`,
      };
    }

    const issueDate = issueDateStr ? new Date(issueDateStr) : new Date();

    const record = await prisma.documentRecord.update({
      where: { id },
      data: {
        title,
        documentType,
        classId,
        subClassId,
        referenceNumber,
        department,
        tags,
        issueDate,
        status,
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "UPDATE_DOCUMENT_RECORD",
        entity: "DocumentRecord",
        entityId: record.id,
        changes: {
          title,
          documentType,
          referenceNumber,
          classId,
          department,
          status,
        },
      },
    });

    safeRevalidate("/documents");
    return { success: true };
  } catch (error: any) {
    console.error("Failed to update document record:", error);
    return { success: false, message: error?.message || "Failed to update document record" };
  }
}

export async function toggleDocumentStatus(
  id: string,
  newStatus: string
): Promise<{ success: boolean; message?: string }> {
  try {
    const record = await prisma.documentRecord.update({
      where: { id },
      data: { status: newStatus },
    });

    await prisma.auditLog.create({
      data: {
        action: "TOGGLE_DOCUMENT_STATUS",
        entity: "DocumentRecord",
        entityId: record.id,
        changes: { status: newStatus },
      },
    });

    safeRevalidate("/documents");
    return { success: true };
  } catch (error: any) {
    console.error("Failed to toggle document status:", error);
    return { success: false, message: error?.message || "Failed to toggle status" };
  }
}

export async function deleteDocumentRecord(
  id: string
): Promise<{ success: boolean; message?: string }> {
  try {
    const record = await prisma.documentRecord.delete({
      where: { id },
    });

    await prisma.auditLog.create({
      data: {
        action: "DELETE_DOCUMENT_RECORD",
        entity: "DocumentRecord",
        entityId: id,
        changes: {
          referenceNumber: record.referenceNumber,
          title: record.title,
          deleted: true,
        },
      },
    });

    safeRevalidate("/documents");
    return { success: true };
  } catch (error: any) {
    console.error("Failed to delete document record:", error);
    return { success: false, message: error?.message || "Failed to delete document record" };
  }
}

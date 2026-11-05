"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import {
  validateInput,
  CreateOfficialLetterSchema,
  UpdateOfficialLetterSchema,
} from "@/lib/validation";
import { requireModulePermission } from "@/lib/permissions";
import { checkUserProjectAccess } from "@/lib/projectAccess";

export async function createOfficialLetter(formData: {
  referenceNo: string;
  employeeId?: string | null;
  recipientName: string;
  recipientAddress?: string | null;
  letterType: string;
  subject: string;
  bodyText: string;
  signatoryName: string;
  signatoryTitle: string;
  ccRecipients?: string[] | null;
  dateEt?: string | null;
  status?: string;
}) {
  try {
    const auth = await requireModulePermission(undefined, "HR", "CREATE", "HRM_MANAGE_PERSONNEL");
    if (!auth.allowed) {
      return { success: false, error: auth.message };
    }

    const validation = validateInput(CreateOfficialLetterSchema, formData);
    if (!validation.success) {
      return { success: false, error: validation.error };
    }
    const data = validation.data;

    if (data.employeeId && auth.userId) {
      const emp = await prisma.employee.findUnique({
        where: { id: data.employeeId },
        select: { projectId: true },
      });
      if (emp?.projectId) {
        const hasAccess = await checkUserProjectAccess(auth.userId, emp.projectId);
        if (!hasAccess) {
          return { success: false, error: "Unauthorized: You do not have clearance to draft letters for employees on this project." };
        }
      }
    }

    const letter = await prisma.officialLetter.create({
      data: {
        referenceNo: data.referenceNo,
        employeeId: data.employeeId || null,
        recipientName: data.recipientName,
        recipientAddress: data.recipientAddress || null,
        letterType: data.letterType,
        subject: data.subject,
        bodyText: data.bodyText,
        signatoryName: data.signatoryName,
        signatoryTitle: data.signatoryTitle,
        ccRecipients: data.ccRecipients
          ? JSON.stringify(data.ccRecipients)
          : null,
        dateEt: data.dateEt || null,
        status: data.status || "ISSUED",
      },
    });

    // Immutable audit log
    await prisma.auditLog.create({
      data: {
        action: "CREATE_OFFICIAL_LETTER",
        entity: "OfficialLetter",
        entityId: letter.id,
        changes: {
          referenceNo: letter.referenceNo,
          letterType: letter.letterType,
          recipient: letter.recipientName,
          subject: letter.subject,
        },
      },
    });

    revalidatePath("/hr/letters");
    revalidatePath("/hr");
    if (letter.employeeId) {
      revalidatePath(`/hr/employee/${letter.employeeId}`);
    }

    return { success: true, letterId: letter.id };
  } catch (error: any) {
    console.error("Failed to create official letter:", error);
    return {
      success: false,
      error: error?.message || "Failed to create official letter.",
    };
  }
}

export async function updateOfficialLetter(
  id: string,
  formData: {
    recipientName?: string;
    recipientAddress?: string | null;
    letterType?: string;
    subject?: string;
    bodyText?: string;
    signatoryName?: string;
    signatoryTitle?: string;
    ccRecipients?: string[] | null;
    dateEt?: string | null;
    status?: string;
  }
) {
  try {
    const auth = await requireModulePermission(undefined, "HR", "UPDATE", "HRM_MANAGE_PERSONNEL");
    if (!auth.allowed) {
      return { success: false, error: auth.message };
    }

    if (!id || typeof id !== "string" || !id.trim()) {
      return { success: false, error: "Valid letter ID is required." };
    }

    const validation = validateInput(UpdateOfficialLetterSchema, formData);
    if (!validation.success) {
      return { success: false, error: validation.error };
    }
    const data = validation.data;

    const existing = await prisma.officialLetter.findUnique({
      where: { id: id.trim() },
      include: { employee: true },
    });

    if (!existing) {
      return { success: false, error: "Letter not found." };
    }

    if (existing.employee?.projectId && auth.userId) {
      const hasAccess = await checkUserProjectAccess(auth.userId, existing.employee.projectId);
      if (!hasAccess) {
        return { success: false, error: "Unauthorized: You do not have clearance to update letters for this project." };
      }
    }

    const updated = await prisma.officialLetter.update({
      where: { id: id.trim() },
      data: {
        ...(data.recipientName && { recipientName: data.recipientName }),
        ...(data.recipientAddress !== undefined && {
          recipientAddress: data.recipientAddress,
        }),
        ...(data.letterType && { letterType: data.letterType }),
        ...(data.subject && { subject: data.subject }),
        ...(data.bodyText && { bodyText: data.bodyText }),
        ...(data.signatoryName && {
          signatoryName: data.signatoryName,
        }),
        ...(data.signatoryTitle && {
          signatoryTitle: data.signatoryTitle,
        }),
        ...(data.ccRecipients !== undefined && {
          ccRecipients: data.ccRecipients
            ? JSON.stringify(data.ccRecipients)
            : null,
        }),
        ...(data.dateEt !== undefined && { dateEt: data.dateEt }),
        ...(data.status && { status: data.status }),
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "UPDATE_OFFICIAL_LETTER",
        entity: "OfficialLetter",
        entityId: updated.id,
        changes: {
          referenceNo: updated.referenceNo,
          status: updated.status,
        },
      },
    });

    revalidatePath("/hr/letters");
    revalidatePath(`/hr/letters/${id}`);

    return { success: true, letter: updated };
  } catch (error: any) {
    console.error("Failed to update official letter:", error);
    return {
      success: false,
      error: error?.message || "Failed to update official letter.",
    };
  }
}

export async function deleteOfficialLetter(id: string) {
  try {
    const auth = await requireModulePermission(undefined, "HR", "DELETE", "HRM_MANAGE_PERSONNEL");
    if (!auth.allowed) {
      return { success: false, error: auth.message };
    }

    if (!id || typeof id !== "string" || !id.trim()) {
      return { success: false, error: "Valid letter ID is required." };
    }

    const existing = await prisma.officialLetter.findUnique({
      where: { id: id.trim() },
      include: { employee: true },
    });

    if (!existing) {
      return { success: false, error: "Letter not found." };
    }

    if (existing.employee?.projectId && auth.userId) {
      const hasAccess = await checkUserProjectAccess(auth.userId, existing.employee.projectId);
      if (!hasAccess) {
        return { success: false, error: "Unauthorized: You do not have clearance to delete letters for this project." };
      }
    }

    const letter = await prisma.officialLetter.delete({
      where: { id: id.trim() },
    });

    await prisma.auditLog.create({
      data: {
        action: "DELETE_OFFICIAL_LETTER",
        entity: "OfficialLetter",
        entityId: id.trim(),
        changes: {
          referenceNo: letter.referenceNo,
        },
      },
    });

    revalidatePath("/hr/letters");
    return { success: true };
  } catch (error: any) {
    console.error("Failed to delete official letter:", error);
    return {
      success: false,
      error: error?.message || "Failed to delete official letter.",
    };
  }
}

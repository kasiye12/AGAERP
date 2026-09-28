"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";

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
    const letter = await prisma.officialLetter.create({
      data: {
        referenceNo: formData.referenceNo,
        employeeId: formData.employeeId || null,
        recipientName: formData.recipientName,
        recipientAddress: formData.recipientAddress || null,
        letterType: formData.letterType,
        subject: formData.subject,
        bodyText: formData.bodyText,
        signatoryName: formData.signatoryName,
        signatoryTitle: formData.signatoryTitle,
        ccRecipients: formData.ccRecipients
          ? JSON.stringify(formData.ccRecipients)
          : null,
        dateEt: formData.dateEt || null,
        status: formData.status || "ISSUED",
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
    const updated = await prisma.officialLetter.update({
      where: { id },
      data: {
        ...(formData.recipientName && { recipientName: formData.recipientName }),
        ...(formData.recipientAddress !== undefined && {
          recipientAddress: formData.recipientAddress,
        }),
        ...(formData.letterType && { letterType: formData.letterType }),
        ...(formData.subject && { subject: formData.subject }),
        ...(formData.bodyText && { bodyText: formData.bodyText }),
        ...(formData.signatoryName && {
          signatoryName: formData.signatoryName,
        }),
        ...(formData.signatoryTitle && {
          signatoryTitle: formData.signatoryTitle,
        }),
        ...(formData.ccRecipients !== undefined && {
          ccRecipients: formData.ccRecipients
            ? JSON.stringify(formData.ccRecipients)
            : null,
        }),
        ...(formData.dateEt !== undefined && { dateEt: formData.dateEt }),
        ...(formData.status && { status: formData.status }),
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
    const letter = await prisma.officialLetter.delete({
      where: { id },
    });

    await prisma.auditLog.create({
      data: {
        action: "DELETE_OFFICIAL_LETTER",
        entity: "OfficialLetter",
        entityId: id,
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

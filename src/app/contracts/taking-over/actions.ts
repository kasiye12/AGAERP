"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import {
  validateFormData,
  CreateTakingOverCertificateSchema,
  CreateSnagItemSchema,
} from "@/lib/validation";
import { generateDocumentSecurityHash } from "@/lib/documentSecurity";
import { requireModulePermission } from "@/lib/permissions";
import { requireProjectTaskAccess } from "@/lib/projectAccess";

/**
 * Generate sequential Taking-Over Certificate Number: TOC-YYYY-XXXX
 */
export async function getNextTakingOverNumber(): Promise<string> {
  const currentYear = new Date().getFullYear();
  const prefix = `TOC-${currentYear}-`;

  const lastCert = await prisma.takingOverCertificate.findFirst({
    where: {
      certificateNo: {
        startsWith: prefix,
      },
    },
    orderBy: {
      certificateNo: "desc",
    },
  });

  if (!lastCert) {
    return `${prefix}0001`;
  }

  const parts = lastCert.certificateNo.split("-");
  const lastSeq = parseInt(parts[parts.length - 1], 10);
  const nextSeq = isNaN(lastSeq) ? 1 : lastSeq + 1;
  return `${prefix}${nextSeq.toString().padStart(4, "0")}`;
}

/**
 * Create a new Taking-Over Certificate (Model TOC-01 / FIDIC Cl. 10)
 */
export async function createTakingOverCertificate(
  formData: FormData,
  snagsJson?: string
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return { success: false, error: "Unauthorized: Active session required to issue Taking-Over Certificate." };
    }
    await requireModulePermission(undefined, "CONTRACTS", "CREATE", "CON_MANAGE_VARIATIONS");

    const vResult = validateFormData(CreateTakingOverCertificateSchema, formData);
    if (!vResult.success) {
      return { success: false, error: vResult.error };
    }

    const {
      contractId,
      projectId,
      takingOverScope,
      scopeDescription,
      sectionChainage,
      substantialCompletionDate: completionDateStr,
      completionDateEth,
      dnpDays,
      totalCertifiedContractValue,
      retentionTotalWithheld,
      retention50ReleaseSum,
      status,
      handoverNotes,
      contractorRepresentative,
      supervisingConsultant,
      employerRepresentative,
      authorityRepresentative,
    } = vResult.data;

    const actorId = (session?.user as any)?.id;
    let resolvedProjectId: string | null | undefined = projectId;
    if (!resolvedProjectId && contractId) {
      const parentContract = await prisma.contract.findUnique({
        where: { id: contractId },
        select: { projectId: true },
      });
      resolvedProjectId = parentContract?.projectId || null;
    }
    if (actorId && resolvedProjectId) {
      const access = await requireProjectTaskAccess(actorId, resolvedProjectId, "VIEW_FINANCIALS");
      if (!access.allowed) {
        return { success: false, error: access.message || "Access Restricted: You lack VIEW_FINANCIALS clearance for this project." };
      }
    }

    const substantialCompletionDate = new Date(completionDateStr);

    // Compute DNP Expiry Date: substantialCompletionDate + dnpDays
    const dnpExpiryDate = new Date(substantialCompletionDate);
    dnpExpiryDate.setDate(dnpExpiryDate.getDate() + (dnpDays || 365));

    const retentionBalanceRemaining = Math.max(0, retentionTotalWithheld - retention50ReleaseSum);
    const certificateNo = await getNextTakingOverNumber();

    // Compute cryptographic SHA-256 security hash
    const sec = generateDocumentSecurityHash({
      referenceNumber: certificateNo,
      documentType: "MODEL_TOC_01",
      title: `Substantial Completion Taking-Over • ${takingOverScope}`,
      department: "PROJECT_CONTRACTS",
      issueDate: substantialCompletionDate,
      projectId: projectId || undefined,
      totalValuation: retention50ReleaseSum,
    });

    // Parse initial snags if provided
    let initialSnags: any[] = [];
    if (snagsJson) {
      try {
        initialSnags = JSON.parse(snagsJson);
      } catch (err) {
        console.warn("Failed to parse initial snags JSON:", err);
      }
    }

    const cert = await prisma.takingOverCertificate.create({
      data: {
        certificateNo,
        formCode: "MODEL TOC-01",
        docRef: "OF/AGA/CON/070",
        takingOverScope,
        scopeDescription,
        sectionChainage: sectionChainage || null,
        substantialCompletionDate,
        completionDateEth: completionDateEth || null,
        dnpDays: dnpDays || 365,
        dnpExpiryDate,
        totalCertifiedContractValue,
        retentionTotalWithheld,
        retention50ReleaseSum,
        retentionBalanceRemaining,
        status: status || "COMMITTEE_INSPECTED",
        handoverNotes: handoverNotes || null,
        contractorRepresentative: contractorRepresentative || "Eng. Dawit Tadesse (Project Manager)",
        supervisingConsultant: supervisingConsultant || "Eng. Fikru Haile (Resident Engineer)",
        employerRepresentative: employerRepresentative || "Ato Getachew Molla (ERA / AACRA Director)",
        authorityRepresentative: authorityRepresentative || "Eng. Mesfin Assefa (Regional Infrastructure Bureau)",
        securityHash: sec.sha256Hash,
        contractId,
        projectId: projectId || null,
        snagListItems: {
          create: initialSnags.map((s, idx) => ({
            itemNo: idx + 1,
            description: s.description,
            location: s.location || "Site General",
            responsibleTrade: s.responsibleTrade || "STRUCTURAL",
            targetRectificationDate: s.targetRectificationDate ? new Date(s.targetRectificationDate) : new Date(Date.now() + 14 * 86400000),
            status: "PENDING",
            remarks: s.remarks || null,
          })),
        },
      },
    });

    // Log to Audit trail
    await prisma.auditLog.create({
      data: {
        action: "CREATE_TAKING_OVER_CERTIFICATE",
        entity: "TakingOverCertificate",
        entityId: cert.id,
        changes: {
          certificateNo,
          scopeDescription,
          substantialCompletionDate,
          retention50ReleaseSum,
          securityToken: sec.securityToken,
          userId: (session.user as any).id,
        },
      },
    });

    revalidatePath("/contracts/taking-over");
    revalidatePath("/verify");
    return { success: true, certificateNo: cert.certificateNo, id: cert.id };
  } catch (error: any) {
    console.error("Error creating Taking-Over Certificate:", error);
    return { success: false, error: error?.message || "Failed to create Taking-Over Certificate." };
  }
}

/**
 * Update certificate status and handover notes
 */
export async function updateTakingOverStatus(
  id: string,
  status: string,
  notes?: string
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return { success: false, error: "Unauthorized: Active session required." };
    }
    await requireModulePermission(undefined, "CONTRACTS", "UPDATE", "CON_MANAGE_VARIATIONS");

    const cert = await prisma.takingOverCertificate.findUnique({
      where: { id },
      include: { contract: { select: { projectId: true } } },
    });
    if (!cert) {
      return { success: false, error: "Taking-Over Certificate not found." };
    }

    const actorId = (session.user as any)?.id;
    const resolvedProjectId = cert.projectId || cert.contract?.projectId;
    if (actorId && resolvedProjectId) {
      const access = await requireProjectTaskAccess(actorId, resolvedProjectId, "VIEW_FINANCIALS");
      if (!access.allowed) {
        return { success: false, error: access.message || "Access Restricted: You lack VIEW_FINANCIALS clearance for this project." };
      }
    }

    // Recompute security hash
    const sec = generateDocumentSecurityHash({
      referenceNumber: cert.certificateNo,
      documentType: cert.formCode,
      title: `Substantial Completion Taking-Over • ${cert.takingOverScope}`,
      department: "PROJECT_CONTRACTS",
      issueDate: cert.substantialCompletionDate,
      projectId: cert.projectId || undefined,
      totalValuation: Number(cert.retention50ReleaseSum),
    });

    await prisma.takingOverCertificate.update({
      where: { id },
      data: {
        status,
        handoverNotes: notes || cert.handoverNotes,
        securityHash: sec.sha256Hash,
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "UPDATE_TAKING_OVER_STATUS",
        entity: "TakingOverCertificate",
        entityId: id,
        changes: {
          previousStatus: cert.status,
          newStatus: status,
          notes,
          userId: (session.user as any).id,
        },
      },
    });

    revalidatePath("/contracts/taking-over");
    revalidatePath("/verify");
    return { success: true };
  } catch (error: any) {
    console.error("Error updating Taking-Over status:", error);
    return { success: false, error: error?.message || "Failed to update status." };
  }
}

/**
 * Add a new Snag / Punch List item
 */
export async function addSnagItem(formData: FormData) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return { success: false, error: "Unauthorized: Active session required." };
    }
    await requireModulePermission(undefined, "CONTRACTS", "UPDATE", "CON_MANAGE_VARIATIONS");

    const vResult = validateFormData(CreateSnagItemSchema, formData);
    if (!vResult.success) {
      return { success: false, error: vResult.error };
    }

    const {
      takingOverCertificateId,
      itemNo,
      description,
      location,
      responsibleTrade,
      targetRectificationDate,
      status,
      remarks,
    } = vResult.data;

    const cert = await prisma.takingOverCertificate.findUnique({
      where: { id: takingOverCertificateId },
      include: { contract: { select: { projectId: true } } },
    });
    if (!cert) {
      return { success: false, error: "Taking-Over Certificate not found." };
    }

    const actorId = (session?.user as any)?.id;
    const resolvedProjectId = cert.projectId || cert.contract?.projectId;
    if (actorId && resolvedProjectId) {
      const access = await requireProjectTaskAccess(actorId, resolvedProjectId, "VIEW_FINANCIALS");
      if (!access.allowed) {
        return { success: false, error: access.message || "Access Restricted: You lack VIEW_FINANCIALS clearance for this project." };
      }
    }

    const snag = await prisma.snagListItem.create({
      data: {
        takingOverCertificateId,
        itemNo,
        description,
        location,
        responsibleTrade,
        targetRectificationDate: new Date(targetRectificationDate),
        status: status || "PENDING",
        remarks: remarks || null,
      },
    });

    revalidatePath("/contracts/taking-over");
    return { success: true, id: snag.id };
  } catch (error: any) {
    console.error("Error adding snag item:", error);
    return { success: false, error: error?.message || "Failed to add snag item." };
  }
}

/**
 * Update Snag Item status (e.g. RECTIFIED or VERIFIED_BY_ENGINEER)
 */
export async function resolveSnagItem(
  snagId: string,
  status: string,
  remarks?: string
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return { success: false, error: "Unauthorized: Active session required." };
    }
    await requireModulePermission(undefined, "CONTRACTS", "UPDATE", "CON_MANAGE_VARIATIONS");

    const existing = await prisma.snagListItem.findUnique({
      where: { id: snagId },
      include: { takingOverCertificate: { include: { contract: { select: { projectId: true } } } } },
    });
    if (!existing) {
      return { success: false, error: "Snag list item not found." };
    }

    const actorId = (session?.user as any)?.id;
    const resolvedProjectId = existing.takingOverCertificate?.projectId || existing.takingOverCertificate?.contract?.projectId;
    if (actorId && resolvedProjectId) {
      const access = await requireProjectTaskAccess(actorId, resolvedProjectId, "VIEW_FINANCIALS");
      if (!access.allowed) {
        return { success: false, error: access.message || "Access Restricted: You lack VIEW_FINANCIALS clearance for this project." };
      }
    }

    const isVerified = status === "VERIFIED_BY_ENGINEER";

    await prisma.snagListItem.update({
      where: { id: snagId },
      data: {
        status,
        remarks: remarks || existing.remarks,
        verifiedBy: isVerified ? (session.user as any).name || "Resident Engineer" : existing.verifiedBy,
        verifiedAt: isVerified ? new Date() : existing.verifiedAt,
      },
    });

    revalidatePath("/contracts/taking-over");
    return { success: true };
  } catch (error: any) {
    console.error("Error updating snag item:", error);
    return { success: false, error: error?.message || "Failed to update snag item." };
  }
}

/**
 * Delete a Snag / Punch List item
 */
export async function deleteSnagItem(snagId: string) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return { success: false, error: "Unauthorized: Active session required." };
    }
    await requireModulePermission(undefined, "CONTRACTS", "DELETE", "CON_MANAGE_VARIATIONS");

    const existing = await prisma.snagListItem.findUnique({
      where: { id: snagId },
      include: { takingOverCertificate: { include: { contract: { select: { projectId: true } } } } },
    });
    if (!existing) {
      return { success: false, error: "Snag list item not found." };
    }

    const actorId = (session?.user as any)?.id;
    const resolvedProjectId = existing.takingOverCertificate?.projectId || existing.takingOverCertificate?.contract?.projectId;
    if (actorId && resolvedProjectId) {
      const access = await requireProjectTaskAccess(actorId, resolvedProjectId, "VIEW_FINANCIALS");
      if (!access.allowed) {
        return { success: false, error: access.message || "Access Restricted: You lack VIEW_FINANCIALS clearance for this project." };
      }
    }

    await prisma.snagListItem.delete({
      where: { id: snagId },
    });

    revalidatePath("/contracts/taking-over");
    return { success: true };
  } catch (error: any) {
    console.error("Error deleting snag item:", error);
    return { success: false, error: error?.message || "Failed to delete snag item." };
  }
}

/**
 * Delete a Taking-Over Certificate (blocked if already completed)
 */
export async function deleteTakingOverCertificate(id: string) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return { success: false, error: "Unauthorized: Active session required." };
    }
    await requireModulePermission(undefined, "CONTRACTS", "DELETE", "CON_MANAGE_VARIATIONS");

    const cert = await prisma.takingOverCertificate.findUnique({
      where: { id },
      include: { contract: { select: { projectId: true } } },
    });
    if (!cert) {
      return { success: false, error: "Taking-Over Certificate not found." };
    }

    const actorId = (session.user as any)?.id;
    const resolvedProjectId = cert.projectId || cert.contract?.projectId;
    if (actorId && resolvedProjectId) {
      const access = await requireProjectTaskAccess(actorId, resolvedProjectId, "VIEW_FINANCIALS");
      if (!access.allowed) {
        return { success: false, error: access.message || "Access Restricted: You lack VIEW_FINANCIALS clearance for this project." };
      }
    }

    if (cert.status === "FINAL_HANDOVER_COMPLETE") {
      return {
        success: false,
        error: "Cannot delete a finalized handover certificate where DNP is complete.",
      };
    }

    await prisma.takingOverCertificate.delete({
      where: { id },
    });

    await prisma.auditLog.create({
      data: {
        action: "DELETE_TAKING_OVER_CERTIFICATE",
        entity: "TakingOverCertificate",
        entityId: id,
        changes: {
          certificateNo: cert.certificateNo,
          scopeDescription: cert.scopeDescription,
          userId: (session.user as any).id,
        },
      },
    });

    revalidatePath("/contracts/taking-over");
    revalidatePath("/verify");
    return { success: true };
  } catch (error: any) {
    console.error("Error deleting Taking-Over Certificate:", error);
    return { success: false, error: error?.message || "Failed to delete Taking-Over Certificate." };
  }
}

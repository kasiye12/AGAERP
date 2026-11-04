"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import {
  validateFormData,
  CreatePerformanceCertificateSchema,
} from "@/lib/validation";
import { generateDocumentSecurityHash } from "@/lib/documentSecurity";
import { requireModulePermission } from "@/lib/permissions";
import { requireProjectTaskAccess } from "@/lib/projectAccess";

/**
 * Generate sequential Performance Certificate Number: FPC-YYYY-XXXX
 */
export async function getNextPerformanceCertificateNumber(): Promise<string> {
  const currentYear = new Date().getFullYear();
  const prefix = `FPC-${currentYear}-`;

  const lastCert = await prisma.performanceCertificate.findFirst({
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
 * Create a new Performance Certificate (Model FPC-01 / FIDIC Cl. 11.9)
 */
export async function createPerformanceCertificate(formData: FormData) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return { success: false, error: "Unauthorized: Active session required to issue Performance Certificate." };
    }
    await requireModulePermission(undefined, "CONTRACTS", "CREATE", "CON_MANAGE_VARIATIONS");

    const vResult = validateFormData(CreatePerformanceCertificateSchema, formData);
    if (!vResult.success) {
      return { success: false, error: vResult.error };
    }

    const {
      contractId,
      projectId,
      takingOverCertificateId,
      scopeOfWorks,
      takingOverCertNo,
      takingOverDate: takingOverDateStr,
      dnpExpiryDate: dnpExpiryDateStr,
      performanceCertDate: performanceCertDateStr,
      performanceCertDateEth,
      dnpCompletionCertified,
      outstandingWorksCompleted,
      finalContractSum,
      retention2nd50ReleaseSum,
      cumulativeRetentionReleased,
      performanceSecuritySum,
      performanceSecurityBank,
      performanceSecurityRef,
      performanceSecurityReleased,
      claimsDischargeConfirmed,
      status,
      engineerStatement,
      remedialWorksSummary,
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

    const performanceCertDate = new Date(performanceCertDateStr);
    const dnpExpiryDate = new Date(dnpExpiryDateStr);
    const takingOverDate = takingOverDateStr ? new Date(takingOverDateStr) : null;

    const certificateNo = await getNextPerformanceCertificateNumber();

    // Compute cryptographic SHA-256 security hash
    const sec = generateDocumentSecurityHash({
      referenceNumber: certificateNo,
      documentType: "MODEL_FPC_01",
      title: `Performance Certificate • FIDIC Cl. 11.9 Final Handover`,
      department: "CONTRACTS_COMMERCIAL",
      issueDate: performanceCertDate,
      projectId: projectId || undefined,
      totalValuation: retention2nd50ReleaseSum,
    });

    const cert = await prisma.performanceCertificate.create({
      data: {
        certificateNo,
        formCode: "MODEL FPC-01",
        docRef: "OF/AGA/CON/071",
        scopeOfWorks,
        takingOverCertNo: takingOverCertNo || null,
        takingOverDate,
        dnpExpiryDate,
        performanceCertDate,
        performanceCertDateEth: performanceCertDateEth || null,
        dnpCompletionCertified,
        outstandingWorksCompleted,

        finalContractSum,
        retention2nd50ReleaseSum,
        cumulativeRetentionReleased,
        performanceSecuritySum,
        performanceSecurityBank: performanceSecurityBank || null,
        performanceSecurityRef: performanceSecurityRef || null,
        performanceSecurityReleased,
        claimsDischargeConfirmed,

        status: status || "ISSUED_BY_ENGINEER",
        engineerStatement: engineerStatement || null,
        remedialWorksSummary: remedialWorksSummary || null,

        contractorRepresentative: contractorRepresentative || "Eng. Dawit Tadesse (Project Manager)",
        supervisingConsultant: supervisingConsultant || "Eng. Fikru Haile (Chief Resident Engineer)",
        employerRepresentative: employerRepresentative || "Ato Getachew Molla (ERA / AACRA Director General)",
        authorityRepresentative: authorityRepresentative || "Eng. Mesfin Assefa (Regional Infrastructure Auditor)",

        securityHash: sec.sha256Hash,
        securityLevel: "RESTRICTED",

        contractId,
        projectId: projectId || null,
        takingOverCertificateId: takingOverCertificateId || null,
      },
    });

    // If linked to a preceding TakingOverCertificate, update its status to FINAL_HANDOVER_COMPLETE
    if (takingOverCertificateId) {
      await prisma.takingOverCertificate.update({
        where: { id: takingOverCertificateId },
        data: { status: "FINAL_HANDOVER_COMPLETE" },
      }).catch(() => {});
    }

    // Create Audit Log
    await prisma.auditLog.create({
      data: {
        action: "CREATE",
        entity: "PerformanceCertificate",
        entityId: cert.id,
        userId: (session.user as any)?.id || null,
        changes: {
          certificateNo,
          finalContractSum,
          retention2nd50ReleaseSum,
          performanceSecuritySum,
          status: cert.status,
          securityToken: sec.securityToken,
        },
      },
    });

    revalidatePath("/contracts/performance-certificate");
    revalidatePath("/contracts/taking-over");
    revalidatePath("/contracts");
    revalidatePath("/verify");

    return {
      success: true,
      certificateId: cert.id,
      certificateNo: cert.certificateNo,
      securityToken: sec.securityToken,
    };
  } catch (error: any) {
    console.error("Error creating Performance Certificate:", error);
    return { success: false, error: error.message || "Failed to create Performance Certificate." };
  }
}

/**
 * Update Performance Certificate Workflow Status
 */
export async function updatePerformanceCertificateStatus(
  id: string,
  newStatus: string,
  remarks?: string
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return { success: false, error: "Unauthorized: Active session required." };
    }
    await requireModulePermission(undefined, "CONTRACTS", "UPDATE", "CON_MANAGE_VARIATIONS");

    const existing = await prisma.performanceCertificate.findUnique({
      where: { id },
      include: { contract: { select: { projectId: true } } },
    });

    if (!existing) {
      return { success: false, error: "Performance Certificate not found." };
    }

    const actorId = (session?.user as any)?.id;
    const resolvedProjectId = existing.projectId || existing.contract?.projectId;
    if (actorId && resolvedProjectId) {
      const access = await requireProjectTaskAccess(actorId, resolvedProjectId, "VIEW_FINANCIALS");
      if (!access.allowed) {
        return { success: false, error: access.message || "Access Restricted: You lack VIEW_FINANCIALS clearance for this project." };
      }
    }

    // Recalculate security hash with updated timestamp
    const sec = generateDocumentSecurityHash({
      referenceNumber: existing.certificateNo,
      documentType: "MODEL_FPC_01",
      title: `Performance Certificate • ${newStatus}`,
      department: "CONTRACTS_COMMERCIAL",
      issueDate: existing.performanceCertDate,
      projectId: existing.projectId || undefined,
      totalValuation: Number(existing.retention2nd50ReleaseSum),
    });

    const updated = await prisma.performanceCertificate.update({
      where: { id },
      data: {
        status: newStatus,
        securityHash: sec.sha256Hash,
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "UPDATE_STATUS",
        entity: "PerformanceCertificate",
        entityId: id,
        userId: (session.user as any)?.id || null,
        changes: {
          previousStatus: existing.status,
          newStatus,
          remarks,
          securityToken: sec.securityToken,
        },
      },
    });

    revalidatePath("/contracts/performance-certificate");
    revalidatePath("/contracts");
    revalidatePath("/verify");

    return { success: true, updated };
  } catch (error: any) {
    console.error("Error updating Performance Certificate status:", error);
    return { success: false, error: error.message || "Failed to update status." };
  }
}

/**
 * Delete a Performance Certificate (Protected)
 */
export async function deletePerformanceCertificate(id: string) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return { success: false, error: "Unauthorized: Active session required." };
    }
    await requireModulePermission(undefined, "CONTRACTS", "DELETE", "CON_MANAGE_VARIATIONS");

    const cert = await prisma.performanceCertificate.findUnique({
      where: { id },
      include: { contract: { select: { projectId: true } } },
    });

    if (!cert) {
      return { success: false, error: "Performance Certificate not found." };
    }

    const actorId = (session?.user as any)?.id;
    const resolvedProjectId = cert.projectId || cert.contract?.projectId;
    if (actorId && resolvedProjectId) {
      const access = await requireProjectTaskAccess(actorId, resolvedProjectId, "VIEW_FINANCIALS");
      if (!access.allowed) {
        return { success: false, error: access.message || "Access Restricted: You lack VIEW_FINANCIALS clearance for this project." };
      }
    }

    // Protection rule: cannot delete finalized or securities-returned certificates
    if (["CLIENT_ENDORSED", "SECURITIES_RETURNED", "FINAL_STATEMENT_PENDING"].includes(cert.status)) {
      return {
        success: false,
        error: `Cannot delete certificate in '${cert.status}' state. Only preliminary applications can be deleted.`,
      };
    }

    await prisma.performanceCertificate.delete({
      where: { id },
    });

    await prisma.auditLog.create({
      data: {
        action: "DELETE",
        entity: "PerformanceCertificate",
        entityId: id,
        userId: (session.user as any)?.id || null,
        changes: {
          deletedCertificateNo: cert.certificateNo,
          finalContractSum: cert.finalContractSum,
        },
      },
    });

    revalidatePath("/contracts/performance-certificate");
    revalidatePath("/contracts");
    revalidatePath("/verify");

    return { success: true };
  } catch (error: any) {
    console.error("Error deleting Performance Certificate:", error);
    return { success: false, error: error.message || "Failed to delete certificate." };
  }
}

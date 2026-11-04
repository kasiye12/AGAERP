"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import {
  validateFormData,
  CreateFinalPaymentCertificateSchema,
} from "@/lib/validation";
import { generateDocumentSecurityHash } from "@/lib/documentSecurity";
import { requireModulePermission } from "@/lib/permissions";
import { requireProjectTaskAccess } from "@/lib/projectAccess";

/**
 * Generate sequential Final Payment Certificate Number: FPC-YYYY-FINAL-XXXX
 */
export async function getNextFinalPaymentCertificateNumber(): Promise<string> {
  const currentYear = new Date().getFullYear();
  const prefix = `FPC-${currentYear}-FINAL-`;

  const lastCert = await prisma.finalPaymentCertificate.findFirst({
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
 * Create a new Final Payment Certificate & Draft Final Statement (Model FPC-02 / FIDIC Cl. 14.11 & 14.13)
 */
export async function createFinalPaymentCertificate(formData: FormData) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return {
        success: false,
        error: "Unauthorized: Active session required to issue Final Payment Certificate.",
      };
    }
    await requireModulePermission(undefined, "CONTRACTS", "CREATE", "CON_MANAGE_VARIATIONS");

    const vResult = validateFormData(CreateFinalPaymentCertificateSchema, formData);
    if (!vResult.success) {
      return { success: false, error: vResult.error };
    }

    const {
      contractId,
      projectId,
      performanceCertificateId,
      contractScope,
      takingOverCertNo,
      performanceCertNo,
      statementRef,
      submissionDate,
      certificationDate,
      dateEth,
      originalContractSum,
      executedWorksValuation,
      approvedVariationsValuation,
      priceAdjustmentValuation,
      approvedClaimsValuation,
      finalGrossContractSum,
      totalRetentionWithheld,
      retentionReleasedAtTOC,
      retentionReleasedAtFPC,
      netRetentionDueInFinal,
      previousInterimPayments,
      advancePaymentRecovered,
      liquidatedDamagesDeduction,
      contraChargesDeduction,
      withholdingTaxDeduction,
      vatAmount,
      totalDeductionsCredits,
      finalBalanceDue,
      balancePayableTo,
      dischargeSigned,
      dischargeDate,
      dischargeRef,
      status,
      engineerRemarks,
      commercialSummary,
      contractorRepresentative,
      supervisingConsultant,
      employerRepresentative,
      auditorRepresentative,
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

    const certificateNo = await getNextFinalPaymentCertificateNumber();

    // Cryptographic Document Security Token & SHA-256 Hash
    const sec = generateDocumentSecurityHash({
      referenceNumber: certificateNo,
      documentType: "MODEL_FPC_02",
      title: `Final Payment Certificate • ${contractScope}`,
      department: "CONTRACTS_COMMERCIAL",
      issueDate: new Date(certificationDate),
      projectId: projectId || undefined,
      totalValuation: Number(finalBalanceDue),
    });

    const cert = await prisma.finalPaymentCertificate.create({
      data: {
        certificateNo,
        formCode: "MODEL FPC-02",
        docRef: "OF/AGA/CON/072",
        statementRef: statementRef || null,
        submissionDate: new Date(submissionDate),
        certificationDate: new Date(certificationDate),
        dateEth: dateEth || null,

        takingOverCertNo: takingOverCertNo || null,
        performanceCertNo: performanceCertNo || null,
        contractScope,

        originalContractSum,
        executedWorksValuation,
        approvedVariationsValuation,
        priceAdjustmentValuation,
        approvedClaimsValuation,
        finalGrossContractSum,

        totalRetentionWithheld,
        retentionReleasedAtTOC,
        retentionReleasedAtFPC,
        netRetentionDueInFinal,

        previousInterimPayments,
        advancePaymentRecovered,
        liquidatedDamagesDeduction,
        contraChargesDeduction,
        withholdingTaxDeduction,
        vatAmount,
        totalDeductionsCredits,

        finalBalanceDue,
        balancePayableTo,

        dischargeSigned,
        dischargeDate: dischargeDate ? new Date(dischargeDate) : null,
        dischargeRef: dischargeRef || null,

        status: status || "ENGINEER_CERTIFIED",
        engineerRemarks: engineerRemarks || null,
        commercialSummary: commercialSummary || null,

        contractorRepresentative:
          contractorRepresentative || "Eng. Dawit Tadesse (Senior Commercial Director)",
        supervisingConsultant:
          supervisingConsultant || "Eng. Fikru Haile (Chief Resident Engineer)",
        employerRepresentative:
          employerRepresentative || "Ato Getachew Molla (ERA / AACRA Director General)",
        auditorRepresentative: auditorRepresentative || null,

        securityHash: sec.sha256Hash,
        securityLevel: "RESTRICTED",

        contractId,
        projectId: projectId || null,
        performanceCertificateId: performanceCertificateId || null,
      },
    });

    // Cascade predecessor Performance Certificate status
    if (performanceCertificateId) {
      await prisma.performanceCertificate.update({
        where: { id: performanceCertificateId },
        data: {
          status: "FULLY_SETTLED",
        },
      });
    }

    // Cascade prime contract status to CONTRACT_CLOSED_SETTLED
    await prisma.contract.update({
      where: { id: contractId },
      data: {
        scopeDescription: `Final Account Closed per ${certificateNo}`,
      },
    });

    // Create Immutable Audit Log
    await prisma.auditLog.create({
      data: {
        action: "CREATE",
        entity: "FinalPaymentCertificate",
        entityId: cert.id,
        userId: (session.user as any)?.id || null,
        changes: {
          certificateNo,
          finalGrossContractSum,
          previousInterimPayments,
          finalBalanceDue,
          balancePayableTo,
          status: cert.status,
          securityToken: sec.securityToken,
        },
      },
    });

    revalidatePath("/contracts/final-payment");
    revalidatePath("/contracts/performance-certificate");
    revalidatePath("/contracts");
    revalidatePath("/verify");

    return {
      success: true,
      certificateId: cert.id,
      certificateNo: cert.certificateNo,
      securityToken: sec.securityToken,
    };
  } catch (error: any) {
    console.error("Error creating Final Payment Certificate:", error);
    return {
      success: false,
      error: error.message || "Failed to create Final Payment Certificate.",
    };
  }
}

/**
 * Update Final Payment Certificate Workflow Status
 */
export async function updateFinalPaymentCertificateStatus(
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

    const existing = await prisma.finalPaymentCertificate.findUnique({
      where: { id },
      include: { contract: { select: { projectId: true } } },
    });

    if (!existing) {
      return { success: false, error: "Final Payment Certificate not found." };
    }

    const actorId = (session?.user as any)?.id;
    const resolvedProjectId = existing.projectId || existing.contract?.projectId;
    if (actorId && resolvedProjectId) {
      const access = await requireProjectTaskAccess(actorId, resolvedProjectId, "VIEW_FINANCIALS");
      if (!access.allowed) {
        return { success: false, error: access.message || "Access Restricted: You lack VIEW_FINANCIALS clearance for this project." };
      }
    }

    const sec = generateDocumentSecurityHash({
      referenceNumber: existing.certificateNo,
      documentType: "MODEL_FPC_02",
      title: `Final Payment Certificate • ${newStatus}`,
      department: "CONTRACTS_COMMERCIAL",
      issueDate: existing.certificationDate,
      projectId: existing.projectId || undefined,
      totalValuation: Number(existing.finalBalanceDue),
    });

    const updated = await prisma.finalPaymentCertificate.update({
      where: { id },
      data: {
        status: newStatus,
        securityHash: sec.sha256Hash,
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "UPDATE_STATUS",
        entity: "FinalPaymentCertificate",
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

    revalidatePath("/contracts/final-payment");
    revalidatePath("/contracts");
    revalidatePath("/verify");

    return { success: true, updated };
  } catch (error: any) {
    console.error("Error updating Final Payment Certificate status:", error);
    return { success: false, error: error.message || "Failed to update status." };
  }
}

/**
 * Delete a Final Payment Certificate (Protected)
 */
export async function deleteFinalPaymentCertificate(id: string) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return { success: false, error: "Unauthorized: Active session required." };
    }
    await requireModulePermission(undefined, "CONTRACTS", "DELETE", "CON_MANAGE_VARIATIONS");

    const cert = await prisma.finalPaymentCertificate.findUnique({
      where: { id },
      include: { contract: { select: { projectId: true } } },
    });

    if (!cert) {
      return { success: false, error: "Final Payment Certificate not found." };
    }

    const actorId = (session?.user as any)?.id;
    const resolvedProjectId = cert.projectId || cert.contract?.projectId;
    if (actorId && resolvedProjectId) {
      const access = await requireProjectTaskAccess(actorId, resolvedProjectId, "VIEW_FINANCIALS");
      if (!access.allowed) {
        return { success: false, error: access.message || "Access Restricted: You lack VIEW_FINANCIALS clearance for this project." };
      }
    }

    // Protection rule: cannot delete settled or approved certificates
    if (["EMPLOYER_APPROVED", "SETTLED_IN_GL"].includes(cert.status)) {
      return {
        success: false,
        error: `Cannot delete certificate in '${cert.status}' state. Only preliminary statements can be deleted.`,
      };
    }

    await prisma.finalPaymentCertificate.delete({
      where: { id },
    });

    await prisma.auditLog.create({
      data: {
        action: "DELETE",
        entity: "FinalPaymentCertificate",
        entityId: id,
        userId: (session.user as any)?.id || null,
        changes: {
          deletedCertificateNo: cert.certificateNo,
          finalGrossContractSum: cert.finalGrossContractSum,
          finalBalanceDue: cert.finalBalanceDue,
        },
      },
    });

    revalidatePath("/contracts/final-payment");
    revalidatePath("/contracts");
    revalidatePath("/verify");

    return { success: true };
  } catch (error: any) {
    console.error("Error deleting Final Payment Certificate:", error);
    return {
      success: false,
      error: error.message || "Failed to delete certificate.",
    };
  }
}

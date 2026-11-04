"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import {
  validateFormData,
  CreatePriceAdjustmentSchema,
  CreatePriceIndexBulletinSchema,
} from "@/lib/validation";
import { generateDocumentSecurityHash } from "@/lib/documentSecurity";
import { requireModulePermission } from "@/lib/permissions";
import { requireProjectTaskAccess } from "@/lib/projectAccess";

/**
 * Generate sequential Certificate Number: PA-YYYY-XXXX
 */
export async function getNextEscalationNumber(): Promise<string> {
  const currentYear = new Date().getFullYear();
  const prefix = `PA-${currentYear}-`;

  const lastCert = await prisma.priceAdjustmentCertificate.findFirst({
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
 * Create a new FIDIC Cl. 13.8 Price Adjustment Certificate (Model PA-01)
 */
export async function createPriceAdjustmentCertificate(formData: FormData) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return { success: false, error: "Unauthorized: Active session required to generate price adjustment." };
    }

    await requireModulePermission(undefined, "CONTRACTS", "CREATE", "CON_MANAGE_VARIATIONS");

    const vResult = validateFormData(CreatePriceAdjustmentSchema, formData);
    if (!vResult.success) {
      return { success: false, error: vResult.error };
    }

    const {
      contractId,
      projectId,
      ipcRef,
      billingMonth,
      billingMonthEth,
      issueDate: issueDateStr,
      executedWorkValuation,
      weightFixed,
      weightLabor,
      weightFuel,
      weightCement,
      weightBitumen,
      weightSteel,
      weightEquipment,
      baseIndexLabor,
      baseIndexFuel,
      baseIndexCement,
      baseIndexBitumen,
      baseIndexSteel,
      baseIndexEquipment,
      currentIndexLabor,
      currentIndexFuel,
      currentIndexCement,
      currentIndexBitumen,
      currentIndexSteel,
      currentIndexEquipment,
      cumulativePrevious,
      status,
      engineerRemarks,
      contractorQS,
      residentEngineer,
      employerRep,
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

    // Verify weights sum to approximately 1.0 (with slight tolerance for rounding)
    const weightSum =
      weightFixed +
      weightLabor +
      weightFuel +
      weightCement +
      weightBitumen +
      weightSteel +
      weightEquipment;

    if (Math.abs(weightSum - 1.0) > 0.05) {
      return {
        success: false,
        error: `Formula weighting coefficients must sum to 1.00 (Current Sum = ${weightSum.toFixed(3)}). Please adjust contractual proportions.`,
      };
    }

    // FIDIC Cl. 13.8 Formula calculation:
    // Pn = a + b(Ln/Lo) + c(Fn/Fo) + d(Cn/Co) + e(Bn/Bo) + f(Sn/So) + g(En/Eo)
    const ratioLabor = baseIndexLabor > 0 ? currentIndexLabor / baseIndexLabor : 1;
    const ratioFuel = baseIndexFuel > 0 ? currentIndexFuel / baseIndexFuel : 1;
    const ratioCement = baseIndexCement > 0 ? currentIndexCement / baseIndexCement : 1;
    const ratioBitumen = baseIndexBitumen > 0 ? currentIndexBitumen / baseIndexBitumen : 1;
    const ratioSteel = baseIndexSteel > 0 ? currentIndexSteel / baseIndexSteel : 1;
    const ratioEquipment = baseIndexEquipment > 0 ? currentIndexEquipment / baseIndexEquipment : 1;

    const adjustmentFactorPn =
      weightFixed +
      weightLabor * ratioLabor +
      weightFuel * ratioFuel +
      weightCement * ratioCement +
      weightBitumen * ratioBitumen +
      weightSteel * ratioSteel +
      weightEquipment * ratioEquipment;

    const escalationRatePercent = (adjustmentFactorPn - 1.0) * 100.0;
    const netEscalationAmount = (adjustmentFactorPn - 1.0) * executedWorkValuation;
    const cumulativeToDate = (cumulativePrevious || 0) + netEscalationAmount;

    const certificateNo = await getNextEscalationNumber();
    const issueDate = issueDateStr ? new Date(issueDateStr) : new Date();

    // Cryptographic security hash
    const sec = generateDocumentSecurityHash({
      referenceNumber: certificateNo,
      documentType: "MODEL_PA_01",
      title: `Price Adjustment (${billingMonth}) • ${ipcRef}`,
      department: "COMMERCIAL_CONTRACTS",
      issueDate,
      projectId: projectId || undefined,
      totalValuation: netEscalationAmount,
    });

    const cert = await prisma.priceAdjustmentCertificate.create({
      data: {
        certificateNo,
        formCode: "MODEL PA-01",
        docRef: "OF/AGA/CON/068",
        ipcRef,
        billingMonth,
        billingMonthEth: billingMonthEth || null,
        issueDate,
        contractId,
        projectId: projectId || null,
        executedWorkValuation,
        weightFixed,
        weightLabor,
        weightFuel,
        weightCement,
        weightBitumen,
        weightSteel,
        weightEquipment,
        baseIndexLabor,
        baseIndexFuel,
        baseIndexCement,
        baseIndexBitumen,
        baseIndexSteel,
        baseIndexEquipment,
        currentIndexLabor,
        currentIndexFuel,
        currentIndexCement,
        currentIndexBitumen,
        currentIndexSteel,
        currentIndexEquipment,
        adjustmentFactorPn,
        escalationRatePercent,
        netEscalationAmount,
        cumulativePrevious: cumulativePrevious || 0,
        cumulativeToDate,
        status: status || "SUBMITTED",
        engineerRemarks: engineerRemarks || null,
        contractorQS: contractorQS || "Eng. Dawit Tadesse (Lead Commercial QS)",
        residentEngineer: residentEngineer || "Eng. Fikru Haile (Resident Engineer)",
        employerRep: employerRep || "Ato Getachew Molla (ERA / AACRA Director)",
        securityHash: sec.sha256Hash,
      },
    });

    // Log to Audit trail
    await prisma.auditLog.create({
      data: {
        action: "CREATE_PRICE_ADJUSTMENT",
        entity: "PriceAdjustmentCertificate",
        entityId: cert.id,
        changes: {
          certificateNo,
          ipcRef,
          billingMonth,
          adjustmentFactorPn,
          netEscalationAmount,
          securityToken: sec.securityToken,
          userId: (session.user as any).id,
        },
      },
    });

    revalidatePath("/contracts/escalation");
    revalidatePath("/verify");
    return { success: true, certificateNo: cert.certificateNo, id: cert.id };
  } catch (error: any) {
    console.error("Error creating Price Adjustment Certificate:", error);
    return { success: false, error: error?.message || "Failed to issue Price Adjustment Certificate." };
  }
}

/**
 * Update certification status (e.g. SUBMITTED -> ENGINEER_CERTIFIED -> EMPLOYER_APPROVED -> PAID)
 */
export async function updateEscalationStatus(
  id: string,
  status: string,
  remarks?: string
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return { success: false, error: "Unauthorized: Active session required." };
    }

    await requireModulePermission(undefined, "CONTRACTS", "UPDATE", "CON_MANAGE_VARIATIONS");

    const cert = await prisma.priceAdjustmentCertificate.findUnique({
      where: { id },
      include: { contract: { select: { projectId: true } } },
    });
    if (!cert) {
      return { success: false, error: "Price adjustment record not found." };
    }

    const actorId = (session?.user as any)?.id;
    const resolvedProjectId = cert.projectId || cert.contract?.projectId;
    if (actorId && resolvedProjectId) {
      const access = await requireProjectTaskAccess(actorId, resolvedProjectId, "VIEW_FINANCIALS");
      if (!access.allowed) {
        return { success: false, error: access.message || "Access Restricted: You lack VIEW_FINANCIALS clearance for this project." };
      }
    }

    // Recompute hash on endorsement
    const sec = generateDocumentSecurityHash({
      referenceNumber: cert.certificateNo,
      documentType: cert.formCode,
      title: `Price Adjustment (${cert.billingMonth}) • ${cert.ipcRef}`,
      department: "COMMERCIAL_CONTRACTS",
      issueDate: cert.issueDate,
      projectId: cert.projectId || undefined,
      totalValuation: Number(cert.netEscalationAmount),
    });

    await prisma.priceAdjustmentCertificate.update({
      where: { id },
      data: {
        status,
        engineerRemarks: remarks || cert.engineerRemarks,
        securityHash: sec.sha256Hash,
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "UPDATE_ESCALATION_STATUS",
        entity: "PriceAdjustmentCertificate",
        entityId: id,
        changes: {
          previousStatus: cert.status,
          newStatus: status,
          remarks,
          userId: (session.user as any).id,
        },
      },
    });

    revalidatePath("/contracts/escalation");
    revalidatePath("/verify");
    return { success: true };
  } catch (error: any) {
    console.error("Error updating escalation status:", error);
    return { success: false, error: error?.message || "Failed to update escalation status." };
  }
}

/**
 * Delete a price adjustment certificate (unless already marked PAID)
 */
export async function deletePriceAdjustmentCertificate(id: string) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return { success: false, error: "Unauthorized: Active session required." };
    }

    await requireModulePermission(undefined, "CONTRACTS", "DELETE", "CON_MANAGE_VARIATIONS");

    const cert = await prisma.priceAdjustmentCertificate.findUnique({
      where: { id },
      include: { contract: { select: { projectId: true } } },
    });
    if (!cert) {
      return { success: false, error: "Price adjustment certificate not found." };
    }

    const actorId = (session?.user as any)?.id;
    const resolvedProjectId = cert.projectId || cert.contract?.projectId;
    if (actorId && resolvedProjectId) {
      const access = await requireProjectTaskAccess(actorId, resolvedProjectId, "VIEW_FINANCIALS");
      if (!access.allowed) {
        return { success: false, error: access.message || "Access Restricted: You lack VIEW_FINANCIALS clearance for this project." };
      }
    }

    if (cert.status === "PAID") {
      return {
        success: false,
        error: "Cannot delete a paid and cleared certificate. Please reverse disbursement via Treasury first.",
      };
    }

    await prisma.priceAdjustmentCertificate.delete({
      where: { id },
    });

    await prisma.auditLog.create({
      data: {
        action: "DELETE_PRICE_ADJUSTMENT",
        entity: "PriceAdjustmentCertificate",
        entityId: id,
        changes: {
          certificateNo: cert.certificateNo,
          ipcRef: cert.ipcRef,
          amount: Number(cert.netEscalationAmount),
          userId: (session.user as any).id,
        },
      },
    });

    revalidatePath("/contracts/escalation");
    revalidatePath("/verify");
    return { success: true };
  } catch (error: any) {
    console.error("Error deleting price adjustment certificate:", error);
    return { success: false, error: error?.message || "Failed to delete certificate." };
  }
}

/**
 * Publish a new National Cost Index Bulletin (ESS / CSA)
 */
export async function publishPriceIndexBulletin(formData: FormData) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return { success: false, error: "Unauthorized: Active session required." };
    }

    await requireModulePermission(undefined, "CONTRACTS", "CREATE", "CON_MANAGE_VARIATIONS");

    const vResult = validateFormData(CreatePriceIndexBulletinSchema, formData);
    if (!vResult.success) {
      return { success: false, error: vResult.error };
    }

    const {
      periodMonth,
      periodYear,
      sourceAgency,
      indexLabor,
      indexFuel,
      indexCement,
      indexBitumen,
      indexSteel,
      indexEquipment,
      consumerPriceIndex,
      remarks,
    } = vResult.data;

    const bulletinCode = `CSA-${periodYear}-${periodMonth.slice(0, 3).toUpperCase()}`;

    const bulletin = await prisma.priceIndexBulletin.upsert({
      where: { bulletinCode },
      update: {
        periodMonth,
        periodYear,
        sourceAgency: sourceAgency || "Ethiopian Statistics Service (ESS / CSA)",
        indexLabor,
        indexFuel,
        indexCement,
        indexBitumen,
        indexSteel,
        indexEquipment,
        consumerPriceIndex: consumerPriceIndex || null,
        remarks: remarks || null,
      },
      create: {
        bulletinCode,
        periodMonth,
        periodYear,
        sourceAgency: sourceAgency || "Ethiopian Statistics Service (ESS / CSA)",
        indexLabor,
        indexFuel,
        indexCement,
        indexBitumen,
        indexSteel,
        indexEquipment,
        consumerPriceIndex: consumerPriceIndex || null,
        remarks: remarks || null,
      },
    });

    revalidatePath("/contracts/escalation");
    return { success: true, bulletinCode: bulletin.bulletinCode };
  } catch (error: any) {
    console.error("Error publishing Price Index Bulletin:", error);
    return { success: false, error: error?.message || "Failed to publish index bulletin." };
  }
}

/**
 * Delete a National Cost Index Bulletin
 */
export async function deletePriceIndexBulletin(bulletinCode: string) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return { success: false, error: "Unauthorized: Active session required." };
    }

    await requireModulePermission(undefined, "CONTRACTS", "DELETE", "CON_MANAGE_VARIATIONS");

    const existing = await prisma.priceIndexBulletin.findUnique({
      where: { bulletinCode },
    });
    if (!existing) {
      return { success: false, error: "Price index bulletin not found." };
    }

    await prisma.priceIndexBulletin.delete({
      where: { bulletinCode },
    });

    try {
      await prisma.auditLog.create({
        data: {
          action: "DELETE",
          entity: "PriceIndexBulletin",
          entityId: bulletinCode,
          userId: (session.user as any)?.id || null,
          changes: {
            bulletinCode,
            periodMonth: existing.periodMonth,
            periodYear: existing.periodYear,
          },
        },
      });
    } catch (auditErr) {
      console.warn("Audit log creation warning:", auditErr);
    }

    revalidatePath("/contracts/escalation");
    return { success: true };
  } catch (error: any) {
    console.error("Error deleting Price Index Bulletin:", error);
    return { success: false, error: error?.message || "Failed to delete index bulletin." };
  }
}

"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import crypto from "crypto";
import { requireModulePermission } from "@/lib/permissions";
import { requireProjectTaskAccess } from "@/lib/projectAccess";
import {
  CreateSubcontractAgreementSchema,
  UpdateSubcontractAgreementSchema,
  CreateSubcontractRateScheduleSchema,
  CreateSubcontractTakeOffSchema,
  CreateSubcontractEvaluationSchema,
} from "@/lib/validation";

function safeRevalidate(path: string) {
  try {
    revalidatePath(path);
  } catch (err) {
    console.warn(`[revalidatePath] Skipped for ${path}:`, err);
  }
}

export async function getNextSubcontractNumber(): Promise<string> {
  const year = new Date().getFullYear();
  const count = await prisma.subcontractAgreement.count();
  const nextSeq = String(count + 1).padStart(4, "0");
  return `SUB-${year}-AGR-${nextSeq}`;
}

export async function createSubcontractAgreement(formData: FormData) {
  try {
    const perm = await requireModulePermission(undefined, "CONTRACTS", "CREATE", "CON_MANAGE_VARIATIONS");
    if (!perm.allowed) {
      return { success: false, error: perm.message };
    }

    const rawData = {
      projectId: formData.get("projectId") as string,
      subContractorId: formData.get("subContractorId") as string,
      contractId: (formData.get("contractId") as string) || undefined,
      agreementNo: (formData.get("agreementNo") as string) || undefined,
      title: formData.get("title") as string,
      tradeCategory: (formData.get("tradeCategory") as any) || "REINFORCED_CONCRETE",
      scopeOfWork: formData.get("scopeOfWork") as string,
      locationChainage: (formData.get("locationChainage") as string) || undefined,
      agreementDate: formData.get("agreementDate") as string,
      commencedDate: (formData.get("commencedDate") as string) || undefined,
      completionDeadline: formData.get("completionDeadline") as string,
      contractSum: formData.get("contractSum") as string,
      advancePaymentPercent: formData.get("advancePaymentPercent") as string,
      advancePaymentSum: formData.get("advancePaymentSum") as string,
      advanceGuaranteeRef: (formData.get("advanceGuaranteeRef") as string) || undefined,
      retentionPercent: formData.get("retentionPercent") as string,
      defectsLiabilityMonths: formData.get("defectsLiabilityMonths") as string,
      performanceBondPercent: formData.get("performanceBondPercent") as string,
      liquidatedDamagesPerDay: formData.get("liquidatedDamagesPerDay") as string,
      disputeResolutionMode: (formData.get("disputeResolutionMode") as any) || "DAB_FIDIC_SUB",
      managingDirectorSign: (formData.get("managingDirectorSign") as string) || undefined,
      commercialDirectorSign: (formData.get("commercialDirectorSign") as string) || undefined,
      subcontractorDirectorSign: (formData.get("subcontractorDirectorSign") as string) || undefined,
      residentEngineerWitness: (formData.get("residentEngineerWitness") as string) || undefined,
      remarks: (formData.get("remarks") as string) || undefined,
    };

    const validated = CreateSubcontractAgreementSchema.parse(rawData);

    if (perm.userId && validated.projectId) {
      const taskAccess = await requireProjectTaskAccess(perm.userId, validated.projectId, "SUBCONTRACTORS");
      if (!taskAccess.allowed) {
        return { success: false, error: taskAccess.message };
      }
    }

    const agreementNo = validated.agreementNo || (await getNextSubcontractNumber());

    const advanceSum =
      validated.advancePaymentSum && validated.advancePaymentSum > 0
        ? validated.advancePaymentSum
        : (validated.contractSum * validated.advancePaymentPercent) / 100;

    const securityHash = crypto
      .createHash("sha256")
      .update(`${agreementNo}:${validated.projectId}:${validated.tradeCategory}:${validated.contractSum}:OF/AGA/CON/065`)
      .digest("hex");

    const record = await prisma.subcontractAgreement.create({
      data: {
        agreementNo,
        formCode: "MODEL SUB-01",
        docRef: "OF/AGA/CON/065",
        issueNo: "01 • 2026",
        title: validated.title,
        subContractorId: validated.subContractorId,
        projectId: validated.projectId,
        contractId: validated.contractId || null,
        tradeCategory: validated.tradeCategory,
        scopeOfWork: validated.scopeOfWork,
        locationChainage: validated.locationChainage || null,
        agreementDate: new Date(validated.agreementDate),
        commencedDate: validated.commencedDate ? new Date(validated.commencedDate) : null,
        completionDeadline: new Date(validated.completionDeadline),
        contractSum: validated.contractSum,
        advancePaymentPercent: validated.advancePaymentPercent,
        advancePaymentSum: advanceSum,
        advanceGuaranteeRef: validated.advanceGuaranteeRef || null,
        retentionPercent: validated.retentionPercent,
        defectsLiabilityMonths: validated.defectsLiabilityMonths,
        performanceBondPercent: validated.performanceBondPercent,
        liquidatedDamagesPerDay: validated.liquidatedDamagesPerDay,
        disputeResolutionMode: validated.disputeResolutionMode,
        status: "APPROVED_ACTIVE",
        managingDirectorSign: validated.managingDirectorSign || "Ato Tibebe Zerihun (Managing Director)",
        commercialDirectorSign: validated.commercialDirectorSign || "Eng. Dawit Tadesse (Commercial Director)",
        subcontractorDirectorSign: validated.subcontractorDirectorSign || "Authorized Subcontractor Managing Director",
        residentEngineerWitness: validated.residentEngineerWitness || "Eng. Fikru Haile (Resident Engineer Witness)",
        signedDate: new Date(),
        securityHash,
        remarks: validated.remarks || null,
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "CREATE",
        entity: "SubcontractAgreement",
        entityId: record.id,
        changes: {
          agreementNo: record.agreementNo,
          title: record.title,
          contractSum: Number(record.contractSum),
          subContractorId: record.subContractorId,
        },
      },
    });

    safeRevalidate("/contracts/subcontracts");
    safeRevalidate(`/projects/${record.projectId}/subcontractors`);
    return { success: true, record };
  } catch (error: any) {
    console.error("Failed to create subcontract agreement:", error);
    return { success: false, error: error.message || "Failed to create subcontract agreement" };
  }
}

export async function updateSubcontractStatus(id: string, status: string, remarks?: string) {
  try {
    const perm = await requireModulePermission(undefined, "CONTRACTS", "UPDATE", "CON_MANAGE_VARIATIONS");
    if (!perm.allowed) {
      return { success: false, error: perm.message };
    }

    const existing = await prisma.subcontractAgreement.findUnique({
      where: { id },
      select: { projectId: true },
    });
    if (!existing) {
      return { success: false, error: "Subcontract agreement not found." };
    }
    if (perm.userId && existing.projectId) {
      const taskAccess = await requireProjectTaskAccess(perm.userId, existing.projectId, "SUBCONTRACTORS");
      if (!taskAccess.allowed) {
        return { success: false, error: taskAccess.message };
      }
    }

    const updated = await prisma.subcontractAgreement.update({
      where: { id },
      data: {
        status,
        remarks: remarks ? remarks : undefined,
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "UPDATE_STATUS",
        entity: "SubcontractAgreement",
        entityId: id,
        changes: { status, remarks },
      },
    });

    safeRevalidate("/contracts/subcontracts");
    return { success: true, updated };
  } catch (error: any) {
    console.error("Failed to update subcontract status:", error);
    return { success: false, error: error.message || "Failed to update status" };
  }
}

export async function updateSubcontractAgreement(formData: FormData) {
  try {
    const perm = await requireModulePermission(undefined, "CONTRACTS", "UPDATE", "CON_MANAGE_VARIATIONS");
    if (!perm.allowed) {
      return { success: false, error: perm.message };
    }

    const rawData = {
      id: formData.get("id") as string,
      title: formData.get("title") as string,
      tradeCategory: (formData.get("tradeCategory") as any) || "REINFORCED_CONCRETE",
      scopeOfWork: formData.get("scopeOfWork") as string,
      locationChainage: (formData.get("locationChainage") as string) || undefined,
      agreementDate: formData.get("agreementDate") as string,
      commencedDate: (formData.get("commencedDate") as string) || undefined,
      completionDeadline: formData.get("completionDeadline") as string,
      contractSum: formData.get("contractSum") as string,
      advancePaymentPercent: formData.get("advancePaymentPercent") as string,
      advancePaymentSum: formData.get("advancePaymentSum") as string,
      advanceGuaranteeRef: (formData.get("advanceGuaranteeRef") as string) || undefined,
      retentionPercent: formData.get("retentionPercent") as string,
      defectsLiabilityMonths: formData.get("defectsLiabilityMonths") as string,
      performanceBondPercent: formData.get("performanceBondPercent") as string,
      liquidatedDamagesPerDay: formData.get("liquidatedDamagesPerDay") as string,
      disputeResolutionMode: (formData.get("disputeResolutionMode") as any) || "DAB_FIDIC_SUB",
      remarks: (formData.get("remarks") as string) || undefined,
    };

    const validated = UpdateSubcontractAgreementSchema.parse(rawData);

    const existing = await prisma.subcontractAgreement.findUnique({
      where: { id: validated.id },
      select: { projectId: true },
    });
    if (!existing) {
      return { success: false, error: "Subcontract agreement not found." };
    }
    if (perm.userId && existing.projectId) {
      const taskAccess = await requireProjectTaskAccess(perm.userId, existing.projectId, "SUBCONTRACTORS");
      if (!taskAccess.allowed) {
        return { success: false, error: taskAccess.message };
      }
    }

    const advanceSum =
      validated.advancePaymentSum && validated.advancePaymentSum > 0
        ? validated.advancePaymentSum
        : (validated.contractSum * validated.advancePaymentPercent) / 100;

    const updated = await prisma.subcontractAgreement.update({
      where: { id: validated.id },
      data: {
        title: validated.title,
        tradeCategory: validated.tradeCategory,
        scopeOfWork: validated.scopeOfWork,
        locationChainage: validated.locationChainage || null,
        agreementDate: new Date(validated.agreementDate),
        commencedDate: validated.commencedDate ? new Date(validated.commencedDate) : null,
        completionDeadline: new Date(validated.completionDeadline),
        contractSum: validated.contractSum,
        advancePaymentPercent: validated.advancePaymentPercent,
        advancePaymentSum: advanceSum,
        advanceGuaranteeRef: validated.advanceGuaranteeRef || null,
        retentionPercent: validated.retentionPercent,
        defectsLiabilityMonths: validated.defectsLiabilityMonths,
        performanceBondPercent: validated.performanceBondPercent,
        liquidatedDamagesPerDay: validated.liquidatedDamagesPerDay,
        disputeResolutionMode: validated.disputeResolutionMode,
        remarks: validated.remarks || null,
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "UPDATE",
        entity: "SubcontractAgreement",
        entityId: validated.id,
        changes: {
          agreementNo: updated.agreementNo,
          title: updated.title,
          contractSum: Number(updated.contractSum),
        },
      },
    });

    safeRevalidate("/contracts/subcontracts");
    if (updated.projectId) {
      safeRevalidate(`/projects/${updated.projectId}/subcontractors`);
    }
    return { success: true, updated };
  } catch (error: any) {
    console.error("Failed to update subcontract agreement:", error);
    return { success: false, error: error.message || "Failed to update subcontract agreement" };
  }
}

export async function deleteSubcontractAgreement(id: string) {
  try {
    const perm = await requireModulePermission(undefined, "CONTRACTS", "DELETE", "CON_MANAGE_VARIATIONS");
    if (!perm.allowed) {
      return { success: false, error: perm.message };
    }

    const record = await prisma.subcontractAgreement.findUnique({
      where: { id },
    });

    if (!record) {
      return { success: false, error: "Subcontract agreement not found" };
    }

    if (perm.userId && record.projectId) {
      const taskAccess = await requireProjectTaskAccess(perm.userId, record.projectId, "SUBCONTRACTORS");
      if (!taskAccess.allowed) {
        return { success: false, error: taskAccess.message };
      }
    }

    await prisma.subcontractAgreement.delete({
      where: { id },
    });

    await prisma.auditLog.create({
      data: {
        action: "DELETE",
        entity: "SubcontractAgreement",
        entityId: id,
        changes: { agreementNo: record.agreementNo, title: record.title },
      },
    });

    safeRevalidate("/contracts/subcontracts");
    return { success: true };
  } catch (error: any) {
    console.error("Failed to delete subcontract agreement:", error);
    return { success: false, error: error.message || "Failed to delete subcontract agreement" };
  }
}

export async function addSubcontractRateItem(formData: FormData) {
  try {
    const perm = await requireModulePermission(undefined, "CONTRACTS", "CREATE", "CON_MANAGE_VARIATIONS");
    if (!perm.allowed) {
      return { success: false, error: perm.message };
    }

    const rawData = {
      agreementId: formData.get("agreementId") as string,
      itemNo: formData.get("itemNo") as string,
      workDescription: formData.get("workDescription") as string,
      scopeOfWork: (formData.get("scopeOfWork") as string) || undefined,
      unit: formData.get("unit") as string,
      unitRate: formData.get("unitRate") as string,
      estimatedQuantity: formData.get("estimatedQuantity") as string,
      remarks: (formData.get("remarks") as string) || undefined,
    };

    const validated = CreateSubcontractRateScheduleSchema.parse(rawData);
    const agreement = await prisma.subcontractAgreement.findUnique({
      where: { id: validated.agreementId },
      select: { projectId: true },
    });
    if (!agreement) {
      return { success: false, error: "Subcontract agreement not found" };
    }
    if (perm.userId && agreement.projectId) {
      const taskAccess = await requireProjectTaskAccess(perm.userId, agreement.projectId, "SUBCONTRACTORS");
      if (!taskAccess.allowed) {
        return { success: false, error: taskAccess.message };
      }
    }

    const totalAmount = validated.unitRate * validated.estimatedQuantity;

    const rateItem = await prisma.subcontractRateSchedule.create({
      data: {
        agreementId: validated.agreementId,
        itemNo: validated.itemNo,
        workDescription: validated.workDescription,
        scopeOfWork: validated.scopeOfWork || null,
        unit: validated.unit,
        unitRate: validated.unitRate,
        estimatedQuantity: validated.estimatedQuantity,
        totalAmount,
        remarks: validated.remarks || null,
        approvalStatus: "APPROVED",
      },
    });

    safeRevalidate("/contracts/subcontracts");
    return { success: true, rateItem };
  } catch (error: any) {
    console.error("Failed to add rate item:", error);
    return { success: false, error: error.message || "Failed to add rate item" };
  }
}

export async function addSubcontractTakeOff(formData: FormData) {
  try {
    const perm = await requireModulePermission(undefined, "CONTRACTS", "CREATE", "CON_MANAGE_VARIATIONS");
    if (!perm.allowed) {
      return { success: false, error: perm.message };
    }

    const rawData = {
      agreementId: formData.get("agreementId") as string,
      sheetNo: formData.get("sheetNo") as string,
      description: formData.get("description") as string,
      locationChainage: (formData.get("locationChainage") as string) || undefined,
      structureElement: (formData.get("structureElement") as string) || undefined,
      length: formData.get("length") as string,
      width: formData.get("width") as string,
      height: formData.get("height") as string,
      unit: (formData.get("unit") as string) || "m3",
      boqRef: (formData.get("boqRef") as string) || undefined,
      verifiedBy: (formData.get("verifiedBy") as string) || undefined,
    };

    const validated = CreateSubcontractTakeOffSchema.parse(rawData);
    const agreement = await prisma.subcontractAgreement.findUnique({
      where: { id: validated.agreementId },
      select: { projectId: true },
    });
    if (!agreement) {
      return { success: false, error: "Subcontract agreement not found" };
    }
    if (perm.userId && agreement.projectId) {
      const taskAccess = await requireProjectTaskAccess(perm.userId, agreement.projectId, "SUBCONTRACTORS");
      if (!taskAccess.allowed) {
        return { success: false, error: taskAccess.message };
      }
    }

    const quantity = validated.length * validated.width * validated.height;

    const takeOff = await prisma.subcontractTakeOff.create({
      data: {
        agreementId: validated.agreementId,
        sheetNo: validated.sheetNo,
        description: validated.description,
        locationChainage: validated.locationChainage || null,
        structureElement: validated.structureElement || null,
        length: validated.length,
        width: validated.width,
        height: validated.height,
        quantity,
        unit: validated.unit || "m3",
        boqRef: validated.boqRef || null,
        verifiedBy: validated.verifiedBy || "Eng. Yared Tesfaye (Field QS)",
      },
    });

    safeRevalidate("/contracts/subcontracts");
    return { success: true, takeOff };
  } catch (error: any) {
    console.error("Failed to add take-off sheet:", error);
    return { success: false, error: error.message || "Failed to add take-off sheet" };
  }
}

export async function addSubcontractEvaluation(formData: FormData) {
  try {
    const perm = await requireModulePermission(undefined, "CONTRACTS", "CREATE", "CON_MANAGE_VARIATIONS");
    if (!perm.allowed) {
      return { success: false, error: perm.message };
    }

    const rawData = {
      agreementId: formData.get("agreementId") as string,
      evalPeriod: formData.get("evalPeriod") as string,
      outputRating: formData.get("outputRating") as string,
      qualityRating: formData.get("qualityRating") as string,
      manpowerAdequacy: formData.get("manpowerAdequacy"),
      manpowerRating: formData.get("manpowerRating") as string,
      honestyRating: formData.get("honestyRating") as string,
      supervisionRating: formData.get("supervisionRating") as string,
      taxComplianceType: (formData.get("taxComplianceType") as any) || "VAT_REGISTERED",
      evaluatedBy: (formData.get("evaluatedBy") as string) || undefined,
      approvedBy: (formData.get("approvedBy") as string) || undefined,
      remarks: (formData.get("remarks") as string) || undefined,
    };

    const validated = CreateSubcontractEvaluationSchema.parse(rawData);
    const agreement = await prisma.subcontractAgreement.findUnique({
      where: { id: validated.agreementId },
      select: { projectId: true },
    });
    if (!agreement) {
      return { success: false, error: "Subcontract agreement not found" };
    }
    if (perm.userId && agreement.projectId) {
      const taskAccess = await requireProjectTaskAccess(perm.userId, agreement.projectId, "SUBCONTRACTORS");
      if (!taskAccess.allowed) {
        return { success: false, error: taskAccess.message };
      }
    }

    const overallScore =
      (validated.outputRating +
        validated.qualityRating +
        validated.manpowerRating +
        validated.honestyRating +
        validated.supervisionRating) /
      5.0;

    const evaluation = await prisma.subcontractPerformanceEvaluation.create({
      data: {
        agreementId: validated.agreementId,
        evalPeriod: validated.evalPeriod,
        outputRating: validated.outputRating,
        qualityRating: validated.qualityRating,
        manpowerAdequacy: validated.manpowerAdequacy,
        manpowerRating: validated.manpowerRating,
        honestyRating: validated.honestyRating,
        supervisionRating: validated.supervisionRating,
        taxComplianceType: validated.taxComplianceType,
        overallScore,
        status: "APPROVED",
        evaluatedBy: validated.evaluatedBy || "Eng. Dawit Tadesse (Project Manager)",
        approvedBy: validated.approvedBy || "Eng. Fikru Haile (Supervising Engineer)",
        remarks: validated.remarks || null,
      },
    });

    safeRevalidate("/contracts/subcontracts");
    return { success: true, evaluation };
  } catch (error: any) {
    console.error("Failed to add performance evaluation:", error);
    return { success: false, error: error.message || "Failed to add performance evaluation" };
  }
}

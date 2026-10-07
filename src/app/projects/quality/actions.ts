"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { validateFormData, CreateQualityInspectionSchema } from "@/lib/validation";
import { generateDocumentSecurityHash } from "@/lib/documentSecurity";

export async function getNextInspectionNumber(): Promise<string> {
  const currentYear = new Date().getFullYear();
  const count = await prisma.qualityInspection.count();
  const nextSeq = String(count + 1).padStart(4, "0");
  return `QC-${currentYear}-${nextSeq}`;
}

export async function createQualityInspection(formData: FormData) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return { success: false, error: "Unauthorized: Active session required to register quality inspection." };
    }

    const vResult = validateFormData(CreateQualityInspectionSchema, formData);
    if (!vResult.success) {
      return { success: false, error: vResult.error };
    }

    const {
      projectId,
      inspectionType,
      date: dateStr,
      dateEth,
      inspector,
      result,
      rfiNumber,
      chainageLocation,
      structureElement,
      targetSpecification,
      measuredValue,
      slumpMm,
      sampleAgeDays,
      supervisingConsultant,
      consultantEngineerName,
      ncrIssued,
      ncrNumber,
      remarks,
    } = vResult.data;

    const inspectionNo = await getNextInspectionNumber();
    const inspectionDate = dateStr ? new Date(dateStr) : new Date();

    // Compute cryptographic SHA-256 security hash
    const sec = generateDocumentSecurityHash({
      referenceNumber: inspectionNo,
      documentType: inspectionType === "CONCRETE_CUBE" ? "MODEL_QC_01" : "MODEL_QC_02",
      title: structureElement || "Quality Inspection",
      department: "QA_QC_LABORATORY",
      issueDate: inspectionDate,
      projectId,
    });

    const isNcr = ncrIssued || result === "FAIL";

    const inspection = await prisma.qualityInspection.create({
      data: {
        inspectionNo,
        formCode:
          inspectionType === "CONCRETE_CUBE"
            ? "MODEL QC-01"
            : inspectionType === "COMPACTION_TEST"
            ? "MODEL QC-02"
            : "MODEL QC-03",
        docRef: "OF/TNT/QC/071",
        issueNo: "02 • 2026",
        projectId,
        inspectionType,
        date: inspectionDate,
        dateEth,
        inspector: inspector || "Lead QA/QC Materials Engineer",
        result,
        remarks,
        rfiNumber,
        chainageLocation,
        structureElement,
        targetSpecification,
        measuredValue: measuredValue !== null ? measuredValue : undefined,
        slumpMm: slumpMm !== null ? slumpMm : undefined,
        sampleAgeDays: sampleAgeDays !== null ? sampleAgeDays : undefined,
        supervisingConsultant,
        consultantEngineerName,
        consultantApprovalDate: result === "PASS" ? new Date() : null,
        ncrIssued: isNcr,
        ncrNumber: isNcr ? ncrNumber || `NCR-${inspectionNo}` : null,
        securityHash: sec.sha256Hash,
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "CREATE_QUALITY_INSPECTION",
        entity: "QualityInspection",
        entityId: inspection.id,
        changes: {
          inspectionNo,
          inspectionType,
          result,
          structureElement,
          securityToken: sec.securityToken,
          sha256Hash: sec.sha256Hash,
          performedBy: (session.user as any)?.name || "User",
        },
      },
    });

    revalidatePath("/projects/quality");
    return { success: true, inspectionId: inspection.id, inspectionNo };
  } catch (error: any) {
    console.error("Failed to create quality inspection:", error);
    return { success: false, error: error.message || "Failed to create quality inspection." };
  }
}

export async function resolveNonConformance(formData: FormData) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return { success: false, error: "Unauthorized: Active session required to resolve NCR." };
    }

    const id = formData.get("id") as string;
    const ncrResolution = (formData.get("ncrResolution") as string)?.trim();
    const consultantEngineerName = (formData.get("consultantEngineerName") as string)?.trim() || null;
    const result = (formData.get("result") as string) || "CONDITIONAL_PASS";

    if (!id || !ncrResolution) {
      return { success: false, error: "Inspection ID and NCR Resolution statement are required." };
    }

    const inspection = await prisma.qualityInspection.findUnique({ where: { id } });
    if (!inspection) {
      return { success: false, error: "Inspection record not found." };
    }

    // Recompute security hash upon rectification
    const sec = generateDocumentSecurityHash({
      referenceNumber: inspection.inspectionNo || "QC-UNKNOWN",
      documentType: inspection.formCode || "MODEL_QC_01",
      title: inspection.structureElement || "Resolved Quality Record",
      department: "QA_QC_LABORATORY",
      issueDate: inspection.date,
      projectId: inspection.projectId,
    });

    await prisma.qualityInspection.update({
      where: { id },
      data: {
        ncrResolution,
        result,
        consultantEngineerName: consultantEngineerName || undefined,
        consultantApprovalDate: new Date(),
        securityHash: sec.sha256Hash,
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "RESOLVE_NCR",
        entity: "QualityInspection",
        entityId: id,
        changes: {
          ncrResolution,
          result,
          securityToken: sec.securityToken,
          performedBy: (session.user as any)?.name || "User",
        },
      },
    });

    revalidatePath("/projects/quality");
    return { success: true };
  } catch (error: any) {
    console.error("Failed to resolve NCR:", error);
    return { success: false, error: error.message || "Failed to resolve NCR." };
  }
}

export async function deleteQualityInspection(id: string) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return { success: false, error: "Unauthorized: Active session required to delete inspection." };
    }

    const record = await prisma.qualityInspection.delete({
      where: { id },
    });

    await prisma.auditLog.create({
      data: {
        action: "DELETE_QUALITY_INSPECTION",
        entity: "QualityInspection",
        entityId: id,
        changes: {
          inspectionNo: record.inspectionNo,
          performedBy: (session.user as any)?.name || "User",
        },
      },
    });

    revalidatePath("/projects/quality");
    return { success: true };
  } catch (error: any) {
    console.error("Failed to delete quality inspection:", error);
    return { success: false, error: error.message || "Failed to delete quality inspection." };
  }
}

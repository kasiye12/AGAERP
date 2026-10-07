"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";

export async function getNextInspectionNumber(): Promise<string> {
  const currentYear = new Date().getFullYear();
  const count = await prisma.qualityInspection.count();
  const nextSeq = String(count + 1).padStart(4, "0");
  return `QC-${currentYear}-${nextSeq}`;
}

export async function createQualityInspection(formData: FormData) {
  try {
    const projectId = formData.get("projectId") as string;
    const inspectionType = formData.get("inspectionType") as string;
    const dateStr = formData.get("date") as string;
    const dateEth = (formData.get("dateEth") as string)?.trim() || null;
    const inspector = (formData.get("inspector") as string)?.trim() || "Lead QA/QC Materials Engineer";
    const result = (formData.get("result") as string) || "PASS";

    const rfiNumber = (formData.get("rfiNumber") as string)?.trim() || null;
    const chainageLocation = (formData.get("chainageLocation") as string)?.trim() || null;
    const structureElement = (formData.get("structureElement") as string)?.trim() || "General Works";
    const targetSpecification = (formData.get("targetSpecification") as string)?.trim() || null;
    const measuredValue = parseFloat(formData.get("measuredValue") as string) || null;
    const slumpMm = parseFloat(formData.get("slumpMm") as string) || null;
    const sampleAgeDays = parseInt(formData.get("sampleAgeDays") as string, 10) || null;

    const supervisingConsultant = (formData.get("supervisingConsultant") as string)?.trim() || null;
    const consultantEngineerName = (formData.get("consultantEngineerName") as string)?.trim() || null;
    const ncrIssued = formData.get("ncrIssued") === "true" || result === "FAIL";
    const ncrNumber = (formData.get("ncrNumber") as string)?.trim() || null;
    const remarks = (formData.get("remarks") as string)?.trim() || null;

    if (!projectId || !inspectionType || !dateStr || !structureElement) {
      return { success: false, error: "Project, Inspection Type, Date, and Structure Element are required." };
    }

    const inspectionNo = await getNextInspectionNumber();

    const inspection = await prisma.qualityInspection.create({
      data: {
        inspectionNo,
        formCode: inspectionType === "CONCRETE_CUBE" ? "MODEL QC-01" : inspectionType === "COMPACTION_TEST" ? "MODEL QC-02" : "MODEL QC-03",
        docRef: "OF/TNT/QC/071",
        issueNo: "02 • 2026",
        projectId,
        inspectionType,
        date: new Date(dateStr),
        dateEth,
        inspector,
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
        ncrIssued,
        ncrNumber: ncrIssued ? (ncrNumber || `NCR-${inspectionNo}`) : null,
      },
    });

    revalidatePath("/projects/quality");
    revalidatePath("/projects");
    return { success: true, id: inspection.id, inspectionNo };
  } catch (err: any) {
    console.error("Error creating quality inspection:", err);
    return { success: false, error: err.message || "Failed to register inspection test." };
  }
}

export async function resolveNonConformance(formData: FormData) {
  try {
    const id = formData.get("id") as string;
    const ncrResolution = (formData.get("ncrResolution") as string)?.trim();
    const result = formData.get("result") as string || "CONDITIONAL_PASS";

    if (!id || !ncrResolution) {
      return { success: false, error: "Inspection ID and NCR Resolution notes are required." };
    }

    await prisma.qualityInspection.update({
      where: { id },
      data: {
        ncrResolution,
        result,
        consultantApprovalDate: new Date(),
      },
    });

    revalidatePath("/projects/quality");
    return { success: true };
  } catch (err: any) {
    console.error("Error resolving non-conformance:", err);
    return { success: false, error: err.message || "Failed to resolve NCR." };
  }
}

export async function deleteQualityInspection(id: string) {
  try {
    await prisma.qualityInspection.delete({
      where: { id },
    });

    revalidatePath("/projects/quality");
    return { success: true };
  } catch (err: any) {
    console.error("Error deleting quality inspection:", err);
    return { success: false, error: err.message || "Failed to delete inspection." };
  }
}

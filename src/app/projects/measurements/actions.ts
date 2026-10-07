"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";

export async function getNextMeasurementSheetNumber(): Promise<string> {
  const currentYear = new Date().getFullYear();
  const count = await prisma.siteMeasurementSheet.count();
  const nextSeq = String(count + 1).padStart(4, "0");
  return `MS-${currentYear}-${nextSeq}`;
}

export async function createSiteMeasurementSheet(formData: FormData) {
  try {
    const projectId = formData.get("projectId") as string;
    const subcontractorId = (formData.get("subcontractorId") as string)?.trim() || null;
    const dateStr = formData.get("date") as string;
    const dateEth = (formData.get("dateEth") as string)?.trim() || null;
    const chainageStation = (formData.get("chainageStation") as string)?.trim();
    const structureElement = (formData.get("structureElement") as string)?.trim();
    const boqItemRef = (formData.get("boqItemRef") as string)?.trim();
    const itemDescription = (formData.get("itemDescription") as string)?.trim();
    const unitOfMeasure = (formData.get("unitOfMeasure") as string)?.trim() || "m³";
    const contractRate = parseFloat(formData.get("contractRate") as string) || 0.0;
    const status = (formData.get("status") as string) || "JOINT_VERIFICATION";
    const ipcRef = (formData.get("ipcRef") as string)?.trim() || null;

    const contractorQuantitySurveyor =
      (formData.get("contractorQuantitySurveyor") as string)?.trim() || "Lead Site QS Engineer";
    const consultantEngineerName =
      (formData.get("consultantEngineerName") as string)?.trim() || null;
    const consultantFirm = (formData.get("consultantFirm") as string)?.trim() || null;
    const subcontractorRepresentative =
      (formData.get("subcontractorRepresentative") as string)?.trim() || null;
    const projectManager =
      (formData.get("projectManager") as string)?.trim() || "TNT Project Manager";
    const remarks = (formData.get("remarks") as string)?.trim() || null;

    if (!projectId || !chainageStation || !structureElement || !boqItemRef || !itemDescription) {
      return {
        success: false,
        error: "Project, Chainage Station, Structure Element, BOQ Item Ref, and Description are required.",
      };
    }

    // Parse items JSON if provided
    const itemsJson = formData.get("itemsJson") as string;
    let itemsData: Array<{
      locationStation: string;
      description: string;
      numberOfUnits: number;
      lengthM: number;
      widthM: number;
      heightDepthM: number;
      deductionQuantity: number;
      computedQuantity: number;
      unit: string;
      remarks?: string;
    }> = [];

    if (itemsJson) {
      try {
        itemsData = JSON.parse(itemsJson);
      } catch (err) {
        console.error("Error parsing itemsJson:", err);
      }
    }

    // Compute total quantity
    let totalQuantity = 0;
    if (itemsData.length > 0) {
      totalQuantity = itemsData.reduce((sum, item) => sum + Number(item.computedQuantity || 0), 0);
    } else {
      totalQuantity = parseFloat(formData.get("totalMeasuredQuantity") as string) || 0.0;
    }

    const totalValuationEtb = totalQuantity * contractRate;
    const sheetNo = await getNextMeasurementSheetNumber();

    const sheet = await prisma.siteMeasurementSheet.create({
      data: {
        sheetNo,
        formCode: "MODEL MS-01",
        docRef: "OF/TNT/CON/035",
        issueNo: "02 • 2026",
        projectId,
        subcontractorId: subcontractorId || undefined,
        date: dateStr ? new Date(dateStr) : new Date(),
        dateEth,
        chainageStation,
        structureElement,
        boqItemRef,
        itemDescription,
        unitOfMeasure,
        contractRate,
        totalMeasuredQuantity: totalQuantity,
        totalValuationEtb,
        status,
        ipcRef,
        contractorQuantitySurveyor,
        consultantEngineerName,
        consultantFirm,
        subcontractorRepresentative,
        projectManager,
        remarks,
        items: {
          create: itemsData.map((it) => ({
            locationStation: it.locationStation || chainageStation,
            description: it.description || structureElement,
            numberOfUnits: it.numberOfUnits || 1,
            lengthM: it.lengthM || 0,
            widthM: it.widthM || 0,
            heightDepthM: it.heightDepthM || 0,
            deductionQuantity: it.deductionQuantity || 0,
            computedQuantity: it.computedQuantity || 0,
            unit: it.unit || unitOfMeasure,
            remarks: it.remarks || null,
          })),
        },
      },
    });

    revalidatePath("/projects/measurements");
    return { success: true, sheetId: sheet.id, sheetNo: sheet.sheetNo };
  } catch (error: any) {
    console.error("Failed to create site measurement sheet:", error);
    return { success: false, error: error.message || "Failed to create measurement sheet." };
  }
}

export async function updateMeasurementStatus(formData: FormData) {
  try {
    const id = formData.get("id") as string;
    const status = formData.get("status") as string;
    const ipcRef = (formData.get("ipcRef") as string)?.trim() || null;
    const consultantEngineerName = (formData.get("consultantEngineerName") as string)?.trim() || undefined;
    const remarks = (formData.get("remarks") as string)?.trim() || undefined;

    if (!id || !status) {
      return { success: false, error: "Measurement Sheet ID and Status are required." };
    }

    await prisma.siteMeasurementSheet.update({
      where: { id },
      data: {
        status,
        ipcRef: status === "INCORPORATED_IN_IPC" ? ipcRef : undefined,
        consultantEngineerName,
        remarks,
      },
    });

    revalidatePath("/projects/measurements");
    return { success: true };
  } catch (error: any) {
    console.error("Failed to update measurement status:", error);
    return { success: false, error: error.message || "Failed to update measurement status." };
  }
}

export async function deleteSiteMeasurementSheet(id: string) {
  try {
    await prisma.siteMeasurementSheet.delete({
      where: { id },
    });

    revalidatePath("/projects/measurements");
    return { success: true };
  } catch (error: any) {
    console.error("Failed to delete measurement sheet:", error);
    return { success: false, error: error.message || "Failed to delete measurement sheet." };
  }
}

"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { requireProjectTaskAccess } from "@/lib/projectAccess";
import { validateFormData, CreateSiteMeasurementSheetSchema } from "@/lib/validation";
import { generateDocumentSecurityHash } from "@/lib/documentSecurity";

export async function getNextMeasurementSheetNumber(): Promise<string> {
  const currentYear = new Date().getFullYear();
  const count = await prisma.siteMeasurementSheet.count();
  const nextSeq = String(count + 1).padStart(4, "0");
  return `MS-${currentYear}-${nextSeq}`;
}

export async function createSiteMeasurementSheet(formData: FormData) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return { success: false, error: "Unauthorized: Active session required to generate measurement sheet." };
    }

    const vResult = validateFormData(CreateSiteMeasurementSheetSchema, formData);
    if (!vResult.success) {
      return { success: false, error: vResult.error };
    }

    const {
      projectId,
      subcontractorId,
      date: dateStr,
      dateEth,
      chainageStation,
      structureElement,
      boqItemRef,
      itemDescription,
      unitOfMeasure,
      contractRate,
      status,
      ipcRef,
      contractorQuantitySurveyor,
      consultantEngineerName,
      consultantFirm,
      subcontractorRepresentative,
      projectManager,
      remarks,
    } = vResult.data;

    const userId = (session.user as any).id;
    if (userId && projectId) {
      const accessCheck = await requireProjectTaskAccess(
        userId,
        projectId,
        "MEASUREMENTS"
      );
      if (!accessCheck.allowed) {
        return {
          success: false,
          error:
            accessCheck.message ||
            "Access Restricted: You are not authorized to conduct Joint Measurements for this project.",
        };
      }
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
    const sheetDate = new Date(dateStr);

    // Compute cryptographic SHA-256 security hash
    const sec = generateDocumentSecurityHash({
      referenceNumber: sheetNo,
      documentType: "MODEL_MS_01",
      title: structureElement,
      department: "SITE_QUANTITY_SURVEYING",
      issueDate: sheetDate,
      totalValuation: totalValuationEtb,
      projectId,
    });

    const sheet = await prisma.siteMeasurementSheet.create({
      data: {
        sheetNo,
        formCode: "MODEL MS-01",
        docRef: "OF/AGA/CON/035",
        issueNo: "02 • 2026",
        projectId,
        subcontractorId: subcontractorId || undefined,
        date: sheetDate,
        dateEth,
        chainageStation,
        structureElement,
        boqItemRef,
        itemDescription,
        unitOfMeasure,
        contractRate,
        totalMeasuredQuantity: totalQuantity,
        totalValuationEtb,
        status: status || "JOINT_VERIFICATION",
        ipcRef,
        contractorQuantitySurveyor: contractorQuantitySurveyor || "Lead Site QS Engineer",
        consultantEngineerName,
        consultantFirm,
        subcontractorRepresentative,
        projectManager: projectManager || "Resident Project Manager",
        remarks,
        securityHash: sec.sha256Hash,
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

    await prisma.auditLog.create({
      data: {
        action: "CREATE_MEASUREMENT_SHEET",
        entity: "SiteMeasurementSheet",
        entityId: sheet.id,
        changes: {
          sheetNo,
          boqItemRef,
          totalMeasuredQuantity: totalQuantity,
          totalValuationEtb,
          securityToken: sec.securityToken,
          sha256Hash: sec.sha256Hash,
          performedBy: (session.user as any)?.name || "User",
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
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return { success: false, error: "Unauthorized: Active session required to endorse measurement." };
    }

    const id = formData.get("id") as string;
    const status = formData.get("status") as string;
    const ipcRef = (formData.get("ipcRef") as string)?.trim() || null;
    const consultantEngineerName = (formData.get("consultantEngineerName") as string)?.trim() || undefined;
    const remarks = (formData.get("remarks") as string)?.trim() || undefined;

    if (!id || !status) {
      return { success: false, error: "Measurement Sheet ID and Status are required." };
    }

    const current = await prisma.siteMeasurementSheet.findUnique({ where: { id } });
    if (!current) {
      return { success: false, error: "Measurement Sheet record not found." };
    }

    // Recompute security hash
    const sec = generateDocumentSecurityHash({
      referenceNumber: current.sheetNo,
      documentType: "MODEL_MS_01",
      title: current.structureElement,
      department: "SITE_QUANTITY_SURVEYING",
      issueDate: current.date,
      totalValuation: Number(current.totalValuationEtb),
      projectId: current.projectId,
    });

    await prisma.siteMeasurementSheet.update({
      where: { id },
      data: {
        status,
        ipcRef: status === "INCORPORATED_IN_IPC" ? ipcRef : undefined,
        consultantEngineerName,
        remarks,
        securityHash: sec.sha256Hash,
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "UPDATE_MEASUREMENT_STATUS",
        entity: "SiteMeasurementSheet",
        entityId: id,
        changes: {
          status,
          ipcRef,
          securityToken: sec.securityToken,
          performedBy: (session.user as any)?.name || "User",
        },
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
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return { success: false, error: "Unauthorized: Active session required to delete measurement sheet." };
    }

    const record = await prisma.siteMeasurementSheet.delete({
      where: { id },
    });

    await prisma.auditLog.create({
      data: {
        action: "DELETE_MEASUREMENT_SHEET",
        entity: "SiteMeasurementSheet",
        entityId: id,
        changes: {
          sheetNo: record.sheetNo,
          performedBy: (session.user as any)?.name || "User",
        },
      },
    });

    revalidatePath("/projects/measurements");
    return { success: true };
  } catch (error: any) {
    console.error("Failed to delete measurement sheet:", error);
    return { success: false, error: error.message || "Failed to delete measurement sheet." };
  }
}

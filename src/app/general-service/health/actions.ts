"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { validateFormData, LodgeMedicalClaimSchema } from "@/lib/validation";
import { requireModulePermission } from "@/lib/permissions";

export async function lodgeMedicalClaim(formData: FormData): Promise<{ success: boolean; message?: string }> {
  try {
    const authCheck = await requireModulePermission(undefined, "GENERAL_SERVICE", "CREATE");
    if (!authCheck.allowed) {
      return { success: false, message: authCheck.message || "Unauthorized to lodge medical claim." };
    }

    const vResult = validateFormData(LodgeMedicalClaimSchema, formData);
    if (!vResult.success) {
      return { success: false, message: vResult.error };
    }

    const { employeeId, facilityId, claimType, description, amountClaimed, incidentDate: incidentDateStr } = vResult.data;
    const incidentDate = new Date(incidentDateStr);
    const claimNumber = `CLM-${Date.now().toString().slice(-6)}`;

    const claim = await prisma.medicalClaim.create({
      data: {
        claimNumber,
        employeeId,
        facilityId,
        claimType,
        description,
        amountClaimed,
        incidentDate,
        status: "SUBMITTED",
      },
      include: {
        employee: true,
        facility: true,
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "LODGE_MEDICAL_CLAIM",
        entity: "MedicalClaim",
        entityId: claim.id,
        changes: {
          claimNumber,
          employee: `${claim.employee.firstName} ${claim.employee.lastName}`,
          facility: claim.facility.name,
          amountClaimed,
          claimType,
        },
      },
    });

    revalidatePath("/general-service/health");
    return { success: true };
  } catch (error: any) {
    return { success: false, message: error?.message || "Failed to lodge medical claim." };
  }
}

export async function adjudicateMedicalClaim(formData: FormData): Promise<{ success: boolean; message?: string }> {
  try {
    const authCheck = await requireModulePermission(undefined, "GENERAL_SERVICE", "UPDATE");
    if (!authCheck.allowed) {
      return { success: false, message: authCheck.message || "Unauthorized to adjudicate medical claim." };
    }

    const claimId = formData.get("claimId") as string;
    const status = formData.get("status") as string;
    const amountApprovedStr = formData.get("amountApproved") as string;
    const notes = (formData.get("notes") as string)?.trim();

    if (!claimId || !status) {
      return { success: false, message: "Missing claim ID or decision status." };
    }

    const amountApproved = amountApprovedStr ? parseFloat(amountApprovedStr) : null;

    const claim = await prisma.medicalClaim.update({
      where: { id: claimId },
      data: {
        status,
        ...(amountApproved !== null ? { amountApproved } : {}),
      },
      include: { employee: true },
    });

    await prisma.auditLog.create({
      data: {
        action: "ADJUDICATE_MEDICAL_CLAIM",
        entity: "MedicalClaim",
        entityId: claim.id,
        changes: {
          claimNumber: claim.claimNumber,
          status,
          amountApproved,
          notes,
        },
      },
    });

    revalidatePath("/general-service/health");
    return { success: true };
  } catch (error: any) {
    return { success: false, message: error?.message || "Failed to adjudicate medical claim." };
  }
}

export async function deleteMedicalClaim(claimId: string): Promise<{ success: boolean; message?: string }> {
  try {
    const authCheck = await requireModulePermission(undefined, "GENERAL_SERVICE", "DELETE");
    if (!authCheck.allowed) {
      return { success: false, message: authCheck.message || "Unauthorized to delete medical claim." };
    }

    if (!claimId) {
      return { success: false, message: "Claim ID is required." };
    }

    const claim = await prisma.medicalClaim.delete({
      where: { id: claimId },
    });

    await prisma.auditLog.create({
      data: {
        action: "DELETE_MEDICAL_CLAIM",
        entity: "MedicalClaim",
        entityId: claim.id,
        changes: {
          claimNumber: claim.claimNumber,
          amountClaimed: Number(claim.amountClaimed),
        },
      },
    });

    revalidatePath("/general-service/health");
    return { success: true };
  } catch (error: any) {
    return { success: false, message: error?.message || "Failed to delete medical claim." };
  }
}

export async function registerHealthFacility(formData: FormData): Promise<{ success: boolean; message?: string }> {
  try {
    const authCheck = await requireModulePermission(undefined, "GENERAL_SERVICE", "CREATE");
    if (!authCheck.allowed) {
      return { success: false, message: authCheck.message || "Unauthorized to register health facility." };
    }

    const facilityCode = (formData.get("facilityCode") as string)?.trim().toUpperCase();
    const name = (formData.get("name") as string)?.trim();
    const type = (formData.get("type") as string) || "HOSPITAL";
    const location = (formData.get("location") as string)?.trim();
    const contactNumber = (formData.get("contactNumber") as string)?.trim() || null;

    if (!facilityCode || !name || !location) {
      return { success: false, message: "Missing required healthcare facility details." };
    }

    const facility = await prisma.healthFacility.create({
      data: {
        facilityCode,
        name,
        type,
        location,
        contactNumber,
        status: "APPROVED",
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "REGISTER_HEALTH_FACILITY",
        entity: "HealthFacility",
        entityId: facility.id,
        changes: { facilityCode, name, type, location },
      },
    });

    revalidatePath("/general-service/health");
    return { success: true };
  } catch (error: any) {
    return { success: false, message: error?.message || "Failed to register healthcare facility." };
  }
}

export async function deleteHealthFacility(facilityId: string): Promise<{ success: boolean; message?: string }> {
  try {
    const authCheck = await requireModulePermission(undefined, "GENERAL_SERVICE", "DELETE");
    if (!authCheck.allowed) {
      return { success: false, message: authCheck.message || "Unauthorized to delete health facility." };
    }

    if (!facilityId) {
      return { success: false, message: "Facility ID is required." };
    }

    const linkedClaimsCount = await prisma.medicalClaim.count({
      where: { facilityId },
    });

    if (linkedClaimsCount > 0) {
      return {
        success: false,
        message: `Cannot delete health facility: ${linkedClaimsCount} medical claim(s) are linked to it.`,
      };
    }

    const facility = await prisma.healthFacility.delete({
      where: { id: facilityId },
    });

    await prisma.auditLog.create({
      data: {
        action: "DELETE_HEALTH_FACILITY",
        entity: "HealthFacility",
        entityId: facility.id,
        changes: {
          facilityCode: facility.facilityCode,
          name: facility.name,
        },
      },
    });

    revalidatePath("/general-service/health");
    return { success: true };
  } catch (error: any) {
    return { success: false, message: error?.message || "Failed to delete healthcare facility." };
  }
}

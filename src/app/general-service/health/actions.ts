"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { validateFormData, LodgeMedicalClaimSchema } from "@/lib/validation";

export async function lodgeMedicalClaim(formData: FormData): Promise<{ success: boolean; message?: string }> {
  try {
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

export async function registerHealthFacility(formData: FormData): Promise<{ success: boolean; message?: string }> {
  try {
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

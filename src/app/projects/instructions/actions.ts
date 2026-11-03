"use server";

import { prisma } from "@/lib/prisma";
import { CreateSiteInstructionSchema, UpdateSiteInstructionSchema } from "@/lib/validation";
import { revalidatePath } from "next/cache";
import crypto from "crypto";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { requireModulePermission } from "@/lib/permissions";
import { checkUserProjectAccess } from "@/lib/projectAccess";

export async function getNextSiteInstructionNumber(): Promise<string> {
  const currentYear = new Date().getFullYear();
  const prefix = `SI-${currentYear}-INST-`;

  const lastInstruction = await prisma.siteInstruction.findFirst({
    where: {
      instructionNo: {
        startsWith: prefix,
      },
    },
    orderBy: {
      instructionNo: "desc",
    },
  });

  if (!lastInstruction) {
    return `${prefix}0001`;
  }

  const parts = lastInstruction.instructionNo.split("-");
  const lastSeq = parseInt(parts[parts.length - 1], 10);
  const nextSeq = isNaN(lastSeq) ? 1 : lastSeq + 1;

  return `${prefix}${String(nextSeq).padStart(4, "0")}`;
}

export async function createSiteInstruction(formData: FormData) {
  try {
    const perm = await requireModulePermission(undefined, "PROJECTS", "CREATE", "PRJ_CONTRACT_COMM");
    if (!perm.allowed) {
      return { success: false, error: perm.message || "Permission Denied: Unauthorized to issue site instructions." };
    }

    const session = await getServerSession(authOptions);

    const rawData = {
      projectId: formData.get("projectId") as string,
      contractId: (formData.get("contractId") as string) || undefined,
      title: formData.get("title") as string,
      instructionType: formData.get("instructionType") as string,
      priority: formData.get("priority") as string,
      issuanceDate: formData.get("issuanceDate") as string,
      issuanceDateEth: (formData.get("issuanceDateEth") as string) || undefined,
      complianceDeadline: (formData.get("complianceDeadline") as string) || undefined,
      statutoryConfirmation2Day: (formData.get("statutoryConfirmation2Day") as string) || undefined,
      isOralConfirmation: formData.get("isOralConfirmation"),
      locationChainage: formData.get("locationChainage") as string,
      structureElement: formData.get("structureElement") as string,
      drawingReferences: (formData.get("drawingReferences") as string) || undefined,
      instructionDetails: formData.get("instructionDetails") as string,
      costImpactType: formData.get("costImpactType") as string,
      estimatedCostImpact: formData.get("estimatedCostImpact") as string,
      timeImpactType: formData.get("timeImpactType") as string,
      estimatedDelayDays: formData.get("estimatedDelayDays") as string,
      status: (formData.get("status") as string) || "ISSUED",
      linkedVariationOrderRef: (formData.get("linkedVariationOrderRef") as string) || undefined,
      linkedClaimRef: (formData.get("linkedClaimRef") as string) || undefined,
      issuingEngineer: (formData.get("issuingEngineer") as string) || undefined,
      supervisingFirm: (formData.get("supervisingFirm") as string) || undefined,
      contractorRepresentative: (formData.get("contractorRepresentative") as string) || undefined,
      qaQcInspector: (formData.get("qaQcInspector") as string) || undefined,
      commercialQsReviewer: (formData.get("commercialQsReviewer") as string) || undefined,
      acknowledgmentRemarks: (formData.get("acknowledgmentRemarks") as string) || undefined,
      completionNotes: (formData.get("completionNotes") as string) || undefined,
    };

    const actorId = (session?.user as any)?.id || perm.userId;
    if (actorId && rawData.projectId) {
      const accessCheck = await checkUserProjectAccess(actorId, rawData.projectId);
      if (!accessCheck.allowed) {
        return {
          success: false,
          error: accessCheck.message || "Access Restricted: You are not assigned to this project.",
        };
      }
    }

    const parsed = CreateSiteInstructionSchema.parse(rawData);
    const instructionNo = await getNextSiteInstructionNumber();

    // Cryptographic SHA-256 seal
    const securityPayload = `${instructionNo}:${parsed.projectId}:${parsed.instructionType}:${parsed.estimatedCostImpact}:${parsed.issuanceDate}`;
    const securityHash = crypto.createHash("sha256").update(securityPayload).digest("hex");

    const newInstruction = await prisma.siteInstruction.create({
      data: {
        instructionNo,
        formCode: "MODEL SI-01",
        docRef: "OF/AGA/CON/048",
        issueNo: "01 • 2026",
        title: parsed.title,
        instructionType: parsed.instructionType,
        priority: parsed.priority,
        issuanceDate: new Date(parsed.issuanceDate),
        issuanceDateEth: parsed.issuanceDateEth,
        complianceDeadline: parsed.complianceDeadline ? new Date(parsed.complianceDeadline) : null,
        statutoryConfirmation2Day: parsed.statutoryConfirmation2Day ? new Date(parsed.statutoryConfirmation2Day) : null,
        isOralConfirmation: parsed.isOralConfirmation,
        locationChainage: parsed.locationChainage,
        structureElement: parsed.structureElement,
        drawingReferences: parsed.drawingReferences,
        instructionDetails: parsed.instructionDetails,
        costImpactType: parsed.costImpactType,
        estimatedCostImpact: parsed.estimatedCostImpact,
        timeImpactType: parsed.timeImpactType,
        estimatedDelayDays: parsed.estimatedDelayDays,
        status: parsed.status || "ISSUED",
        linkedVariationOrderRef: parsed.linkedVariationOrderRef,
        linkedClaimRef: parsed.linkedClaimRef,
        issuingEngineer: parsed.issuingEngineer || "Eng. Fikru Haile (Resident Engineer / Consultant)",
        supervisingFirm: parsed.supervisingFirm || "Associated Engineering Consultants (AEC)",
        contractorRepresentative: parsed.contractorRepresentative || "Eng. Dawit Tadesse (Project Manager)",
        qaQcInspector: parsed.qaQcInspector || "Eng. Yared Tesfaye (Lead QA/QC Engineer)",
        commercialQsReviewer: parsed.commercialQsReviewer || "Ato Solomon Kebede (Senior Commercial QS)",
        acknowledgmentRemarks: parsed.acknowledgmentRemarks,
        completionNotes: parsed.completionNotes,
        securityHash,
        securityLevel: "RESTRICTED",
        projectId: parsed.projectId,
        contractId: parsed.contractId || null,
      },
    });

    // Audit log
    await prisma.auditLog.create({
      data: {
        action: "CREATE_SITE_INSTRUCTION",
        entity: "SiteInstruction",
        entityId: newInstruction.id,
        changes: {
          instructionNo: newInstruction.instructionNo,
          title: newInstruction.title,
          type: newInstruction.instructionType,
          priority: newInstruction.priority,
          costImpact: Number(newInstruction.estimatedCostImpact || 0),
          timeImpactDays: newInstruction.estimatedDelayDays,
        },
        userId: session?.user?.id || (perm as any).userId || null,
      },
    });

    revalidatePath("/projects/instructions");
    revalidatePath("/projects");
    return { success: true, instruction: newInstruction };
  } catch (error: any) {
    console.error("Failed to create site instruction:", error);
    return { success: false, error: error.message || "Failed to create site instruction." };
  }
}

export async function updateSiteInstruction(formData: FormData) {
  try {
    const perm = await requireModulePermission(undefined, "PROJECTS", "UPDATE", "PRJ_CONTRACT_COMM");
    if (!perm.allowed) {
      return { success: false, error: perm.message || "Permission Denied: Unauthorized to edit site instructions." };
    }

    const session = await getServerSession(authOptions);

    const rawData = {
      id: formData.get("id") as string,
      projectId: formData.get("projectId") as string,
      contractId: (formData.get("contractId") as string) || undefined,
      title: formData.get("title") as string,
      instructionType: formData.get("instructionType") as string,
      priority: formData.get("priority") as string,
      issuanceDate: formData.get("issuanceDate") as string,
      issuanceDateEth: (formData.get("issuanceDateEth") as string) || undefined,
      complianceDeadline: (formData.get("complianceDeadline") as string) || undefined,
      statutoryConfirmation2Day: (formData.get("statutoryConfirmation2Day") as string) || undefined,
      isOralConfirmation: formData.get("isOralConfirmation"),
      locationChainage: formData.get("locationChainage") as string,
      structureElement: formData.get("structureElement") as string,
      drawingReferences: (formData.get("drawingReferences") as string) || undefined,
      instructionDetails: formData.get("instructionDetails") as string,
      costImpactType: formData.get("costImpactType") as string,
      estimatedCostImpact: formData.get("estimatedCostImpact") as string,
      timeImpactType: formData.get("timeImpactType") as string,
      estimatedDelayDays: formData.get("estimatedDelayDays") as string,
      status: (formData.get("status") as string) || "ISSUED",
      linkedVariationOrderRef: (formData.get("linkedVariationOrderRef") as string) || undefined,
      linkedClaimRef: (formData.get("linkedClaimRef") as string) || undefined,
      issuingEngineer: (formData.get("issuingEngineer") as string) || undefined,
      supervisingFirm: (formData.get("supervisingFirm") as string) || undefined,
      contractorRepresentative: (formData.get("contractorRepresentative") as string) || undefined,
      qaQcInspector: (formData.get("qaQcInspector") as string) || undefined,
      commercialQsReviewer: (formData.get("commercialQsReviewer") as string) || undefined,
      acknowledgmentRemarks: (formData.get("acknowledgmentRemarks") as string) || undefined,
      completionNotes: (formData.get("completionNotes") as string) || undefined,
    };

    const parsed = UpdateSiteInstructionSchema.parse(rawData);

    const existing = await prisma.siteInstruction.findUnique({
      where: { id: parsed.id },
    });
    if (!existing) {
      return { success: false, error: "Site instruction not found." };
    }

    const actorId = (session?.user as any)?.id || perm.userId;
    if (actorId) {
      const accessCheck = await checkUserProjectAccess(actorId, existing.projectId);
      if (!accessCheck.allowed) {
        return { success: false, error: accessCheck.message || "Access Restricted: You are not assigned to this project." };
      }
      if (parsed.projectId !== existing.projectId) {
        const targetAccess = await checkUserProjectAccess(actorId, parsed.projectId);
        if (!targetAccess.allowed) {
          return { success: false, error: targetAccess.message || "Access Restricted: You are not assigned to target project." };
        }
      }
    }

    const updated = await prisma.siteInstruction.update({
      where: { id: parsed.id },
      data: {
        projectId: parsed.projectId,
        contractId: parsed.contractId || null,
        title: parsed.title,
        instructionType: parsed.instructionType,
        priority: parsed.priority,
        issuanceDate: new Date(parsed.issuanceDate),
        issuanceDateEth: parsed.issuanceDateEth,
        complianceDeadline: parsed.complianceDeadline ? new Date(parsed.complianceDeadline) : null,
        statutoryConfirmation2Day: parsed.statutoryConfirmation2Day ? new Date(parsed.statutoryConfirmation2Day) : null,
        isOralConfirmation: parsed.isOralConfirmation,
        locationChainage: parsed.locationChainage,
        structureElement: parsed.structureElement,
        drawingReferences: parsed.drawingReferences,
        instructionDetails: parsed.instructionDetails,
        costImpactType: parsed.costImpactType,
        estimatedCostImpact: parsed.estimatedCostImpact,
        timeImpactType: parsed.timeImpactType,
        estimatedDelayDays: parsed.estimatedDelayDays,
        status: parsed.status || existing.status || "ISSUED",
        linkedVariationOrderRef: parsed.linkedVariationOrderRef,
        linkedClaimRef: parsed.linkedClaimRef,
        issuingEngineer: parsed.issuingEngineer || existing.issuingEngineer || "Eng. Fikru Haile (Resident Engineer / Consultant)",
        supervisingFirm: parsed.supervisingFirm || existing.supervisingFirm || "Associated Engineering Consultants (AEC)",
        contractorRepresentative: parsed.contractorRepresentative || existing.contractorRepresentative || "Eng. Dawit Tadesse (Project Manager)",
        qaQcInspector: parsed.qaQcInspector,
        commercialQsReviewer: parsed.commercialQsReviewer,
        acknowledgmentRemarks: parsed.acknowledgmentRemarks,
        completionNotes: parsed.completionNotes,
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "UPDATE_SITE_INSTRUCTION",
        entity: "SiteInstruction",
        entityId: updated.id,
        changes: {
          instructionNo: updated.instructionNo,
          title: updated.title,
          status: updated.status,
          costImpact: Number(updated.estimatedCostImpact || 0),
          timeImpactDays: updated.estimatedDelayDays,
        },
        userId: session?.user?.id || (perm as any).userId || null,
      },
    });

    revalidatePath("/projects/instructions");
    revalidatePath("/projects");
    return { success: true, instruction: updated };
  } catch (error: any) {
    console.error("Failed to update site instruction:", error);
    return { success: false, error: error.message || "Failed to update site instruction." };
  }
}

export async function updateSiteInstructionStatus(
  id: string,
  status: string,
  extra?: {
    acknowledgmentRemarks?: string;
    completionNotes?: string;
    inspectedBy?: string;
    inspectedAt?: string;
    linkedVariationOrderRef?: string;
    linkedClaimRef?: string;
  }
) {
  try {
    const perm = await requireModulePermission(undefined, "PROJECTS", "UPDATE", "PRJ_CONTRACT_COMM");
    if (!perm.allowed) {
      return { success: false, error: perm.message || "Permission Denied: Unauthorized to update instruction status." };
    }

    const session = await getServerSession(authOptions);

    const existing = await prisma.siteInstruction.findUnique({
      where: { id },
    });
    if (!existing) {
      return { success: false, error: "Site instruction not found." };
    }

    const actorId = (session?.user as any)?.id || perm.userId;
    if (actorId && existing.projectId) {
      const accessCheck = await checkUserProjectAccess(actorId, existing.projectId);
      if (!accessCheck.allowed) {
        return { success: false, error: accessCheck.message || "Access Restricted: You are not assigned to this project." };
      }
    }

    const updateData: any = {
      status,
    };

    if (extra?.acknowledgmentRemarks) {
      updateData.acknowledgmentRemarks = extra.acknowledgmentRemarks;
      updateData.acknowledgedAt = new Date();
    }
    if (extra?.completionNotes) {
      updateData.completionNotes = extra.completionNotes;
    }
    if (extra?.inspectedBy) {
      updateData.inspectedBy = extra.inspectedBy;
      updateData.inspectedAt = extra.inspectedAt ? new Date(extra.inspectedAt) : new Date();
    }
    if (extra?.linkedVariationOrderRef) {
      updateData.linkedVariationOrderRef = extra.linkedVariationOrderRef;
    }
    if (extra?.linkedClaimRef) {
      updateData.linkedClaimRef = extra.linkedClaimRef;
    }

    const updated = await prisma.siteInstruction.update({
      where: { id },
      data: updateData,
    });

    await prisma.auditLog.create({
      data: {
        action: "UPDATE_SITE_INSTRUCTION_STATUS",
        entity: "SiteInstruction",
        entityId: id,
        changes: { newStatus: status, ...extra },
        userId: session?.user?.id || (perm as any).userId || null,
      },
    });

    revalidatePath("/projects/instructions");
    return { success: true, instruction: updated };
  } catch (error: any) {
    console.error("Failed to update site instruction status:", error);
    return { success: false, error: error.message || "Failed to update status." };
  }
}

export async function deleteSiteInstruction(id: string) {
  try {
    const perm = await requireModulePermission(undefined, "PROJECTS", "DELETE", "PRJ_CONTRACT_COMM");
    if (!perm.allowed) {
      return { success: false, error: perm.message || "Permission Denied: Unauthorized to delete site instruction." };
    }

    const session = await getServerSession(authOptions);

    const instruction = await prisma.siteInstruction.findUnique({
      where: { id },
    });

    if (!instruction) {
      return { success: false, error: "Site instruction not found." };
    }

    const actorId = (session?.user as any)?.id || perm.userId;
    if (actorId && instruction.projectId) {
      const accessCheck = await checkUserProjectAccess(actorId, instruction.projectId);
      if (!accessCheck.allowed) {
        return { success: false, error: accessCheck.message || "Access Restricted: You are not assigned to this project." };
      }
    }

    await prisma.siteInstruction.delete({
      where: { id },
    });

    await prisma.auditLog.create({
      data: {
        action: "DELETE_SITE_INSTRUCTION",
        entity: "SiteInstruction",
        entityId: id,
        changes: { instructionNo: instruction.instructionNo, title: instruction.title },
        userId: session?.user?.id || (perm as any).userId || null,
      },
    });

    revalidatePath("/projects/instructions");
    return { success: true };
  } catch (error: any) {
    console.error("Failed to delete site instruction:", error);
    return { success: false, error: error.message || "Failed to delete site instruction." };
  }
}

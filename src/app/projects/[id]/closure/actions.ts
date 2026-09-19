"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";

export async function initiateProjectClosure(formData: FormData): Promise<{ success: boolean; message?: string }> {
  try {
    const projectId = (formData.get("projectId") as string)?.trim();
    const retentionTotalAmountStr = formData.get("retentionTotalAmount") as string;
    const dlpDurationMonthsStr = formData.get("dlpDurationMonths") as string;
    const engineerSignOff = (formData.get("engineerSignOff") as string)?.trim() || null;
    const clientSignOff = (formData.get("clientSignOff") as string)?.trim() || null;
    const contractorSignOff = (formData.get("contractorSignOff") as string)?.trim() || null;
    const snagRemarks = (formData.get("snagRemarks") as string)?.trim() || null;

    if (!projectId) {
      return { success: false, message: "Project ID is required." };
    }

    const project = await prisma.project.findUnique({
      where: { id: projectId },
      include: { closure: true },
    });

    if (!project) {
      return { success: false, message: "Target project not found." };
    }

    const retentionTotalAmount = retentionTotalAmountStr ? parseFloat(retentionTotalAmountStr) : (project.budget ? Number(project.budget) * 0.05 : 0);
    const dlpDurationMonths = dlpDurationMonthsStr ? parseInt(dlpDurationMonthsStr, 10) : 12;

    const closure = await prisma.projectClosure.upsert({
      where: { projectId },
      create: {
        projectId,
        retentionTotalAmount,
        dlpDurationMonths,
        engineerSignOff,
        clientSignOff,
        contractorSignOff,
        snagRemarks,
        closureStatus: "IN_PROGRESS",
        demobilizationStatus: "PENDING",
      },
      update: {
        retentionTotalAmount,
        dlpDurationMonths,
        engineerSignOff,
        clientSignOff,
        contractorSignOff,
        snagRemarks,
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "INITIATE_PROJECT_CLOSURE",
        entity: "ProjectClosure",
        entityId: closure.id,
        changes: {
          projectId,
          projectName: project.name,
          retentionTotalAmount,
          dlpDurationMonths,
          engineerSignOff,
          clientSignOff,
        },
      },
    });

    revalidatePath(`/projects/${projectId}/closure`);
    revalidatePath(`/projects/${projectId}`);
    return { success: true, message: "Project closure workflow initialized successfully." };
  } catch (error: any) {
    console.error("Error initiating project closure:", error);
    return { success: false, message: error.message || "Failed to initiate project closure." };
  }
}

export async function issueSubstantialCompletion(formData: FormData): Promise<{ success: boolean; message?: string }> {
  try {
    const projectId = (formData.get("projectId") as string)?.trim();
    const takingOverCertNo = (formData.get("takingOverCertNo") as string)?.trim();
    const substantialDateStr = formData.get("substantialDate") as string;
    const asBuiltDrawingUrl = (formData.get("asBuiltDrawingUrl") as string)?.trim() || null;
    const engineerSignOff = (formData.get("engineerSignOff") as string)?.trim() || null;
    const clientSignOff = (formData.get("clientSignOff") as string)?.trim() || null;
    const releaseFirstRetention = formData.get("releaseFirstRetention") === "true" || formData.get("releaseFirstRetention") === "on";

    if (!projectId || !takingOverCertNo || !substantialDateStr) {
      return { success: false, message: "Certificate Number and Substantial Completion Date are required." };
    }

    const substantialDate = new Date(substantialDateStr);

    const closure = await prisma.projectClosure.upsert({
      where: { projectId },
      create: {
        projectId,
        takingOverCertNo,
        substantialDate,
        handoverDate: substantialDate,
        asBuiltDrawingUrl,
        engineerSignOff,
        clientSignOff,
        retentionFirstHalf: releaseFirstRetention,
        closureStatus: "SUBSTANTIAL_COMPLETION",
        demobilizationStatus: "IN_PROGRESS",
      },
      update: {
        takingOverCertNo,
        substantialDate,
        handoverDate: substantialDate,
        asBuiltDrawingUrl: asBuiltDrawingUrl || undefined,
        engineerSignOff: engineerSignOff || undefined,
        clientSignOff: clientSignOff || undefined,
        retentionFirstHalf: releaseFirstRetention,
        closureStatus: "SUBSTANTIAL_COMPLETION",
        demobilizationStatus: "IN_PROGRESS",
      },
      include: { project: true },
    });

    await prisma.auditLog.create({
      data: {
        action: "ISSUE_SUBSTANTIAL_COMPLETION",
        entity: "ProjectClosure",
        entityId: closure.id,
        changes: {
          takingOverCertNo,
          substantialDate: substantialDate.toISOString(),
          projectName: closure.project.name,
          retentionFirstHalfReleased: releaseFirstRetention,
          retentionFirstHalfAmount: Number(closure.retentionTotalAmount) * 0.5,
          fidicClause: "Clause 10.1 & Clause 14.9 (50% Retention Release)",
        },
      },
    });

    revalidatePath(`/projects/${projectId}/closure`);
    revalidatePath(`/projects/${projectId}`);
    return { success: true, message: `Substantial Completion Certificate ${takingOverCertNo} issued successfully.` };
  } catch (error: any) {
    console.error("Error issuing substantial completion:", error);
    return { success: false, message: error.message || "Failed to issue substantial completion." };
  }
}

export async function addSnagItem(formData: FormData): Promise<{ success: boolean; message?: string }> {
  try {
    const closureId = (formData.get("closureId") as string)?.trim();
    const projectId = (formData.get("projectId") as string)?.trim();
    const description = (formData.get("description") as string)?.trim();
    const location = (formData.get("location") as string)?.trim();
    const tradeCategory = (formData.get("tradeCategory") as string) || "CIVIL";
    const priority = (formData.get("priority") as string) || "MEDIUM";
    const responsibleParty = (formData.get("responsibleParty") as string)?.trim() || null;
    const dueDateStr = formData.get("dueDate") as string;
    const engineerNotes = (formData.get("engineerNotes") as string)?.trim() || null;

    if (!closureId || !description || !location) {
      return { success: false, message: "Description and specific location are mandatory." };
    }

    const count = await prisma.snagItem.count({
      where: { closureId },
    });

    const snagItem = await prisma.snagItem.create({
      data: {
        closureId,
        itemNo: count + 1,
        description,
        location,
        tradeCategory,
        priority,
        status: "OPEN",
        responsibleParty,
        dueDate: dueDateStr ? new Date(dueDateStr) : null,
        engineerNotes,
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "ADD_SNAG_ITEM",
        entity: "SnagItem",
        entityId: snagItem.id,
        changes: {
          itemNo: snagItem.itemNo,
          tradeCategory,
          priority,
          location,
          description,
        },
      },
    });

    if (projectId) {
      revalidatePath(`/projects/${projectId}/closure`);
    }
    return { success: true, message: `Snag Item #${snagItem.itemNo} registered successfully.` };
  } catch (error: any) {
    console.error("Error adding snag item:", error);
    return { success: false, message: error.message || "Failed to add snag item." };
  }
}

export async function updateSnagItemStatus(
  snagId: string,
  newStatus: "OPEN" | "IN_PROGRESS" | "RECTIFIED" | "VERIFIED",
  projectId?: string,
  engineerNotes?: string
): Promise<{ success: boolean; message?: string }> {
  try {
    const existing = await prisma.snagItem.findUnique({
      where: { id: snagId },
      include: { closure: true },
    });

    if (!existing) {
      return { success: false, message: "Snag item not found." };
    }

    const isResolved = newStatus === "RECTIFIED" || newStatus === "VERIFIED";

    const updated = await prisma.snagItem.update({
      where: { id: snagId },
      data: {
        status: newStatus,
        rectifiedDate: isResolved ? (existing.rectifiedDate || new Date()) : null,
        engineerNotes: engineerNotes !== undefined ? engineerNotes : existing.engineerNotes,
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "UPDATE_SNAG_STATUS",
        entity: "SnagItem",
        entityId: snagId,
        changes: {
          itemNo: updated.itemNo,
          previousStatus: existing.status,
          newStatus,
          notes: engineerNotes,
        },
      },
    });

    const targetProject = projectId || existing.closure.projectId;
    revalidatePath(`/projects/${targetProject}/closure`);
    return { success: true, message: `Snag #${updated.itemNo} updated to ${newStatus}.` };
  } catch (error: any) {
    console.error("Error updating snag item:", error);
    return { success: false, message: error.message || "Failed to update snag item." };
  }
}

export async function deleteSnagItem(snagId: string, projectId: string): Promise<{ success: boolean; message?: string }> {
  try {
    const snag = await prisma.snagItem.delete({
      where: { id: snagId },
    });

    await prisma.auditLog.create({
      data: {
        action: "DELETE_SNAG_ITEM",
        entity: "SnagItem",
        entityId: snagId,
        changes: {
          itemNo: snag.itemNo,
          description: snag.description,
        },
      },
    });

    revalidatePath(`/projects/${projectId}/closure`);
    return { success: true, message: `Snag #${snag.itemNo} removed.` };
  } catch (error: any) {
    console.error("Error deleting snag item:", error);
    return { success: false, message: error.message || "Failed to delete snag item." };
  }
}

export async function releaseRetentionHalf(
  closureId: string,
  half: 1 | 2,
  projectId: string
): Promise<{ success: boolean; message?: string }> {
  try {
    const closure = await prisma.projectClosure.findUnique({
      where: { id: closureId },
      include: { snagItems: true, project: true },
    });

    if (!closure) {
      return { success: false, message: "Project closure record not found." };
    }

    if (half === 2) {
      const openSnags = closure.snagItems.filter((s) => s.status === "OPEN" || s.status === "IN_PROGRESS");
      if (openSnags.length > 0) {
        return {
          success: false,
          message: `Cannot release 2nd half retention: ${openSnags.length} unresolved snag item(s) remain.`,
        };
      }
    }

    const updated = await prisma.projectClosure.update({
      where: { id: closureId },
      data: {
        retentionFirstHalf: half === 1 ? true : closure.retentionFirstHalf,
        retentionSecondHalf: half === 2 ? true : closure.retentionSecondHalf,
      },
    });

    const amount = Number(updated.retentionTotalAmount) * 0.5;

    await prisma.auditLog.create({
      data: {
        action: `RELEASE_RETENTION_TRANCHE_${half}`,
        entity: "ProjectClosure",
        entityId: closureId,
        changes: {
          projectName: closure.project.name,
          tranche: `${half === 1 ? "1st 50% (TOC/Substantial Completion)" : "2nd 50% (Final Acceptance/DLC)"}`,
          releasedAmount: amount,
          statutoryClause: half === 1 ? "FIDIC Clause 14.9 Tranche 1" : "FIDIC Clause 14.9 Tranche 2 & PPPA Final Handover",
        },
      },
    });

    revalidatePath(`/projects/${projectId}/closure`);
    return { success: true, message: `Retention tranche ${half} (ETB ${amount.toLocaleString()}) released successfully.` };
  } catch (error: any) {
    console.error("Error releasing retention:", error);
    return { success: false, message: error.message || "Failed to release retention guarantee." };
  }
}

export async function updateDemobilizationStatus(formData: FormData): Promise<{ success: boolean; message?: string }> {
  try {
    const closureId = (formData.get("closureId") as string)?.trim();
    const projectId = (formData.get("projectId") as string)?.trim();
    const demobilizationStatus = (formData.get("demobilizationStatus") as string) || "PENDING";
    const asBuiltDrawingUrl = (formData.get("asBuiltDrawingUrl") as string)?.trim() || null;
    const handoverDateStr = formData.get("handoverDate") as string;

    if (!closureId) {
      return { success: false, message: "Closure ID is required." };
    }

    await prisma.projectClosure.update({
      where: { id: closureId },
      data: {
        demobilizationStatus,
        asBuiltDrawingUrl: asBuiltDrawingUrl || undefined,
        handoverDate: handoverDateStr ? new Date(handoverDateStr) : undefined,
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "UPDATE_DEMOBILIZATION",
        entity: "ProjectClosure",
        entityId: closureId,
        changes: {
          demobilizationStatus,
          asBuiltDrawingUrl,
        },
      },
    });

    if (projectId) {
      revalidatePath(`/projects/${projectId}/closure`);
    }
    return { success: true, message: `Demobilization status updated to ${demobilizationStatus}.` };
  } catch (error: any) {
    console.error("Error updating demobilization:", error);
    return { success: false, message: error.message || "Failed to update demobilization status." };
  }
}

export async function issueFinalAcceptance(formData: FormData): Promise<{ success: boolean; message?: string }> {
  try {
    const closureId = (formData.get("closureId") as string)?.trim();
    const projectId = (formData.get("projectId") as string)?.trim();
    const finalAcceptanceDateStr = formData.get("finalAcceptanceDate") as string;
    const clientSignOff = (formData.get("clientSignOff") as string)?.trim();
    const engineerSignOff = (formData.get("engineerSignOff") as string)?.trim();
    const releaseSecondRetention = formData.get("releaseSecondRetention") === "true" || formData.get("releaseSecondRetention") === "on";

    if (!closureId || !projectId || !finalAcceptanceDateStr) {
      return { success: false, message: "Final acceptance date is required." };
    }

    const closure = await prisma.projectClosure.findUnique({
      where: { id: closureId },
      include: { snagItems: true, project: true },
    });

    if (!closure) {
      return { success: false, message: "Project closure record not found." };
    }

    const openCritical = closure.snagItems.filter(
      (s) => (s.status === "OPEN" || s.status === "IN_PROGRESS") && (s.priority === "CRITICAL" || s.priority === "HIGH")
    );

    if (openCritical.length > 0) {
      return {
        success: false,
        message: `Final Acceptance blocked: ${openCritical.length} Critical or High priority snag item(s) are still unresolved.`,
      };
    }

    const finalAcceptanceDate = new Date(finalAcceptanceDateStr);

    await prisma.projectClosure.update({
      where: { id: closureId },
      data: {
        finalAcceptanceDate,
        clientAcceptance: true,
        clientSignOff: clientSignOff || closure.clientSignOff,
        engineerSignOff: engineerSignOff || closure.engineerSignOff,
        closureStatus: "CLOSED",
        demobilizationStatus: "COMPLETED",
        retentionSecondHalf: releaseSecondRetention ? true : closure.retentionSecondHalf,
      },
    });

    await prisma.project.update({
      where: { id: projectId },
      data: {
        status: "COMPLETED",
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "ISSUE_FINAL_ACCEPTANCE_CERTIFICATE",
        entity: "ProjectClosure",
        entityId: closureId,
        changes: {
          projectName: closure.project.name,
          finalAcceptanceDate: finalAcceptanceDate.toISOString(),
          clientAcceptance: true,
          contractStatus: "COMPLETED_AND_CLOSED",
          retentionSecondHalfReleased: releaseSecondRetention,
          fidicClause: "FIDIC Red Book Clause 11.9 (Performance Certificate) & MoUI Handover",
        },
      },
    });

    revalidatePath(`/projects/${projectId}/closure`);
    revalidatePath(`/projects/${projectId}`);
    revalidatePath(`/projects`);
    return { success: true, message: "Final Acceptance Certificate issued! Project contract is officially CLOSED." };
  } catch (error: any) {
    console.error("Error issuing final acceptance:", error);
    return { success: false, message: error.message || "Failed to issue final acceptance." };
  }
}

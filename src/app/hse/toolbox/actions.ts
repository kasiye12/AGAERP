"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { requireModulePermission } from "@/lib/permissions";
import { requireProjectTaskAccess } from "@/lib/projectAccess";

export async function getNextTbtNumber(projectCode?: string) {
  try {
    const codeTag = projectCode ? projectCode.replace("PRJ-", "").split("-")[0] : "HQ";
    const count = await prisma.toolboxTalkRecord.count();
    return `TBT/${codeTag}/2026/${String(count + 1).padStart(4, "0")}`;
  } catch (error) {
    console.error("Error generating TBT number:", error);
    return `TBT/2026/0001`;
  }
}

export async function getNextHocReference() {
  try {
    const count = await prisma.hazardObservationCard.count();
    return `HOC/2026/${String(count + 1).padStart(4, "0")}`;
  } catch (error) {
    console.error("Error generating HOC reference:", error);
    return `HOC/2026/0001`;
  }
}

export async function getNextPpeAuditCode() {
  try {
    const count = await prisma.dailyPpeAudit.count();
    return `PPE-2026-${String(count + 1).padStart(4, "0")}`;
  } catch (error) {
    console.error("Error generating PPE audit code:", error);
    return `PPE-2026-0001`;
  }
}

export async function createToolboxTalkRecord(formData: {
  projectId: string;
  talkDate?: string;
  timeOfDay?: string;
  siteLocation: string;
  tradeCrew: string;
  topicCategory: string;
  topicTitle: string;
  keyHazardsIdentified: string;
  controlMeasuresAgreed: string;
  attendeesCount: number;
  attendeeNames?: string;
  leaderName: string;
  supervisorName: string;
  verifiedBy?: string;
  safetyPledgeSigned?: boolean;
}) {
  try {
    const auth = await requireModulePermission(undefined, "HSE", "CREATE", "HSE_TOOLBOX_SAFETY");
    if (!auth.allowed) {
      return { success: false, error: auth.message };
    }

    const project = await prisma.project.findUnique({
      where: { id: formData.projectId },
    });
    if (!project) return { success: false, error: "Project not found." };

    if (formData.projectId) {
      const taskAccess = await requireProjectTaskAccess(auth.userId || "", formData.projectId, "SITE_DIARY");
      if (!taskAccess.allowed) {
        return { success: false, error: taskAccess.message };
      }
    }

    const tbtNumber = await getNextTbtNumber(project.code);

    const record = await prisma.$transaction(async (tx) => {
      const tbt = await tx.toolboxTalkRecord.create({
        data: {
          tbtNumber,
          projectId: formData.projectId,
          talkDate: formData.talkDate ? new Date(formData.talkDate) : new Date(),
          timeOfDay: formData.timeOfDay || "07:00 AM",
          siteLocation: formData.siteLocation,
          tradeCrew: formData.tradeCrew,
          topicCategory: formData.topicCategory,
          topicTitle: formData.topicTitle,
          keyHazardsIdentified: formData.keyHazardsIdentified,
          controlMeasuresAgreed: formData.controlMeasuresAgreed,
          attendeesCount: formData.attendeesCount || 0,
          attendeeNames: formData.attendeeNames || null,
          leaderName: formData.leaderName,
          supervisorName: formData.supervisorName,
          verifiedBy: formData.verifiedBy || null,
          safetyPledgeSigned: formData.safetyPledgeSigned !== false,
          status: "COMPLETED",
        },
      });

      await tx.auditLog.create({
        data: {
          action: "CREATE",
          entity: "ToolboxTalkRecord",
          entityId: tbt.id,
          changes: {
            tbtNumber,
            topicCategory: formData.topicCategory,
            attendeesCount: formData.attendeesCount,
            siteLocation: formData.siteLocation,
          },
        },
      });

      return tbt;
    });

    revalidatePath("/hse/toolbox");
    return { success: true, record };
  } catch (error: any) {
    console.error("Error creating toolbox talk record:", error);
    return { success: false, error: error.message || "Failed to create toolbox talk." };
  }
}

export async function createHazardObservationCard(formData: {
  projectId: string;
  tbtId?: string;
  observationDate?: string;
  siteLocation: string;
  observationType: string;
  riskSeverity: string;
  description: string;
  immediateActionTaken: string;
  preventiveActionRequired?: string;
  actionAssignedTo: string;
  targetClosureDate?: string;
  stopWorkIssued?: boolean;
  reportedBy: string;
}) {
  try {
    const auth = await requireModulePermission(undefined, "HSE", "CREATE", "HSE_TOOLBOX_SAFETY");
    if (!auth.allowed) {
      return { success: false, error: auth.message };
    }

    const project = await prisma.project.findUnique({
      where: { id: formData.projectId },
    });
    if (!project) return { success: false, error: "Project not found." };

    if (formData.projectId) {
      const taskAccess = await requireProjectTaskAccess(auth.userId || "", formData.projectId, "SITE_DIARY");
      if (!taskAccess.allowed) {
        return { success: false, error: taskAccess.message };
      }
    }

    const cardReference = await getNextHocReference();
    const isStopWork =
      formData.stopWorkIssued || formData.riskSeverity === "CRITICAL_STOP_WORK";

    const record = await prisma.$transaction(async (tx) => {
      const hoc = await tx.hazardObservationCard.create({
        data: {
          cardReference,
          projectId: formData.projectId,
          tbtId: formData.tbtId || null,
          observationDate: formData.observationDate
            ? new Date(formData.observationDate)
            : new Date(),
          siteLocation: formData.siteLocation,
          observationType: formData.observationType,
          riskSeverity: formData.riskSeverity,
          description: formData.description,
          immediateActionTaken: formData.immediateActionTaken,
          preventiveActionRequired: formData.preventiveActionRequired || null,
          actionAssignedTo: formData.actionAssignedTo,
          targetClosureDate: formData.targetClosureDate
            ? new Date(formData.targetClosureDate)
            : null,
          stopWorkIssued: isStopWork,
          status: "OPEN",
          reportedBy: formData.reportedBy,
        },
      });

      await tx.auditLog.create({
        data: {
          action: "CREATE",
          entity: "HazardObservationCard",
          entityId: hoc.id,
          changes: {
            cardReference,
            observationType: formData.observationType,
            riskSeverity: formData.riskSeverity,
            stopWorkIssued: isStopWork,
          },
        },
      });

      return hoc;
    });

    revalidatePath("/hse/toolbox");
    return { success: true, record };
  } catch (error: any) {
    console.error("Error creating hazard observation card:", error);
    return { success: false, error: error.message || "Failed to create hazard observation." };
  }
}

export async function recordDailyPpeAudit(formData: {
  projectId: string;
  auditDate?: string;
  siteSector: string;
  totalWorkersInspected: number;
  helmetCompliant: number;
  vestCompliant: number;
  bootsCompliant: number;
  glovesCompliant: number;
  eyeProtectionCompliant: number;
  harnessCompliant: number;
  warningsIssued?: number;
  auditorName: string;
  foremanName: string;
  remarks?: string;
}) {
  try {
    const auth = await requireModulePermission(undefined, "HSE", "CREATE", "HSE_TOOLBOX_SAFETY");
    if (!auth.allowed) {
      return { success: false, error: auth.message };
    }

    const project = await prisma.project.findUnique({
      where: { id: formData.projectId },
    });
    if (!project) return { success: false, error: "Project not found." };

    if (formData.projectId) {
      const taskAccess = await requireProjectTaskAccess(auth.userId || "", formData.projectId, "SITE_DIARY");
      if (!taskAccess.allowed) {
        return { success: false, error: taskAccess.message };
      }
    }

    const auditCode = await getNextPpeAuditCode();
    const totalWorkers = formData.totalWorkersInspected || 1;

    // Weighted compliance score: Helmets (25%), Vests (20%), Boots (25%), Eye (10%), Gloves (10%), Harness (10%)
    const helmetPct = Math.min(100, (formData.helmetCompliant / totalWorkers) * 100);
    const vestPct = Math.min(100, (formData.vestCompliant / totalWorkers) * 100);
    const bootsPct = Math.min(100, (formData.bootsCompliant / totalWorkers) * 100);
    const eyePct = Math.min(100, (formData.eyeProtectionCompliant / totalWorkers) * 100);
    const glovesPct = Math.min(100, (formData.glovesCompliant / totalWorkers) * 100);

    const overallScore = Number(
      (
        helmetPct * 0.25 +
        vestPct * 0.2 +
        bootsPct * 0.25 +
        eyePct * 0.15 +
        glovesPct * 0.15
      ).toFixed(2)
    );

    const record = await prisma.$transaction(async (tx) => {
      const ppe = await tx.dailyPpeAudit.create({
        data: {
          auditCode,
          projectId: formData.projectId,
          auditDate: formData.auditDate ? new Date(formData.auditDate) : new Date(),
          siteSector: formData.siteSector,
          totalWorkersInspected: formData.totalWorkersInspected,
          helmetCompliant: formData.helmetCompliant,
          vestCompliant: formData.vestCompliant,
          bootsCompliant: formData.bootsCompliant,
          glovesCompliant: formData.glovesCompliant,
          eyeProtectionCompliant: formData.eyeProtectionCompliant,
          harnessCompliant: formData.harnessCompliant,
          overallScore,
          warningsIssued: formData.warningsIssued || 0,
          auditorName: formData.auditorName,
          foremanName: formData.foremanName,
          remarks: formData.remarks || null,
        },
      });

      await tx.auditLog.create({
        data: {
          action: "CREATE",
          entity: "DailyPpeAudit",
          entityId: ppe.id,
          changes: {
            auditCode,
            overallScore,
            totalWorkersInspected: formData.totalWorkersInspected,
          },
        },
      });

      return ppe;
    });

    revalidatePath("/hse/toolbox");
    return { success: true, record };
  } catch (error: any) {
    console.error("Error recording PPE audit:", error);
    return { success: false, error: error.message || "Failed to record PPE audit." };
  }
}

export async function updateHazardCardStatus(formData: {
  cardId: string;
  status: string; // 'OPEN' | 'ACTION_TAKEN' | 'VERIFIED_CLOSED'
  closedBy?: string;
  clearStopWork?: boolean;
}) {
  try {
    const auth = await requireModulePermission(undefined, "HSE", "UPDATE", "HSE_TOOLBOX_SAFETY");
    if (!auth.allowed) {
      return { success: false, error: auth.message };
    }

    const card = await prisma.hazardObservationCard.findUnique({
      where: { id: formData.cardId },
    });
    if (!card) return { success: false, error: "Hazard observation card not found." };

    if (card.projectId) {
      const taskAccess = await requireProjectTaskAccess(auth.userId || "", card.projectId, "SITE_DIARY");
      if (!taskAccess.allowed) {
        return { success: false, error: taskAccess.message };
      }
    }

    const updateData: any = {
      status: formData.status,
    };

    if (formData.status === "VERIFIED_CLOSED") {
      updateData.closedBy = formData.closedBy || "HSE Manager";
      if (card.stopWorkIssued) {
        updateData.stopWorkClearedAt = new Date();
      }
    }

    if (formData.clearStopWork) {
      updateData.stopWorkClearedAt = new Date();
    }

    const updated = await prisma.$transaction(async (tx) => {
      const hoc = await tx.hazardObservationCard.update({
        where: { id: formData.cardId },
        data: updateData,
      });

      await tx.auditLog.create({
        data: {
          action: "UPDATE",
          entity: "HazardObservationCard",
          entityId: hoc.id,
          changes: {
            cardReference: hoc.cardReference,
            newStatus: formData.status,
            closedBy: formData.closedBy,
          },
        },
      });

      return hoc;
    });

    revalidatePath("/hse/toolbox");
    return { success: true, record: updated };
  } catch (error: any) {
    console.error("Error updating hazard observation card:", error);
    return { success: false, error: error.message || "Failed to update hazard card." };
  }
}

export async function updateToolboxTalkRecord(formData: {
  id: string;
  siteLocation: string;
  tradeCrew: string;
  topicCategory: string;
  topicTitle: string;
  keyHazardsIdentified: string;
  controlMeasuresAgreed: string;
  attendeesCount: number;
  attendeeNames?: string;
  leaderName: string;
  supervisorName: string;
  verifiedBy?: string;
  safetyPledgeSigned?: boolean;
}) {
  try {
    const auth = await requireModulePermission(undefined, "HSE", "UPDATE", "HSE_TOOLBOX_SAFETY");
    if (!auth.allowed) {
      return { success: false, error: auth.message };
    }

    const existing = await prisma.toolboxTalkRecord.findUnique({
      where: { id: formData.id },
    });
    if (!existing) return { success: false, error: "Toolbox talk record not found." };

    if (existing.projectId) {
      const taskAccess = await requireProjectTaskAccess(auth.userId || "", existing.projectId, "SITE_DIARY");
      if (!taskAccess.allowed) {
        return { success: false, error: taskAccess.message };
      }
    }

    const updated = await prisma.toolboxTalkRecord.update({
      where: { id: formData.id },
      data: {
        siteLocation: formData.siteLocation,
        tradeCrew: formData.tradeCrew,
        topicCategory: formData.topicCategory,
        topicTitle: formData.topicTitle,
        keyHazardsIdentified: formData.keyHazardsIdentified,
        controlMeasuresAgreed: formData.controlMeasuresAgreed,
        attendeesCount: formData.attendeesCount || 0,
        attendeeNames: formData.attendeeNames || null,
        leaderName: formData.leaderName,
        supervisorName: formData.supervisorName,
        verifiedBy: formData.verifiedBy || null,
        safetyPledgeSigned: formData.safetyPledgeSigned !== false,
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "UPDATE",
        entity: "ToolboxTalkRecord",
        entityId: updated.id,
        changes: {
          tbtNumber: updated.tbtNumber,
          topicTitle: updated.topicTitle,
          attendeesCount: updated.attendeesCount,
        },
      },
    });

    revalidatePath("/hse/toolbox");
    return { success: true, record: updated };
  } catch (error: any) {
    console.error("Error updating toolbox talk record:", error);
    return { success: false, error: error.message || "Failed to update toolbox talk." };
  }
}

export async function deleteToolboxTalkRecord(id: string) {
  try {
    const auth = await requireModulePermission(undefined, "HSE", "DELETE", "HSE_TOOLBOX_SAFETY");
    if (!auth.allowed) {
      return { success: false, error: auth.message };
    }

    const existing = await prisma.toolboxTalkRecord.findUnique({
      where: { id },
    });
    if (!existing) return { success: false, error: "Toolbox talk record not found." };

    if (existing.projectId) {
      const taskAccess = await requireProjectTaskAccess(auth.userId || "", existing.projectId, "SITE_DIARY");
      if (!taskAccess.allowed) {
        return { success: false, error: taskAccess.message };
      }
    }

    await prisma.toolboxTalkRecord.delete({ where: { id } });

    await prisma.auditLog.create({
      data: {
        action: "DELETE",
        entity: "ToolboxTalkRecord",
        entityId: id,
        changes: {
          tbtNumber: existing.tbtNumber,
          topicTitle: existing.topicTitle,
        },
      },
    });

    revalidatePath("/hse/toolbox");
    return { success: true };
  } catch (error: any) {
    console.error("Error deleting toolbox talk record:", error);
    return { success: false, error: error.message || "Failed to delete toolbox talk." };
  }
}

export async function deleteHazardObservationCard(id: string) {
  try {
    const auth = await requireModulePermission(undefined, "HSE", "DELETE", "HSE_TOOLBOX_SAFETY");
    if (!auth.allowed) {
      return { success: false, error: auth.message };
    }

    const existing = await prisma.hazardObservationCard.findUnique({
      where: { id },
    });
    if (!existing) return { success: false, error: "Hazard card not found." };

    if (existing.projectId) {
      const taskAccess = await requireProjectTaskAccess(auth.userId || "", existing.projectId, "SITE_DIARY");
      if (!taskAccess.allowed) {
        return { success: false, error: taskAccess.message };
      }
    }

    await prisma.hazardObservationCard.delete({ where: { id } });

    await prisma.auditLog.create({
      data: {
        action: "DELETE",
        entity: "HazardObservationCard",
        entityId: id,
        changes: { cardReference: existing.cardReference },
      },
    });

    revalidatePath("/hse/toolbox");
    return { success: true };
  } catch (error: any) {
    console.error("Error deleting hazard observation card:", error);
    return { success: false, error: error.message || "Failed to delete hazard card." };
  }
}

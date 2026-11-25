"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { requireModulePermission } from "@/lib/permissions";
import { requireProjectTaskAccess } from "@/lib/projectAccess";

export interface DayFlags {
  mon?: boolean;
  tue?: boolean;
  wed?: boolean;
  thu?: boolean;
  fri?: boolean;
  sat?: boolean;
  sun?: boolean;
}

export interface ClaimEventItem {
  id?: string;
  date: string;
  issueNo: string;
  description: string;
  effect: string;
  actionTaken: string;
  remark?: string;
}

export interface CadWeeklyReportPayload {
  projectId: string;
  contractId?: string | null;
  projectName: string;
  projectLocation: string;
  clientName: string;
  consultantName: string;
  contractorName?: string;
  weekStartDate: string; // YYYY-MM-DD
  weekEndDate: string;   // YYYY-MM-DD
  causesMatrix: Record<string, DayFlags>;
  claimEvents: ClaimEventItem[];
  claimEventsRemark?: string | null;
  correspondenceMatrix: Record<string, DayFlags>;
  correspondenceRemark?: string | null;
  preparedBy: string;
  checkedBy?: string | null;
  approvedBy?: string | null;
  claimId?: string | null;
}

function calculateIsoWeek(d: Date): number {
  const date = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const dayNum = date.getUTCDay() || 7;
  date.setUTCDate(date.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(date.getUTCFullYear(), 0, 1));
  return Math.ceil((((date.getTime() - yearStart.getTime()) / 86400000) + 1) / 7);
}

export async function getNextCadReportNumber(startDateStr: string): Promise<string> {
  const dateObj = new Date(startDateStr);
  const year = isNaN(dateObj.getFullYear()) ? new Date().getFullYear() : dateObj.getFullYear();
  const weekNo = isNaN(dateObj.getTime()) ? calculateIsoWeek(new Date()) : calculateIsoWeek(dateObj);
  const count = await prisma.cadWeeklyReport.count();
  const seq = String(count + 1).padStart(3, "0");
  return `OF/TNT/CAD/01-${year}-W${String(weekNo).padStart(2, "0")}-${seq}`;
}

export async function createCadWeeklyReport(payload: CadWeeklyReportPayload) {
  try {
    const perm = await requireModulePermission(undefined, "CONTRACTS", "CREATE", "CON_MANAGE_VARIATIONS");
    if (!perm.allowed) {
      return { success: false, error: perm.message };
    }

    if (payload.projectId) {
      const taskAccess = await requireProjectTaskAccess(perm.userId || "", payload.projectId, "VIEW_FINANCIALS");
      if (!taskAccess.allowed) {
        return { success: false, error: taskAccess.message };
      }
    }

    const startDate = new Date(payload.weekStartDate);
    const endDate = new Date(payload.weekEndDate);
    const weekNo = calculateIsoWeek(startDate);
    const reportNo = await getNextCadReportNumber(payload.weekStartDate);

    const report = await prisma.cadWeeklyReport.create({
      data: {
        reportNo,
        formCode: "OF/TNT/CAD/01",
        docRef: "OF/TNT/CAD/01",
        issueNo: "1",
        pageTotal: 3,
        projectId: payload.projectId,
        contractId: payload.contractId || null,
        projectName: payload.projectName || "TNT Construction Project",
        projectLocation: payload.projectLocation || "Addis Ababa, Ethiopia",
        clientName: payload.clientName || "Federal Democratic Republic of Ethiopia",
        consultantName: payload.consultantName || "Supervising Engineering Consultant",
        contractorName: payload.contractorName || "TNT Construction & Trading",
        weekStartDate: startDate,
        weekEndDate: endDate,
        weekNo,
        causesMatrix: typeof payload.causesMatrix === "string" ? payload.causesMatrix : JSON.stringify(payload.causesMatrix || {}),
        claimEvents: typeof payload.claimEvents === "string" ? payload.claimEvents : JSON.stringify(payload.claimEvents || []),
        claimEventsRemark: payload.claimEventsRemark || null,
        correspondenceMatrix: typeof payload.correspondenceMatrix === "string" ? payload.correspondenceMatrix : JSON.stringify(payload.correspondenceMatrix || {}),
        correspondenceRemark: payload.correspondenceRemark || null,
        preparedBy: payload.preparedBy || "Site Contract Engineer",
        preparedDate: new Date(),
        status: "DRAFT",
        claimId: payload.claimId || null,
      },
    });

    revalidatePath("/contracts/cad-followup");
    revalidatePath("/contracts/claims");
    revalidatePath("/contracts");

    return { success: true, report };
  } catch (err: any) {
    console.error("Error creating CAD weekly report:", err);
    return { success: false, error: err.message || "Failed to create weekly follow-up report" };
  }
}

export async function updateCadWeeklyReport(id: string, payload: Partial<CadWeeklyReportPayload>) {
  try {
    const perm = await requireModulePermission(undefined, "CONTRACTS", "UPDATE", "CON_MANAGE_VARIATIONS");
    if (!perm.allowed) {
      return { success: false, error: perm.message };
    }

    const existing = await prisma.cadWeeklyReport.findUnique({ where: { id } });
    if (!existing) {
      return { success: false, error: "Report not found" };
    }

    if (existing.projectId) {
      const taskAccess = await requireProjectTaskAccess(perm.userId || "", existing.projectId, "VIEW_FINANCIALS");
      if (!taskAccess.allowed) {
        return { success: false, error: taskAccess.message };
      }
    }

    const updateData: any = {};
    if (payload.projectName) updateData.projectName = payload.projectName;
    if (payload.projectLocation) updateData.projectLocation = payload.projectLocation;
    if (payload.clientName) updateData.clientName = payload.clientName;
    if (payload.consultantName) updateData.consultantName = payload.consultantName;
    if (payload.contractorName) updateData.contractorName = payload.contractorName;
    if (payload.contractId !== undefined) updateData.contractId = payload.contractId;
    if (payload.claimId !== undefined) updateData.claimId = payload.claimId;
    
    if (payload.weekStartDate) {
      const start = new Date(payload.weekStartDate);
      updateData.weekStartDate = start;
      updateData.weekNo = calculateIsoWeek(start);
    }
    if (payload.weekEndDate) {
      updateData.weekEndDate = new Date(payload.weekEndDate);
    }

    if (payload.causesMatrix !== undefined) updateData.causesMatrix = payload.causesMatrix;
    if (payload.claimEvents !== undefined) updateData.claimEvents = payload.claimEvents;
    if (payload.claimEventsRemark !== undefined) updateData.claimEventsRemark = payload.claimEventsRemark;
    if (payload.correspondenceMatrix !== undefined) updateData.correspondenceMatrix = payload.correspondenceMatrix;
    if (payload.correspondenceRemark !== undefined) updateData.correspondenceRemark = payload.correspondenceRemark;
    if (payload.preparedBy !== undefined) updateData.preparedBy = payload.preparedBy;
    if (payload.checkedBy !== undefined) updateData.checkedBy = payload.checkedBy;
    if (payload.approvedBy !== undefined) updateData.approvedBy = payload.approvedBy;

    const report = await prisma.cadWeeklyReport.update({
      where: { id },
      data: updateData,
    });

    revalidatePath("/contracts/cad-followup");
    revalidatePath("/contracts/claims");

    return { success: true, report };
  } catch (err: any) {
    console.error("Error updating CAD weekly report:", err);
    return { success: false, error: err.message || "Failed to update weekly follow-up report" };
  }
}

export async function transitionCadReportStatus(
  id: string,
  newStatus: "DRAFT" | "SUBMITTED" | "CHECKED" | "APPROVED",
  signerName: string
) {
  try {
    const perm = await requireModulePermission(undefined, "CONTRACTS", "UPDATE", "CON_MANAGE_VARIATIONS");
    if (!perm.allowed) {
      return { success: false, error: perm.message };
    }

    const existing = await prisma.cadWeeklyReport.findUnique({ where: { id } });
    if (!existing) {
      return { success: false, error: "Report not found" };
    }

    const updateData: any = { status: newStatus };
    const now = new Date();

    if (newStatus === "SUBMITTED") {
      updateData.preparedDate = now;
      if (signerName) updateData.preparedBy = signerName;
    } else if (newStatus === "CHECKED") {
      updateData.checkedDate = now;
      updateData.checkedBy = signerName;
    } else if (newStatus === "APPROVED") {
      updateData.approvedDate = now;
      updateData.approvedBy = signerName;
    }

    const report = await prisma.cadWeeklyReport.update({
      where: { id },
      data: updateData,
    });

    revalidatePath("/contracts/cad-followup");
    revalidatePath("/contracts/claims");

    return { success: true, report };
  } catch (err: any) {
    console.error("Error changing status:", err);
    return { success: false, error: err.message || "Failed to transition report status" };
  }
}

export async function deleteCadWeeklyReport(id: string) {
  try {
    const perm = await requireModulePermission(undefined, "CONTRACTS", "DELETE", "CON_MANAGE_VARIATIONS");
    if (!perm.allowed) {
      return { success: false, error: perm.message };
    }

    const existing = await prisma.cadWeeklyReport.findUnique({ where: { id } });
    if (!existing) {
      return { success: false, error: "Report not found" };
    }

    await prisma.cadWeeklyReport.delete({ where: { id } });

    revalidatePath("/contracts/cad-followup");
    revalidatePath("/contracts/claims");

    return { success: true };
  } catch (err: any) {
    console.error("Error deleting report:", err);
    return { success: false, error: err.message || "Failed to delete weekly follow-up report" };
  }
}

export async function linkCadReportToClaim(reportId: string, claimId: string | null) {
  try {
    const perm = await requireModulePermission(undefined, "CONTRACTS", "UPDATE", "CON_MANAGE_VARIATIONS");
    if (!perm.allowed) {
      return { success: false, error: perm.message };
    }

    await prisma.cadWeeklyReport.update({
      where: { id: reportId },
      data: { claimId },
    });

    revalidatePath("/contracts/cad-followup");
    revalidatePath("/contracts/claims");

    return { success: true };
  } catch (err: any) {
    console.error("Error linking report to claim:", err);
    return { success: false, error: err.message || "Failed to link report" };
  }
}

export async function escalateCadEventToClaim({
  reportId,
  eventIndex,
  claimTitle,
  claimCategory,
  eotDaysClaimed,
  financialAmountClaimed,
  justification,
  noticeRef,
}: {
  reportId: string;
  eventIndex: number;
  claimTitle: string;
  claimCategory: string;
  eotDaysClaimed: number;
  financialAmountClaimed: number;
  justification: string;
  noticeRef?: string;
}) {
  try {
    const perm = await requireModulePermission(undefined, "CONTRACTS", "CREATE", "CON_MANAGE_VARIATIONS");
    if (!perm.allowed) {
      return { success: false, error: perm.message };
    }

    const report = await prisma.cadWeeklyReport.findUnique({
      where: { id: reportId },
      include: {
        project: {
          include: {
            contracts: { select: { id: true, contractNo: true, title: true } },
          },
        },
      },
    });

    if (!report) {
      return { success: false, error: "Weekly report not found" };
    }

    const contractId = report.contractId || report.project.contracts[0]?.id;
    if (!contractId) {
      return {
        success: false,
        error: "No contract linked to this project. Please create or link a prime contract first.",
      };
    }

    const events = typeof report.claimEvents === "string" ? JSON.parse(report.claimEvents || "[]") : ((report.claimEvents as any[]) || []);
    const event = events[eventIndex];
    if (!event) {
      return { success: false, error: "Selected claim event not found in report" };
    }

    const currentYear = new Date().getFullYear();
    const count = await prisma.contractClaim.count();
    const claimNo = `CLM-${currentYear}-${String(count + 1).padStart(4, "0")}`;

    const contemporaryCitation = `Official Form Model OF/TNT/CAD/01 (Report No: ${report.reportNo}, Issue No: 1, Page 02 Event #${event.issueNo}) recorded on ${event.date}. Description: ${event.description} | Impact on Progress: ${event.effect} | Site Mitigation/Action: ${event.actionTaken}${event.remark ? ` | Contemporary Remark: ${event.remark}` : ""}`;

    const newClaim = await prisma.contractClaim.create({
      data: {
        claimNo,
        formCode: "MODEL CL-01",
        docRef: "OF/TNT/CONT/025",
        issueNo: "01 • 2026",
        contractId,
        projectId: report.projectId,
        claimTitle: claimTitle.trim(),
        clauseReference: "FIDIC Red Book 1999 Cl. 20.1 & 8.4",
        claimCategory,
        eventStartDate: new Date(event.date || report.weekStartDate),
        noticeDate: new Date(),
        noticeRef: noticeRef?.trim() || null,
        eotDaysClaimed: Number(eotDaysClaimed) || 0,
        financialAmountClaimed: Number(financialAmountClaimed) || 0,
        status: "NOTICE_SUBMITTED",
        justification: justification.trim(),
        contemporaryRecords: contemporaryCitation,
        leadClaimEngineer: report.preparedBy || "Senior Claims Specialist",
        approvedBy: "Project Director & Legal Counsel",
      },
    });

    await prisma.cadWeeklyReport.update({
      where: { id: reportId },
      data: { claimId: newClaim.id },
    });

    revalidatePath("/contracts/claims");
    revalidatePath("/contracts/cad-followup");

    return { success: true, claim: newClaim };
  } catch (err: any) {
    console.error("Error escalating event to claim:", err);
    return { success: false, error: err.message || "Failed to escalate claim" };
  }
}

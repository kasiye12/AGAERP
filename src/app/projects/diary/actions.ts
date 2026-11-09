"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { requireModulePermission } from "@/lib/permissions";
import { requireProjectTaskAccess } from "@/lib/projectAccess";

async function getActor() {
  try {
    const session = await getServerSession(authOptions);
    return {
      userId: session?.user ? (session.user as any).id : null,
      username: session?.user
        ? (session.user as any).username || session.user.name
        : "Site Engineer",
    };
  } catch {
    return { userId: null, username: "Site Engineer" };
  }
}

export async function getNextDiarySequence(): Promise<string> {
  try {
    const count = await prisma.siteDailyDiary.count();
    const nextSeq = (count + 1).toString().padStart(4, "0");
    return `OF-028/AGA/2026/${nextSeq}`;
  } catch {
    const rand = Math.floor(100 + Math.random() * 900);
    return `OF-028/AGA/2026/${rand}`;
  }
}

export interface CreateSiteDiaryPayload {
  diaryNumber?: string;
  projectId: string;
  logDate: string;
  weather: string;
  siteCondition: string;
  workHaltedRain: boolean;
  rainHoursLost?: number;
  temperatureCelsius?: number;
  shiftType?: string;
  workingHours?: number;

  // Manpower
  engineersCount: number;
  foremenCount: number;
  operatorsCount: number;
  driversCount: number;
  skilledTradesCount: number;
  unskilledLaborCount: number;
  manpowerLog?: string;

  // Machinery
  totalEquipments?: number;
  activeEquipments?: number;
  standbyEquipments?: number;
  breakdownEquipments?: number;
  equipmentLog?: string;

  // Materials & Activities
  materialsLog?: string;
  chainageLocation?: string;
  activitiesDone: string;
  boqOutputLog?: string;

  // QA/QC & Safety
  safetyIncidents?: string;
  qaTestsConducted?: string;
  instructionsReceived?: string;
  siteVisitors?: string;

  // Sign-off
  preparedBy?: string;
  consultantRepresentative?: string;
}

export async function createSiteDailyDiary(payload: CreateSiteDiaryPayload) {
  try {
    const perm = await requireModulePermission(undefined, "PROJECTS", "CREATE", "PRJ_SITE_OPERATIONS");
    if (!perm.allowed) {
      return { success: false, error: perm.message };
    }

    const actor = await getActor();

    if (actor.userId && payload.projectId) {
      const accessCheck = await requireProjectTaskAccess(
        actor.userId,
        payload.projectId,
        "SITE_DIARY"
      );
      if (!accessCheck.allowed) {
        return {
          success: false,
          error:
            accessCheck.message ||
            "Access Restricted: You are not authorized to maintain Site Daily Diaries for this project.",
        };
      }
    }

    const diaryNumber = payload.diaryNumber || (await getNextDiarySequence());

    const totalManpower =
      Number(payload.engineersCount || 0) +
      Number(payload.foremenCount || 0) +
      Number(payload.operatorsCount || 0) +
      Number(payload.driversCount || 0) +
      Number(payload.skilledTradesCount || 0) +
      Number(payload.unskilledLaborCount || 0);

    const hash = `SHA256:${Math.random().toString(36).substring(2, 10).toUpperCase()}${Date.now().toString(36).toUpperCase()}`;

    const diary = await prisma.siteDailyDiary.create({
      data: {
        diaryNumber,
        docRef: "OF/AGA/ENG/028",
        logDate: new Date(payload.logDate || new Date()),
        projectId: payload.projectId,
        weather: payload.weather || "CLEAR_SUNNY",
        siteCondition: payload.siteCondition || "DRY",
        workHaltedRain: Boolean(payload.workHaltedRain),
        rainHoursLost: payload.workHaltedRain ? Number(payload.rainHoursLost || 0) : 0,
        temperatureCelsius: payload.temperatureCelsius ? Number(payload.temperatureCelsius) : 24,
        shiftType: payload.shiftType || "DAY_SHIFT",
        workingHours: payload.workingHours ? Number(payload.workingHours) : 8.0,

        totalManpower,
        engineersCount: Number(payload.engineersCount || 0),
        foremenCount: Number(payload.foremenCount || 0),
        operatorsCount: Number(payload.operatorsCount || 0),
        driversCount: Number(payload.driversCount || 0),
        skilledTradesCount: Number(payload.skilledTradesCount || 0),
        unskilledLaborCount: Number(payload.unskilledLaborCount || 0),
        manpowerLog: payload.manpowerLog || null,

        totalEquipments: Number(payload.totalEquipments || 0),
        activeEquipments: Number(payload.activeEquipments || 0),
        standbyEquipments: Number(payload.standbyEquipments || 0),
        breakdownEquipments: Number(payload.breakdownEquipments || 0),
        equipmentLog: payload.equipmentLog || null,

        materialsLog: payload.materialsLog || null,
        chainageLocation: payload.chainageLocation || null,
        activitiesDone: payload.activitiesDone,
        boqOutputLog: payload.boqOutputLog || null,

        safetyIncidents: payload.safetyIncidents || "No accidents or near-misses recorded today",
        qaTestsConducted: payload.qaTestsConducted || null,
        instructionsReceived: payload.instructionsReceived || null,
        siteVisitors: payload.siteVisitors || null,

        preparedBy: payload.preparedBy || actor.username,
        preparedDate: new Date(),
        consultantRepresentative: payload.consultantRepresentative || "Consultant Resident Engineer",
        consultantApprovalStatus: "VERIFIED",
        digitalSealHash: hash,
        status: "APPROVED",
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "CREATE_SITE_DAILY_DIARY",
        entity: "SiteDailyDiary",
        entityId: diary.id,
        changes: {
          diaryNumber: diary.diaryNumber,
          projectId: payload.projectId,
          logDate: payload.logDate,
          totalManpower,
        },
        userId: actor.userId,
      },
    });

    revalidatePath("/projects/diary");
    revalidatePath("/projects");
    return { success: true, diaryNumber: diary.diaryNumber };
  } catch (err: any) {
    console.error("createSiteDailyDiary error:", err);
    return { success: false, error: err.message || "Failed to create site diary log" };
  }
}

export async function updateSiteDailyDiary(payload: CreateSiteDiaryPayload & { id: string }) {
  try {
    const perm = await requireModulePermission(undefined, "PROJECTS", "UPDATE", "PRJ_SITE_OPERATIONS");
    if (!perm.allowed) {
      return { success: false, error: perm.message };
    }

    const actor = await getActor();

    const existing = await prisma.siteDailyDiary.findUnique({ where: { id: payload.id } });
    if (!existing) {
      return { success: false, error: "Site daily diary not found." };
    }

    if (actor.userId && payload.projectId) {
      const accessCheck = await requireProjectTaskAccess(
        actor.userId,
        payload.projectId,
        "SITE_DIARY"
      );
      if (!accessCheck.allowed) {
        return {
          success: false,
          error:
            accessCheck.message ||
            "Access Restricted: You are not authorized to maintain Site Daily Diaries for this project.",
        };
      }
    }

    const totalManpower =
      Number(payload.engineersCount || 0) +
      Number(payload.foremenCount || 0) +
      Number(payload.operatorsCount || 0) +
      Number(payload.driversCount || 0) +
      Number(payload.skilledTradesCount || 0) +
      Number(payload.unskilledLaborCount || 0);

    const totalEquipments =
      Number(payload.activeEquipments || 0) +
      Number(payload.standbyEquipments || 0) +
      Number(payload.breakdownEquipments || 0);

    const updated = await prisma.siteDailyDiary.update({
      where: { id: payload.id },
      data: {
        projectId: payload.projectId,
        logDate: new Date(payload.logDate || existing.logDate),
        weather: payload.weather || "CLEAR_SUNNY",
        siteCondition: payload.siteCondition || "DRY",
        workHaltedRain: Boolean(payload.workHaltedRain),
        rainHoursLost: payload.workHaltedRain ? Number(payload.rainHoursLost || 0) : 0,
        temperatureCelsius: payload.temperatureCelsius ? Number(payload.temperatureCelsius) : 24,
        shiftType: payload.shiftType || "DAY_SHIFT",
        workingHours: payload.workingHours ? Number(payload.workingHours) : 8.0,

        totalManpower,
        engineersCount: Number(payload.engineersCount || 0),
        foremenCount: Number(payload.foremenCount || 0),
        operatorsCount: Number(payload.operatorsCount || 0),
        driversCount: Number(payload.driversCount || 0),
        skilledTradesCount: Number(payload.skilledTradesCount || 0),
        unskilledLaborCount: Number(payload.unskilledLaborCount || 0),
        manpowerLog: payload.manpowerLog || null,

        totalEquipments,
        activeEquipments: Number(payload.activeEquipments || 0),
        standbyEquipments: Number(payload.standbyEquipments || 0),
        breakdownEquipments: Number(payload.breakdownEquipments || 0),
        equipmentLog: payload.equipmentLog || null,

        materialsLog: payload.materialsLog || null,
        chainageLocation: payload.chainageLocation || null,
        activitiesDone: payload.activitiesDone,
        boqOutputLog: payload.boqOutputLog || null,

        safetyIncidents: payload.safetyIncidents || null,
        qaTestsConducted: payload.qaTestsConducted || null,
        instructionsReceived: payload.instructionsReceived || null,
        siteVisitors: payload.siteVisitors || null,

        preparedBy: payload.preparedBy || existing.preparedBy,
        consultantRepresentative: payload.consultantRepresentative || existing.consultantRepresentative,
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "UPDATE_SITE_DAILY_DIARY",
        entity: "SiteDailyDiary",
        entityId: updated.id,
        changes: {
          diaryNumber: updated.diaryNumber,
          totalManpower,
          totalEquipments,
          workHaltedRain: updated.workHaltedRain,
        },
        userId: actor.userId,
      },
    });

    revalidatePath("/projects/diary");
    revalidatePath("/projects");
    return { success: true };
  } catch (err: any) {
    console.error("updateSiteDailyDiary error:", err);
    return { success: false, error: err.message || "Failed to update site diary log" };
  }
}

export async function deleteSiteDailyDiary(id: string) {
  try {
    const perm = await requireModulePermission(undefined, "PROJECTS", "DELETE", "PRJ_SITE_OPERATIONS");
    if (!perm.allowed) {
      return { success: false, error: perm.message };
    }

    const actor = await getActor();

    const existing = await prisma.siteDailyDiary.findUnique({ where: { id } });
    if (!existing) {
      return { success: false, error: "Site daily diary not found." };
    }

    if (actor.userId && existing.projectId) {
      const accessCheck = await requireProjectTaskAccess(actor.userId, existing.projectId, "SITE_DIARY");
      if (!accessCheck.allowed) {
        return { success: false, error: accessCheck.message || "Unauthorized: No clearance to delete diaries for this project." };
      }
    }

    await prisma.siteDailyDiary.delete({ where: { id } });

    await prisma.auditLog.create({
      data: {
        action: "DELETE_SITE_DAILY_DIARY",
        entity: "SiteDailyDiary",
        entityId: id,
        changes: {
          diaryNumber: existing.diaryNumber,
          logDate: existing.logDate.toISOString(),
        },
        userId: actor.userId,
      },
    });

    revalidatePath("/projects/diary");
    revalidatePath("/projects");
    return { success: true };
  } catch (err: any) {
    console.error("deleteSiteDailyDiary error:", err);
    return { success: false, error: err.message || "Failed to delete site diary log" };
  }
}

export async function verifyConsultantSiteDiary(diaryId: string, comments: string) {
  try {
    const perm = await requireModulePermission(undefined, "PROJECTS", "UPDATE", "PRJ_SITE_OPERATIONS");
    if (!perm.allowed) {
      return { success: false, error: perm.message };
    }

    const actor = await getActor();

    const existing = await prisma.siteDailyDiary.findUnique({ where: { id: diaryId } });
    if (!existing) {
      return { success: false, error: "Site daily diary not found." };
    }

    if (actor.userId && existing.projectId) {
      const accessCheck = await requireProjectTaskAccess(actor.userId, existing.projectId, "SITE_DIARY");
      if (!accessCheck.allowed) {
        return { success: false, error: accessCheck.message || "Unauthorized: No clearance to verify diaries for this project." };
      }
    }

    await prisma.siteDailyDiary.update({
      where: { id: diaryId },
      data: {
        consultantApprovalStatus: "VERIFIED",
        consultantComments: comments || "Inspected and verified in compliance with technical specifications.",
        consultantSignedDate: new Date(),
        consultantRepresentative: actor.username,
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "VERIFY_SITE_DAILY_DIARY",
        entity: "SiteDailyDiary",
        entityId: diaryId,
        changes: { comments },
        userId: actor.userId,
      },
    });

    revalidatePath("/projects/diary");
    return { success: true };
  } catch (err: any) {
    console.error("verifyConsultantSiteDiary error:", err);
    return { success: false, error: err.message || "Failed to verify site diary" };
  }
}

export async function getManpowerReportForDate(projectId: string, logDate: string) {
  try {
    if (!projectId || !logDate) {
      return { success: false, error: "Missing projectId or logDate" };
    }

    const reports = await prisma.dailyManpowerReport.findMany({
      where: { projectId },
      orderBy: { reportDate: "desc" },
    });

    const matched = reports.find((r) => {
      const d = new Date(r.reportDate);
      const year = d.getFullYear();
      const month = String(d.getMonth() + 1).padStart(2, "0");
      const day = String(d.getDate()).padStart(2, "0");
      return `${year}-${month}-${day}` === logDate;
    });

    if (!matched) {
      return {
        success: false,
        error: `No Daily Manpower Report (OF-019) found for this site on ${logDate}.`,
      };
    }

    return {
      success: true,
      data: {
        reportNumber: matched.reportNumber,
        reportDateEth: matched.reportDateEth,
        permanentCount: matched.permanentCount,
        contractCount: matched.contractCount,
        skilledCasualCount: matched.skilledCasualCount,
        unskilledCasualCount: matched.unskilledCasualCount,
        totalManpower: matched.totalManpower,
        weatherCondition: matched.weatherCondition,
        siteCondition: matched.siteCondition,
        hoursLost: Number(matched.hoursLost),
        temperatureCelsius: matched.temperatureCelsius || 24,
        shiftType: matched.shiftType,
        workingHours: Number(matched.workingHours),
        workActivities: matched.workActivities || "",
        chainageLocation: matched.chainageLocation || "",
        safetyIncidents: matched.safetyIncidents || "",
      },
    };
  } catch (err: any) {
    return { success: false, error: err.message || "Failed to fetch manpower report." };
  }
}

"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { requireModulePermission } from "@/lib/permissions";
import type { DailyWorkerExcelImportRow } from "./workerTypes";

function normalizeWorkDate(dateInput: string): Date {
  const parts = dateInput.split("T")[0].split("-").map(Number);
  if (parts.length === 3 && !parts.some(Number.isNaN)) {
    return new Date(Date.UTC(parts[0], parts[1] - 1, parts[2], 0, 0, 0, 0));
  }
  const d = new Date(dateInput);
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), 0, 0, 0, 0));
}

function getDefaultApprovedDays(status: string): number {
  switch (status) {
    case "PRESENT":
      return 1;
    case "HALF_DAY":
      return 0.5;
    case "ABSENT":
    case "LEAVE":
    default:
      return 0;
  }
}

export async function registerDailyWorker(input: {
  workerCode?: string;
  fullName: string;
  fullNameAmharic?: string | null;
  phone?: string | null;
  nationalId?: string | null;
  trade: string;
  skillLevel: string;
  department: string;
  location: string;
  projectId?: string | null;
  dailyWageRate: number;
  overtimeHourlyRate?: number;
  hireDate?: string;
  notes?: string | null;
}) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return { success: false, error: "Authentication required." };
    }
    const auth = await requireModulePermission(undefined, "HR", "CREATE", "HRM_MANAGE_PERSONNEL");
    if (!auth.allowed) {
      return { success: false, error: auth.message || "Permission denied." };
    }

    const fullName = (input.fullName || "").trim();
    if (!fullName) {
      return { success: false, error: "Worker full name is required." };
    }
    const dailyWageRate = Number(input.dailyWageRate);
    if (!Number.isFinite(dailyWageRate) || dailyWageRate < 0) {
      return { success: false, error: "Daily wage rate must be 0 or greater." };
    }
    const overtimeHourlyRate = Math.max(0, Number(input.overtimeHourlyRate || 0));

    let workerCode = (input.workerCode || "").trim().toUpperCase();
    if (!workerCode) {
      const count = await prisma.dailyWorker.count();
      let seq = count + 1;
      while (true) {
        const candidate = `DW-${String(seq).padStart(4, "0")}`;
        const existing = await prisma.dailyWorker.findUnique({ where: { workerCode: candidate } });
        if (!existing) {
          workerCode = candidate;
          break;
        }
        seq++;
      }
    } else {
      const existing = await prisma.dailyWorker.findUnique({ where: { workerCode } });
      if (existing) {
        return { success: false, error: `Worker code '${workerCode}' already exists.` };
      }
    }

    const created = await prisma.dailyWorker.create({
      data: {
        workerCode,
        fullName,
        fullNameAmharic: input.fullNameAmharic?.trim() || null,
        phone: input.phone?.trim() || null,
        nationalId: input.nationalId?.trim() || null,
        trade: input.trade.trim() || "Daily Laborer",
        skillLevel: input.skillLevel || "UNSKILLED",
        department: input.department.trim() || "Site Operations",
        location: input.location.trim() || "Addis Ababa Head Office",
        projectId: input.projectId || null,
        dailyWageRate,
        overtimeHourlyRate,
        hireDate: input.hireDate ? normalizeWorkDate(input.hireDate) : new Date(),
        status: "ACTIVE",
        notes: input.notes?.trim() || null,
      },
    });

    revalidatePath("/hr/manpower");
    return { success: true, id: created.id, workerCode: created.workerCode };
  } catch (err: any) {
    console.error("registerDailyWorker error:", err);
    return { success: false, error: err?.message || "Failed to register daily worker." };
  }
}

export async function updateDailyWorker(
  id: string,
  input: {
    fullName: string;
    fullNameAmharic?: string | null;
    phone?: string | null;
    nationalId?: string | null;
    trade: string;
    skillLevel: string;
    department: string;
    location: string;
    projectId?: string | null;
    dailyWageRate: number;
    overtimeHourlyRate?: number;
    status?: string;
    notes?: string | null;
  }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return { success: false, error: "Authentication required." };
    }
    const auth = await requireModulePermission(undefined, "HR", "EDIT", "HRM_MANAGE_PERSONNEL");
    if (!auth.allowed) {
      return { success: false, error: auth.message || "Permission denied." };
    }

    const fullName = (input.fullName || "").trim();
    if (!fullName) {
      return { success: false, error: "Worker full name is required." };
    }
    const dailyWageRate = Math.max(0, Number(input.dailyWageRate || 0));
    const overtimeHourlyRate = Math.max(0, Number(input.overtimeHourlyRate || 0));

    await prisma.dailyWorker.update({
      where: { id },
      data: {
        fullName,
        fullNameAmharic: input.fullNameAmharic?.trim() || null,
        phone: input.phone?.trim() || null,
        nationalId: input.nationalId?.trim() || null,
        trade: input.trade.trim() || "Daily Laborer",
        skillLevel: input.skillLevel || "UNSKILLED",
        department: input.department.trim() || "Site Operations",
        location: input.location.trim() || "Addis Ababa Head Office",
        projectId: input.projectId || null,
        dailyWageRate,
        overtimeHourlyRate,
        ...(input.status ? { status: input.status } : {}),
        notes: input.notes?.trim() || null,
      },
    });

    revalidatePath("/hr/manpower");
    return { success: true };
  } catch (err: any) {
    console.error("updateDailyWorker error:", err);
    return { success: false, error: err?.message || "Failed to update daily worker." };
  }
}

export async function toggleDailyWorkerStatus(id: string, nextStatus: "ACTIVE" | "INACTIVE" | "TERMINATED") {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return { success: false, error: "Authentication required." };
    }
    const auth = await requireModulePermission(undefined, "HR", "EDIT", "HRM_MANAGE_PERSONNEL");
    if (!auth.allowed) {
      return { success: false, error: auth.message || "Permission denied." };
    }

    await prisma.dailyWorker.update({
      where: { id },
      data: { status: nextStatus },
    });

    revalidatePath("/hr/manpower");
    return { success: true };
  } catch (err: any) {
    console.error("toggleDailyWorkerStatus error:", err);
    return { success: false, error: err?.message || "Failed to update worker status." };
  }
}

export async function recordDailyWorkerAttendance(input: {
  workerId: string;
  workDate: string;
  attendanceStatus: "PRESENT" | "HALF_DAY" | "ABSENT" | "LEAVE";
  approvedDays?: number;
  regularHours?: number;
  otHours?: number;
  dailyRateApplied?: number;
  projectId?: string | null;
  location?: string;
  department?: string;
  remarks?: string | null;
}) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return { success: false, error: "Authentication required." };
    }
    const auth = await requireModulePermission(undefined, "HR", "CREATE", "HRM_MANAGE_PERSONNEL");
    if (!auth.allowed) {
      return { success: false, error: auth.message || "Permission denied." };
    }

    const worker = await prisma.dailyWorker.findUnique({ where: { id: input.workerId } });
    if (!worker) {
      return { success: false, error: "Daily worker record not found." };
    }

    const workDate = normalizeWorkDate(input.workDate);
    const approvedDays =
      input.approvedDays !== undefined && Number.isFinite(Number(input.approvedDays))
        ? Math.max(0, Math.min(1, Number(input.approvedDays)))
        : getDefaultApprovedDays(input.attendanceStatus);

    const regularHours =
      input.regularHours !== undefined
        ? Math.max(0, Math.min(24, Number(input.regularHours)))
        : Math.round(approvedDays * 8 * 100) / 100;
    const otHours = Math.max(0, Math.min(16, Number(input.otHours || 0)));

    const dailyRateApplied =
      input.dailyRateApplied !== undefined && Number.isFinite(Number(input.dailyRateApplied))
        ? Math.max(0, Number(input.dailyRateApplied))
        : Number(worker.dailyWageRate);

    const otHourlyRate = Number(worker.overtimeHourlyRate || 0);
    const calculatedWage = Math.round((approvedDays * dailyRateApplied + otHours * otHourlyRate) * 100) / 100;

    const existing = await prisma.dailyWorkerAttendance.findUnique({
      where: { workerId_workDate: { workerId: worker.id, workDate } },
    });

    if (existing && existing.approvalStatus === "PAID") {
      return { success: false, error: "Attendance for this date is already PAID and locked." };
    }

    const record = await prisma.dailyWorkerAttendance.upsert({
      where: { workerId_workDate: { workerId: worker.id, workDate } },
      create: {
        workerId: worker.id,
        workDate,
        projectId: input.projectId !== undefined ? input.projectId || null : worker.projectId,
        location: input.location?.trim() || worker.location,
        department: input.department?.trim() || worker.department,
        attendanceStatus: input.attendanceStatus,
        approvedDays,
        regularHours,
        otHours,
        dailyRateApplied,
        calculatedWage,
        approvalStatus: "PENDING",
        remarks: input.remarks?.trim() || null,
      },
      update: {
        projectId: input.projectId !== undefined ? input.projectId || null : worker.projectId,
        location: input.location?.trim() || worker.location,
        department: input.department?.trim() || worker.department,
        attendanceStatus: input.attendanceStatus,
        approvedDays,
        regularHours,
        otHours,
        dailyRateApplied,
        calculatedWage,
        remarks: input.remarks?.trim() || null,
      },
    });

    revalidatePath("/hr/manpower");
    return { success: true, id: record.id, calculatedWage };
  } catch (err: any) {
    console.error("recordDailyWorkerAttendance error:", err);
    return { success: false, error: err?.message || "Failed to record daily attendance." };
  }
}

export async function bulkMarkDailyAttendance(input: {
  workerIds: string[];
  workDate: string;
  attendanceStatus: "PRESENT" | "HALF_DAY" | "ABSENT";
  projectId?: string | null;
  location?: string;
  department?: string;
}) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return { success: false, error: "Authentication required." };
    }
    const auth = await requireModulePermission(undefined, "HR", "CREATE", "HRM_MANAGE_PERSONNEL");
    if (!auth.allowed) {
      return { success: false, error: auth.message || "Permission denied." };
    }

    if (!input.workerIds.length) {
      return { success: false, error: "Select at least one active worker." };
    }

    const workDate = normalizeWorkDate(input.workDate);
    const workers = await prisma.dailyWorker.findMany({
      where: { id: { in: input.workerIds } },
    });

    const approvedDays = getDefaultApprovedDays(input.attendanceStatus);
    const regularHours = Math.round(approvedDays * 8 * 100) / 100;

    let updatedCount = 0;
    for (const worker of workers) {
      const existing = await prisma.dailyWorkerAttendance.findUnique({
        where: { workerId_workDate: { workerId: worker.id, workDate } },
      });
      if (existing && existing.approvalStatus === "PAID") continue;

      const rate = Number(worker.dailyWageRate);
      const calculatedWage = Math.round(approvedDays * rate * 100) / 100;

      await prisma.dailyWorkerAttendance.upsert({
        where: { workerId_workDate: { workerId: worker.id, workDate } },
        create: {
          workerId: worker.id,
          workDate,
          projectId: input.projectId !== undefined ? input.projectId || null : worker.projectId,
          location: input.location?.trim() || worker.location,
          department: input.department?.trim() || worker.department,
          attendanceStatus: input.attendanceStatus,
          approvedDays,
          regularHours,
          otHours: 0,
          dailyRateApplied: rate,
          calculatedWage,
          approvalStatus: "PENDING",
        },
        update: {
          attendanceStatus: input.attendanceStatus,
          approvedDays,
          regularHours,
          dailyRateApplied: rate,
          calculatedWage: Math.round((approvedDays * rate + Number(existing?.otHours || 0) * Number(worker.overtimeHourlyRate || 0)) * 100) / 100,
        },
      });
      updatedCount++;
    }

    revalidatePath("/hr/manpower");
    return { success: true, count: updatedCount };
  } catch (err: any) {
    console.error("bulkMarkDailyAttendance error:", err);
    return { success: false, error: err?.message || "Bulk attendance update failed." };
  }
}

export async function approveDailyAttendance(attendanceIds: string[]) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return { success: false, error: "Authentication required." };
    }
    const auth = await requireModulePermission(undefined, "HR", "APPROVE", "HRM_MANAGE_PERSONNEL");
    if (!auth.allowed) {
      return { success: false, error: auth.message || "Permission denied." };
    }
    if (!attendanceIds.length) {
      return { success: false, error: "No attendance records selected." };
    }

    const approver =
      (session.user as any)?.name || (session.user as any)?.username || "HR Approver";

    const res = await prisma.dailyWorkerAttendance.updateMany({
      where: {
        id: { in: attendanceIds },
        approvalStatus: "PENDING",
      },
      data: {
        approvalStatus: "APPROVED",
        approvedBy: approver,
        approvedAt: new Date(),
      },
    });

    revalidatePath("/hr/manpower");
    return { success: true, count: res.count };
  } catch (err: any) {
    console.error("approveDailyAttendance error:", err);
    return { success: false, error: err?.message || "Failed to approve attendance." };
  }
}

export async function markDailyAttendancePaid(attendanceIds: string[]) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return { success: false, error: "Authentication required." };
    }
    const auth = await requireModulePermission(undefined, "HR", "APPROVE", "HRM_MANAGE_PERSONNEL");
    if (!auth.allowed) {
      return { success: false, error: auth.message || "Permission denied." };
    }
    if (!attendanceIds.length) {
      return { success: false, error: "No attendance records selected." };
    }

    const res = await prisma.dailyWorkerAttendance.updateMany({
      where: {
        id: { in: attendanceIds },
        approvalStatus: "APPROVED",
      },
      data: {
        approvalStatus: "PAID",
      },
    });

    revalidatePath("/hr/manpower");
    return { success: true, count: res.count };
  } catch (err: any) {
    console.error("markDailyAttendancePaid error:", err);
    return { success: false, error: err?.message || "Failed to mark attendance paid." };
  }
}

export async function importDailyWorkersFromExcel(input: {
  rows: DailyWorkerExcelImportRow[];
  duplicateMode?: "SKIP" | "UPDATE";
}) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return {
        success: false,
        message: "Authentication required.",
        importedCount: 0,
        updatedCount: 0,
        skippedCount: 0,
        errors: [] as string[],
      };
    }
    const auth = await requireModulePermission(undefined, "HR", "CREATE", "HRM_MANAGE_PERSONNEL");
    if (!auth.allowed) {
      return {
        success: false,
        message: auth.message || "Permission denied.",
        importedCount: 0,
        updatedCount: 0,
        skippedCount: 0,
        errors: [] as string[],
      };
    }

    const rows = input.rows || [];
    const duplicateMode = input.duplicateMode === "UPDATE" ? "UPDATE" : "SKIP";

    const [projects, existingWorkers] = await Promise.all([
      prisma.project.findMany({ select: { id: true, code: true, name: true } }),
      prisma.dailyWorker.findMany({ select: { id: true, workerCode: true } }),
    ]);

    const existingByCode = new Map(
      existingWorkers.map((w) => [w.workerCode.trim().toUpperCase(), w.id])
    );

    let maxSeq = 1000;
    for (const w of existingWorkers) {
      const m = w.workerCode.match(/DW-(\d+)/i);
      if (m) {
        const n = parseInt(m[1], 10);
        if (n > maxSeq) maxSeq = n;
      }
    }
    const nextCode = () => {
      while (true) {
        maxSeq++;
        const candidate = `DW-${String(maxSeq).padStart(4, "0")}`;
        if (!existingByCode.has(candidate)) return candidate;
      }
    };

    const matchProjectId = (codeOrName?: string | null): string | null => {
      if (!codeOrName) return null;
      const needle = codeOrName.trim().toLowerCase();
      if (!needle) return null;
      const exact = projects.find(
        (p) => p.code.toLowerCase() === needle || p.name.toLowerCase() === needle
      );
      return exact ? exact.id : null;
    };

    let importedCount = 0;
    let updatedCount = 0;
    let skippedCount = 0;
    const errors: string[] = [];

    for (const r of rows) {
      const fullName = (r.fullName || "").trim();
      if (!fullName) {
        errors.push(`Row ${r.rowNumber}: Full Name is required.`);
        continue;
      }
      const rate = Number(r.dailyWageRate);
      if (!Number.isFinite(rate) || rate < 0) {
        errors.push(`Row ${r.rowNumber} (${fullName}): Daily Wage Rate must be >= 0.`);
        continue;
      }

      const rawCode = (r.workerCode || "").trim().toUpperCase();
      const workerCode = rawCode || nextCode();
      const existingId = existingByCode.get(workerCode);

      if (existingId && duplicateMode === "SKIP") {
        skippedCount++;
        continue;
      }

      const skillUpper = (r.skillLevel || "").trim().toUpperCase();
      const skillLevel =
        skillUpper === "SKILLED" || skillUpper === "SEMI_SKILLED"
          ? skillUpper
          : "UNSKILLED";

      const payload = {
        fullName,
        fullNameAmharic: r.fullNameAmharic?.trim() || null,
        phone: r.phone?.trim() || null,
        nationalId: r.nationalId?.trim() || null,
        trade: r.trade?.trim() || "Daily Laborer (የቀን ሠራተኛ)",
        skillLevel,
        department: r.department?.trim() || "Site Operations",
        location: r.location?.trim() || "Addis Ababa Head Office",
        projectId: matchProjectId(r.projectCodeOrName),
        dailyWageRate: rate,
        overtimeHourlyRate: Math.max(0, Number(r.overtimeHourlyRate || 0)),
        hireDate: r.hireDate ? normalizeWorkDate(r.hireDate) : new Date(),
        notes: r.notes?.trim() || null,
      };

      if (existingId) {
        await prisma.dailyWorker.update({ where: { id: existingId }, data: payload });
        updatedCount++;
      } else {
        const created = await prisma.dailyWorker.create({
          data: { workerCode, ...payload, status: "ACTIVE" },
        });
        existingByCode.set(workerCode, created.id);
        importedCount++;
      }
    }

    revalidatePath("/hr/manpower");
    return {
      success: importedCount + updatedCount > 0 || errors.length === 0,
      message: `Daily Worker Excel import: ${importedCount} created, ${updatedCount} updated, ${skippedCount} skipped${
        errors.length ? `, ${errors.length} error(s)` : ""
      }.`,
      importedCount,
      updatedCount,
      skippedCount,
      errors,
    };
  } catch (err: any) {
    console.error("importDailyWorkersFromExcel error:", err);
    return {
      success: false,
      message: err?.message || "Failed to import daily workers.",
      importedCount: 0,
      updatedCount: 0,
      skippedCount: 0,
      errors: [] as string[],
    };
  }
}

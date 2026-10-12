"use server";

import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { revalidatePath } from "next/cache";

function safeRevalidate(path: string) {
  try {
    revalidatePath(path);
  } catch {
    // Graceful fallback outside Next.js request store
  }
}

/**
 * 1. Save Custom Smart Report configuration
 */
export async function saveSmartReport(
  name: string,
  reportType: string,
  filters: any,
  visibleColumns: string[]
): Promise<{ success: boolean; message: string; reportId?: string }> {
  try {
    const session = await getServerSession(authOptions).catch(() => null);
    const actorId = session?.user ? (session.user as any).id : null;
    const actorName = session?.user
      ? (session.user as any).username || session.user.name
      : "System User";

    const audit = await prisma.auditLog.create({
      data: {
        userId: actorId,
        action: "SAVE_SMART_REPORT",
        entity: "SmartReport",
        entityId: `REP-${Date.now()}`,
        changes: {
          reportName: name,
          reportType,
          savedBy: actorName,
          filters,
          visibleColumns,
          savedAt: new Date().toISOString(),
        },
      },
    });

    safeRevalidate("/reports/smart-list");

    return {
      success: true,
      message: `Report configuration "${name}" saved successfully to your Saved Reports.`,
      reportId: audit.id,
    };
  } catch (error: any) {
    console.error("saveSmartReport error:", error);
    return {
      success: false,
      message: error.message || "Failed to save smart report configuration.",
    };
  }
}

/**
 * 2. Schedule automated smart report distribution
 */
export async function scheduleSmartReport(
  reportName: string,
  reportType: string,
  frequency: "DAILY" | "WEEKLY" | "MONTHLY",
  recipients: string
): Promise<{ success: boolean; message: string }> {
  try {
    const session = await getServerSession(authOptions).catch(() => null);
    const actorId = session?.user ? (session.user as any).id : null;
    const actorName = session?.user
      ? (session.user as any).username || session.user.name
      : "System User";

    await prisma.auditLog.create({
      data: {
        userId: actorId,
        action: "SCHEDULE_SMART_REPORT",
        entity: "ScheduledReport",
        entityId: `SCH-${Date.now()}`,
        changes: {
          reportName,
          reportType,
          frequency,
          recipients: recipients.split(",").map((s) => s.trim()),
          scheduledBy: actorName,
          createdAt: new Date().toISOString(),
        },
      },
    });

    safeRevalidate("/reports/smart-list");

    return {
      success: true,
      message: `Schedule for "${reportName}" (${frequency}) created. Automated dispatch queued for ${recipients}.`,
    };
  } catch (error: any) {
    console.error("scheduleSmartReport error:", error);
    return {
      success: false,
      message: error.message || "Failed to schedule report.",
    };
  }
}

/**
 * 3. Log Smart Report Export event for OFAG / PPPA compliance
 */
export async function recordReportExport(
  reportType: string,
  format: "CSV" | "EXCEL" | "PDF" | "PRINT",
  recordCount: number
): Promise<{ success: boolean }> {
  try {
    const session = await getServerSession(authOptions).catch(() => null);
    const actorId = session?.user ? (session.user as any).id : null;
    const actorName = session?.user
      ? (session.user as any).username || session.user.name
      : "System User";

    await prisma.auditLog.create({
      data: {
        userId: actorId,
        action: "EXPORT_SMART_REPORT",
        entity: "ReportExport",
        entityId: `EXP-${Date.now()}`,
        changes: {
          reportType,
          format,
          recordCount,
          exportedBy: actorName,
          timestamp: new Date().toISOString(),
        },
      },
    });

    return { success: true };
  } catch {
    return { success: false };
  }
}

/**
 * 4. Get deep drilldown data for a Project
 */
export async function getDrilldownProjectDetails(projectId: string) {
  try {
    const project = await prisma.project.findUnique({
      where: { id: projectId },
      include: {
        manager: {
          select: { id: true, firstName: true, lastName: true, email: true, jobTitle: true },
        },
        contracts: {
          include: { variationOrders: true },
        },
        phases: {
          orderBy: { wbsCode: "asc" },
          include: { tasks: { orderBy: { priority: "desc" } } },
        },
        subContractors: {
          include: { paymentCertificates: true },
        },
        progressReports: {
          orderBy: { reportDate: "desc" },
          take: 5,
        },
        qualityInspections: {
          orderBy: { date: "desc" },
          take: 5,
        },
        budgets: true,
        purchaseOrders: {
          take: 5,
          include: { supplier: true },
        },
        closure: true,
      },
    });

    return { success: true, data: project };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

/**
 * 5. Get deep drilldown data for a Purchase Order
 */
export async function getDrilldownPODetails(poId: string) {
  try {
    const po = await prisma.purchaseOrder.findUnique({
      where: { id: poId },
      include: {
        supplier: true,
        project: true,
        lines: {
          include: { material: true },
        },
      },
    });

    return { success: true, data: po };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

/**
 * 6. Get deep drilldown data for an Inventory Material SKU
 */
export async function getDrilldownInventoryDetails(itemId: string) {
  try {
    const item = await prisma.materialItem.findUnique({
      where: { id: itemId },
      include: {
        inventory: true,
        inventoryTransactions: {
          take: 10,
          orderBy: { date: "desc" },
        },
      },
    });

    return { success: true, data: item };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

/**
 * 7. Get deep drilldown data for an Employee
 */
export async function getDrilldownEmployeeDetails(employeeId: string) {
  try {
    const employee = await prisma.employee.findUnique({
      where: { id: employeeId },
      include: {
        payrollRecords: {
          take: 6,
          orderBy: { createdAt: "desc" },
        },
        leaveRequests: {
          take: 5,
          orderBy: { appliedAt: "desc" },
        },
        disciplinaryRecords: {
          take: 3,
        },
      },
    });

    return { success: true, data: employee };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

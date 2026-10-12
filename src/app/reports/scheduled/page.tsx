import { prisma } from "@/lib/prisma";
import {
  ScheduledReportsClientView,
} from "./ScheduledReportsClientView";
import { ScheduledJobDef, ScheduleRunLog } from "./actions";

export const dynamic = "force-dynamic";

export default async function ScheduledReportsPage() {
  // Query custom scheduled reports from AuditLog
  const auditLogs = await prisma.auditLog.findMany({
    where: {
      action: {
        in: ["CREATE_SCHEDULED_REPORT", "SCHEDULE_SMART_REPORT"],
      },
    },
    orderBy: { timestamp: "desc" },
    take: 20,
  });

  const customJobs: ScheduledJobDef[] = auditLogs
    .map((log) => {
      const c = log.changes as any;
      if (!c) return null;
      return {
        id: log.entityId || `SCH-${log.id.slice(-6)}`,
        name: c.name || c.reportName || "Custom Scheduled Report",
        reportType: c.reportType || "Monthly Project Summary",
        frequency: (c.frequency || "WEEKLY") as "DAILY" | "WEEKLY" | "MONTHLY",
        timeOfDay: c.timeOfDay || "08:00 AM",
        format: (c.format || "PDF") as "PDF" | "EXCEL" | "CSV",
        recipients: Array.isArray(c.recipients)
          ? c.recipients
          : typeof c.recipients === "string"
          ? c.recipients.split(",")
          : ["pmo@tnt-construction.et"],
        channels: c.channels || ["EMAIL", "VAULT"],
        isActive: c.isActive !== false,
        lastRunAt: c.lastRunAt,
        lastRunStatus: c.lastRunStatus || "SUCCESS",
        nextRunAt: c.nextRunAt || new Date(Date.now() + 86400000 * 3).toISOString(),
        createdBy: c.createdBy || c.scheduledBy || "PMO Manager",
        createdAt: c.createdAt || log.timestamp.toISOString(),
      };
    })
    .filter(Boolean) as ScheduledJobDef[];

  // Canonical standard jobs matching enterprise Axolon ERP
  const standardJobs: ScheduledJobDef[] = [
    {
      id: "SCH-AXL-001",
      name: "Weekly PMO Project Progress & WBS Milestone Path",
      reportType: "Monthly Project Summary",
      frequency: "WEEKLY",
      timeOfDay: "08:00 AM",
      format: "PDF",
      recipients: ["pmo@tnt-construction.et", "director@tnt-construction.et"],
      channels: ["EMAIL", "VAULT"],
      isActive: true,
      lastRunAt: new Date(Date.now() - 86400000 * 2).toISOString(),
      lastRunStatus: "SUCCESS",
      nextRunAt: new Date(Date.now() + 86400000 * 5).toISOString(),
      createdBy: "System Administrator",
      createdAt: "2026-03-01T08:00:00.000Z",
    },
    {
      id: "SCH-AXL-002",
      name: "Daily Equipment Fleet SMU & Fuel Intake Log",
      reportType: "Heavy Equipment Fleet Daily Shift Log (OF-018)",
      frequency: "DAILY",
      timeOfDay: "07:30 AM",
      format: "EXCEL",
      recipients: ["workshop@tnt-construction.et", "logistics@tnt-construction.et"],
      channels: ["EMAIL", "WEBHOOK"],
      isActive: true,
      lastRunAt: new Date(Date.now() - 86400000).toISOString(),
      lastRunStatus: "SUCCESS",
      nextRunAt: new Date(Date.now() + 86400000).toISOString(),
      createdBy: "Equipment Manager",
      createdAt: "2026-03-05T08:00:00.000Z",
    },
    {
      id: "SCH-AXL-003",
      name: "Monthly Statutory ERCA Payroll & Pension Tax Reconciliation",
      reportType: "Statutory Payroll Withholding & Pension ERCA Filing",
      frequency: "MONTHLY",
      timeOfDay: "09:00 AM",
      format: "PDF",
      recipients: ["finance@tnt-construction.et", "cfo@tnt-construction.et"],
      channels: ["EMAIL", "VAULT"],
      isActive: true,
      lastRunAt: new Date(Date.now() - 86400000 * 12).toISOString(),
      lastRunStatus: "SUCCESS",
      nextRunAt: new Date(Date.now() + 86400000 * 18).toISOString(),
      createdBy: "Finance Controller",
      createdAt: "2026-02-01T08:00:00.000Z",
    },
    {
      id: "SCH-AXL-004",
      name: "Bi-Weekly Procurement PO Fulfillment & GRN Aging",
      reportType: "Purchase Order Summary",
      frequency: "WEEKLY",
      timeOfDay: "08:30 AM",
      format: "EXCEL",
      recipients: ["procurement@tnt-construction.et", "storekeeper@tnt-construction.et"],
      channels: ["EMAIL", "VAULT"],
      isActive: true,
      lastRunAt: new Date(Date.now() - 86400000 * 4).toISOString(),
      lastRunStatus: "SUCCESS",
      nextRunAt: new Date(Date.now() + 86400000 * 3).toISOString(),
      createdBy: "Procurement Manager",
      createdAt: "2026-03-10T08:00:00.000Z",
    },
    {
      id: "SCH-AXL-005",
      name: "FIDIC Interim Payment Certificate & Subcontractor Retention Review",
      reportType: "Subcontractor Contra-Charges & Retention Ledger",
      frequency: "MONTHLY",
      timeOfDay: "10:00 AM",
      format: "PDF",
      recipients: ["commercial@tnt-construction.et", "pmo@tnt-construction.et"],
      channels: ["EMAIL", "VAULT"],
      isActive: false,
      lastRunAt: new Date(Date.now() - 86400000 * 20).toISOString(),
      lastRunStatus: "SUCCESS",
      nextRunAt: new Date(Date.now() + 86400000 * 10).toISOString(),
      createdBy: "Commercial Director",
      createdAt: "2026-02-15T08:00:00.000Z",
    },
  ];

  // Merge custom and standard jobs
  const initialJobs = [...customJobs, ...standardJobs];

  // Initial execution run history logs
  const initialHistory: ScheduleRunLog[] = [
    {
      id: "RUN-982144",
      scheduleId: "SCH-AXL-001",
      runAt: new Date(Date.now() - 86400000 * 2).toISOString(),
      triggerType: "CRON_SCHEDULED",
      status: "SUCCESS",
      recordsCount: 24,
      fileFormat: "PDF",
      fileSize: "2.4 MB",
      recipientsNotified: ["pmo@tnt-construction.et", "director@tnt-construction.et"],
      executionTimeMs: 384,
    },
    {
      id: "RUN-982143",
      scheduleId: "SCH-AXL-002",
      runAt: new Date(Date.now() - 86400000).toISOString(),
      triggerType: "CRON_SCHEDULED",
      status: "SUCCESS",
      recordsCount: 156,
      fileFormat: "EXCEL",
      fileSize: "840 KB",
      recipientsNotified: ["workshop@tnt-construction.et", "logistics@tnt-construction.et"],
      executionTimeMs: 295,
    },
    {
      id: "RUN-982142",
      scheduleId: "SCH-AXL-003",
      runAt: new Date(Date.now() - 86400000 * 12).toISOString(),
      triggerType: "CRON_SCHEDULED",
      status: "SUCCESS",
      recordsCount: 238,
      fileFormat: "PDF",
      fileSize: "3.1 MB",
      recipientsNotified: ["finance@tnt-construction.et", "cfo@tnt-construction.et"],
      executionTimeMs: 440,
    },
    {
      id: "RUN-982141",
      scheduleId: "SCH-AXL-004",
      runAt: new Date(Date.now() - 86400000 * 4).toISOString(),
      triggerType: "CRON_SCHEDULED",
      status: "SUCCESS",
      recordsCount: 48,
      fileFormat: "EXCEL",
      fileSize: "620 KB",
      recipientsNotified: ["procurement@tnt-construction.et", "storekeeper@tnt-construction.et"],
      executionTimeMs: 310,
    },
  ];

  return (
    <ScheduledReportsClientView
      initialJobs={initialJobs}
      initialHistory={initialHistory}
    />
  );
}

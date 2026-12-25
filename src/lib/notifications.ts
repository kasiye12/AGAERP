import { prisma } from "@/lib/prisma";
import { NotificationItem } from "./notificationsTypes";
import { calculateRetirementInfo } from "./ethiopianPayrollTax";
export type { NotificationItem };

const NOTIF_CACHE_TTL_MS = 30_000;
let cachedNotifications: { data: NotificationItem[]; expiresAt: number } | null = null;
let inflightNotifications: Promise<NotificationItem[]> | null = null;

export function invalidateNotificationsCache() {
  cachedNotifications = null;
}

export async function getLiveNotifications(forceFresh = false): Promise<NotificationItem[]> {
  const nowMs = Date.now();
  if (!forceFresh && cachedNotifications && nowMs < cachedNotifications.expiresAt) {
    return cachedNotifications.data;
  }
  if (!forceFresh && inflightNotifications) {
    return inflightNotifications;
  }

  inflightNotifications = (async () => {
    const notifications: NotificationItem[] = [];
    const now = new Date();
    const nowIso = now.toISOString();

    try {
      const [
        systemAlertsRes,
        lowStockRes,
        pendingReqRes,
        pendingLeaveRes,
        pendingCertRes,
        overdueTaskRes,
        maintEquipRes,
        retirementRes,
      ] = await Promise.allSettled([
        // 1. Stored System Alerts
        prisma.systemAlert.findMany({
          where: { isRead: false },
          orderBy: { createdAt: "desc" },
          take: 10,
          select: {
            id: true,
            title: true,
            description: true,
            severity: true,
            projectId: true,
            createdAt: true,
            isRead: true,
            project: { select: { name: true } },
          },
        }),
        // 2. Low Inventory / Reorder Alerts
        prisma.inventory.findMany({
          where: { reorderLevel: { not: null } },
          select: {
            id: true,
            quantityOnHand: true,
            reorderLevel: true,
            material: { select: { name: true, uom: true } },
            store: { select: { name: true } },
          },
          take: 10,
        }),
        // 3. Pending Material Requests
        prisma.materialRequest.findMany({
          where: { status: "PENDING" },
          select: {
            id: true,
            requestNo: true,
            requestDate: true,
            project: { select: { name: true } },
          },
          take: 5,
        }),
        // 4. Pending Leave Requests
        prisma.leaveRequest.findMany({
          where: { status: "PENDING" },
          select: {
            id: true,
            leaveType: true,
            appliedAt: true,
            employee: { select: { firstName: true, lastName: true } },
          },
          take: 5,
        }),
        // 5. Pending Payment Certificates
        prisma.paymentCertificate.findMany({
          where: { status: "PENDING" },
          select: {
            id: true,
            certificateNo: true,
            amount: true,
            subContractor: { select: { name: true } },
          },
          take: 5,
        }),
        // 6. Overdue Project Tasks
        prisma.task.findMany({
          where: {
            status: { not: "DONE" },
            endDate: { lt: now },
          },
          select: {
            id: true,
            name: true,
            endDate: true,
            phase: { select: { project: { select: { id: true, name: true } } } },
          },
          take: 5,
        }),
        // 7. Equipment in Maintenance
        prisma.equipment.findMany({
          where: { status: "MAINTENANCE" },
          select: { id: true, name: true, equipmentCode: true },
          take: 5,
        }),
        // 8. Employee Retirement Eligibility & Automatic Pension Exemption Alerts
        prisma.employee.findMany({
          where: {
            status: { in: ["ACTIVE", "ON_LEAVE"] },
            dateOfBirth: { not: null },
          },
          select: {
            id: true,
            employeeCode: true,
            firstName: true,
            lastName: true,
            department: true,
            dateOfBirth: true,
            retirementAge: true,
          },
        }),
      ]);

      if (systemAlertsRes.status === "fulfilled") {
        for (const alert of systemAlertsRes.value) {
          notifications.push({
            id: `sys-${alert.id}`,
            type: "SYSTEM",
            title: alert.title,
            message: alert.description + (alert.project ? ` (${alert.project.name})` : ""),
            severity: (alert.severity as "CRITICAL" | "WARNING" | "INFO") || "WARNING",
            href: alert.projectId ? `/projects/${alert.projectId}` : "/notifications",
            timestamp: alert.createdAt.toISOString(),
            isRead: alert.isRead,
          });
        }
      }

      if (lowStockRes.status === "fulfilled") {
        for (const item of lowStockRes.value) {
          if (item.reorderLevel && Number(item.quantityOnHand) <= Number(item.reorderLevel)) {
            notifications.push({
              id: `inv-${item.id}`,
              type: "INVENTORY",
              title: "Low Stock Alert",
              message: `${item.material.name} in ${item.store.name} has ${Number(item.quantityOnHand)} ${item.material.uom} (Reorder level: ${Number(item.reorderLevel)})`,
              severity: Number(item.quantityOnHand) <= 0 ? "CRITICAL" : "WARNING",
              href: "/materials",
              timestamp: nowIso,
              isRead: false,
            });
          }
        }
      }

      if (pendingReqRes.status === "fulfilled") {
        for (const req of pendingReqRes.value) {
          notifications.push({
            id: `mr-${req.id}`,
            type: "APPROVAL",
            title: "Material Request Pending",
            message: `Request ${req.requestNo} awaiting managerial approval${req.project ? ` for ${req.project.name}` : ""}`,
            severity: "WARNING",
            href: "/approvals",
            timestamp: req.requestDate.toISOString(),
            isRead: false,
          });
        }
      }

      if (pendingLeaveRes.status === "fulfilled") {
        for (const leave of pendingLeaveRes.value) {
          notifications.push({
            id: `leave-${leave.id}`,
            type: "APPROVAL",
            title: "Leave Request Awaiting Sign-off",
            message: `${leave.employee.firstName} ${leave.employee.lastName} requested ${leave.leaveType} leave`,
            severity: "INFO",
            href: "/approvals",
            timestamp: leave.appliedAt.toISOString(),
            isRead: false,
          });
        }
      }

      if (pendingCertRes.status === "fulfilled") {
        for (const cert of pendingCertRes.value) {
          notifications.push({
            id: `cert-${cert.id}`,
            type: "APPROVAL",
            title: "Payment Certificate Pending",
            message: `Certificate ${cert.certificateNo} for ${cert.subContractor.name} (${Number(cert.amount).toLocaleString()} ETB)`,
            severity: "WARNING",
            href: "/approvals",
            timestamp: nowIso,
            isRead: false,
          });
        }
      }

      if (overdueTaskRes.status === "fulfilled") {
        for (const task of overdueTaskRes.value) {
          notifications.push({
            id: `task-${task.id}`,
            type: "TASK",
            title: "Overdue Task",
            message: `"${task.name}" is past due in ${task.phase?.project?.name || "Project"}`,
            severity: "CRITICAL",
            href: task.phase?.project ? `/projects/${task.phase.project.id}/phases` : "/projects",
            timestamp: task.endDate ? task.endDate.toISOString() : nowIso,
            isRead: false,
          });
        }
      }

      if (maintEquipRes.status === "fulfilled") {
        for (const eq of maintEquipRes.value) {
          notifications.push({
            id: `eq-${eq.id}`,
            type: "ASSET",
            title: "Equipment Under Maintenance",
            message: `${eq.name} (${eq.equipmentCode}) is currently offline for maintenance`,
            severity: "INFO",
            href: "/equipment",
            timestamp: nowIso,
            isRead: false,
          });
        }
      }

      if (retirementRes.status === "fulfilled") {
        for (const emp of retirementRes.value) {
          const rAge = Number(emp.retirementAge ?? 60);
          const info = calculateRetirementInfo(emp.dateOfBirth, rAge, now, 180);
          if (!info.isRetirementReached && !info.isApproachingRetirement) continue;

          const retDateStr = info.retirementDate ? info.retirementDate.split("T")[0] : "N/A";
          const fullName = `${emp.firstName} ${emp.lastName}`.trim();

          if (info.isRetirementReached) {
            notifications.push({
              id: `ret-${emp.id}`,
              type: "SYSTEM",
              title: `Retirement Age Reached (${info.currentAge} yrs • Pension Exempt)`,
              message: `${fullName} (${emp.employeeCode}) • ${emp.department} • Retirement Date: ${retDateStr}. Automatically excluded from pension deductions.`,
              severity: "CRITICAL",
              href: `/hr/employee/${emp.id}`,
              timestamp: info.retirementDate || nowIso,
              isRead: false,
            });
          } else {
            notifications.push({
              id: `ret-${emp.id}`,
              type: "SYSTEM",
              title: `Approaching Retirement (${info.daysUntilRetirement}d remaining)`,
              message: `${fullName} (${emp.employeeCode}) • Age ${info.currentAge} yrs • ${emp.department} • Retirement Date: ${retDateStr}.`,
              severity: info.alertTier === "URGENT" ? "WARNING" : "INFO",
              href: `/hr/employee/${emp.id}`,
              timestamp: info.retirementDate || nowIso,
              isRead: false,
            });
          }
        }
      }

      cachedNotifications = { data: notifications, expiresAt: Date.now() + NOTIF_CACHE_TTL_MS };
    } catch (error) {
      console.error("Failed to fetch live notifications:", error);
    } finally {
      inflightNotifications = null;
    }

    return notifications;
  })();

  return inflightNotifications;
}

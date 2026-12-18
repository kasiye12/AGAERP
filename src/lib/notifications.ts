import { prisma } from "@/lib/prisma";
import { NotificationItem } from "./notificationsTypes";
import { calculateRetirementInfo } from "./ethiopianPayrollTax";
export type { NotificationItem };

export async function getLiveNotifications(): Promise<NotificationItem[]> {
  const notifications: NotificationItem[] = [];
  const now = new Date();

  try {
    // 1. Stored System Alerts
    const systemAlerts = await prisma.systemAlert.findMany({
      where: { isRead: false },
      orderBy: { createdAt: "desc" },
      take: 10,
      include: { project: true }
    });

    for (const alert of systemAlerts) {
      notifications.push({
        id: `sys-${alert.id}`,
        type: "SYSTEM",
        title: alert.title,
        message: alert.description + (alert.project ? ` (${alert.project.name})` : ""),
        severity: (alert.severity as "CRITICAL" | "WARNING" | "INFO") || "WARNING",
        href: alert.projectId ? `/projects/${alert.projectId}` : "/notifications",
        timestamp: alert.createdAt.toISOString(),
        isRead: alert.isRead
      });
    }

    // 2. Low Inventory / Reorder Alerts
    const lowStockItems = await prisma.inventory.findMany({
      where: {
        reorderLevel: { not: null }
      },
      include: {
        material: true,
        store: true
      },
      take: 10
    });

    for (const item of lowStockItems) {
      if (item.reorderLevel && Number(item.quantityOnHand) <= Number(item.reorderLevel)) {
        notifications.push({
          id: `inv-${item.id}`,
          type: "INVENTORY",
          title: "Low Stock Alert",
          message: `${item.material.name} in ${item.store.name} has ${Number(item.quantityOnHand)} ${item.material.uom} (Reorder level: ${Number(item.reorderLevel)})`,
          severity: Number(item.quantityOnHand) <= 0 ? "CRITICAL" : "WARNING",
          href: "/materials",
          timestamp: now.toISOString(),
          isRead: false
        });
      }
    }

    // 3. Pending Approvals: Material Requests
    const pendingRequests = await prisma.materialRequest.findMany({
      where: { status: "PENDING" },
      include: { project: true },
      take: 5
    });

    for (const req of pendingRequests) {
      notifications.push({
        id: `mr-${req.id}`,
        type: "APPROVAL",
        title: "Material Request Pending",
        message: `Request ${req.requestNo} awaiting managerial approval${req.project ? ` for ${req.project.name}` : ""}`,
        severity: "WARNING",
        href: "/approvals",
        timestamp: req.requestDate.toISOString(),
        isRead: false
      });
    }

    // 4. Pending Approvals: Leave Requests
    const pendingLeaves = await prisma.leaveRequest.findMany({
      where: { status: "PENDING" },
      include: { employee: true },
      take: 5
    });

    for (const leave of pendingLeaves) {
      notifications.push({
        id: `leave-${leave.id}`,
        type: "APPROVAL",
        title: "Leave Request Awaiting Sign-off",
        message: `${leave.employee.firstName} ${leave.employee.lastName} requested ${leave.leaveType} leave`,
        severity: "INFO",
        href: "/approvals",
        timestamp: leave.appliedAt.toISOString(),
        isRead: false
      });
    }

    // 5. Pending Payment Certificates
    const pendingCertificates = await prisma.paymentCertificate.findMany({
      where: { status: "PENDING" },
      include: { subContractor: true },
      take: 5
    });

    for (const cert of pendingCertificates) {
      notifications.push({
        id: `cert-${cert.id}`,
        type: "APPROVAL",
        title: "Payment Certificate Pending",
        message: `Certificate ${cert.certificateNo} for ${cert.subContractor.name} (${Number(cert.amount).toLocaleString()} ETB)`,
        severity: "WARNING",
        href: "/approvals",
        timestamp: now.toISOString(),
        isRead: false
      });
    }

    // 6. Overdue Project Tasks
    const overdueTasks = await prisma.task.findMany({
      where: {
        status: { not: "DONE" },
        endDate: { lt: now }
      },
      include: {
        phase: {
          include: { project: true }
        }
      },
      take: 5
    });

    for (const task of overdueTasks) {
      notifications.push({
        id: `task-${task.id}`,
        type: "TASK",
        title: "Overdue Task",
        message: `"${task.name}" is past due in ${task.phase?.project?.name || "Project"}`,
        severity: "CRITICAL",
        href: task.phase?.project ? `/projects/${task.phase.project.id}/phases` : "/projects",
        timestamp: task.endDate ? task.endDate.toISOString() : now.toISOString(),
        isRead: false
      });
    }

    // 7. Equipment in Maintenance
    const maintenanceEquip = await prisma.equipment.findMany({
      where: { status: "MAINTENANCE" },
      take: 5
    });

    for (const eq of maintenanceEquip) {
      notifications.push({
        id: `eq-${eq.id}`,
        type: "ASSET",
        title: "Equipment Under Maintenance",
        message: `${eq.name} (${eq.equipmentCode}) is currently offline for maintenance`,
        severity: "INFO",
        href: "/equipment",
        timestamp: now.toISOString(),
        isRead: false
      });
    }

    // 8. Employee Retirement Eligibility & Automatic Pension Exemption Alerts
    const retirementCandidates = await prisma.employee.findMany({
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
    });

    for (const emp of retirementCandidates) {
      const rAge = Number(emp.retirementAge ?? 60);
      const info = calculateRetirementInfo(emp.dateOfBirth, rAge, now, 180);
      if (!info.isRetirementReached && !info.isApproachingRetirement) continue;

      const retDateStr = info.retirementDate
        ? info.retirementDate.split("T")[0]
        : "N/A";
      const fullName = `${emp.firstName} ${emp.lastName}`.trim();

      if (info.isRetirementReached) {
        notifications.push({
          id: `ret-${emp.id}`,
          type: "SYSTEM",
          title: `Retirement Age Reached (${info.currentAge} yrs • Pension Exempt)`,
          message: `${fullName} (${emp.employeeCode}) • ${emp.department} • Retirement Date: ${retDateStr}. Automatically excluded from pension deductions.`,
          severity: "CRITICAL",
          href: `/hr/employee/${emp.id}`,
          timestamp: info.retirementDate || now.toISOString(),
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
          timestamp: info.retirementDate || now.toISOString(),
          isRead: false,
        });
      }
    }
  } catch (error) {
    console.error("Failed to fetch live notifications:", error);
  }

  return notifications;
}

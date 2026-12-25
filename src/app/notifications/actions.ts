"use server";

import { getLiveNotifications, invalidateNotificationsCache, NotificationItem } from "@/lib/notifications";
import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";

function safeRevalidate(path: string) {
  try {
    revalidatePath(path);
  } catch {
    // Ignore outside request context
  }
}

export async function fetchLiveNotifications(): Promise<NotificationItem[]> {
  try {
    return await getLiveNotifications();
  } catch (error) {
    console.error("fetchLiveNotifications error:", error);
    return [];
  }
}

export async function createSystemAlert(
  formData: FormData
): Promise<{ success: boolean; message?: string; alertId?: string }> {
  try {
    const title = (formData.get("title") as string)?.trim();
    const description = (formData.get("description") as string)?.trim();
    const severity = (formData.get("severity") as string) || "WARNING";
    const category = (formData.get("category") as string) || "PROJECT_RISK";
    const projectId = (formData.get("projectId") as string)?.trim() || null;

    if (!title || !description) {
      return { success: false, message: "Alert title and description are required." };
    }

    const alert = await prisma.systemAlert.create({
      data: {
        title,
        description,
        severity,
        category,
        projectId,
        isRead: false,
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "CREATE_SYSTEM_ALERT",
        entity: "SystemAlert",
        entityId: alert.id,
        changes: {
          title,
          severity,
          category,
          projectId,
        },
      },
    });

    safeRevalidate("/notifications");
    safeRevalidate("/analytics");
    invalidateNotificationsCache();
    return { success: true, alertId: alert.id };
  } catch (error: any) {
    console.error("Failed to broadcast alert:", error);
    return { success: false, message: error?.message || "Failed to broadcast alert" };
  }
}

export async function dismissSystemAlert(id: string): Promise<{ success: boolean; message?: string }> {
  try {
    if (id.startsWith("sys-")) {
      const sysId = id.replace("sys-", "");
      await prisma.systemAlert.update({
        where: { id: sysId },
        data: { isRead: true },
      });

      await prisma.auditLog.create({
        data: {
          action: "DISMISS_SYSTEM_ALERT",
          entity: "SystemAlert",
          entityId: sysId,
          changes: { isRead: true },
        },
      });
    }

    invalidateNotificationsCache();
    safeRevalidate("/notifications");
    safeRevalidate("/analytics");
    return { success: true };
  } catch (error: any) {
    console.error("Failed to dismiss alert:", error);
    return { success: false, message: error?.message || "Failed to dismiss alert" };
  }
}

export async function clearAllSystemAlerts(): Promise<{ success: boolean; message?: string }> {
  try {
    const count = await prisma.systemAlert.updateMany({
      where: { isRead: false },
      data: { isRead: true },
    });

    await prisma.auditLog.create({
      data: {
        action: "CLEAR_ALL_SYSTEM_ALERTS",
        entity: "SystemAlert",
        entityId: "batch",
        changes: { clearedCount: count.count },
      },
    });

    invalidateNotificationsCache();
    safeRevalidate("/notifications");
    safeRevalidate("/analytics");
    return { success: true };
  } catch (error: any) {
    console.error("Failed to clear alerts:", error);
    return { success: false, message: error?.message || "Failed to clear alerts" };
  }
}

export async function deleteSystemAlert(id: string): Promise<{ success: boolean; message?: string }> {
  try {
    const sysId = id.startsWith("sys-") ? id.replace("sys-", "") : id;
    await prisma.systemAlert.delete({
      where: { id: sysId },
    });

    await prisma.auditLog.create({
      data: {
        action: "DELETE_SYSTEM_ALERT",
        entity: "SystemAlert",
        entityId: sysId,
        changes: { deleted: true },
      },
    });

    invalidateNotificationsCache();
    safeRevalidate("/notifications");
    safeRevalidate("/analytics");
    return { success: true };
  } catch (error: any) {
    console.error("Failed to delete alert:", error);
    return { success: false, message: error?.message || "Failed to delete alert" };
  }
}

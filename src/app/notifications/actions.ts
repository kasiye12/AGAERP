"use server";

import { getLiveNotifications, NotificationItem } from "@/lib/notifications";
import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";

export async function fetchLiveNotifications(): Promise<NotificationItem[]> {
  try {
    return await getLiveNotifications();
  } catch (error) {
    console.error("fetchLiveNotifications error:", error);
    return [];
  }
}

export async function dismissSystemAlert(id: string) {
  try {
    if (id.startsWith("sys-")) {
      const sysId = id.replace("sys-", "");
      await prisma.systemAlert.update({
        where: { id: sysId },
        data: { isRead: true }
      });
    }
    revalidatePath("/notifications");
    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function clearAllSystemAlerts() {
  try {
    await prisma.systemAlert.updateMany({
      where: { isRead: false },
      data: { isRead: true }
    });
    revalidatePath("/notifications");
    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

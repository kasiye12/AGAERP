import { NextResponse } from "next/server";
import { getLiveNotifications, invalidateNotificationsCache } from "@/lib/notifications";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const notifications = await getLiveNotifications();
    return NextResponse.json(
      {
        success: true,
        data: notifications,
        unreadCount: notifications.filter((n) => !n.isRead).length
      },
      {
        headers: {
          "Cache-Control": "private, max-age=15, stale-while-revalidate=30",
        },
      }
    );
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || "Failed to fetch notifications" },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { action, id } = body;

    if (action === "MARK_READ" && id) {
      if (id.startsWith("sys-")) {
        const sysId = id.replace("sys-", "");
        await prisma.systemAlert.update({
          where: { id: sysId },
          data: { isRead: true }
        });
      }
      invalidateNotificationsCache();
      return NextResponse.json({ success: true });
    }

    if (action === "MARK_ALL_READ") {
      await prisma.systemAlert.updateMany({
        where: { isRead: false },
        data: { isRead: true }
      });
      invalidateNotificationsCache();
      return NextResponse.json({ success: true });
    }

    return NextResponse.json({ success: false, error: "Invalid action" }, { status: 400 });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || "Action failed" },
      { status: 500 }
    );
  }
}

import { getLiveNotifications } from "@/lib/notifications";
import { prisma } from "@/lib/prisma";
import { NotificationsClientView } from "./NotificationsClientView";

export const dynamic = "force-dynamic";

export default async function NotificationsPage() {
  const [alerts, projects] = await Promise.all([
    getLiveNotifications(),
    prisma.project.findMany({
      select: {
        id: true,
        code: true,
        name: true,
      },
      orderBy: { name: "asc" },
    }),
  ]);

  return (
    <div className="pb-16">
      <NotificationsClientView alerts={alerts} projects={projects} />
    </div>
  );
}

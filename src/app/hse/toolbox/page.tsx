import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getUserAccessibleProjectIds } from "@/lib/projectAccess";
import { ToolboxClientView } from "./ToolboxClientView";

export const dynamic = "force-dynamic";

export default async function HseToolboxPage() {
  const session = await getServerSession(authOptions);
  const userId = (session?.user as any)?.id;
  const accessibleProjectIds = userId
    ? await getUserAccessibleProjectIds(userId, "SITE_DIARY")
    : null;

  const [toolboxTalks, hazardCards, ppeAudits, projects] = await Promise.all([
    prisma.toolboxTalkRecord.findMany({
      where:
        accessibleProjectIds !== null
          ? { projectId: { in: accessibleProjectIds } }
          : undefined,
      include: {
        project: true,
      },
      orderBy: { talkDate: "desc" },
    }),
    prisma.hazardObservationCard.findMany({
      where:
        accessibleProjectIds !== null
          ? { projectId: { in: accessibleProjectIds } }
          : undefined,
      include: {
        project: true,
      },
      orderBy: { observationDate: "desc" },
    }),
    prisma.dailyPpeAudit.findMany({
      where:
        accessibleProjectIds !== null
          ? { projectId: { in: accessibleProjectIds } }
          : undefined,
      include: {
        project: true,
      },
      orderBy: { auditDate: "desc" },
    }),
    prisma.project.findMany({
      where:
        accessibleProjectIds !== null
          ? { id: { in: accessibleProjectIds } }
          : undefined,
      select: { id: true, name: true, code: true },
      orderBy: { name: "asc" },
    }),
  ]);

  return (
    <div className="p-4 sm:p-8 max-w-7xl mx-auto">
      <ToolboxClientView
        initialToolboxTalks={toolboxTalks}
        initialHazardCards={hazardCards}
        initialPpeAudits={ppeAudits}
        projects={projects}
      />
    </div>
  );
}

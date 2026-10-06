import { prisma } from "@/lib/prisma";
import { ToolboxClientView } from "./ToolboxClientView";

export const dynamic = "force-dynamic";

export default async function HseToolboxPage() {
  const [toolboxTalks, hazardCards, ppeAudits, projects] = await Promise.all([
    prisma.toolboxTalkRecord.findMany({
      include: {
        project: true,
      },
      orderBy: { talkDate: "desc" },
    }),
    prisma.hazardObservationCard.findMany({
      include: {
        project: true,
      },
      orderBy: { observationDate: "desc" },
    }),
    prisma.dailyPpeAudit.findMany({
      include: {
        project: true,
      },
      orderBy: { auditDate: "desc" },
    }),
    prisma.project.findMany({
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

import { prisma } from "@/lib/prisma";
import { PenaltyClientView } from "./PenaltyClientView";

export const dynamic = "force-dynamic";

export default async function PenaltiesPage() {
  const [penalties, projects, subcontractors] = await Promise.all([
    prisma.subcontractorDelayPenalty.findMany({
      include: {
        subContractor: true,
        project: true,
      },
      orderBy: { scheduledDate: "desc" },
    }),
    prisma.project.findMany({
      select: { id: true, name: true, code: true },
      orderBy: { name: "asc" },
    }),
    prisma.subContractor.findMany({
      select: {
        id: true,
        name: true,
        agreementNo: true,
        contractSum: true,
        projectId: true,
      },
      orderBy: { name: "asc" },
    }),
  ]);

  return (
    <div className="p-4 sm:p-8 max-w-7xl mx-auto">
      <PenaltyClientView
        penalties={penalties}
        projects={projects}
        subcontractors={subcontractors}
      />
    </div>
  );
}

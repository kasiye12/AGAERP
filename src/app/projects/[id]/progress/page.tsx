import { prisma } from "@/lib/prisma";
import { notFound, redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { checkUserProjectAccess } from "@/lib/projectAccess";
import ProgressClientView, {
  SerializedProject,
  SerializedProgressReport,
  SerializedQualityInspection,
  SerializedPhase,
} from "./ProgressClientView";

export const dynamic = "force-dynamic";

export default async function ProgressPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const session = await getServerSession(authOptions);
  const userId = (session?.user as any)?.id;
  if (userId) {
    const access = await checkUserProjectAccess(userId, id);
    if (!access.allowed) {
      redirect(`/unauthorized?from=/projects/${id}/progress&module=PROJECTS`);
    }
  }

  const project = await prisma.project.findUnique({
    where: { id },
    include: {
      progressReports: {
        orderBy: { reportDate: "desc" },
      },
      qualityInspections: {
        orderBy: { date: "desc" },
      },
      phases: {
        include: { tasks: true },
        orderBy: { startDate: "asc" },
      },
    },
  });

  if (!project) {
    notFound();
  }

  const serializedProject: SerializedProject = {
    id: project.id,
    name: project.name,
    code: project.code,
    status: project.status,
    location: project.location,
    startDate: project.startDate ? project.startDate.toISOString() : null,
    endDate: project.endDate ? project.endDate.toISOString() : null,
  };

  const serializedReports: SerializedProgressReport[] = project.progressReports.map((r) => ({
    id: r.id,
    reportType: r.reportType,
    reportDate: r.reportDate.toISOString(),
    completionLevel: Number(r.completionLevel),
    activitiesDone: r.activitiesDone,
    projectId: r.projectId,
  }));

  const serializedInspections: SerializedQualityInspection[] = project.qualityInspections.map((i) => ({
    id: i.id,
    inspectionType: i.inspectionType,
    date: i.date.toISOString(),
    inspector: i.inspector,
    result: i.result,
    remarks: i.remarks,
    projectId: i.projectId,
  }));

  const serializedPhases: SerializedPhase[] = project.phases.map((p) => ({
    id: p.id,
    name: p.name,
    wbsCode: p.wbsCode,
    startDate: p.startDate ? p.startDate.toISOString() : null,
    endDate: p.endDate ? p.endDate.toISOString() : null,
    weightage: p.weightage ? Number(p.weightage) : null,
    status: p.status,
    tasks: p.tasks.map((t) => ({
      id: t.id,
      name: t.name,
      status: t.status,
    })),
  }));

  return (
    <ProgressClientView
      project={serializedProject}
      reports={serializedReports}
      inspections={serializedInspections}
      phases={serializedPhases}
    />
  );
}

import { prisma } from "@/lib/prisma";
import { notFound, redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { checkUserProjectAccess } from "@/lib/projectAccess";
import { PhasesClientView } from "./PhasesClientView";

export default async function PhasesPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const resolvedParams = await params;

  const session = await getServerSession(authOptions);
  const userId = (session?.user as any)?.id;
  if (userId) {
    const access = await checkUserProjectAccess(userId, resolvedParams.id);
    if (!access.allowed) {
      redirect(`/unauthorized?from=/projects/${resolvedParams.id}/phases&module=PROJECTS`);
    }
  }

  const project = await prisma.project.findUnique({
    where: { id: resolvedParams.id },
    include: {
      phases: {
        include: {
          tasks: {
            orderBy: [{ priority: "asc" }, { name: "asc" }],
          },
        },
        orderBy: [{ wbsCode: "asc" }, { startDate: "asc" }],
      },
    },
  });

  if (!project) notFound();

  // Clean serialization for Client Component boundary
  const serializedProject = {
    id: project.id,
    name: project.name,
    code: project.code,
    status: project.status,
    budget: project.budget ? Number(project.budget) : null,
    phases: project.phases.map((phase) => ({
      id: phase.id,
      name: phase.name,
      wbsCode: phase.wbsCode,
      startDate: phase.startDate ? phase.startDate.toISOString() : null,
      endDate: phase.endDate ? phase.endDate.toISOString() : null,
      allocatedBudget: phase.allocatedBudget ? Number(phase.allocatedBudget) : null,
      weightage: phase.weightage ? Number(phase.weightage) : 10,
      status: phase.status,
      tasks: phase.tasks.map((task) => ({
        id: task.id,
        name: task.name,
        description: task.description,
        priority: task.priority,
        assignedTo: task.assignedTo,
        startDate: task.startDate ? task.startDate.toISOString() : null,
        endDate: task.endDate ? task.endDate.toISOString() : null,
        progress: task.progress,
        status: task.status,
      })),
    })),
  };

  return <PhasesClientView project={serializedProject} />;
}

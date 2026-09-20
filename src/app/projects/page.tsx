import { prisma } from "@/lib/prisma";
import { ProjectDirectoryClient } from "./ProjectDirectoryClient";

export const dynamic = "force-dynamic";

export default async function ProjectsPage() {
  const [projectsRaw, managers] = await Promise.all([
    prisma.project.findMany({
      include: {
        manager: {
          select: { id: true, firstName: true, lastName: true },
        },
        phases: {
          include: {
            tasks: {
              select: { id: true, progress: true, status: true },
            },
          },
        },
        subContractors: {
          select: { id: true },
        },
        contracts: {
          select: { id: true, contractValue: true, revisedValue: true },
        },
        progressReports: {
          orderBy: { reportDate: "desc" },
          take: 1,
          select: { completionLevel: true },
        },
      },
      orderBy: {
        code: "asc",
      },
    }),
    prisma.user.findMany({
      select: {
        id: true,
        firstName: true,
        lastName: true,
      },
      orderBy: {
        firstName: "asc",
      },
    }),
  ]);

  const projects = projectsRaw.map((p) => {
    // Calculate physical progress: prioritize latest progress report, or average task progress in phases
    let progress = 0;
    if (p.progressReports.length > 0 && p.progressReports[0].completionLevel) {
      progress = Number(p.progressReports[0].completionLevel);
    } else {
      const allTasks = p.phases.flatMap((ph) => ph.tasks);
      if (allTasks.length > 0) {
        progress =
          allTasks.reduce((sum, t) => sum + Number(t.progress || 0), 0) /
          allTasks.length;
      }
    }

    const tasksCount = p.phases.reduce((sum, ph) => sum + ph.tasks.length, 0);

    return {
      id: p.id,
      code: p.code,
      name: p.name,
      description: p.description,
      location: p.location,
      status: p.status,
      budget: p.budget,
      startDate: p.startDate,
      endDate: p.endDate,
      manager: p.manager,
      phasesCount: p.phases.length,
      tasksCount,
      subContractorsCount: p.subContractors.length,
      contractsCount: p.contracts.length,
      progressPercent: progress,
    };
  });

  const totalPortfolioValue = projects.reduce(
    (sum, p) => sum + (p.budget ? Number(p.budget) : 0),
    0
  );

  const activeProjectsCount = projects.filter((p) => p.status === "ACTIVE").length;

  const avgProgressPercent =
    projects.length > 0
      ? projects.reduce((sum, p) => sum + p.progressPercent, 0) /
        projects.length
      : 0;

  const totalSubcontractors = projects.reduce(
    (sum, p) => sum + p.subContractorsCount,
    0
  );

  return (
    <div className="max-w-7xl mx-auto pb-16">
      <ProjectDirectoryClient
        projects={projects}
        managers={managers}
        totalPortfolioValue={totalPortfolioValue}
        activeProjectsCount={activeProjectsCount}
        avgProgressPercent={avgProgressPercent}
        totalSubcontractors={totalSubcontractors}
      />
    </div>
  );
}

import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getUserAccessibleProjectIds } from "@/lib/projectAccess";
import {
  ProjectsClientView,
  ProjectCardData,
  ManagerData,
} from "./ProjectsClientView";
import {
  calculateLaborAmount,
  calculateMaterialAmount,
  calculateEquipmentAmount,
} from "@/lib/engineering";

export const dynamic = "force-dynamic";

export default async function ProjectsPage() {
  const session = await getServerSession(authOptions);
  const userId = (session?.user as any)?.id;
  const accessibleProjectIds = userId
    ? await getUserAccessibleProjectIds(userId)
    : null;

  const projectWhere =
    accessibleProjectIds !== null
      ? { id: { in: accessibleProjectIds } }
      : {};

  const [projectsRaw, managersRaw] = await Promise.all([
    prisma.project.findMany({
      where: projectWhere,
      include: {
        manager: {
          select: { id: true, firstName: true, lastName: true, email: true },
        },
        userAssignments: {
          where: { isActive: true },
          include: {
            user: { select: { id: true, firstName: true, lastName: true } },
          },
        },
        phases: {
          include: {
            tasks: true,
          },
          orderBy: { wbsCode: "asc" },
        },
        subContractors: {
          select: {
            id: true,
            name: true,
            trade: true,
            contractSum: true,
            status: true,
          },
        },
        contracts: {
          include: {
            variationOrders: true,
          },
          orderBy: { signingDate: "desc" },
        },
        progressReports: {
          orderBy: { reportDate: "desc" },
          take: 2,
        },
        equipmentDeployments: {
          select: { id: true, status: true },
        },
        budgets: {
          select: { id: true, allocatedAmount: true, utilizedAmount: true },
        },
        closure: {
          select: {
            id: true,
            closureStatus: true,
            retentionTotalAmount: true,
            clientAcceptance: true,
          },
        },
        boqItems: {
          include: {
            laborResources: true,
            materialResources: true,
            equipmentResources: true,
          },
        },
      },
      orderBy: {
        code: "asc",
      },
    }),
    prisma.user.findMany({
      where: {
        isActive: true,
      },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        email: true,
        jobTitle: true,
        role: {
          select: {
            name: true,
          },
        },
      },
      orderBy: {
        firstName: "asc",
      },
    }),
  ]);

  const managers: ManagerData[] = managersRaw.map((m) => ({
    id: m.id,
    firstName: m.firstName,
    lastName: m.lastName,
    email: m.email,
    jobTitle: m.jobTitle,
    roleName: m.role?.name,
  }));

  const projects: ProjectCardData[] = projectsRaw.map((p) => {
    // 1. Calculate physical and planned progress
    let progress = 0;
    let plannedProgress = 0;

    if (p.progressReports.length > 0 && p.progressReports[0].completionLevel) {
      progress = Number(p.progressReports[0].completionLevel);
      plannedProgress = progress; // Based on baseline scheduled trajectory
    } else {
      const allTasks = p.phases.flatMap((ph) => ph.tasks);
      if (allTasks.length > 0) {
        progress =
          allTasks.reduce((sum, t) => sum + Number(t.progress || 0), 0) /
          allTasks.length;
        plannedProgress = progress;
      }
    }

    const tasksCount = p.phases.reduce((sum, ph) => sum + ph.tasks.length, 0);
    const criticalTasksCount = p.phases.reduce(
      (sum, ph) =>
        sum + ph.tasks.filter((t) => t.priority === "CRITICAL_PATH").length,
      0
    );

    // 2. Derive Region
    let region = "Addis Ababa";
    const locLower = (p.location || "").toLowerCase();
    if (locLower.includes("afar") || p.code.includes("AWASH")) {
      region = "Afar Region";
    } else if (locLower.includes("sidama") || locLower.includes("hawassa")) {
      region = "Sidama Region";
    } else if (
      locLower.includes("oromia") ||
      locLower.includes("jimma") ||
      locLower.includes("agaro")
    ) {
      region = "Oromia Region";
    } else if (locLower.includes("dire") || p.code.includes("DIRE")) {
      region = "Dire Dawa";
    } else if (locLower.includes("amhara") || locLower.includes("bahir")) {
      region = "Amhara Region";
    } else if (locLower.includes("tigray") || locLower.includes("mekelle")) {
      region = "Tigray Region";
    }

    // 3. Serialize Prime Contract
    const primeContractRaw = p.contracts[0] || null;
    const primeContract = primeContractRaw
      ? {
          id: primeContractRaw.id,
          contractNo: primeContractRaw.contractNo,
          title: primeContractRaw.title,
          clientName: primeContractRaw.clientName,
          contractType: primeContractRaw.contractType,
          contractValue: Number(primeContractRaw.contractValue),
          revisedValue: primeContractRaw.revisedValue
            ? Number(primeContractRaw.revisedValue)
            : null,
          advancePayment: primeContractRaw.advancePayment
            ? Number(primeContractRaw.advancePayment)
            : null,
          retentionPercent: primeContractRaw.retentionPercent
            ? Number(primeContractRaw.retentionPercent)
            : 5.0,
          status: primeContractRaw.status,
          startDate: primeContractRaw.startDate
            ? primeContractRaw.startDate.toISOString()
            : null,
          completionDate: primeContractRaw.completionDate
            ? primeContractRaw.completionDate.toISOString()
            : null,
          variationCount: primeContractRaw.variationOrders.length,
          variationTotal: primeContractRaw.variationOrders.reduce(
            (sum, vo) => sum + Number(vo.amount),
            0
          ),
        }
      : null;

    // 4. Financial metrics
    const budgetVal = p.budget ? Number(p.budget) : 0;
    const contractVal =
      primeContract?.revisedValue || primeContract?.contractValue || budgetVal;
    const retentionRate = (primeContract?.retentionPercent || 5.0) / 100;
    const retentionHeld = p.closure?.retentionTotalAmount
      ? Number(p.closure.retentionTotalAmount)
      : contractVal * retentionRate;

    const spentBudget = p.budgets.reduce(
      (sum, b) => sum + Number(b.utilizedAmount || 0),
      0
    );

    // 5. BOQ & Costing financial breakdown
    const boqItemsCount = p.boqItems.length;
    let boqRevenue = 0;
    let boqBudgetCost = 0;

    for (const item of p.boqItems) {
      const qty = Number(item.quantity);
      const rate = Number(item.unitRate);
      const rev = Number(item.revenueAmount) || qty * rate;
      boqRevenue += rev;

      const laborCost = item.laborResources.reduce((sum, l) => {
        return (
          sum +
          calculateLaborAmount(
            Number(l.numberOfWorkers),
            Number(l.totalHours),
            Number(l.wagePerDay)
          )
        );
      }, 0);

      const materialCost = item.materialResources.reduce((sum, m) => {
        return (
          sum +
          calculateMaterialAmount(
            Number(m.quantity),
            Number(m.unitRate)
          )
        );
      }, 0);

      const equipmentCost = item.equipmentResources.reduce((sum, e) => {
        return (
          sum +
          calculateEquipmentAmount(
            Number(e.totalHours),
            Number(e.ratePerHour)
          )
        );
      }, 0);

      boqBudgetCost += laborCost + materialCost + equipmentCost;
    }

    const boqProfitLoss = boqRevenue - boqBudgetCost;
    const boqMarginPercent =
      boqRevenue > 0
        ? Number(((boqProfitLoss / boqRevenue) * 100).toFixed(1))
        : 0;

    return {
      id: p.id,
      code: p.code,
      name: p.name,
      description: p.description,
      location: p.location,
      region,
      status: p.status,
      budget: budgetVal,
      startDate: p.startDate ? p.startDate.toISOString() : null,
      endDate: p.endDate ? p.endDate.toISOString() : null,
      managerId: p.managerId,
      manager: p.manager
        ? {
            id: p.manager.id,
            firstName: p.manager.firstName,
            lastName: p.manager.lastName,
            email: p.manager.email,
          }
        : null,
      phases: p.phases.map((ph) => ({
        id: ph.id,
        name: ph.name,
        wbsCode: ph.wbsCode,
        allocatedBudget: ph.allocatedBudget ? Number(ph.allocatedBudget) : 0,
        weightage: ph.weightage ? Number(ph.weightage) : 0,
        status: ph.status,
        tasks: ph.tasks.map((t) => ({
          id: t.id,
          name: t.name,
          priority: t.priority,
          status: t.status,
          progress: t.progress,
          assignedTo: t.assignedTo,
          startDate: t.startDate ? t.startDate.toISOString() : null,
          endDate: t.endDate ? t.endDate.toISOString() : null,
        })),
      })),
      phasesCount: p.phases.length,
      tasksCount,
      criticalTasksCount,
      subContractorsCount: p.subContractors.length,
      contractsCount: p.contracts.length,
      deploymentsCount: p.equipmentDeployments.length,
      progressPercent: progress,
      plannedProgressPercent: plannedProgress,
      scheduleVariance: progress - plannedProgress,
      primeContract,
      totalCommittedSpend: contractVal,
      spentBudget,
      retentionHeld,
      closureStage: p.closure?.closureStatus || null,
      boqItemsCount,
      boqRevenue,
      boqBudgetCost,
      boqProfitLoss,
      boqMarginPercent,
      assignedTeamCount: p.userAssignments?.length || 0,
    };
  });

  const totalPortfolioValue = projects.reduce((sum, p) => sum + p.budget, 0);

  const activePortfolioValue = projects
    .filter((p) => p.status === "ACTIVE")
    .reduce((sum, p) => sum + p.budget, 0);

  const activeProjectsCount = projects.filter(
    (p) => p.status === "ACTIVE"
  ).length;

  const avgProgressPercent =
    projects.length > 0
      ? projects.reduce((sum, p) => sum + p.progressPercent, 0) /
        projects.length
      : 0;

  const totalCriticalTasks = projects.reduce(
    (sum, p) => sum + p.criticalTasksCount,
    0
  );

  const totalDeployments = projects.reduce(
    (sum, p) => sum + p.deploymentsCount,
    0
  );

  const totalSubcontractors = projects.reduce(
    (sum, p) => sum + p.subContractorsCount,
    0
  );

  const totalPortfolioBOQRevenue = projects.reduce(
    (sum, p) => sum + p.boqRevenue,
    0
  );

  const totalPortfolioBOQBudget = projects.reduce(
    (sum, p) => sum + p.boqBudgetCost,
    0
  );

  const totalPortfolioBOQProfit = totalPortfolioBOQRevenue - totalPortfolioBOQBudget;

  return (
    <div className="max-w-7xl mx-auto pb-16">
      <ProjectsClientView
        projects={projects}
        managers={managers}
        totalPortfolioValue={totalPortfolioValue}
        activePortfolioValue={activePortfolioValue}
        activeProjectsCount={activeProjectsCount}
        avgProgressPercent={avgProgressPercent}
        totalCriticalTasks={totalCriticalTasks}
        totalDeployments={totalDeployments}
        totalSubcontractors={totalSubcontractors}
        totalPortfolioBOQRevenue={totalPortfolioBOQRevenue}
        totalPortfolioBOQBudget={totalPortfolioBOQBudget}
        totalPortfolioBOQProfit={totalPortfolioBOQProfit}
      />
    </div>
  );
}

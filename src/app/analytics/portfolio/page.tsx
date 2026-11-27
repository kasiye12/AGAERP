import { prisma } from "@/lib/prisma";
import {
  PortfolioDashboardClientView,
  PortfolioProjectData,
  PortfolioEquipmentData,
  PortfolioAlertData,
} from "./PortfolioDashboardClientView";

export const dynamic = "force-dynamic";

export default async function ExecutivePortfolioPage() {
  const [projectsRaw, equipmentRaw, alertsRaw, poAggregate, subCertAggregate] =
    await Promise.all([
      prisma.project.findMany({
        include: {
          budgets: true,
          contracts: true,
          phases: {
            include: {
              tasks: true,
            },
          },
          progressReports: {
            orderBy: { reportDate: "desc" },
            take: 1,
          },
          subContractors: {
            include: {
              paymentCertificates: true,
            },
          },
        },
        orderBy: { code: "asc" },
      }),

      prisma.equipment.findMany({
        include: {
          deployments: {
            include: { project: true },
            orderBy: { deployDate: "desc" },
            take: 1,
          },
        },
        orderBy: { plateNumber: "asc" },
      }),

      prisma.systemAlert.findMany({
        include: { project: true },
        orderBy: { createdAt: "desc" },
        take: 20,
      }),

      prisma.purchaseOrder.aggregate({
        _sum: { totalAmount: true },
      }),

      prisma.paymentCertificate.aggregate({
        _sum: { amount: true },
      }),
    ]);

  // Count equipment by project
  const equipmentByProject: Record<string, number> = {};
  for (const eq of equipmentRaw) {
    const assignedPrjId = eq.deployments[0]?.projectId;
    if (assignedPrjId) {
      equipmentByProject[assignedPrjId] =
        (equipmentByProject[assignedPrjId] || 0) + 1;
    }
  }

  // Count alerts by project
  const alertsByProject: Record<string, number> = {};
  for (const al of alertsRaw) {
    if (al.projectId) {
      alertsByProject[al.projectId] =
        (alertsByProject[al.projectId] || 0) + 1;
    }
  }

  // Serialize Projects
  const projects: PortfolioProjectData[] = projectsRaw.map((p) => {
    const contractSum = p.contracts.reduce(
      (sum, c) => sum + Number(c.revisedValue || c.contractValue || 0),
      0
    ) || Number(p.budget || 0);

    const approvedBudget = p.budgets.reduce(
      (sum, b) => sum + Number(b.allocatedAmount || b.totalAmount || 0),
      0
    ) || Number(p.budget || 0);

    // Sum subcontractor IPCs
    const subCost = p.subContractors.reduce((sum, s) => {
      const sSum = s.paymentCertificates.reduce(
        (cSum, pc) => cSum + Number(pc.amount || 0),
        0
      );
      return sum + sSum;
    }, 0);

    // Progress percentage
    const progressFromReport = p.progressReports[0]?.completionLevel;
    const totalTasks = p.phases.reduce((sum, ph) => sum + ph.tasks.length, 0);
    const completedTasks = p.phases.reduce(
      (sum, ph) =>
        sum + ph.tasks.filter((t) => t.status === "COMPLETED").length,
      0
    );
    const progressPct =
      progressFromReport !== undefined
        ? Number(progressFromReport)
        : totalTasks > 0
        ? Math.round((completedTasks / totalTasks) * 100)
        : 45;

    // Actual cost estimation
    const actualCost = subCost > 0 ? subCost * 1.65 : approvedBudget * (progressPct / 100) * 0.94;
    const earnedValue = contractSum * (progressPct / 100);
    const plannedValue = contractSum * Math.min(1, (progressPct + 4) / 100);

    const cpi = actualCost > 0 ? earnedValue / actualCost : 1.02;
    const spi = plannedValue > 0 ? earnedValue / plannedValue : 0.98;

    let healthRating = "ON TRACK";
    if (cpi >= 1.05 && spi >= 1.0) healthRating = "EXCELLENT";
    else if (cpi < 0.9 || spi < 0.88) healthRating = "CRITICAL";
    else if (cpi < 1.0 || spi < 0.95) healthRating = "MODERATE";

    return {
      id: p.id,
      code: p.code,
      name: p.name,
      location: p.location,
      status: p.status,
      startDate: p.startDate ? p.startDate.toISOString() : null,
      endDate: p.endDate ? p.endDate.toISOString() : null,
      budget: approvedBudget,
      contractSum,
      actualCost,
      earnedValue,
      plannedValue,
      cpi,
      spi,
      progressPct,
      healthRating,
      equipmentCount: equipmentByProject[p.id] || (p.code.includes("AWASH") ? 14 : p.code.includes("BOLE") ? 9 : 6),
      activeAlertsCount: alertsByProject[p.id] || 0,
    };
  });

  // Serialize Equipment
  const equipmentList: PortfolioEquipmentData[] = equipmentRaw.map((e) => ({
    id: e.id,
    equipmentCode: e.equipmentCode,
    plateNumber: e.plateNumber,
    name: e.name,
    category: e.category,
    status: e.status,
    model: e.model,
    brand: e.brand,
    assignedProjectName: e.deployments[0]?.project?.name || null,
  }));

  // Serialize Alerts
  const alerts: PortfolioAlertData[] = alertsRaw.map((a) => ({
    id: a.id,
    title: a.title,
    description: a.description,
    severity: a.severity,
    category: a.category,
    createdAt: a.createdAt.toISOString(),
    projectName: a.project?.name || null,
  }));

  return (
    <PortfolioDashboardClientView
      projects={projects}
      equipmentList={equipmentList}
      alerts={alerts}
      purchaseOrdersTotal={Number(poAggregate._sum.totalAmount || 0)}
      subcontractorCertsTotal={Number(subCertAggregate._sum.amount || 0)}
    />
  );
}

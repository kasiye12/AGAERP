import { prisma } from "@/lib/prisma";
import AnalyticsClientView, {
  SerializedProject,
  SerializedEquipment,
  SerializedAlert,
  SerializedAuditFinding,
  SerializedPurchaseOrder,
} from "./AnalyticsClientView";

export default async function AnalyticsPage() {
  const alertsRaw = await prisma.systemAlert.findMany({
    include: { project: true },
    orderBy: { createdAt: "desc" },
    take: 10,
  });

  const auditFindingsRaw = await prisma.auditFinding.findMany({
    where: { isResolved: false },
    include: { auditPlan: true },
    orderBy: { findingCode: "desc" },
    take: 10,
  });

  const projectsRaw = await prisma.project.findMany({
    include: {
      budgets: true,
      contracts: true,
      phases: {
        include: {
          tasks: {
            orderBy: [{ priority: "asc" }, { endDate: "asc" }],
          },
        },
        orderBy: { startDate: "asc" },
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
    orderBy: { name: "asc" },
  });

  const equipmentRaw = await prisma.equipment.findMany({
    orderBy: { plateNumber: "asc" },
  });

  const purchaseOrdersRaw = await prisma.purchaseOrder.findMany({
    orderBy: { orderDate: "desc" },
  });

  // Serialize Projects
  const projects: SerializedProject[] = projectsRaw.map((p) => ({
    id: p.id,
    code: p.code,
    name: p.name,
    location: p.location,
    status: p.status,
    startDate: p.startDate ? p.startDate.toISOString() : null,
    endDate: p.endDate ? p.endDate.toISOString() : null,
    budget: p.budget ? Number(p.budget) : 0,
    contracts: p.contracts.map((c) => ({
      id: c.id,
      contractNo: c.contractNo,
      title: c.title,
      clientName: c.clientName,
      contractValue: Number(c.contractValue || 0),
      revisedValue: c.revisedValue ? Number(c.revisedValue) : null,
      signingDate: c.signingDate ? c.signingDate.toISOString() : null,
      startDate: c.startDate ? c.startDate.toISOString() : null,
      completionDate: c.completionDate ? c.completionDate.toISOString() : null,
      revisedCompletionDate: c.revisedCompletionDate ? c.revisedCompletionDate.toISOString() : null,
      status: c.status,
    })),
    budgets: p.budgets.map((b) => ({
      id: b.id,
      budgetCode: b.budgetCode,
      fiscalYear: b.fiscalYear,
      totalAmount: Number(b.totalAmount || 0),
      allocatedAmount: Number(b.allocatedAmount || 0),
      utilizedAmount: Number(b.utilizedAmount || 0),
      status: b.status,
    })),
    phases: p.phases.map((ph) => ({
      id: ph.id,
      name: ph.name,
      wbsCode: ph.wbsCode,
      startDate: ph.startDate ? ph.startDate.toISOString() : null,
      endDate: ph.endDate ? ph.endDate.toISOString() : null,
      allocatedBudget: ph.allocatedBudget ? Number(ph.allocatedBudget) : null,
      weightage: ph.weightage ? Number(ph.weightage) : null,
      status: ph.status,
      tasks: ph.tasks.map((t) => ({
        id: t.id,
        name: t.name,
        description: t.description,
        priority: t.priority,
        assignedTo: t.assignedTo,
        startDate: t.startDate ? t.startDate.toISOString() : null,
        endDate: t.endDate ? t.endDate.toISOString() : null,
        progress: t.progress,
        status: t.status,
      })),
    })),
    progressReports: p.progressReports.map((pr) => ({
      id: pr.id,
      reportType: pr.reportType,
      reportDate: pr.reportDate.toISOString(),
      activitiesDone: pr.activitiesDone,
      completionLevel: Number(pr.completionLevel || 0),
    })),
    subContractors: p.subContractors.map((sc) => ({
      id: sc.id,
      name: sc.name,
      paymentCertificates: sc.paymentCertificates.map((pc) => ({
        id: pc.id,
        amount: Number(pc.amount || 0),
        status: pc.status,
      })),
    })),
  }));

  // Serialize Equipment
  const equipmentList: SerializedEquipment[] = equipmentRaw.map((e) => ({
    id: e.id,
    equipmentCode: e.equipmentCode,
    plateNumber: e.plateNumber,
    name: e.name,
    category: e.category,
    status: e.status,
  }));

  // Serialize Alerts
  const alerts: SerializedAlert[] = alertsRaw.map((a) => ({
    id: a.id,
    title: a.title,
    description: a.description,
    severity: a.severity,
    category: a.category,
    createdAt: a.createdAt.toISOString(),
    projectName: a.project?.name || null,
  }));

  // Serialize Audit Findings
  const auditFindings: SerializedAuditFinding[] = auditFindingsRaw.map((f) => ({
    id: f.id,
    findingCode: f.findingCode,
    description: f.description,
    severity: f.severity,
    auditPlanTitle: f.auditPlan.title,
  }));

  // Serialize Purchase Orders
  const purchaseOrders: SerializedPurchaseOrder[] = purchaseOrdersRaw.map((po) => ({
    id: po.id,
    poNumber: po.poNumber,
    orderDate: po.orderDate.toISOString(),
    status: po.status,
    totalAmount: Number(po.totalAmount || 0),
    projectId: po.projectId,
  }));

  return (
    <AnalyticsClientView
      projects={projects}
      equipmentList={equipmentList}
      alerts={alerts}
      auditFindings={auditFindings}
      purchaseOrders={purchaseOrders}
    />
  );
}

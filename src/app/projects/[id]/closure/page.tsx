import { prisma } from "@/lib/prisma";
import { notFound, redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { checkUserProjectAccess } from "@/lib/projectAccess";
import { ClosureClientView, SerializedProjectForClosure } from "./ClosureClientView";

export default async function ClosurePage({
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
      redirect(`/unauthorized?from=/projects/${resolvedParams.id}/closure&module=PROJECTS`);
    }
  }

  const project = await prisma.project.findUnique({
    where: { id: resolvedParams.id },
    include: {
      contracts: {
        include: { variationOrders: true },
        orderBy: { signingDate: "desc" },
      },
      qualityInspections: {
        orderBy: { date: "desc" },
      },
      phases: true,
      closure: {
        include: {
          snagItems: {
            orderBy: { itemNo: "asc" },
          },
        },
      },
    },
  });

  if (!project) {
    notFound();
  }

  // Clean serialization for client component boundary
  const serializedProject: SerializedProjectForClosure = {
    id: project.id,
    code: project.code,
    name: project.name,
    location: project.location || null,
    budget: project.budget ? Number(project.budget) : null,
    contracts: project.contracts.map((c) => ({
      id: c.id,
      contractNo: c.contractNo,
      title: c.title,
      clientName: c.clientName,
      consultantName: c.consultantName || null,
      contractValue: c.contractValue ? Number(c.contractValue) : null,
      signingDate: c.signingDate ? c.signingDate.toISOString() : null,
      startDate: c.startDate ? c.startDate.toISOString() : null,
      completionDate: c.completionDate ? c.completionDate.toISOString() : null,
      revisedValue: c.revisedValue ? Number(c.revisedValue) : null,
      revisedCompletionDate: c.revisedCompletionDate ? c.revisedCompletionDate.toISOString() : null,
      advancePaymentCpo: c.advancePaymentCpo || null,
      performanceBondNo: c.performanceBondNo || null,
      variationOrders: c.variationOrders.map((vo) => ({
        id: vo.id,
        voNumber: vo.voNumber,
        title: vo.title,
        amount: Number(vo.amount),
      })),
    })),
    qualityInspections: project.qualityInspections.map((q) => ({
      id: q.id,
      inspectionType: q.inspectionType,
      inspector: q.inspector,
      date: q.date.toISOString(),
      result: q.result,
      remarks: q.remarks,
    })),
    closure: project.closure
      ? {
          id: project.closure.id,
          handoverDate: project.closure.handoverDate
            ? project.closure.handoverDate.toISOString()
            : null,
          asBuiltDrawingUrl: project.closure.asBuiltDrawingUrl,
          clientAcceptance: project.closure.clientAcceptance,
          demobilizationStatus: project.closure.demobilizationStatus,
          takingOverCertNo: project.closure.takingOverCertNo,
          substantialDate: project.closure.substantialDate
            ? project.closure.substantialDate.toISOString()
            : null,
          finalAcceptanceDate: project.closure.finalAcceptanceDate
            ? project.closure.finalAcceptanceDate.toISOString()
            : null,
          dlpDurationMonths: project.closure.dlpDurationMonths,
          engineerSignOff: project.closure.engineerSignOff,
          clientSignOff: project.closure.clientSignOff,
          contractorSignOff: project.closure.contractorSignOff,
          retentionTotalAmount: Number(project.closure.retentionTotalAmount),
          retentionFirstHalf: project.closure.retentionFirstHalf,
          retentionSecondHalf: project.closure.retentionSecondHalf,
          closureStatus: project.closure.closureStatus,
          snagRemarks: project.closure.snagRemarks,
          snagItems: project.closure.snagItems.map((s) => ({
            id: s.id,
            itemNo: s.itemNo,
            description: s.description,
            location: s.location,
            tradeCategory: s.tradeCategory,
            priority: s.priority,
            status: s.status,
            responsibleParty: s.responsibleParty,
            dueDate: s.dueDate ? s.dueDate.toISOString() : null,
            rectifiedDate: s.rectifiedDate ? s.rectifiedDate.toISOString() : null,
            engineerNotes: s.engineerNotes,
            createdAt: s.createdAt.toISOString(),
          })),
        }
      : null,
  };

  return <ClosureClientView project={serializedProject} />;
}

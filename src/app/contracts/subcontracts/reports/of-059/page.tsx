import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { getUserAccessibleProjectIds } from "@/lib/projectAccess";
import {
  OF059ClientView,
  SerializedSubcontractVO,
} from "./OF059ClientView";

export const dynamic = "force-dynamic";

export default async function OF059SubcontractVoReportPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    redirect("/login");
  }

  const userId = (session.user as any)?.id;
  const accessibleProjectIds = userId
    ? await getUserAccessibleProjectIds(userId, "SUBCONTRACTORS")
    : null;

  const projectFilter =
    accessibleProjectIds !== null
      ? { projectId: { in: accessibleProjectIds } }
      : {};

  const projectWhere =
    accessibleProjectIds !== null ? { id: { in: accessibleProjectIds } } : {};

  const [rawVOs, projects, subcontractors] = await Promise.all([
    prisma.subcontractorVariationOrder.findMany({
      where: projectFilter,
      include: {
        subContractor: {
          select: {
            id: true,
            name: true,
            tinNumber: true,
          },
        },
        project: {
          select: {
            id: true,
            name: true,
            code: true,
          },
        },
      },
      orderBy: { effectiveDate: "desc" },
    }),
    prisma.project.findMany({
      where: projectWhere,
      select: {
        id: true,
        name: true,
        code: true,
      },
      orderBy: { code: "asc" },
    }),
    prisma.subContractor.findMany({
      select: {
        id: true,
        name: true,
      },
      orderBy: { name: "asc" },
    }),
  ]);

  const variationOrders: SerializedSubcontractVO[] = rawVOs.map((vo) => ({
    id: vo.id,
    voNumber: vo.voNumber,
    formCode: vo.formCode,
    docRef: vo.docRef,
    issueNo: vo.issueNo,
    subContractorId: vo.subContractorId,
    subcontractorName: vo.subContractor?.name || "Unknown Subcontractor",
    subcontractorTin: vo.subContractor?.tinNumber || null,
    projectId: vo.projectId,
    projectName: vo.project?.name || "Unknown Project",
    projectCode: vo.project?.code || "N/A",
    title: vo.title,
    variationType: vo.variationType,
    description: vo.description,
    boqItemRef: vo.boqItemRef,
    unit: vo.unit,
    quantity: Number(vo.quantity || 0),
    unitRate: Number(vo.unitRate || 0),
    amount: Number(vo.amount || 0),
    eotDays: vo.eotDays,
    baseContractSum: Number(vo.baseContractSum || 0),
    previousVoSum: Number(vo.previousVoSum || 0),
    revisedSubcontractSum: Number(vo.revisedSubcontractSum || 0),
    justification: vo.justification,
    siteInstructionRef: vo.siteInstructionRef,
    consultantApprovalRef: vo.consultantApprovalRef,
    status: vo.status,
    effectiveDate: vo.effectiveDate.toISOString(),
    preparedBy: vo.preparedBy,
    reviewedBy: vo.reviewedBy,
    certifiedBy: vo.certifiedBy,
    approvedBy: vo.approvedBy,
    createdAt: vo.createdAt.toISOString(),
  }));

  return (
    <OF059ClientView
      variationOrders={variationOrders}
      projects={projects}
      subcontractors={subcontractors}
    />
  );
}

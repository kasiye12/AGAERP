import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getUserAccessibleProjectIds } from "@/lib/projectAccess";
import { RequisitionsClientView } from "./RequisitionsClientView";

export const dynamic = "force-dynamic";

interface PageProps {
  searchParams: Promise<{ mrId?: string }>;
}

export default async function PurchaseRequisitionsPage({ searchParams }: PageProps) {
  const { mrId } = await searchParams;

  const session = await getServerSession(authOptions);
  const userId = (session?.user as any)?.id;
  const accessibleProjectIds = userId
    ? await getUserAccessibleProjectIds(userId)
    : null;

  const prWhere =
    accessibleProjectIds !== null
      ? {
          OR: [
            { projectId: { in: accessibleProjectIds } },
            { requestedById: userId },
          ],
        }
      : {};

  const projectWhere =
    accessibleProjectIds !== null
      ? { id: { in: accessibleProjectIds } }
      : {};

  const [prs, materials, projects, approvedMRs] = await Promise.all([
    prisma.purchaseRequisition.findMany({
      where: prWhere,
      orderBy: { requisitionDate: "desc" },
      include: {
        items: {
          include: { material: true },
        },
        project: true,
        materialRequest: true,
        requestedBy: true,
        approvedBy: true,
      },
    }),
    prisma.materialItem.findMany({
      orderBy: { name: "asc" },
      select: {
        id: true,
        name: true,
        code: true,
        uom: true,
        unitCost: true,
      },
    }),
    prisma.project.findMany({
      where: projectWhere,
      orderBy: { name: "asc" },
      select: {
        id: true,
        name: true,
        code: true,
      },
    }),
    prisma.materialRequest.findMany({
      where: { status: "APPROVED" },
      orderBy: { requestDate: "desc" },
      include: {
        items: {
          include: { material: true },
        },
      },
    }),
  ]);

  const serializedPRs = prs.map((pr) => {
    const totalEst = pr.items.reduce(
      (sum, it) => sum + (it.estimatedTotalPrice ? Number(it.estimatedTotalPrice) : 0),
      0
    );

    return {
      id: pr.id,
      prNumber: pr.prNumber,
      requisitionDate: pr.requisitionDate.toISOString(),
      requisitionDateEth: pr.requisitionDateEth,
      materialRequestId: pr.materialRequestId,
      materialRequestNo: pr.materialRequest?.requestNo || null,
      projectId: pr.projectId,
      projectName: pr.project?.name || null,
      department: pr.department,
      purpose: pr.purpose,
      urgency: pr.urgency,
      status: pr.status,
      requestedByName: pr.requestedBy ? `${pr.requestedBy.firstName} ${pr.requestedBy.lastName}` : "System User",
      approvedByName: pr.approvedBy ? `${pr.approvedBy.firstName} ${pr.approvedBy.lastName}` : null,
      approvalRemarks: pr.approvalRemarks,
      itemsCount: pr.items.length,
      totalEstimatedCost: totalEst,
      items: pr.items.map((it) => ({
        id: it.id,
        materialCode: it.material.code,
        materialName: it.material.name,
        uom: it.material.uom,
        quantityRequested: Number(it.quantityRequested),
        estimatedUnitPrice: it.estimatedUnitPrice ? Number(it.estimatedUnitPrice) : null,
        estimatedTotalPrice: it.estimatedTotalPrice ? Number(it.estimatedTotalPrice) : null,
        specifications: it.specifications,
      })),
    };
  });

  const serializedMaterials = materials.map((m) => ({
    id: m.id,
    name: m.name,
    code: m.code,
    uom: m.uom,
    unitCost: m.unitCost ? Number(m.unitCost) : null,
  }));

  const serializedApprovedMRs = approvedMRs.map((mr) => ({
    id: mr.id,
    requestNo: mr.requestNo,
    projectId: mr.projectId,
    items: mr.items.map((it) => ({
      materialId: it.materialId,
      quantity: Number(it.quantity),
      materialName: it.material.name,
      materialCode: it.material.code,
      uom: it.material.uom,
    })),
  }));

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <RequisitionsClientView
        initialPRs={serializedPRs}
        materials={serializedMaterials}
        projects={projects}
        approvedMaterialRequests={serializedApprovedMRs}
        preselectedMrId={mrId || null}
      />
    </div>
  );
}

import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getUserAccessibleProjectIds } from "@/lib/projectAccess";
import MaterialRequestsClientView, {
  SerializedMaterialRequest,
  SerializedInventoryTransaction,
} from "./MaterialRequestsClientView";

export const dynamic = "force-dynamic";

export default async function MaterialRequestsPage() {
  const session = await getServerSession(authOptions);
  const userId = (session?.user as any)?.id;
  const accessibleProjectIds = userId
    ? await getUserAccessibleProjectIds(userId)
    : null;

  const requestWhere =
    accessibleProjectIds !== null
      ? {
          OR: [
            { projectId: { in: accessibleProjectIds } },
            { requestorId: userId },
          ],
        }
      : {};

  const projectWhere =
    accessibleProjectIds !== null
      ? { id: { in: accessibleProjectIds } }
      : {};

  const [requests, stores, materials, projects, transactions] = await Promise.all([
    prisma.materialRequest.findMany({
      where: requestWhere,
      include: {
        project: true,
        requestor: true,
        approver: true,
        items: {
          include: {
            material: true,
          },
        },
      },
      orderBy: {
        requestDate: "desc",
      },
    }),
    prisma.store.findMany({
      select: {
        id: true,
        name: true,
        location: true,
      },
      orderBy: { name: "asc" },
    }),
    prisma.materialItem.findMany({
      select: {
        id: true,
        code: true,
        name: true,
        uom: true,
      },
      orderBy: { name: "asc" },
    }),
    prisma.project.findMany({
      where: projectWhere,
      select: {
        id: true,
        name: true,
        code: true,
      },
      orderBy: { name: "asc" },
    }),
    prisma.inventoryTransaction.findMany({
      orderBy: { date: "desc" },
      include: {
        material: true,
        project: true,
        issuedBy: true,
      },
    }),
  ]);

  const serializedRequests: SerializedMaterialRequest[] = requests.map((req) => ({
    id: req.id,
    requestNo: req.requestNo,
    status: req.status,
    requestDate: req.requestDate.toISOString(),
    requestType: req.requestType || "GENERAL",
    chassisNo: req.chassisNo,
    modelNo: req.modelNo,
    plateNumber: req.plateNumber,
    currentSmu: req.currentSmu ? Number(req.currentSmu) : null,
    purposeDescription: req.purposeDescription,
    projectId: req.projectId,
    requestorId: req.requestorId,
    approverId: req.approverId,
    project: req.project
      ? {
          id: req.project.id,
          code: req.project.code,
          name: req.project.name,
          location: req.project.location,
        }
      : null,
    requestor: {
      id: req.requestor.id,
      firstName: req.requestor.firstName || "",
      lastName: req.requestor.lastName || "",
      username: req.requestor.username,
    },
    approver: req.approver
      ? {
          id: req.approver.id,
          firstName: req.approver.firstName || "",
          lastName: req.approver.lastName || "",
          username: req.approver.username,
        }
      : null,
    items: req.items.map((item) => ({
      id: item.id,
      quantity: Number(item.quantity),
      materialId: item.materialId,
      material: {
        id: item.material.id,
        code: item.material.code,
        name: item.material.name,
        category: item.material.category,
        uom: item.material.uom,
        unitCost: Number(item.material.unitCost || 0),
        partNumber: item.material.partNumber,
        compatibleModels: item.material.compatibleModels,
      },
    })),
  }));

  const serializedTransactions: SerializedInventoryTransaction[] = transactions.map((tx) => ({
    id: tx.id,
    voucherType: tx.voucherType,
    voucherNo: tx.voucherNo,
    date: tx.date.toISOString(),
    quantity: Number(tx.quantity),
    remarks: tx.remarks,
    status: tx.status,
    material: {
      id: tx.material.id,
      code: tx.material.code,
      name: tx.material.name,
      uom: tx.material.uom,
    },
    project: tx.project
      ? {
          id: tx.project.id,
          code: tx.project.code,
          name: tx.project.name,
        }
      : null,
    issuedBy: tx.issuedBy
      ? {
          id: tx.issuedBy.id,
          firstName: tx.issuedBy.firstName || "",
          lastName: tx.issuedBy.lastName || "",
          username: tx.issuedBy.username,
        }
      : null,
  }));

  return (
    <MaterialRequestsClientView
      initialRequests={serializedRequests}
      initialTransactions={serializedTransactions}
      stores={stores}
      materials={materials}
      projects={projects}
    />
  );
}

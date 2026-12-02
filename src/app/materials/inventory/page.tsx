import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { getUserAccessibleProjectIds } from "@/lib/projectAccess";
import {
  InventoryClientView,
  InventoryTabKey,
  MaterialItemData,
  StoreData,
  ProjectData,
  TransactionData,
} from "./InventoryClientView";
import {
  SerializedMaterialRequest,
  SerializedInventoryTransaction,
} from "../requests/MaterialRequestsClientView";
import { getDeliveryStats } from "../deliveries/actions";
import { listMaterialCategoriesWithCounts } from "../actions";

export const dynamic = "force-dynamic";

const VALID_TABS = new Set<InventoryTabKey>([
  "stock",
  "vouchers",
  "requests",
  "deliveries",
  "catalog",
  "disposal",
  "reorder",
  "stores",
  "critical",
]);

export default async function InventoryDashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    redirect("/login");
  }

  const resolvedParams = await searchParams;
  const rawTab = (resolvedParams.tab || "stock") as InventoryTabKey;
  const initialTab: InventoryTabKey = VALID_TABS.has(rawTab) ? rawTab : "stock";

  const userId = (session.user as any)?.id;
  const accessibleProjectIds = userId
    ? await getUserAccessibleProjectIds(userId, "MATERIAL_REQUESTS")
    : null;

  const projectScopeFilter =
    accessibleProjectIds !== null
      ? { OR: [{ projectId: null }, { projectId: { in: accessibleProjectIds } }] }
      : undefined;

  const requestScopeFilter =
    accessibleProjectIds !== null
      ? {
          OR: [
            { projectId: { in: accessibleProjectIds } },
            { requestorId: userId },
          ],
        }
      : undefined;

  let accessibleNames: string[] | null = null;
  if (accessibleProjectIds !== null) {
    const accessibleProjects = await prisma.project.findMany({
      where: { id: { in: accessibleProjectIds } },
      select: { name: true, code: true },
    });
    accessibleNames = accessibleProjects.flatMap((p) => [p.name, p.code]);
  }
  const deliveryScopeFilter =
    accessibleNames !== null ? { projectName: { in: accessibleNames } } : undefined;

  const [
    rawMaterials,
    rawStores,
    rawProjects,
    rawTransactions,
    rawPurchaseOrders,
    rawRequests,
    rawRequestTransactions,
    deliveryStats,
    rawDeliveries,
    distinctDeliveryCategories,
    distinctDeliveryProjects,
    rawDisposals,
    materialCategories,
  ] = await Promise.all([
    prisma.materialItem.findMany({
      orderBy: { code: "asc" },
      include: {
        inventory: {
          include: {
            store: true,
          },
        },
      },
    }),
    prisma.store.findMany({
      orderBy: { name: "asc" },
    }),
    prisma.project.findMany({
      where:
        accessibleProjectIds !== null
          ? { id: { in: accessibleProjectIds } }
          : undefined,
      select: { id: true, code: true, name: true },
      orderBy: { name: "asc" },
    }),
    prisma.inventoryTransaction.findMany({
      where: projectScopeFilter,
      orderBy: { date: "desc" },
      take: 100,
      include: {
        material: {
          select: { name: true, code: true, uom: true },
        },
        store: {
          select: { name: true },
        },
        project: {
          select: { code: true, name: true },
        },
      },
    }),
    prisma.purchaseOrder.findMany({
      where: {
        status: { in: ["APPROVED", "PARTIALLY_RECEIVED"] },
        ...(projectScopeFilter || {}),
      },
      include: {
        supplier: true,
        project: true,
        lines: {
          include: { material: true },
        },
      },
      orderBy: { orderDate: "desc" },
    }),
    prisma.materialRequest.findMany({
      where: requestScopeFilter,
      include: {
        project: true,
        requestor: {
          select: { id: true, firstName: true, lastName: true, username: true },
        },
        approver: {
          select: { id: true, firstName: true, lastName: true, username: true },
        },
        items: {
          include: {
            material: true,
          },
        },
      },
      orderBy: { requestDate: "desc" },
    }),
    prisma.inventoryTransaction.findMany({
      where: projectScopeFilter,
      orderBy: { date: "desc" },
      take: 100,
      include: {
        material: true,
        project: true,
        issuedBy: {
          select: { id: true, firstName: true, lastName: true, username: true },
        },
      },
    }),
    getDeliveryStats(),
    prisma.dailyDeliveryLog.findMany({
      where: deliveryScopeFilter,
      take: 500,
      orderBy: [{ deliveryDate: "desc" }, { createdAt: "desc" }],
    }),
    prisma.dailyDeliveryLog.groupBy({
      where: deliveryScopeFilter,
      by: ["category"],
      _count: { id: true },
      orderBy: { _count: { id: "desc" } },
    }),
    prisma.dailyDeliveryLog.groupBy({
      where: deliveryScopeFilter,
      by: ["projectName"],
      _count: { id: true },
      orderBy: { _count: { id: "desc" } },
    }),
    prisma.disposalRecord.findMany({
      where: projectScopeFilter,
      include: {
        store: { select: { id: true, name: true, location: true } },
        project: { select: { id: true, code: true, name: true } },
      },
      orderBy: { disposalDate: "desc" },
    }),
    listMaterialCategoriesWithCounts(),
  ]);

  const materials: MaterialItemData[] = rawMaterials.map((m) => ({
    id: m.id,
    code: m.code,
    name: m.name,
    category: m.category,
    uom: m.uom,
    unitCost: Number(m.unitCost || 0),
    inventory: m.inventory.map((inv) => ({
      id: inv.id,
      quantityOnHand: Number(inv.quantityOnHand || 0),
      reorderLevel: Number(inv.reorderLevel || 0),
      store: {
        id: inv.store.id,
        name: inv.store.name,
        location: inv.store.location,
      },
    })),
  }));

  const stores: StoreData[] = rawStores.map((s) => ({
    id: s.id,
    name: s.name,
    location: s.location,
  }));

  const projects: ProjectData[] = rawProjects.map((p) => ({
    id: p.id,
    code: p.code,
    name: p.name,
  }));

  const transactions: TransactionData[] = rawTransactions.map((tx) => ({
    id: tx.id,
    voucherType: tx.voucherType,
    voucherNo: tx.voucherNo,
    date: tx.date.toISOString(),
    quantity: Number(tx.quantity || 0),
    unitPrice: Number(tx.unitPrice || 0),
    remarks: tx.remarks,
    status: tx.status,
    material: {
      name: tx.material.name,
      code: tx.material.code,
      uom: tx.material.uom,
    },
    store: tx.store ? { name: tx.store.name } : null,
    destinationStoreId: tx.destinationStoreId || null,
    project: tx.project ? { code: tx.project.code, name: tx.project.name } : null,
  }));

  const approvedPurchaseOrders = rawPurchaseOrders.map((po) => ({
    id: po.id,
    poNumber: po.poNumber,
    orderDate: po.orderDate.toISOString(),
    supplierName: po.supplier.name,
    supplierCode: po.supplier.supplierCode,
    supplierTin: po.supplier.tinNumber,
    projectName: po.project ? po.project.name : "Central Depot / General Stock",
    projectId: po.projectId,
    status: po.status,
    lines: po.lines.map((l) => ({
      id: l.id,
      materialId: l.materialId,
      materialName: l.material.name,
      materialCode: l.material.code,
      uom: l.material.uom,
      quantity: Number(l.quantity),
      receivedQuantity: Number(l.receivedQuantity || 0),
      unitPrice: Number(l.unitPrice),
    })),
  }));

  const serializedRequests: SerializedMaterialRequest[] = rawRequests.map((req) => ({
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

  const serializedRequestTransactions: SerializedInventoryTransaction[] =
    rawRequestTransactions.map((tx) => ({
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

  const serializedDeliveries = rawDeliveries.map((item) => ({
    ...item,
    quantity: Number(item.quantity || 0),
    damagedQty: Number(item.damagedQty || 0),
    shortageQty: Number(item.shortageQty || 0),
    deliveryDate: item.deliveryDate ? item.deliveryDate.toISOString() : null,
    createdAt: item.createdAt.toISOString(),
    updatedAt: item.updatedAt.toISOString(),
  }));

  const serializedDisposals = rawDisposals.map((d) => ({
    ...d,
    quantity: Number(d.quantity || 0),
    acquisitionCost: Number(d.acquisitionCost || 0),
    bookValue: Number(d.bookValue || 0),
    reservePrice: d.reservePrice !== null ? Number(d.reservePrice) : null,
    realizedSalePrice:
      d.realizedSalePrice !== null ? Number(d.realizedSalePrice) : null,
    netDisposalProfitLoss:
      d.netDisposalProfitLoss !== null ? Number(d.netDisposalProfitLoss) : null,
    disposalDate: d.disposalDate.toISOString(),
    executedDate: d.executedDate ? d.executedDate.toISOString() : null,
    createdAt: d.createdAt.toISOString(),
    updatedAt: d.updatedAt.toISOString(),
  }));

  const totalStockValuation = materials.reduce((sum, m) => {
    const totalQty = m.inventory.reduce((acc, inv) => acc + inv.quantityOnHand, 0);
    return sum + totalQty * m.unitCost;
  }, 0);

  const lowStockCount = materials.filter((m) => {
    const totalQty = m.inventory.reduce((acc, inv) => acc + inv.quantityOnHand, 0);
    const reorder = m.inventory.reduce((acc, inv) => acc + inv.reorderLevel, 0) || 20;
    return totalQty <= reorder;
  }).length;

  return (
    <div className="max-w-[1440px] mx-auto p-4 sm:p-6 pb-16">
      <InventoryClientView
        initialTab={initialTab}
        materials={materials}
        stores={stores}
        projects={projects}
        transactions={transactions}
        totalStockValuation={totalStockValuation}
        lowStockCount={lowStockCount}
        approvedPurchaseOrders={approvedPurchaseOrders}
        materialRequests={serializedRequests}
        requestTransactions={serializedRequestTransactions}
        deliveryItems={serializedDeliveries}
        deliveryTotalCount={deliveryStats.totalCount}
        deliveryStats={deliveryStats}
        deliveryCategories={distinctDeliveryCategories.map((c) => c.category)}
        deliveryProjects={distinctDeliveryProjects.map((p) => p.projectName)}
        disposalRecords={serializedDisposals}
        materialCategories={materialCategories}
      />
    </div>
  );
}

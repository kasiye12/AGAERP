import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import FixedAssetsClientView, {
  SerializedFixedAsset,
  SerializedAssetTransfer,
  SerializedAssetMaintenance,
  SerializedAssetDisposal,
} from "./FixedAssetsClientView";

export const dynamic = "force-dynamic";

export default async function FixedAssetsPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    redirect("/login");
  }

  const [assets, transfers, maintenances, disposals, projects] = await Promise.all([
    prisma.fixedAsset.findMany({
      orderBy: { purchaseDate: "desc" },
    }),
    prisma.fixedAssetTransfer.findMany({
      include: {
        fixedAsset: {
          select: {
            assetCode: true,
            name: true,
          },
        },
      },
      orderBy: { transferDate: "desc" },
    }),
    prisma.fixedAssetMaintenance.findMany({
      include: {
        fixedAsset: {
          select: {
            assetCode: true,
            name: true,
          },
        },
      },
      orderBy: { serviceDate: "desc" },
    }),
    prisma.disposalRecord.findMany({
      where: {
        OR: [
          { itemCategory: "FIXED_ASSET" },
          { fixedAssetId: { not: null } },
        ],
      },
      orderBy: { disposalDate: "desc" },
    }),
    prisma.project.findMany({
      select: { id: true, name: true, code: true },
      orderBy: { name: "asc" },
    }),
  ]);

  const serializedAssets: SerializedFixedAsset[] = assets.map((a) => ({
    id: a.id,
    assetCode: a.assetCode,
    name: a.name,
    category: a.category,
    subCategory: a.subCategory,
    purchaseValue: Number(a.purchaseValue),
    salvageValue: a.salvageValue ? Number(a.salvageValue) : null,
    usefulLifeYears: a.usefulLifeYears,
    purchaseDate: a.purchaseDate.toISOString(),
    serviceStart: a.serviceStart ? a.serviceStart.toISOString() : null,
    depreciationRate: Number(a.depreciationRate),
    location: a.location,
    custodian: a.custodian,
    ownershipType: a.ownershipType,
    status: a.status,
    equipmentId: a.equipmentId,
    serialNumber: a.serialNumber || null,
    modelNumber: a.modelNumber || null,
    department: a.department || null,
  }));

  const serializedTransfers: SerializedAssetTransfer[] = transfers.map((t) => ({
    id: t.id,
    transferNo: t.transferNo,
    fixedAssetId: t.fixedAssetId,
    assetCode: t.fixedAsset.assetCode,
    assetName: t.fixedAsset.name,
    fromProject: t.fromProject,
    toProject: t.toProject,
    fromDepartment: t.fromDepartment,
    toDepartment: t.toDepartment,
    fromLocation: t.fromLocation,
    toLocation: t.toLocation,
    fromCustodian: t.fromCustodian,
    toCustodian: t.toCustodian,
    transferDate: t.transferDate.toISOString(),
    transferReason: t.transferReason,
    authorizedBy: t.authorizedBy,
    handoverNotes: t.handoverNotes,
    status: t.status,
  }));

  const serializedMaintenances: SerializedAssetMaintenance[] = maintenances.map((m) => ({
    id: m.id,
    maintenanceNo: m.maintenanceNo,
    fixedAssetId: m.fixedAssetId,
    assetCode: m.fixedAsset.assetCode,
    assetName: m.fixedAsset.name,
    serviceType: m.serviceType,
    serviceDate: m.serviceDate.toISOString(),
    cost: Number(m.cost),
    provider: m.provider,
    meterReading: m.meterReading,
    nextServiceDue: m.nextServiceDue ? m.nextServiceDue.toISOString() : null,
    performedBy: m.performedBy,
    workOrderRef: m.workOrderRef,
    description: m.description,
    partsReplaced: m.partsReplaced,
    status: m.status,
  }));

  const serializedDisposals: SerializedAssetDisposal[] = disposals.map((d) => ({
    id: d.id,
    disposalNo: d.disposalNo,
    fixedAssetId: d.fixedAssetId,
    itemName: d.itemName,
    acquisitionCost: Number(d.acquisitionCost),
    bookValue: Number(d.bookValue),
    disposalMethod: d.disposalMethod,
    conditionReason: d.conditionReason,
    realizedSalePrice: d.realizedSalePrice ? Number(d.realizedSalePrice) : null,
    netDisposalProfitLoss: d.netDisposalProfitLoss ? Number(d.netDisposalProfitLoss) : null,
    disposalDate: d.disposalDate.toISOString(),
    buyerName: d.buyerName,
    buyerTin: d.buyerTin,
    committeeRecommendation: d.committeeRecommendation,
  }));

  return (
    <FixedAssetsClientView
      initialAssets={serializedAssets}
      initialTransfers={serializedTransfers}
      initialMaintenances={serializedMaintenances}
      initialDisposals={serializedDisposals}
      projects={projects}
    />
  );
}

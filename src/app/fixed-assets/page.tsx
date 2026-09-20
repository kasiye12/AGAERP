import { prisma } from "@/lib/prisma";
import FixedAssetsClientView, { SerializedFixedAsset } from "./FixedAssetsClientView";

export const dynamic = "force-dynamic";

export default async function FixedAssetsPage() {
  const assets = await prisma.fixedAsset.findMany({
    orderBy: { purchaseDate: "desc" },
  });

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
  }));

  return <FixedAssetsClientView initialAssets={serializedAssets} />;
}

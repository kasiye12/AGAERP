import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import FixedAssetsClientView, { SerializedFixedAsset } from "./FixedAssetsClientView";

export const dynamic = "force-dynamic";

export default async function FixedAssetsPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    redirect("/login");
  }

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

import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getUserAccessibleProjectIds } from "@/lib/projectAccess";
import { getCompanySettings } from "@/lib/companySettings";
import { formatDeterministicDate } from "@/lib/dateUtils";
import { formatEthiopianDate } from "@/lib/statutoryTaxes";
import { OF023ClientView, SerializedOF023SAV } from "./OF023ClientView";

export const dynamic = "force-dynamic";

interface OF023PageProps {
  searchParams: Promise<{
    id?: string;
    store?: string;
    type?: string;
    project?: string;
    category?: string;
  }>;
}

export default async function OF023Model23SAVReportPage({ searchParams }: OF023PageProps) {
  const company = await getCompanySettings();
  const params = (await searchParams) || {};

  const session = await getServerSession(authOptions);
  const userId = (session?.user as any)?.id;
  const accessibleProjectIds = userId
    ? await getUserAccessibleProjectIds(userId, "PURCHASE_REQUESTS")
    : null;

  const whereClause: any = {
    voucherType: "SAV",
  };

  if (params.id) {
    whereClause.id = params.id;
  }
  if (params.store && params.store !== "ALL") {
    whereClause.storeId = params.store;
  }
  if (params.project && params.project !== "ALL") {
    whereClause.projectId = params.project;
  }
  if (accessibleProjectIds !== null) {
    whereClause.OR = [
      { projectId: { in: accessibleProjectIds } },
      { projectId: null },
    ];
  }

  const [rawTransactions, stores, projects, materials] = await Promise.all([
    prisma.inventoryTransaction.findMany({
      where: whereClause,
      orderBy: { date: "desc" },
      include: {
        material: true,
        store: true,
        project: true,
        issuedBy: true,
      },
      take: 200,
    }),
    prisma.store.findMany({
      select: {
        id: true,
        name: true,
        location: true,
        isFrozenForCount: true,
        frozenAt: true,
        freezeReason: true,
      },
      orderBy: { name: "asc" },
    }),
    prisma.project.findMany({
      select: { id: true, code: true, name: true, location: true },
      orderBy: { name: "asc" },
    }),
    prisma.materialItem.findMany({
      select: { id: true, code: true, name: true, category: true, uom: true },
      orderBy: { name: "asc" },
    }),
  ]);

  const serializedTransactions: SerializedOF023SAV[] = rawTransactions.map((tx) => {
    const qty = Number(tx.quantity) || 0;
    const unitPrice = Number(tx.unitPrice || tx.material.unitCost) || 0;
    const totalValue = Math.abs(qty * unitPrice);
    const isSurplus = qty >= 0;

    // Detect adjustment classification from remarks or sign
    let adjustmentType = isSurplus ? "SURPLUS" : "DEFICIT";
    const rem = (tx.remarks || "").toUpperCase();
    if (rem.includes("SURPLUS")) adjustmentType = "SURPLUS";
    else if (rem.includes("SHRINKAGE") || rem.includes("SHORTAGE")) adjustmentType = "SHORTAGE";
    else if (rem.includes("DAMAGE") || rem.includes("SPOILAGE")) adjustmentType = "DAMAGE";
    else if (rem.includes("OBSOLETE") || rem.includes("SCRAP")) adjustmentType = "OBSOLESCENCE";
    else if (rem.includes("ANNUAL")) adjustmentType = "ANNUAL_COUNT";

    const issuedByName = tx.issuedBy
      ? `${tx.issuedBy.firstName} ${tx.issuedBy.lastName}`.trim()
      : "Central Inventory Controller";

    return {
      id: tx.id,
      voucherNo: tx.voucherNo,
      date: formatDeterministicDate(tx.date),
      dateEth: formatEthiopianDate(tx.date),
      rawDate: tx.date.toISOString(),
      quantity: qty,
      unitPrice,
      totalValue,
      isSurplus,
      adjustmentType,
      remarks: tx.remarks || "Physical inventory count adjustment per annual stocktaking",
      status: tx.status || "APPROVED",
      inspectionStatus: tx.inspectionStatus || "PASSED",
      inspectedBy: tx.inspectedBy || "Internal Inventory Audit Comm.",
      materialId: tx.material.id,
      materialCode: tx.material.code,
      materialName: tx.material.name,
      materialCategory: tx.material.category,
      uom: tx.material.uom,
      storeId: tx.store?.id || "DEPOT-GEN",
      storeName: tx.store?.name || "Main Central Logistics Yard",
      storeLocation: tx.store?.location || "Addis Ababa Central Depot",
      isFrozenForCount: tx.store?.isFrozenForCount || false,
      projectId: tx.project?.id || null,
      projectName: tx.project?.name || null,
      projectCode: tx.project?.code || null,
      issuedByName,
    };
  });

  return (
    <OF023ClientView
      initialTransactions={serializedTransactions}
      stores={stores.map((s) => ({
        id: s.id,
        name: s.name,
        location: s.location || "Central Storage Yard",
        isFrozenForCount: s.isFrozenForCount,
        frozenAt: s.frozenAt ? formatDeterministicDate(s.frozenAt) : null,
        freezeReason: s.freezeReason,
      }))}
      projects={projects}
      materials={materials}
      companySettings={{
        companyNameEn: company.companyNameEn,
        companyNameAm: company.companyNameAm,
        tinNumber: company.tinNumber,
        vatNumber: company.vatNumber,
        address: company.address,
        phone: company.phone,
        email: company.email,
        logoUrl: company.logoUrl,
      }}
      selectedId={params.id}
    />
  );
}

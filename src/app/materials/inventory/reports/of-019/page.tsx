import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getUserAccessibleProjectIds } from "@/lib/projectAccess";
import { getCompanySettings } from "@/lib/companySettings";
import { formatDeterministicDate } from "@/lib/dateUtils";
import { formatEthiopianDate } from "@/lib/statutoryTaxes";
import { OF019ClientView, SerializedOF019SIV } from "./OF019ClientView";

export const dynamic = "force-dynamic";

interface OF019PageProps {
  searchParams: Promise<{ id?: string; store?: string; project?: string; category?: string }>;
}

export default async function OF019Model19SIVReportPage({ searchParams }: OF019PageProps) {
  const company = await getCompanySettings();
  const params = (await searchParams) || {};

  const session = await getServerSession(authOptions);
  const userId = (session?.user as any)?.id;
  const accessibleProjectIds = userId
    ? await getUserAccessibleProjectIds(userId, "MATERIAL_REQUESTS")
    : null;

  const whereClause: any = {
    voucherType: "SIV",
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
    whereClause.projectId = { in: accessibleProjectIds };
  }

  const [rawTransactions, stores, projects] = await Promise.all([
    prisma.inventoryTransaction.findMany({
      where: whereClause,
      orderBy: { date: "desc" },
      include: {
        material: true,
        store: true,
        project: true,
        issuedBy: true,
        purchaseOrder: true,
      },
      take: 200,
    }),
    prisma.store.findMany({
      select: { id: true, name: true, location: true },
      orderBy: { name: "asc" },
    }),
    prisma.project.findMany({
      select: { id: true, code: true, name: true, location: true },
      orderBy: { name: "asc" },
    }),
  ]);

  const serializedTransactions: SerializedOF019SIV[] = rawTransactions.map((tx) => {
    const qty = Number(tx.quantity) || 0;
    const unitPrice = Number(tx.unitPrice || tx.material.unitCost) || 0;
    const totalPrice = qty * unitPrice;

    return {
      id: tx.id,
      voucherNo: tx.voucherNo,
      date: formatDeterministicDate(tx.date),
      dateEth: formatEthiopianDate(tx.date),
      storeId: tx.storeId || "central-store",
      storeName: tx.store?.name || "Central Warehouse Store",
      storeLocation: tx.store?.location || "Head Office, Addis Ababa",
      projectId: tx.projectId,
      projectName: tx.project?.name || "Enterprise General Inventory",
      projectCode: tx.project?.code || "HO-00",
      projectLocation: tx.project?.location || "Addis Ababa",
      materialId: tx.materialId,
      materialCode: tx.material.code,
      materialName: tx.material.name,
      category: tx.material.category || "GENERAL",
      uom: tx.material.uom || "PCS",
      quantity: qty,
      unitPrice,
      totalPrice,
      issuedById: tx.issuedById,
      issuedByName: tx.issuedBy
        ? `${tx.issuedBy.firstName} ${tx.issuedBy.lastName}`.trim()
        : "Main Warehouse Keeper",
      status: tx.status || "APPROVED",
      remarks: tx.remarks || "Issued for site construction activities per approved SIV requisition.",
      deliveryNoteNo: tx.deliveryNoteNo || null,
      inspectionStatus: tx.inspectionStatus || "PASSED",
      inspectedBy: tx.inspectedBy || "Site QC Inspector",
    };
  });

  return (
    <OF019ClientView
      company={{
        name: company.companyNameEn || "TNT Construction & Trading",
        nameAmharic: company.companyNameAm || "ቲ ኤን ቲ ኮንስትራክሽንና ትሬዲንግ",
        address: company.address || "Bole Sub-City, Kebele 03/05, Addis Ababa, Ethiopia",
        tin: company.tinNumber || "0004589211",
        vat: company.vatNumber || "1234567890",
        phone: company.phone || "+251-116-63-45-78",
        email: company.email || "store@tntconstruction.et",
        website: "www.tntconstruction.et",
      }}
      initialData={serializedTransactions}
      stores={stores}
      projects={projects}
      selectedVoucherId={params.id || null}
    />
  );
}

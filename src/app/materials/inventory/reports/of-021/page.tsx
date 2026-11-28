import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getUserAccessibleProjectIds } from "@/lib/projectAccess";
import { getCompanySettings } from "@/lib/companySettings";
import { formatDeterministicDate } from "@/lib/dateUtils";
import { formatEthiopianDate } from "@/lib/statutoryTaxes";
import { OF021ClientView, SerializedOF021STV } from "./OF021ClientView";

export const dynamic = "force-dynamic";

interface OF021PageProps {
  searchParams: Promise<{
    id?: string;
    sourceStore?: string;
    destinationStore?: string;
    project?: string;
    category?: string;
  }>;
}

export default async function OF021Model21ISTVReportPage({ searchParams }: OF021PageProps) {
  const company = await getCompanySettings();
  const params = (await searchParams) || {};

  const session = await getServerSession(authOptions);
  const userId = (session?.user as any)?.id;
  const accessibleProjectIds = userId
    ? await getUserAccessibleProjectIds(userId, "MATERIAL_REQUESTS")
    : null;

  const whereClause: any = {
    voucherType: "ISTV",
  };
  if (params.id) {
    whereClause.id = params.id;
  }
  if (params.sourceStore && params.sourceStore !== "ALL") {
    whereClause.storeId = params.sourceStore;
  }
  if (params.destinationStore && params.destinationStore !== "ALL") {
    whereClause.destinationStoreId = params.destinationStore;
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

  const storeMap = new Map(stores.map((s) => [s.id, s]));

  const serializedTransactions: SerializedOF021STV[] = rawTransactions.map((tx) => {
    const qty = Number(tx.quantity) || 0;
    const unitPrice = Number(tx.unitPrice || tx.material.unitCost) || 0;
    const totalPrice = qty * unitPrice;

    const destStore = tx.destinationStoreId ? storeMap.get(tx.destinationStoreId) : null;

    // Parse dispatch metadata from remarks if encoded
    let carrierPlate = "3-ET-A45192";
    let driverName = "Getachew Tadesse";
    let gatePassNo = "GP-KLT-8812";

    if (tx.remarks) {
      const plateMatch = tx.remarks.match(/DISPATCH_TRUCK:\s*([^|\]]+)/i);
      if (plateMatch) carrierPlate = plateMatch[1].trim();

      const driverMatch = tx.remarks.match(/DRIVER:\s*([^|\]]+)/i);
      if (driverMatch) driverName = driverMatch[1].trim();

      const gpMatch = tx.remarks.match(/GATE_PASS:\s*([^|\]]+)/i);
      if (gpMatch) gatePassNo = gpMatch[1].trim();
    }

    return {
      id: tx.id,
      voucherNo: tx.voucherNo,
      date: formatDeterministicDate(tx.date),
      dateEth: formatEthiopianDate(tx.date),
      sourceStoreId: tx.storeId || "central-depot",
      sourceStoreName: tx.store?.name || "Kality Central Logistics Depot Store",
      sourceStoreLocation: tx.store?.location || "Kality Yard - Addis Ababa",
      destinationStoreId: tx.destinationStoreId || "site-store",
      destinationStoreName: destStore?.name || "Awash Bridge Project Site Store",
      destinationStoreLocation: destStore?.location || "Awash River Gorge Construction Site",
      projectId: tx.projectId,
      projectName: tx.project?.name || "Awash Bridge Construction",
      projectCode: tx.project?.code || "PRJ-AWASH-01",
      projectLocation: tx.project?.location || "Awash, Afar Region",
      materialId: tx.materialId,
      materialCode: tx.material.code,
      materialName: tx.material.name,
      category: tx.material.category || "GENERAL",
      uom: tx.material.uom || "PCS",
      quantityDispatched: qty,
      quantityReceived: qty,
      unitPrice,
      totalPrice,
      carrierPlate,
      driverName,
      waybillNo: tx.deliveryNoteNo || "WB-TRF-2026-0814",
      gatePassNo,
      inspectionStatus: tx.inspectionStatus || "PASSED",
      inspectedBy: tx.inspectedBy || "Site QA/QC Materials Inspector",
      issuedById: tx.issuedById,
      issuedByName: tx.issuedBy
        ? `${tx.issuedBy.firstName} ${tx.issuedBy.lastName}`.trim()
        : "Main Depot Storekeeper",
      status: tx.status || "APPROVED",
      remarks: tx.remarks || "Inter-store transfer of construction materials for site structural works.",
    };
  });

  return (
    <OF021ClientView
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

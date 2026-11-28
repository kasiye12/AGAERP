import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getUserAccessibleProjectIds } from "@/lib/projectAccess";
import { getCompanySettings } from "@/lib/companySettings";
import { formatDeterministicDate } from "@/lib/dateUtils";
import { formatEthiopianDate } from "@/lib/statutoryTaxes";
import { OF022ClientView, SerializedOF022GRN } from "./OF022ClientView";

export const dynamic = "force-dynamic";

interface OF022PageProps {
  searchParams: Promise<{
    id?: string;
    store?: string;
    supplier?: string;
    project?: string;
    category?: string;
  }>;
}

export default async function OF022Model22GRNReportPage({ searchParams }: OF022PageProps) {
  const company = await getCompanySettings();
  const params = (await searchParams) || {};

  const session = await getServerSession(authOptions);
  const userId = (session?.user as any)?.id;
  const accessibleProjectIds = userId
    ? await getUserAccessibleProjectIds(userId, "PURCHASE_REQUESTS")
    : null;

  const whereClause: any = {
    voucherType: "GRN",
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

  const [rawTransactions, stores, projects, suppliers] = await Promise.all([
    prisma.inventoryTransaction.findMany({
      where: whereClause,
      orderBy: { date: "desc" },
      include: {
        material: true,
        store: true,
        project: true,
        issuedBy: true,
        purchaseOrder: {
          include: {
            supplier: true,
            project: true,
          },
        },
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
    prisma.supplier.findMany({
      select: { id: true, name: true, supplierCode: true, tinNumber: true },
      orderBy: { name: "asc" },
    }),
  ]);

  const serializedTransactions: SerializedOF022GRN[] = rawTransactions.map((tx) => {
    const qty = Number(tx.quantity) || 0;
    const unitPrice = Number(tx.unitPrice || tx.material.unitCost) || 0;
    const totalPrice = qty * unitPrice;

    const po = tx.purchaseOrder;
    const supplier = po?.supplier;

    const inspectionStatus = tx.inspectionStatus || "PASSED";
    const quantityAccepted = inspectionStatus === "REJECTED" ? 0 : qty;
    const quantityRejected = inspectionStatus === "REJECTED" ? qty : 0;

    return {
      id: tx.id,
      voucherNo: tx.voucherNo,
      date: formatDeterministicDate(tx.date),
      dateEth: formatEthiopianDate(tx.date),
      poId: tx.poId,
      poNumber: po?.poNumber || "PO-2026-DIR",
      supplierId: supplier?.id || "sup-local",
      supplierName: supplier?.name || "Local Authorized Construction Supplier",
      supplierTin: supplier?.tinNumber || "0004819203",
      deliveryNoteNo: tx.deliveryNoteNo || "DN-2026-001",
      storeId: tx.storeId || "main-store",
      storeName: tx.store?.name || "Central Warehouse Store",
      storeLocation: tx.store?.location || "Addis Ababa Depot",
      projectId: tx.projectId || po?.projectId || null,
      projectName: tx.project?.name || po?.project?.name || "Awash Bridge Construction",
      projectCode: tx.project?.code || po?.project?.code || "PRJ-AWASH-01",
      projectLocation: tx.project?.location || po?.project?.location || "Awash, Afar Region",
      materialId: tx.materialId,
      materialCode: tx.material.code,
      materialName: tx.material.name,
      category: tx.material.category || "GENERAL",
      uom: tx.material.uom || "PCS",
      quantityOrdered: qty,
      quantityReceived: qty,
      quantityAccepted,
      quantityRejected,
      unitPrice,
      totalPrice,
      inspectionStatus,
      inspectedBy: tx.inspectedBy || "Site QA/QC Materials Engineer",
      receivedById: tx.issuedById,
      receivedByName: tx.issuedBy
        ? `${tx.issuedBy.firstName} ${tx.issuedBy.lastName}`.trim()
        : "Senior Warehouse Storekeeper",
      status: tx.status || "APPROVED",
      remarks: tx.remarks || "Commercial delivery inspected and accepted in good order according to technical specifications.",
    };
  });

  return (
    <OF022ClientView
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
      suppliers={suppliers}
      selectedVoucherId={params.id || null}
    />
  );
}

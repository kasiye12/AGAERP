import { prisma } from "@/lib/prisma";
import { QuotationsClientView } from "./QuotationsClientView";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getUserAccessibleProjectIds } from "@/lib/projectAccess";

export const dynamic = "force-dynamic";

interface PageProps {
  searchParams: Promise<{ prId?: string }>;
}

export default async function QuotationsPage({ searchParams }: PageProps) {
  const { prId } = await searchParams;

  const session = await getServerSession(authOptions);
  const userId = (session?.user as any)?.id;
  const accessibleProjectIds = userId
    ? await getUserAccessibleProjectIds(userId, "PURCHASE_REQUESTS")
    : null;

  const [quotations, prs, suppliers, taxConfigs] = await Promise.all([
    prisma.quotation.findMany({
      where: accessibleProjectIds !== null
        ? {
            purchaseRequisition: { projectId: { in: accessibleProjectIds } },
          }
        : undefined,
      orderBy: { quotationDate: "desc" },
      include: {
        supplier: true,
        purchaseRequisition: {
          include: { project: true },
        },
        taxConfig: true,
        items: {
          include: { material: true },
        },
      },
    }),
    prisma.purchaseRequisition.findMany({
      where: accessibleProjectIds !== null ? { projectId: { in: accessibleProjectIds } } : undefined,
      orderBy: { requisitionDate: "desc" },
      include: {
        project: true,
        items: {
          include: { material: true },
        },
      },
    }),
    prisma.supplier.findMany({
      where: { status: "ACTIVE" },
      orderBy: { name: "asc" },
      select: {
        id: true,
        name: true,
        supplierCode: true,
        tinNumber: true,
      },
    }),
    prisma.taxConfig.findMany({
      where: { isActive: true },
      orderBy: { rate: "asc" },
      select: {
        id: true,
        code: true,
        name: true,
        rate: true,
        taxType: true,
      },
    }),
  ]);

  const serializedQuotations = quotations.map((q) => ({
    id: q.id,
    quotationNo: q.quotationNo,
    prId: q.prId,
    prNumber: q.purchaseRequisition.prNumber,
    projectName: q.purchaseRequisition.project?.name || null,
    department: q.purchaseRequisition.department,
    supplierId: q.supplierId,
    supplierName: q.supplier.name,
    supplierCode: q.supplier.supplierCode,
    supplierTin: q.supplier.tinNumber,
    quotationDate: q.quotationDate.toISOString(),
    deliveryTimeDays: q.deliveryTimeDays,
    paymentTerms: q.paymentTerms,
    subtotal: Number(q.subtotal),
    taxConfigId: q.taxConfigId,
    taxName: q.taxConfig?.name || `VAT (${Number(q.taxRate)}%)`,
    taxRate: Number(q.taxRate),
    taxAmount: Number(q.taxAmount),
    grandTotal: Number(q.grandTotal),
    technicalScore: q.technicalScore ? Number(q.technicalScore) : null,
    commercialScore: q.commercialScore ? Number(q.commercialScore) : null,
    deliveryScore: q.deliveryScore ? Number(q.deliveryScore) : null,
    totalScore: q.totalScore ? Number(q.totalScore) : null,
    evaluationRemarks: q.evaluationRemarks,
    isWinningBid: q.isWinningBid,
    status: q.status,
    items: q.items.map((it) => ({
      materialName: it.material.name,
      quantity: Number(it.quantity),
      unitPrice: Number(it.unitPrice),
      totalPrice: Number(it.totalPrice),
      brandOrigin: it.brandOrigin,
    })),
  }));

  const serializedPRs = prs.map((pr) => ({
    id: pr.id,
    prNumber: pr.prNumber,
    projectName: pr.project?.name || null,
    items: pr.items.map((it) => ({
      materialId: it.materialId,
      materialName: it.material.name,
      materialCode: it.material.code,
      uom: it.material.uom,
      quantityRequested: Number(it.quantityRequested),
      estimatedUnitPrice: it.estimatedUnitPrice ? Number(it.estimatedUnitPrice) : null,
    })),
  }));

  const serializedTaxConfigs = taxConfigs.map((t) => ({
    id: t.id,
    code: t.code,
    name: t.name,
    rate: Number(t.rate),
    taxType: t.taxType,
  }));

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <QuotationsClientView
        initialQuotations={serializedQuotations}
        purchaseRequisitions={serializedPRs}
        suppliers={suppliers}
        taxConfigs={serializedTaxConfigs}
        preselectedPrId={prId || null}
      />
    </div>
  );
}

import { prisma } from "@/lib/prisma";
import VendorsClientView, { SerializedVendor } from "./VendorsClientView";

export default async function VendorsPage() {
  const vendorsRaw = await prisma.supplier.findMany({
    orderBy: { name: "asc" },
    include: {
      purchaseOrders: {
        select: { id: true, totalAmount: true, status: true },
      },
      evaluations: {
        orderBy: { createdAt: "desc" },
      },
    },
  });

  const serializedVendors: SerializedVendor[] = vendorsRaw.map((v) => {
    const orderCount = v.purchaseOrders.length;
    const totalSpent = v.purchaseOrders
      .filter((po) => po.status === "APPROVED" || po.status === "RECEIVED")
      .reduce((sum, po) => sum + Number(po.totalAmount), 0);

    return {
      id: v.id,
      supplierCode: v.supplierCode,
      name: v.name,
      contactPerson: v.contactPerson,
      phone: v.phone,
      email: v.email,
      tinNumber: v.tinNumber,
      address: v.address,
      category: v.category,
      prequalificationTier: v.prequalificationTier,
      rating: v.rating ? Number(v.rating) : null,
      taxClearanceExpiry: v.taxClearanceExpiry ? v.taxClearanceExpiry.toISOString() : null,
      status: v.status,
      orderCount,
      totalSpent,
      evaluations: v.evaluations.map((ev) => ({
        id: ev.id,
        evaluatorName: ev.evaluatorName,
        reviewPeriod: ev.reviewPeriod,
        deliveryScore: ev.deliveryScore,
        qualityScore: ev.qualityScore,
        pricingScore: ev.pricingScore,
        complianceScore: ev.complianceScore,
        overallScore: Number(ev.overallScore),
        status: ev.status,
        findings: ev.findings,
        createdAt: ev.createdAt.toISOString(),
      })),
    };
  });

  return <VendorsClientView vendors={serializedVendors} />;
}

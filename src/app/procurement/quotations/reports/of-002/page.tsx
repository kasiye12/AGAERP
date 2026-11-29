import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getUserAccessibleProjectIds } from "@/lib/projectAccess";
import { getCompanySettings } from "@/lib/companySettings";
import { formatDeterministicDate } from "@/lib/dateUtils";
import { formatEthiopianDate } from "@/lib/statutoryTaxes";
import { OF002ClientView, SerializedOF002Tender, SerializedOF002Quote } from "./OF002ClientView";

export const dynamic = "force-dynamic";

interface OF002PageProps {
  searchParams: Promise<{
    prId?: string;
    id?: string;
    project?: string;
    supplier?: string;
    status?: string;
  }>;
}

export default async function OF002QuotationAnalysisReportPage({ searchParams }: OF002PageProps) {
  const company = await getCompanySettings();
  const params = (await searchParams) || {};
  const targetPRId = params.prId || params.id;

  const session = await getServerSession(authOptions);
  const userId = (session?.user as any)?.id;
  const accessibleProjectIds = userId
    ? await getUserAccessibleProjectIds(userId, "PURCHASE_REQUESTS")
    : null;

  const whereClause: any = {
    quotations: { some: {} },
  };

  if (targetPRId) {
    whereClause.id = targetPRId;
  }
  if (params.project && params.project !== "ALL") {
    whereClause.projectId = params.project;
  }
  if (accessibleProjectIds !== null) {
    whereClause.projectId = { in: accessibleProjectIds };
  }

  const [requisitions, projects, suppliers] = await Promise.all([
    prisma.purchaseRequisition.findMany({
      where: whereClause,
      orderBy: { requisitionDate: "desc" },
      include: {
        project: true,
        requestedBy: true,
        approvedBy: true,
        materialRequest: true,
        items: {
          include: {
            material: true,
          },
        },
        quotations: {
          include: {
            supplier: true,
            taxConfig: true,
            items: {
              include: {
                material: true,
              },
            },
          },
          orderBy: [{ isWinningBid: "desc" }, { totalScore: "desc" }, { grandTotal: "asc" }],
        },
      },
      take: 100,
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

  const serializedTenders: SerializedOF002Tender[] = requisitions.map((pr) => {
    const quotes: SerializedOF002Quote[] = pr.quotations.map((q) => ({
      id: q.id,
      supplierId: q.supplierId,
      supplierName: q.supplier?.name || "Local Vendor",
      supplierTin: q.supplier?.tinNumber || "0004819203",
      supplierCode: q.supplier?.supplierCode || "SUP-LOC",
      subtotal: Number(q.subtotal) || 0,
      vatAmount: Number(q.taxAmount) || 0,
      grandTotal: Number(q.grandTotal) || 0,
      technicalScore: Number(q.technicalScore) || 0,
      financialScore: Number(q.commercialScore) || 0,
      totalScore: Number(q.totalScore) || 0,
      isWinningBid: q.isWinningBid || false,
      deliveryTimeDays: q.deliveryTimeDays || 10,
      paymentTerms: q.paymentTerms || "30 Days End of Month",
      validityPeriodDays: 60,
      quotationNumber: q.quotationNo || `QT-${q.id.slice(0, 6).toUpperCase()}`,
      evaluationNotes: q.evaluationRemarks || "Technically qualified per client specifications.",
    }));

    const winningQuote = quotes.find((q) => q.isWinningBid) || quotes[0] || null;
    const highestQuote = quotes.reduce((max, q) => (q.grandTotal > max ? q.grandTotal : max), 0);
    const costSavings = winningQuote && highestQuote > winningQuote.grandTotal ? highestQuote - winningQuote.grandTotal : 0;

    const materialList = pr.items.map((i) => `${i.material?.name || "Material"} (${i.quantityRequested})`).join(", ");

    return {
      id: pr.id,
      prNumber: pr.prNumber,
      date: formatDeterministicDate(pr.requisitionDate),
      dateEth: formatEthiopianDate(pr.requisitionDate),
      projectId: pr.projectId,
      projectName: pr.project?.name || "Awash Bridge Construction",
      projectCode: pr.project?.code || "PRJ-AWASH-01",
      projectLocation: pr.project?.location || "Awash, Afar Region",
      department: pr.department || "Engineering & Civil Operations",
      status: pr.status,
      requestedByName: pr.requestedBy
        ? `${pr.requestedBy.firstName} ${pr.requestedBy.lastName}`.trim()
        : "Lead Project Engineer",
      materialList,
      quoteCount: quotes.length,
      winningQuote,
      highestQuote,
      costSavings,
      quotes,
    };
  });

  return (
    <OF002ClientView
      company={{
        name: company.companyNameEn || "TNT Construction & Trading",
        nameAmharic: company.companyNameAm || "ቲ ኤን ቲ ኮንስትራክሽንና ትሬዲንግ",
        address: company.address || "Bole Sub-City, Kebele 03/05, Addis Ababa, Ethiopia",
        tin: company.tinNumber || "0004589211",
        vat: company.vatNumber || "1234567890",
        phone: company.phone || "+251-116-63-45-78",
        email: company.email || "procurement@tntconstruction.et",
        website: "www.tntconstruction.et",
      }}
      initialTenders={serializedTenders}
      projects={projects}
      suppliers={suppliers}
      selectedPRId={targetPRId || null}
    />
  );
}

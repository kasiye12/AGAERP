import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { OF001ClientView, SerializedLcReportRecord } from "./OF001ClientView";

export const dynamic = "force-dynamic";

export default async function OfficialOF001ImportExportPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    redirect("/login");
  }

  const lcsRaw = await prisma.letterOfCredit.findMany({
    include: {
      shipments: {
        orderBy: { eta: "asc" },
      },
    },
    orderBy: { issueDate: "desc" },
  });

  const serializedRecords: SerializedLcReportRecord[] = lcsRaw.map((lc) => ({
    id: lc.id,
    lcNumber: lc.lcNumber,
    bankName: lc.bankName,
    amount: Number(lc.amount),
    currency: lc.currency,
    exchangeRate: Number(lc.exchangeRate || 135.5),
    marginPercentage: Number(lc.marginPercentage || 30),
    marginAmountEtb: Number(lc.marginAmountEtb || 0),
    settlementRate: lc.settlementRate ? Number(lc.settlementRate) : null,
    realizedForexDeltaEtb: lc.realizedForexDeltaEtb
      ? Number(lc.realizedForexDeltaEtb)
      : null,
    nbePermitNo: lc.nbePermitNo,
    customsDeclarationNo: lc.customsDeclarationNo,
    portOfLoading: lc.portOfLoading,
    supplierName: lc.supplierName,
    incoterms: lc.incoterms,
    issueDate: lc.issueDate.toISOString(),
    expiryDate: lc.expiryDate.toISOString(),
    status: lc.status,
    shipments: lc.shipments.map((s) => ({
      id: s.id,
      trackingNumber: s.trackingNumber,
      origin: s.origin,
      destination: s.destination,
      eta: s.eta ? s.eta.toISOString() : null,
      status: s.status,
    })),
  }));

  return <OF001ClientView records={serializedRecords} />;
}

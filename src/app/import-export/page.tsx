import { prisma } from "@/lib/prisma";
import { ImportExportClientView } from "./ImportExportClientView";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { getOrSeedExchangeRates } from "@/lib/multiCurrency";

export const dynamic = "force-dynamic";

export default async function ImportExportPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    redirect("/login");
  }

  const [lcs, standaloneShipments, exchangeRates] = await Promise.all([
    prisma.letterOfCredit.findMany({
      include: {
        shipments: {
          orderBy: { eta: "asc" },
        },
      },
      orderBy: { issueDate: "desc" },
    }),
    prisma.shipment.findMany({
      where: { lcId: null },
      orderBy: { eta: "asc" },
    }),
    getOrSeedExchangeRates(),
  ]);

  // Clean serialization for client component boundary
  const serializedLCs = lcs.map((lc) => ({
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
    supplierName: lc.supplierName,
    nbePermitNo: lc.nbePermitNo,
    customsDeclarationNo: lc.customsDeclarationNo,
    portOfLoading: lc.portOfLoading,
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
      lcId: s.lcId,
    })),
  }));

  const serializedStandalone = standaloneShipments.map((s) => ({
    id: s.id,
    trackingNumber: s.trackingNumber,
    origin: s.origin,
    destination: s.destination,
    eta: s.eta ? s.eta.toISOString() : null,
    status: s.status,
    lcId: s.lcId,
  }));

  const serializedRates = exchangeRates.map((r) => ({
    id: r.id,
    currency: r.currency,
    bankSource: r.bankSource,
    buyingRate: Number(r.buyingRate),
    sellingRate: Number(r.sellingRate),
    midRate: Number(r.midRate),
    rateDate: r.rateDate.toISOString(),
    rateDateEth: r.rateDateEth,
    notes: r.notes,
  }));

  return (
    <ImportExportClientView
      lcs={serializedLCs}
      standaloneShipments={serializedStandalone}
      exchangeRates={serializedRates}
    />
  );
}

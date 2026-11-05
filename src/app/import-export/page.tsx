import { prisma } from "@/lib/prisma";
import { ImportExportClientView } from "./ImportExportClientView";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function ImportExportPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    redirect("/login");
  }

  const [lcs, standaloneShipments] = await Promise.all([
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
  ]);

  // Clean serialization for client component boundary
  const serializedLCs = lcs.map((lc) => ({
    id: lc.id,
    lcNumber: lc.lcNumber,
    bankName: lc.bankName,
    amount: Number(lc.amount),
    currency: lc.currency,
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

  return (
    <ImportExportClientView
      lcs={serializedLCs}
      standaloneShipments={serializedStandalone}
    />
  );
}

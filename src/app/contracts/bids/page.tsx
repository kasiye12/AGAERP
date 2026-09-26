import { prisma } from "@/lib/prisma";
import { BidsClientView, BidItemData } from "./BidsClientView";

export const dynamic = "force-dynamic";

export default async function BidsPage() {
  const bidsRaw = await prisma.bidProposal.findMany({
    orderBy: { submissionDate: "asc" },
  });

  const bids: BidItemData[] = bidsRaw.map((b) => ({
    id: b.id,
    bidCode: b.bidCode,
    clientName: b.clientName,
    projectName: b.projectName,
    submissionDate: b.submissionDate.toISOString().slice(0, 10),
    status: b.status,
    boqAmount: b.boqAmount ? Number(b.boqAmount) : null,
    bankGuarantee: b.bankGuarantee,
    technicalPass: b.technicalPass,
    siteVisitDone: b.siteVisitDone,
    createdAt: b.createdAt.toISOString().slice(0, 10),
  }));

  // KPI Calculations
  const totalBids = bids.length;
  const inPrep = bids.filter((b) => b.status === "PREPARATION").length;
  const submitted = bids.filter((b) => b.status === "SUBMITTED").length;
  const won = bids.filter((b) => b.status === "WON").length;
  const lost = bids.filter((b) => b.status === "LOST").length;

  const totalBOQ = bids.reduce(
    (sum, b) => sum + (b.boqAmount ? Number(b.boqAmount) : 0),
    0
  );
  const securedGuarantees = bids.filter((b) => b.bankGuarantee).length;
  const winRate =
    won + lost > 0 ? (won / (won + lost)) * 100 : totalBids > 0 ? (won / totalBids) * 100 : 0;

  return (
    <div className="max-w-7xl mx-auto">
      <BidsClientView
        bids={bids}
        totalBids={totalBids}
        inPrep={inPrep}
        submitted={submitted}
        won={won}
        lost={lost}
        totalBOQ={totalBOQ}
        securedGuarantees={securedGuarantees}
        winRate={winRate}
      />
    </div>
  );
}

import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import {
  OF004BidClientView,
  SerializedBidProposal,
  SerializedBidBond,
} from "./OF004BidClientView";

export const dynamic = "force-dynamic";

export default async function OF004BidsReportPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    redirect("/login");
  }

  const [bidsRaw, bidBondsRaw] = await Promise.all([
    prisma.bidProposal.findMany({
      orderBy: { submissionDate: "desc" },
    }),
    prisma.bankGuarantee.findMany({
      where: { guaranteeType: "BID_BOND" },
      include: {
        contract: {
          select: { contractNo: true, title: true },
        },
      },
      orderBy: { issueDate: "desc" },
    }),
  ]);

  const bids: SerializedBidProposal[] = bidsRaw.map((b) => {
    const gates = [b.bankGuarantee, b.technicalPass, b.siteVisitDone].filter(
      Boolean
    ).length;
    return {
      id: b.id,
      bidCode: b.bidCode,
      clientName: b.clientName,
      projectName: b.projectName,
      submissionDate: b.submissionDate.toISOString(),
      status: b.status,
      boqAmount: b.boqAmount ? Number(b.boqAmount) : 0,
      bankGuarantee: b.bankGuarantee,
      technicalPass: b.technicalPass,
      siteVisitDone: b.siteVisitDone,
      readinessPct: Math.round((gates / 3) * 100),
      createdAt: b.createdAt.toISOString(),
    };
  });

  const bidBonds: SerializedBidBond[] = bidBondsRaw.map((g) => ({
    id: g.id,
    guaranteeNo: g.guaranteeNo,
    issuingBank: g.issuingBank,
    beneficiary: g.beneficiary,
    amount: Number(g.amount),
    issueDate: g.issueDate.toISOString(),
    expiryDate: g.expiryDate.toISOString(),
    cpoNumber: g.cpoNumber,
    status: g.status,
    contractNo: g.contract?.contractNo || null,
    contractTitle: g.contract?.title || null,
  }));

  return <OF004BidClientView bids={bids} bidBonds={bidBonds} />;
}

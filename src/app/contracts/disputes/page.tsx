import React from "react";
import { prisma } from "@/lib/prisma";
import { DisputeClientView } from "./DisputeClientView";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { getUserAccessibleProjectIds } from "@/lib/projectAccess";

export const dynamic = "force-dynamic";

export default async function DisputesPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    redirect("/login");
  }

  const userId = (session.user as any)?.id;
  const accessibleProjectIds = userId
    ? await getUserAccessibleProjectIds(userId, "VIEW_FINANCIALS")
    : null;

  const [disputes, contracts] = await Promise.all([
    prisma.disputeAdjudication.findMany({
      where:
        accessibleProjectIds !== null
          ? {
              OR: [
                { projectId: null },
                { projectId: { in: accessibleProjectIds } },
              ],
            }
          : undefined,
      include: {
        contract: {
          select: {
            contractNo: true,
            title: true,
            clientName: true,
          },
        },
        project: {
          select: {
            code: true,
            name: true,
          },
        },
        claim: {
          select: {
            claimNo: true,
            claimTitle: true,
          },
        },
      },
      orderBy: {
        referralDate: "desc",
      },
    }),
    prisma.contract.findMany({
      where:
        accessibleProjectIds !== null
          ? {
              OR: [
                { projectId: null },
                { projectId: { in: accessibleProjectIds } },
              ],
            }
          : undefined,
      include: {
        project: {
          select: {
            id: true,
            code: true,
            name: true,
          },
        },
        contractClaims: {
          select: {
            id: true,
            claimNo: true,
            claimTitle: true,
            financialAmountClaimed: true,
            eotDaysClaimed: true,
          },
          orderBy: {
            claimNo: "asc",
          },
        },
      },
      orderBy: {
        contractNo: "asc",
      },
    }),
  ]);

  return (
    <div className="p-6 md:p-8 space-y-6 max-w-7xl mx-auto">
      <DisputeClientView
        disputes={disputes as any}
        contracts={contracts as any}
      />
    </div>
  );
}

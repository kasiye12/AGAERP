import React from "react";
import { prisma } from "@/lib/prisma";
import { EscalationClientView } from "./EscalationClientView";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { isUserUniversalAdmin, getUserAccessibleProjectIds } from "@/lib/projectAccess";

export const dynamic = "force-dynamic";

export default async function EscalationPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    redirect("/login");
  }

  const userId = (session.user as any)?.id;
  const isUniversal = isUserUniversalAdmin(session.user);
  const accessibleProjectIds = await getUserAccessibleProjectIds(userId, "VIEW_FINANCIALS");

  const certWhereClause = isUniversal
    ? {}
    : {
        OR: [
          { projectId: { in: accessibleProjectIds } },
          { contract: { projectId: { in: accessibleProjectIds } } },
        ],
      };

  const contractWhereClause = isUniversal
    ? {}
    : {
        projectId: { in: accessibleProjectIds },
      };

  const [certificates, bulletins, contracts] = await Promise.all([
    prisma.priceAdjustmentCertificate.findMany({
      where: certWhereClause,
      include: {
        contract: true,
        project: true,
      },
      orderBy: {
        issueDate: "desc",
      },
    }),
    prisma.priceIndexBulletin.findMany({
      orderBy: {
        publishedDate: "desc",
      },
    }),
    prisma.contract.findMany({
      where: contractWhereClause,
      include: {
        project: true,
      },
      orderBy: {
        contractNo: "asc",
      },
    }),
  ]);

  return (
    <div className="p-6 md:p-8 space-y-6 max-w-7xl mx-auto">
      <EscalationClientView
        certificates={certificates as any}
        bulletins={bulletins as any}
        contracts={contracts as any}
      />
    </div>
  );
}

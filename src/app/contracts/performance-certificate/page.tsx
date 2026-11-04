import React from "react";
import { prisma } from "@/lib/prisma";
import { PerformanceCertificateClientView } from "./PerformanceCertificateClientView";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { isUserUniversalAdmin, getUserAccessibleProjectIds } from "@/lib/projectAccess";

export const dynamic = "force-dynamic";

export default async function PerformanceCertificatePage() {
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

  const [certificates, contracts] = await Promise.all([
    prisma.performanceCertificate.findMany({
      where: certWhereClause,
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
        takingOverCertificate: {
          select: {
            certificateNo: true,
            substantialCompletionDate: true,
            dnpExpiryDate: true,
          },
        },
      },
      orderBy: {
        performanceCertDate: "desc",
      },
    }),
    prisma.contract.findMany({
      where: contractWhereClause,
      include: {
        project: {
          select: {
            id: true,
            code: true,
            name: true,
          },
        },
        takingOverCertificates: {
          select: {
            id: true,
            certificateNo: true,
            substantialCompletionDate: true,
            dnpExpiryDate: true,
            totalCertifiedContractValue: true,
            retentionBalanceRemaining: true,
            retentionTotalWithheld: true,
          },
          orderBy: {
            substantialCompletionDate: "desc",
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
      <PerformanceCertificateClientView
        certificates={certificates as any}
        contracts={contracts as any}
      />
    </div>
  );
}

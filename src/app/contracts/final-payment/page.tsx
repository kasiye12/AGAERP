import React from "react";
import { prisma } from "@/lib/prisma";
import { FinalPaymentClientView } from "./FinalPaymentClientView";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { isUserUniversalAdmin, getUserAccessibleProjectIds } from "@/lib/projectAccess";

export const dynamic = "force-dynamic";

export default async function FinalPaymentPage() {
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
    prisma.finalPaymentCertificate.findMany({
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
        performanceCertificate: {
          select: {
            certificateNo: true,
            performanceCertDate: true,
            finalContractSum: true,
            status: true,
          },
        },
      },
      orderBy: {
        certificationDate: "desc",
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
          },
          orderBy: {
            substantialCompletionDate: "desc",
          },
        },
        performanceCertificates: {
          select: {
            id: true,
            certificateNo: true,
            performanceCertDate: true,
            finalContractSum: true,
            retention2nd50ReleaseSum: true,
            performanceSecuritySum: true,
            status: true,
          },
          orderBy: {
            performanceCertDate: "desc",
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
      <FinalPaymentClientView
        certificates={certificates as any}
        contracts={contracts as any}
      />
    </div>
  );
}

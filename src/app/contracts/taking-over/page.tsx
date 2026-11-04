import React from "react";
import { prisma } from "@/lib/prisma";
import { TakingOverClientView } from "./TakingOverClientView";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getUserAccessibleProjectIds } from "@/lib/projectAccess";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function TakingOverPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    redirect("/login");
  }

  const userId = (session?.user as any)?.id;
  const accessibleProjectIds = userId
    ? await getUserAccessibleProjectIds(userId, "VIEW_FINANCIALS")
    : null;

  const certWhere =
    accessibleProjectIds !== null
      ? {
          OR: [
            { projectId: { in: accessibleProjectIds } },
            { contract: { projectId: { in: accessibleProjectIds } } },
          ],
        }
      : {};

  const contractWhere =
    accessibleProjectIds !== null
      ? { projectId: { in: accessibleProjectIds } }
      : {};

  const [certificates, contracts] = await Promise.all([
    prisma.takingOverCertificate.findMany({
      where: certWhere,
      include: {
        contract: true,
        project: true,
        snagListItems: {
          orderBy: {
            itemNo: "asc",
          },
        },
      },
      orderBy: {
        substantialCompletionDate: "desc",
      },
    }),
    prisma.contract.findMany({
      where: contractWhere,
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
      <TakingOverClientView
        certificates={certificates as any}
        contracts={contracts as any}
      />
    </div>
  );
}

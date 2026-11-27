import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { isUserUniversalAdmin, getUserAccessibleProjectIds } from "@/lib/projectAccess";
import {
  OF068ClientView,
  SerializedPriceAdjustmentCertificate,
} from "./OF068ClientView";

export const dynamic = "force-dynamic";

export default async function OF068EscalationReportPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    redirect("/login");
  }

  const userId = (session.user as any)?.id;
  const isUniversal = isUserUniversalAdmin(session.user);
  const accessibleProjectIds = await getUserAccessibleProjectIds(userId, "VIEW_FINANCIALS");

  const certWhereClause = isUniversal || accessibleProjectIds === null
    ? {}
    : {
        OR: [
          { projectId: { in: accessibleProjectIds } },
          { contract: { projectId: { in: accessibleProjectIds } } },
        ],
      };

  const projectWhereClause = isUniversal || accessibleProjectIds === null
    ? undefined
    : {
        id: { in: accessibleProjectIds },
      };

  const [certificatesRaw, projects] = await Promise.all([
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
    prisma.project.findMany({
      where: projectWhereClause,
      select: {
        id: true,
        name: true,
        code: true,
      },
      orderBy: {
        code: "asc",
      },
    }),
  ]);

  const serializedCertificates: SerializedPriceAdjustmentCertificate[] = certificatesRaw.map((c) => ({
    id: c.id,
    certificateNo: c.certificateNo,
    formCode: c.formCode,
    docRef: c.docRef,
    ipcRef: c.ipcRef,
    billingMonth: c.billingMonth,
    billingMonthEth: c.billingMonthEth,
    issueDate: c.issueDate.toISOString(),
    executedWorkValuation: Number(c.executedWorkValuation),
    weightFixed: Number(c.weightFixed),
    weightLabor: Number(c.weightLabor),
    weightFuel: Number(c.weightFuel),
    weightCement: Number(c.weightCement),
    weightBitumen: Number(c.weightBitumen),
    weightSteel: Number(c.weightSteel),
    weightEquipment: Number(c.weightEquipment),
    baseIndexLabor: Number(c.baseIndexLabor),
    baseIndexFuel: Number(c.baseIndexFuel),
    baseIndexCement: Number(c.baseIndexCement),
    baseIndexBitumen: Number(c.baseIndexBitumen),
    baseIndexSteel: Number(c.baseIndexSteel),
    baseIndexEquipment: Number(c.baseIndexEquipment),
    currentIndexLabor: Number(c.currentIndexLabor),
    currentIndexFuel: Number(c.currentIndexFuel),
    currentIndexCement: Number(c.currentIndexCement),
    currentIndexBitumen: Number(c.currentIndexBitumen),
    currentIndexSteel: Number(c.currentIndexSteel),
    currentIndexEquipment: Number(c.currentIndexEquipment),
    adjustmentFactorPn: Number(c.adjustmentFactorPn),
    escalationRatePercent: Number(c.escalationRatePercent),
    netEscalationAmount: Number(c.netEscalationAmount),
    cumulativePrevious: Number(c.cumulativePrevious),
    cumulativeToDate: Number(c.cumulativeToDate),
    status: c.status,
    engineerRemarks: c.engineerRemarks,
    contractorQS: c.contractorQS,
    residentEngineer: c.residentEngineer,
    employerRep: c.employerRep,
    projectId: c.projectId || null,
    projectName: c.project?.name || "Central Corporate Account",
    projectCode: c.project?.code || "HO",
    projectLocation: c.project?.location || null,
    contractId: c.contractId,
    contractNo: c.contract?.contractNo || null,
    contractTitle: c.contract?.title || null,
  }));

  return (
    <div className="container mx-auto p-4 sm:p-6 lg:p-8 space-y-6">
      <OF068ClientView
        certificates={serializedCertificates}
        projects={projects}
      />
    </div>
  );
}

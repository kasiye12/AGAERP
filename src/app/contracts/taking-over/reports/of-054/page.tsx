import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { getUserAccessibleProjectIds } from "@/lib/projectAccess";
import {
  OF054ClientView,
  SerializedTakingOverCertificate,
  SerializedSnagListItem,
} from "./OF054ClientView";

export const dynamic = "force-dynamic";

export default async function OF054TakingOverReportPage() {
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

  const projectWhere =
    accessibleProjectIds !== null
      ? { id: { in: accessibleProjectIds } }
      : {};

  const [certificatesRaw, projects] = await Promise.all([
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
    prisma.project.findMany({
      where: projectWhere,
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

  const serializedCertificates: SerializedTakingOverCertificate[] = certificatesRaw.map((c) => ({
    id: c.id,
    certificateNo: c.certificateNo,
    formCode: c.formCode,
    docRef: c.docRef,
    takingOverScope: c.takingOverScope,
    scopeDescription: c.scopeDescription,
    sectionChainage: c.sectionChainage,
    substantialCompletionDate: c.substantialCompletionDate.toISOString(),
    completionDateEth: c.completionDateEth,
    dnpDays: c.dnpDays,
    dnpExpiryDate: c.dnpExpiryDate.toISOString(),
    dnpExpiryDateEth: c.dnpExpiryDateEth,
    totalCertifiedContractValue: Number(c.totalCertifiedContractValue),
    retentionTotalWithheld: Number(c.retentionTotalWithheld),
    retention50ReleaseSum: Number(c.retention50ReleaseSum),
    retentionBalanceRemaining: Number(c.retentionBalanceRemaining),
    status: c.status,
    handoverNotes: c.handoverNotes,
    contractorRepresentative: c.contractorRepresentative,
    supervisingConsultant: c.supervisingConsultant,
    employerRepresentative: c.employerRepresentative,
    authorityRepresentative: c.authorityRepresentative,
    securityHash: c.securityHash,
    contractId: c.contractId,
    contractNo: c.contract?.contractNo || null,
    contractTitle: c.contract?.title || null,
    projectId: c.projectId || null,
    projectName: c.project?.name || c.contract?.title || "Main Project Works",
    projectCode: c.project?.code || "HO",
    projectLocation: c.project?.location || null,
    snagListItems: c.snagListItems.map((s) => ({
      id: s.id,
      itemNo: s.itemNo,
      description: s.description,
      location: s.location,
      responsibleTrade: s.responsibleTrade,
      targetRectificationDate: s.targetRectificationDate.toISOString(),
      status: s.status,
      verifiedBy: s.verifiedBy,
      verifiedAt: s.verifiedAt ? s.verifiedAt.toISOString() : null,
      remarks: s.remarks,
    })),
  }));

  return (
    <div className="container mx-auto p-4 sm:p-6 lg:p-8 space-y-6">
      <OF054ClientView
        certificates={serializedCertificates}
        projects={projects}
      />
    </div>
  );
}

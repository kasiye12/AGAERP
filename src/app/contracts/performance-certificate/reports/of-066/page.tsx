import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { getUserAccessibleProjectIds } from "@/lib/projectAccess";
import {
  OF066ClientView,
  SerializedPerformanceCertificate,
} from "./OF066ClientView";

export const dynamic = "force-dynamic";

export default async function OF066PerformanceCertificateReportPage() {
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
    prisma.performanceCertificate.findMany({
      where: certWhere,
      include: {
        contract: true,
        project: true,
        takingOverCertificate: {
          select: {
            id: true,
            certificateNo: true,
            substantialCompletionDate: true,
            dnpExpiryDate: true,
            totalCertifiedContractValue: true,
            retention50ReleaseSum: true,
            retentionBalanceRemaining: true,
            snagListItems: true,
          },
        },
      },
      orderBy: {
        performanceCertDate: "desc",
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

  const serializedCertificates: SerializedPerformanceCertificate[] = certificatesRaw.map((c) => ({
    id: c.id,
    certificateNo: c.certificateNo,
    formCode: c.formCode || "MODEL PC-02",
    docRef: c.docRef || "OF/AGA/CON/066",
    scopeOfWorks: c.scopeOfWorks,
    takingOverCertNo: c.takingOverCertNo,
    takingOverDate: c.takingOverDate ? c.takingOverDate.toISOString() : null,
    dnpExpiryDate: c.dnpExpiryDate.toISOString(),
    performanceCertDate: c.performanceCertDate.toISOString(),
    performanceCertDateEth: c.performanceCertDateEth,
    dnpCompletionCertified: c.dnpCompletionCertified,
    outstandingWorksCompleted: c.outstandingWorksCompleted,
    finalContractSum: Number(c.finalContractSum),
    retention2nd50ReleaseSum: Number(c.retention2nd50ReleaseSum),
    cumulativeRetentionReleased: Number(c.cumulativeRetentionReleased),
    performanceSecuritySum: Number(c.performanceSecuritySum),
    performanceSecurityBank: c.performanceSecurityBank,
    performanceSecurityRef: c.performanceSecurityRef,
    performanceSecurityReleased: c.performanceSecurityReleased,
    claimsDischargeConfirmed: c.claimsDischargeConfirmed,
    status: c.status,
    engineerStatement: c.engineerStatement,
    remedialWorksSummary: c.remedialWorksSummary,
    contractorRepresentative: c.contractorRepresentative,
    supervisingConsultant: c.supervisingConsultant,
    employerRepresentative: c.employerRepresentative,
    authorityRepresentative: c.authorityRepresentative,
    securityHash: c.securityHash,
    securityLevel: c.securityLevel,
    createdAt: c.createdAt.toISOString(),
    updatedAt: c.updatedAt.toISOString(),
    contractId: c.contractId,
    contractNo: c.contract?.contractNo || null,
    contractTitle: c.contract?.title || null,
    clientName: c.contract?.clientName || "Federal / Regional Employer",
    projectId: c.projectId || null,
    projectName: c.project?.name || c.contract?.title || "Main Project Works",
    projectCode: c.project?.code || "HO",
    projectLocation: c.project?.location || null,
    takingOverCertificate: c.takingOverCertificate
      ? {
          id: c.takingOverCertificate.id,
          certificateNo: c.takingOverCertificate.certificateNo,
          substantialCompletionDate: c.takingOverCertificate.substantialCompletionDate.toISOString(),
          dnpExpiryDate: c.takingOverCertificate.dnpExpiryDate.toISOString(),
          totalCertifiedContractValue: Number(c.takingOverCertificate.totalCertifiedContractValue),
          retention50ReleaseSum: Number(c.takingOverCertificate.retention50ReleaseSum),
          retentionBalanceRemaining: Number(c.takingOverCertificate.retentionBalanceRemaining),
          snagsTotal: c.takingOverCertificate.snagListItems?.length || 0,
          snagsCleared: c.takingOverCertificate.snagListItems?.filter(
            (s) => s.status === "RECTIFIED" || s.status === "VERIFIED_BY_ENGINEER"
          ).length || 0,
        }
      : null,
  }));

  return (
    <div className="container mx-auto p-4 sm:p-6 lg:p-8 space-y-6">
      <OF066ClientView
        certificates={serializedCertificates}
        projects={projects}
      />
    </div>
  );
}

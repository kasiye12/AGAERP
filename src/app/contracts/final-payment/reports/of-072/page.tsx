import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { getUserAccessibleProjectIds } from "@/lib/projectAccess";
import {
  OF072ClientView,
  SerializedFinalPaymentCertificate,
} from "./OF072ClientView";

export const dynamic = "force-dynamic";

export default async function OF072FinalPaymentReportPage() {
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
    prisma.finalPaymentCertificate.findMany({
      where: certWhere,
      include: {
        contract: true,
        project: true,
        performanceCertificate: {
          select: {
            id: true,
            certificateNo: true,
            performanceCertDate: true,
            finalContractSum: true,
            retention2nd50ReleaseSum: true,
            status: true,
          },
        },
      },
      orderBy: {
        certificationDate: "desc",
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

  const serializedCertificates: SerializedFinalPaymentCertificate[] =
    certificatesRaw.map((c) => ({
      id: c.id,
      certificateNo: c.certificateNo,
      formCode: c.formCode || "MODEL FPC-02",
      docRef: c.docRef || "OF/AGA/CON/072",
      statementRef: c.statementRef,
      submissionDate: c.submissionDate.toISOString(),
      certificationDate: c.certificationDate.toISOString(),
      dateEth: c.dateEth,
      takingOverCertNo: c.takingOverCertNo,
      performanceCertNo: c.performanceCertNo,
      contractScope: c.contractScope,
      originalContractSum: Number(c.originalContractSum),
      executedWorksValuation: Number(c.executedWorksValuation),
      approvedVariationsValuation: Number(c.approvedVariationsValuation),
      priceAdjustmentValuation: Number(c.priceAdjustmentValuation),
      approvedClaimsValuation: Number(c.approvedClaimsValuation),
      finalGrossContractSum: Number(c.finalGrossContractSum),
      totalRetentionWithheld: Number(c.totalRetentionWithheld),
      retentionReleasedAtTOC: Number(c.retentionReleasedAtTOC),
      retentionReleasedAtFPC: Number(c.retentionReleasedAtFPC),
      netRetentionDueInFinal: Number(c.netRetentionDueInFinal),
      previousInterimPayments: Number(c.previousInterimPayments),
      advancePaymentRecovered: Number(c.advancePaymentRecovered),
      liquidatedDamagesDeduction: Number(c.liquidatedDamagesDeduction),
      contraChargesDeduction: Number(c.contraChargesDeduction),
      withholdingTaxDeduction: Number(c.withholdingTaxDeduction),
      vatAmount: Number(c.vatAmount),
      totalDeductionsCredits: Number(c.totalDeductionsCredits),
      finalBalanceDue: Number(c.finalBalanceDue),
      balancePayableTo: c.balancePayableTo,
      dischargeSigned: c.dischargeSigned,
      dischargeDate: c.dischargeDate ? c.dischargeDate.toISOString() : null,
      dischargeRef: c.dischargeRef,
      status: c.status,
      engineerRemarks: c.engineerRemarks,
      commercialSummary: c.commercialSummary,
      contractorRepresentative: c.contractorRepresentative,
      supervisingConsultant: c.supervisingConsultant,
      employerRepresentative: c.employerRepresentative,
      auditorRepresentative: c.auditorRepresentative,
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
      performanceCertificate: c.performanceCertificate
        ? {
            id: c.performanceCertificate.id,
            certificateNo: c.performanceCertificate.certificateNo,
            performanceCertDate:
              c.performanceCertificate.performanceCertDate.toISOString(),
            finalContractSum: Number(
              c.performanceCertificate.finalContractSum
            ),
            retention2nd50ReleaseSum: Number(
              c.performanceCertificate.retention2nd50ReleaseSum
            ),
            status: c.performanceCertificate.status,
          }
        : null,
    }));

  return (
    <OF072ClientView
      certificates={serializedCertificates}
      projects={projects}
    />
  );
}

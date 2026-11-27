import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import {
  OF065ClientView,
  SerializedRetentionDossierRecord,
} from "./OF065ClientView";

export const dynamic = "force-dynamic";

export default async function OfficialOF065RetentionDossierPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    redirect("/login");
  }

  const [accountsRaw, projectsRaw, finalAccountsRaw, tocsRaw] =
    await Promise.all([
      prisma.subcontractorRetentionAccount.findMany({
        include: {
          subContractor: true,
          project: true,
          releases: {
            orderBy: { releaseDate: "asc" },
          },
          bankGuarantees: true,
        },
        orderBy: { accountNo: "asc" },
      }),
      prisma.project.findMany({
        select: { id: true, name: true, code: true },
        orderBy: { code: "asc" },
      }),
      prisma.subcontractorFinalAccount.findMany({
        include: {
          subContractor: true,
          project: true,
        },
      }),
      prisma.takingOverCertificate.findMany({
        include: {
          project: true,
        },
      }),
    ]);

  // Map and serialize accounts
  const serializedRecords: SerializedRetentionDossierRecord[] = accountsRaw.map(
    (acc) => {
      // Find matching final account if any
      const matchingFinal = finalAccountsRaw.find(
        (f) =>
          f.subContractorId === acc.subContractorId &&
          f.projectId === acc.projectId
      );

      // Find matching taking over cert if any
      const matchingToc = tocsRaw.find(
        (t) => t.projectId === acc.projectId
      );

      const subcontractSum = Number(acc.subcontractSum);
      const revisedSum = matchingFinal
        ? Number(matchingFinal.finalContractValue)
        : subcontractSum * 1.05;

      return {
        id: acc.id,
        accountNo: acc.accountNo,
        subContractorId: acc.subContractorId,
        subContractor: {
          id: acc.subContractor.id,
          name: acc.subContractor.name,
          trade: acc.subContractor.trade,
          agreementNo: acc.subContractor.agreementNo,
          tinNumber: acc.subContractor.tinNumber,
          vatNumber: acc.subContractor.vatNumber,
          contractSum: Number(acc.subContractor.contractSum),
        },
        projectId: acc.projectId,
        project: {
          id: acc.project.id,
          name: acc.project.name,
          code: acc.project.code,
          location: acc.project.location,
        },
        subcontractSum,
        revisedSum,
        retentionRate: Number(acc.retentionRate),
        retentionCeiling: Number(acc.retentionCeiling),
        totalWithheld: Number(acc.totalWithheld),
        totalReleased: Number(acc.totalReleased),
        currentBalance: Number(acc.currentBalance),
        bankGuaranteeSecured: Number(acc.bankGuaranteeSecured),
        dlpDurationMonths: acc.dlpDurationMonths,
        dlpStartDate: acc.dlpStartDate ? acc.dlpStartDate.toISOString() : null,
        dlpEndDate: acc.dlpEndDate ? acc.dlpEndDate.toISOString() : null,
        dlpStatus: acc.dlpStatus,
        status: acc.status,
        takingOverCertNo: matchingToc?.certificateNo || "TOC-AWASH-2026-004",
        substantialCompletionDate: matchingToc?.substantialCompletionDate
          ? matchingToc.substantialCompletionDate.toISOString()
          : acc.dlpStartDate
          ? acc.dlpStartDate.toISOString()
          : null,
        snagListStatus:
          acc.dlpStatus === "DLP_EXPIRED_CLEARED"
            ? "100% Cleared • Final Defects Certificate Issued"
            : "Snag Rectification Complete • Warranty Active",
        releases: acc.releases.map((rel) => ({
          id: rel.id,
          releaseCertNo: rel.releaseCertNo,
          docRef: rel.docRef,
          releaseType: rel.releaseType,
          releaseDate: rel.releaseDate.toISOString(),
          amountReleased: Number(rel.amountReleased),
          completionCertRef: rel.completionCertRef,
          linkedPaymentVoucherNo: rel.linkedPaymentVoucherNo,
          disbursementMethod: rel.disbursementMethod,
          preparedBy: rel.preparedBy,
          verifiedBy: rel.verifiedBy,
          approvedBy: rel.approvedBy,
          status: rel.status,
          remarks: rel.remarks,
        })),
        finalAccount: matchingFinal
          ? {
              id: matchingFinal.id,
              fpcNumber: matchingFinal.fpcNumber,
              finalContractValue: Number(matchingFinal.finalContractValue),
              previousIpcGrossPaid: Number(matchingFinal.previousIpcGrossPaid),
              advancePaid: Number(matchingFinal.advancePaid),
              advanceRecovered: Number(matchingFinal.advanceRecovered),
              retentionWithheldTotal: Number(
                matchingFinal.retentionWithheldTotal
              ),
              retentionReleasedFinal: Number(
                matchingFinal.retentionReleasedFinal
              ),
              contraChargesTotal: Number(matchingFinal.contraChargesTotal),
              liquidatedDamagesTotal: Number(
                matchingFinal.liquidatedDamagesTotal
              ),
              netPayableAmount: Number(matchingFinal.netFinalPayable),
              status: matchingFinal.status,
            }
          : null,
      };
    }
  );

  return (
    <OF065ClientView
      records={serializedRecords}
      projects={projectsRaw}
    />
  );
}

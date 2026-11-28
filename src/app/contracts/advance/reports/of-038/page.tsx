import { prisma } from "@/lib/prisma";
import { OF038ClientView, SerializedAdvanceAccount } from "./OF038ClientView";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getUserAccessibleProjectIds } from "@/lib/projectAccess";

export const dynamic = "force-dynamic";

export default async function OfficialOF038ReportPage() {
  const session = await getServerSession(authOptions);
  const userId = (session?.user as any)?.id;
  const accessibleProjectIds = userId
    ? await getUserAccessibleProjectIds(userId, "SUBCONTRACTORS")
    : null;

  const projectFilter =
    accessibleProjectIds !== null
      ? { projectId: { in: accessibleProjectIds } }
      : {};

  const projectWhere =
    accessibleProjectIds !== null ? { id: { in: accessibleProjectIds } } : {};

  const [accountsRaw, projects] = await Promise.all([
    prisma.subcontractorAdvanceAccount.findMany({
      where: projectFilter,
      include: {
        subContractor: true,
        project: true,
        bankGuarantees: {
          orderBy: { issueDate: "desc" },
        },
        recoveries: {
          orderBy: { recoveryDate: "desc" },
        },
      },
      orderBy: { advanceAccountNo: "asc" },
    }),
    prisma.project.findMany({
      where: projectWhere,
      select: { id: true, name: true, code: true },
      orderBy: { code: "asc" },
    }),
  ]);

  const accounts: SerializedAdvanceAccount[] = accountsRaw.map((acc) => ({
    id: acc.id,
    advanceAccountNo: acc.advanceAccountNo,
    subContractorId: acc.subContractorId,
    subcontractorName: acc.subContractor?.name || "Subcontractor",
    subcontractorTrade: acc.subContractor?.trade || null,
    tinNumber: acc.subContractor?.tinNumber || null,
    vatNumber: acc.subContractor?.vatNumber || null,
    projectId: acc.projectId,
    projectName: acc.project?.name || "General Project Site",
    projectCode: acc.project?.code || "HO",
    contractAgreementRef: acc.contractAgreementRef || null,
    subcontractSum: Number(acc.subcontractSum || 0),
    advanceRate: Number(acc.advanceRate || 20),
    totalAdvanceDisbursed: Number(acc.totalAdvanceDisbursed || 0),
    disbursementDate: acc.disbursementDate.toISOString(),
    paymentVoucherRef: acc.paymentVoucherRef || null,
    amortizationRate: Number(acc.amortizationRate || 20),
    cumulativeAmortized: Number(acc.cumulativeAmortized || 0),
    unamortizedBalance: Number(acc.unamortizedBalance || 0),
    status: acc.status,
    notes: acc.notes || null,
    bankGuarantees: acc.bankGuarantees.map((bg) => ({
      id: bg.id,
      guaranteeNo: bg.guaranteeNo,
      issuingBank: bg.issuingBank,
      branchName: bg.branchName || null,
      guaranteeType: bg.guaranteeType,
      initialGuaranteeAmount: Number(bg.initialGuaranteeAmount || 0),
      currentGuaranteeAmount: Number(bg.currentGuaranteeAmount || 0),
      cumulativeReduction: Number(bg.cumulativeReduction || 0),
      issueDate: bg.issueDate.toISOString(),
      expiryDate: bg.expiryDate.toISOString(),
      reductionCertRef: bg.reductionCertRef || null,
      physicalCopyLocation: bg.physicalCopyLocation || null,
      status: bg.status,
      verifiedBy: bg.verifiedBy || null,
      notes: bg.notes || null,
    })),
    recoveries: acc.recoveries.map((rec) => ({
      id: rec.id,
      recoveryRef: rec.recoveryRef,
      docRef: rec.docRef,
      ipcReference: rec.ipcReference,
      ipcGrossCertified: Number(rec.ipcGrossCertified || 0),
      amortizationRateApplied: Number(rec.amortizationRateApplied || 20),
      recoveryAmount: Number(rec.recoveryAmount || 0),
      balanceBefore: Number(rec.balanceBefore || 0),
      balanceAfter: Number(rec.balanceAfter || 0),
      recoveryDate: rec.recoveryDate.toISOString(),
      guaranteeReductionRef: rec.guaranteeReductionRef || null,
      preparedBy: rec.preparedBy,
      verifiedBy: rec.verifiedBy || null,
      approvedBy: rec.approvedBy || null,
      status: rec.status,
      remarks: rec.remarks || null,
    })),
  }));

  return <OF038ClientView accounts={accounts} projects={projects} />;
}

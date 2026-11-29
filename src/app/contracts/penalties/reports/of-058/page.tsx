import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { getUserAccessibleProjectIds } from "@/lib/projectAccess";
import { formatDeterministicDate } from "@/lib/dateUtils";
import { formatEthiopianDate } from "@/lib/statutoryTaxes";
import { getCompanySettings } from "@/lib/companySettings";
import { OF058ClientView, SerializedOF058Penalty } from "./OF058ClientView";

export const dynamic = "force-dynamic";

interface OF058PageProps {
  searchParams?: Promise<{
    id?: string;
    project?: string;
    sub?: string;
    status?: string;
  }>;
}

export default async function OF058DelayPenaltyReportPage(props: OF058PageProps) {
  const session = await getServerSession(authOptions);
  if (!session) {
    redirect("/login");
  }

  const userId = (session?.user as any)?.id;
  const accessibleProjectIds = userId
    ? await getUserAccessibleProjectIds(userId, "SUBCONTRACTORS")
    : null;

  const params = (await props.searchParams) || {};

  const whereClause: any = {};
  if (params.id) {
    whereClause.id = params.id;
  }
  if (params.project && params.project !== "ALL") {
    whereClause.projectId = params.project;
  }
  if (params.sub && params.sub !== "ALL") {
    whereClause.subContractorId = params.sub;
  }
  if (params.status && params.status !== "ALL") {
    whereClause.status = params.status;
  }
  if (accessibleProjectIds !== null) {
    whereClause.projectId = { in: accessibleProjectIds };
  }

  const projectWhere =
    accessibleProjectIds !== null
      ? { id: { in: accessibleProjectIds } }
      : {};

  const [rawPenalties, projects, subcontractors, company] = await Promise.all([
    prisma.subcontractorDelayPenalty.findMany({
      where: whereClause,
      include: {
        subContractor: true,
        project: true,
      },
      orderBy: { scheduledDate: "desc" },
    }),
    prisma.project.findMany({
      where: projectWhere,
      select: { id: true, code: true, name: true, location: true },
      orderBy: { name: "asc" },
    }),
    prisma.subContractor.findMany({
      where: accessibleProjectIds !== null ? { projectId: { in: accessibleProjectIds } } : {},
      select: { id: true, name: true, agreementNo: true, contractSum: true, trade: true },
      orderBy: { name: "asc" },
    }),
    getCompanySettings(),
  ]);

  const serializedPenalties: SerializedOF058Penalty[] = rawPenalties.map((p) => {
    const subSum = Number(p.subcontractSum) || 0;
    const assessedLd = Number(p.assessedLdAmount) || 0;
    const maxCap = Number(p.maxLdCapAmount) || subSum * 0.1;
    const calcLd = Number(p.calculatedLdAmount) || 0;

    return {
      id: p.id,
      penaltyRef: p.penaltyRef,
      formCode: p.formCode || "OF/AGA/CON/058",
      subContractorId: p.subContractorId,
      subcontractorName: p.subContractor?.name || "Subcontractor Firm",
      subcontractorTrade: p.subContractor?.trade || "Specialist Contractor",
      subcontractorAgreementNo: p.subContractor?.agreementNo || "SCA-2026-001",
      subcontractorTin: p.subContractor?.tinNumber || "0019283746",
      projectId: p.projectId,
      projectName: p.project?.name || "Awash Main Bridge Construction",
      projectCode: p.project?.code || "PRJ-AWASH-01",
      milestoneTitle: p.milestoneTitle,
      milestoneCode: p.milestoneCode || "MS-01",
      scheduledDate: formatDeterministicDate(p.scheduledDate),
      actualDate: formatDeterministicDate(p.actualDate),
      scheduledDateEth: formatEthiopianDate(p.scheduledDate),
      actualDateEth: formatEthiopianDate(p.actualDate),
      extensionOfTimeDays: p.extensionOfTimeDays || 0,
      netDelayDays: p.netDelayDays,
      dailyRatePercent: Number(p.dailyRatePercent) || 0.1,
      subcontractSum: subSum,
      calculatedLdAmount: calcLd,
      maxLdCapPercent: Number(p.maxLdCapPercent) || 10,
      maxLdCapAmount: maxCap,
      assessedLdAmount: assessedLd,
      currency: p.currency || "ETB",
      status: p.status,
      deductedIpcRef: p.deductedIpcRef,
      deductionDate: p.deductionDate ? formatDeterministicDate(p.deductionDate) : null,
      delayJustification: p.delayJustification || "Delay due to lack of deployed plant and specialized manpower.",
      waivedReason: p.waivedReason,
      disputeNotes: p.disputeNotes,
      preparedBy: p.preparedBy || "Lead Claims QS",
      siteManagerApprovedBy: p.siteManagerApprovedBy || "Project Manager",
      commercialDirectorBy: p.commercialDirectorBy || "Commercial Director",
      subcontractorRepresentative: p.subcontractorRepresentative || "Subcontractor Project Manager",
      createdAt: formatDeterministicDate(p.createdAt),
    };
  });

  return (
    <OF058ClientView
      initialPenalties={serializedPenalties}
      projects={projects}
      subcontractors={subcontractors.map((s) => ({
        id: s.id,
        name: s.name,
        agreementNo: s.agreementNo,
        trade: s.trade,
        contractSum: Number(s.contractSum) || 0,
      }))}
      companySettings={{
        companyNameEn: company.companyNameEn,
        companyNameAm: company.companyNameAm,
        tinNumber: company.tinNumber,
        vatNumber: company.vatNumber,
        address: company.address,
        phone: company.phone,
        email: company.email,
        logoUrl: company.logoUrl,
      }}
      selectedId={params.id}
    />
  );
}

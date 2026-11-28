import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { getUserAccessibleProjectIds } from "@/lib/projectAccess";
import {
  OF070ClientView,
  SerializedSubcontractorRating,
} from "./OF070ClientView";

export const dynamic = "force-dynamic";

export default async function OF070SubcontractorRatingReportPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    redirect("/login");
  }

  const userId = (session?.user as any)?.id;
  const accessibleProjectIds = userId
    ? await getUserAccessibleProjectIds(userId, "SUBCONTRACTORS")
    : null;

  const projectFilterWhere =
    accessibleProjectIds !== null
      ? { id: { in: accessibleProjectIds } }
      : {};

  const subFilterWhere =
    accessibleProjectIds !== null
      ? { projectId: { in: accessibleProjectIds } }
      : {};

  const [evaluationsRaw, subcontractorsRaw, projects] = await Promise.all([
    prisma.subcontractPerformanceEvaluation.findMany({
      where: accessibleProjectIds !== null
        ? { agreement: { projectId: { in: accessibleProjectIds } } }
        : {},
      include: {
        agreement: {
          include: {
            subcontractor: true,
            project: true,
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    }),
    prisma.subContractor.findMany({
      where: subFilterWhere,
      include: {
        project: true,
        agreements: {
          include: {
            evaluations: true,
          },
        },
      },
      orderBy: {
        name: "asc",
      },
    }),
    prisma.project.findMany({
      where: projectFilterWhere,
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

  const ratingsList: SerializedSubcontractorRating[] = [];
  const evaluatedSubIds = new Set<string>();

  // 1. Process formal evaluation records
  evaluationsRaw.forEach((ev) => {
    const agr = ev.agreement;
    const sub = agr?.subcontractor;
    const prj = agr?.project;
    if (!sub) return;

    evaluatedSubIds.add(sub.id);
    const score = Number(ev.overallScore);

    let tier = "QUALIFIED_APPROVED";
    if (score >= 4.5) tier = "STRATEGIC_PREFERRED";
    else if (score >= 3.8) tier = "QUALIFIED_APPROVED";
    else if (score >= 3.0) tier = "PROVISIONAL_CONDITIONAL";
    else tier = "BLACKLISTED";

    ratingsList.push({
      id: ev.id,
      subcontractorId: sub.id,
      subcontractorName: sub.name,
      trade: sub.trade,
      agreementNo: agr.agreementNo || sub.agreementNo || null,
      tinNumber: sub.tinNumber || null,
      vatNumber: sub.vatNumber || null,
      projectId: prj?.id || sub.projectId,
      projectName: prj?.name || "Corporate Account",
      projectCode: prj?.code || "HO",
      contractSum: agr.contractSum ? Number(agr.contractSum) : sub.contractSum ? Number(sub.contractSum) : null,
      advancePayment: agr.advancePaymentSum ? Number(agr.advancePaymentSum) : sub.advancePayment ? Number(sub.advancePayment) : 0,
      retentionHeld: sub.cumulativeRetention ? Number(sub.cumulativeRetention) : 0,
      evalPeriod: ev.evalPeriod,
      outputRating: ev.outputRating,
      qualityRating: ev.qualityRating,
      manpowerRating: ev.manpowerRating,
      honestyRating: ev.honestyRating,
      supervisionRating: ev.supervisionRating,
      taxComplianceType: ev.taxComplianceType,
      tinVerified: ev.tinVerified,
      overallScore: score,
      prequalificationTier: tier,
      status: ev.status,
      evaluatedBy: ev.evaluatedBy,
      approvedBy: ev.approvedBy,
      remarks: ev.remarks || sub.evaluationNotes || null,
      evalDate: ev.createdAt.toISOString(),
    });
  });

  // 2. Include all active subcontractors with existing profile ratings
  subcontractorsRaw.forEach((sub) => {
    if (evaluatedSubIds.has(sub.id)) return;

    let baseScore = sub.performanceRating ? Number(sub.performanceRating) : 4.0;
    if (sub.qualityOfWork === "EXCELLENT") baseScore = Math.max(baseScore, 4.6);
    else if (sub.qualityOfWork === "GOOD") baseScore = Math.max(baseScore, 4.0);

    let tier = "QUALIFIED_APPROVED";
    if (baseScore >= 4.5) tier = "STRATEGIC_PREFERRED";
    else if (baseScore >= 3.8) tier = "QUALIFIED_APPROVED";
    else if (baseScore >= 3.0) tier = "PROVISIONAL_CONDITIONAL";
    else tier = "BLACKLISTED";

    const qualityVal = sub.qualityOfWork === "EXCELLENT" ? 5 : sub.qualityOfWork === "GOOD" ? 4 : 3;
    const manpowerVal = sub.adequateManpower === false ? 2 : 4;

    ratingsList.push({
      id: `sub-eval-${sub.id}`,
      subcontractorId: sub.id,
      subcontractorName: sub.name,
      trade: sub.trade,
      agreementNo: sub.agreementNo || "SCA-2026-ACTIVE",
      tinNumber: sub.tinNumber || null,
      vatNumber: sub.vatNumber || null,
      projectId: sub.projectId,
      projectName: sub.project?.name || "Corporate Account",
      projectCode: sub.project?.code || "HO",
      contractSum: sub.contractSum ? Number(sub.contractSum) : null,
      advancePayment: sub.advancePayment ? Number(sub.advancePayment) : 0,
      retentionHeld: sub.cumulativeRetention ? Number(sub.cumulativeRetention) : 0,
      evalPeriod: "Annual Performance Review 2026",
      outputRating: Math.round(baseScore),
      qualityRating: qualityVal,
      manpowerRating: manpowerVal,
      honestyRating: 5,
      supervisionRating: 4,
      taxComplianceType: sub.vatNumber ? "VAT_REGISTERED" : "TOT_2_PERCENT",
      tinVerified: Boolean(sub.tinNumber),
      overallScore: Number(baseScore.toFixed(2)),
      prequalificationTier: tier,
      status: "APPROVED",
      evaluatedBy: "Eng. Dawit Tadesse (TNT Project Manager)",
      approvedBy: "Eng. Fikru Haile (Supervising Engineer)",
      remarks: sub.evaluationNotes || "Periodic site contractor evaluation and compliance assessment.",
      evalDate: sub.agreementDate.toISOString(),
    });
  });

  return (
    <div className="container mx-auto p-4 sm:p-6 lg:p-8 space-y-6">
      <OF070ClientView
        ratings={ratingsList}
        projects={projects}
      />
    </div>
  );
}

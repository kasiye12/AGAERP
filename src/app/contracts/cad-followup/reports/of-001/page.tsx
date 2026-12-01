import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { getUserAccessibleProjectIds } from "@/lib/projectAccess";
import {
  OF001CadClientView,
  SerializedCadWeeklyReport,
} from "./OF001CadClientView";
import { ClaimEventItem, DayFlags } from "../../actions";

export const dynamic = "force-dynamic";

function safeParseJson<T>(raw: unknown, fallback: T): T {
  if (raw === null || raw === undefined) return fallback;
  if (typeof raw !== "string") return raw as T;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export default async function OF001CadFollowUpReportPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    redirect("/login");
  }

  const userId = (session?.user as any)?.id;
  const accessibleProjectIds = userId
    ? await getUserAccessibleProjectIds(userId, "VIEW_FINANCIALS")
    : null;

  const whereClause =
    accessibleProjectIds !== null
      ? { projectId: { in: accessibleProjectIds } }
      : {};

  const projectWhere =
    accessibleProjectIds !== null
      ? { id: { in: accessibleProjectIds } }
      : {};

  const [reportsRaw, projects] = await Promise.all([
    prisma.cadWeeklyReport.findMany({
      where: whereClause,
      include: {
        project: {
          select: { id: true, code: true, name: true, location: true },
        },
        contract: {
          select: { id: true, contractNo: true, title: true },
        },
        claim: {
          select: { id: true, claimNo: true, claimTitle: true, status: true },
        },
      },
      orderBy: {
        weekStartDate: "desc",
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

  const serializedReports: SerializedCadWeeklyReport[] = reportsRaw.map((r) => ({
    id: r.id,
    reportNo: r.reportNo,
    formCode: r.formCode || "MODEL CAD-01",
    docRef: r.docRef || "OF/TNT/CAD/01",
    issueNo: r.issueNo || "1",
    pageTotal: r.pageTotal || 3,
    projectId: r.projectId,
    projectCode: r.project?.code || "HO",
    projectName: r.projectName || r.project?.name || "Main Project Works",
    projectLocation: r.projectLocation || r.project?.location || "Site",
    contractId: r.contractId,
    contractNo: r.contract?.contractNo || null,
    contractTitle: r.contract?.title || null,
    clientName: r.clientName,
    consultantName: r.consultantName,
    contractorName: r.contractorName,
    weekStartDate: r.weekStartDate.toISOString(),
    weekEndDate: r.weekEndDate.toISOString(),
    weekNo: r.weekNo || 1,
    causesMatrix: safeParseJson<Record<string, DayFlags>>(r.causesMatrix, {}),
    claimEvents: safeParseJson<ClaimEventItem[]>(r.claimEvents, []),
    claimEventsRemark: r.claimEventsRemark,
    correspondenceMatrix: safeParseJson<Record<string, DayFlags>>(
      r.correspondenceMatrix,
      {}
    ),
    correspondenceRemark: r.correspondenceRemark,
    status: r.status,
    preparedBy: r.preparedBy,
    preparedDate: r.preparedDate ? r.preparedDate.toISOString() : null,
    checkedBy: r.checkedBy,
    checkedDate: r.checkedDate ? r.checkedDate.toISOString() : null,
    approvedBy: r.approvedBy,
    approvedDate: r.approvedDate ? r.approvedDate.toISOString() : null,
    claimId: r.claimId,
    linkedClaimNo: r.claim?.claimNo || null,
    linkedClaimTitle: r.claim?.claimTitle || null,
    linkedClaimStatus: r.claim?.status || null,
    createdAt: r.createdAt.toISOString(),
    updatedAt: r.updatedAt.toISOString(),
  }));

  return (
    <OF001CadClientView reports={serializedReports} projects={projects} />
  );
}

import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getUserAccessibleProjectIds } from "@/lib/projectAccess";
import { CadFollowUpClientView } from "./CadFollowUpClientView";
import { ProjectOption, ContractOption } from "./CadFollowUpModals";

export const dynamic = "force-dynamic";

export default async function CadFollowUpPage() {
  const session = await getServerSession(authOptions);
  const userId = (session?.user as any)?.id;
  const accessibleProjectIds = userId
    ? await getUserAccessibleProjectIds(userId, "VIEW_FINANCIALS")
    : null;

  const [reportsRaw, projectsRaw, contractsRaw] = await Promise.all([
    prisma.cadWeeklyReport.findMany({
      where:
        accessibleProjectIds !== null
          ? { projectId: { in: accessibleProjectIds } }
          : undefined,
      include: {
        project: {
          select: { id: true, code: true, name: true, location: true },
        },
        contract: {
          select: { id: true, contractNo: true, title: true },
        },
      },
      orderBy: { weekStartDate: "desc" },
    }),
    prisma.project.findMany({
      where:
        accessibleProjectIds !== null
          ? { id: { in: accessibleProjectIds } }
          : undefined,
      select: {
        id: true,
        code: true,
        name: true,
        location: true,
      },
      orderBy: { name: "asc" },
    }),
    prisma.contract.findMany({
      where:
        accessibleProjectIds !== null
          ? {
              OR: [
                { projectId: null },
                { projectId: { in: accessibleProjectIds } },
              ],
            }
          : undefined,
      select: {
        id: true,
        contractNo: true,
        title: true,
        projectId: true,
        clientName: true,
        consultantName: true,
      },
      orderBy: { contractNo: "asc" },
    }),
  ]);

  const projects: ProjectOption[] = projectsRaw.map((p) => {
    const matchedContract = contractsRaw.find((c) => c.projectId === p.id);
    return {
      id: p.id,
      name: p.name,
      code: p.code,
      location: p.location,
      clientName: matchedContract?.clientName || null,
      consultantName: matchedContract?.consultantName || null,
    };
  });

  const contracts: ContractOption[] = contractsRaw
    .filter((c) => c.projectId !== null)
    .map((c) => ({
      id: c.id,
      contractNo: c.contractNo,
      title: c.title,
      projectId: c.projectId!,
      clientName: c.clientName,
      consultantName: c.consultantName,
    }));

  const reports = reportsRaw.map((r) => ({
    id: r.id,
    reportNo: r.reportNo,
    formCode: r.formCode,
    docRef: r.docRef,
    issueNo: r.issueNo,
    pageTotal: r.pageTotal,
    projectId: r.projectId,
    contractId: r.contractId,
    projectName: r.projectName,
    projectLocation: r.projectLocation,
    clientName: r.clientName,
    consultantName: r.consultantName,
    contractorName: r.contractorName,
    weekStartDate: r.weekStartDate.toISOString(),
    weekEndDate: r.weekEndDate.toISOString(),
    weekNo: r.weekNo,
    causesMatrix: r.causesMatrix,
    claimEvents: r.claimEvents,
    claimEventsRemark: r.claimEventsRemark,
    correspondenceMatrix: r.correspondenceMatrix,
    correspondenceRemark: r.correspondenceRemark,
    status: r.status,
    preparedBy: r.preparedBy,
    preparedDate: r.preparedDate?.toISOString() || null,
    checkedBy: r.checkedBy,
    checkedDate: r.checkedDate?.toISOString() || null,
    approvedBy: r.approvedBy,
    approvedDate: r.approvedDate?.toISOString() || null,
    claimId: r.claimId,
    createdAt: r.createdAt.toISOString(),
    updatedAt: r.updatedAt.toISOString(),
  }));

  return (
    <CadFollowUpClientView
      reports={reports}
      projects={projects}
      contracts={contracts}
    />
  );
}

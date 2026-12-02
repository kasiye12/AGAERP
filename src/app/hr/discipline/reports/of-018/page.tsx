import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { getUserAccessibleProjectIds } from "@/lib/projectAccess";
import {
  OF018DisciplineClientView,
  SerializedOF018DisciplineRecord,
} from "./OF018DisciplineClientView";

export const dynamic = "force-dynamic";

export default async function OF018DisciplineReportPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    redirect("/login");
  }

  const userId = (session.user as { id?: string })?.id;
  const accessibleProjectIds = userId
    ? await getUserAccessibleProjectIds(userId)
    : null;

  const recordWhere =
    accessibleProjectIds !== null
      ? {
          OR: [
            { projectId: null },
            { projectId: { in: accessibleProjectIds } },
          ],
        }
      : undefined;

  const recordsRaw = await prisma.disciplinaryRecord.findMany({
    where: recordWhere,
    include: {
      employee: {
        select: {
          id: true,
          employeeCode: true,
          firstName: true,
          lastName: true,
          nameAmharic: true,
          department: true,
          departmentAmharic: true,
          position: true,
          positionAmharic: true,
          basicSalary: true,
        },
      },
      project: {
        select: {
          id: true,
          code: true,
          name: true,
        },
      },
    },
    orderBy: [{ effectiveDate: "desc" }, { createdAt: "desc" }],
  });

  const records: SerializedOF018DisciplineRecord[] = recordsRaw.map((r) => ({
    id: r.id,
    recordNo: r.recordNo,
    employeeId: r.employeeId,
    employeeCode: r.employee.employeeCode,
    employeeName: `${r.employee.firstName} ${r.employee.lastName}`,
    employeeNameAmharic: r.employee.nameAmharic,
    department: r.employee.department,
    departmentAmharic: r.employee.departmentAmharic,
    position: r.employee.position,
    positionAmharic: r.employee.positionAmharic,
    basicSalary: Number(r.employee.basicSalary),
    projectName: r.project?.name || null,
    location: r.location,
    incidentDate: r.incidentDate.toISOString(),
    incidentDateEth: r.incidentDateEth,
    offenseCategory: r.offenseCategory,
    statutoryArticle: r.statutoryArticle,
    offenseDetails: r.offenseDetails,
    witnesses: r.witnesses,
    employeeStatement: r.employeeStatement,
    plea: r.plea,
    sanctionType: r.sanctionType,
    fineAmount: r.fineAmount !== null ? Number(r.fineAmount) : 0,
    suspensionDays: r.suspensionDays ?? 0,
    committeeChair: r.committeeChair,
    unionRepName: r.unionRepName,
    status: r.status,
    hearingDate: r.hearingDate ? r.hearingDate.toISOString() : null,
    effectiveDate: r.effectiveDate.toISOString(),
    appealDeadline: r.appealDeadline ? r.appealDeadline.toISOString() : null,
    createdAt: r.createdAt.toISOString(),
  }));

  const generatedBy =
    session.user.name || session.user.email || "HR Disciplinary Committee";

  return (
    <OF018DisciplineClientView
      records={records}
      generatedBy={generatedBy}
    />
  );
}

import { prisma } from "@/lib/prisma";
import { OfficialLettersClientView } from "./OfficialLettersClientView";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { getUserAccessibleProjectIds } from "@/lib/projectAccess";
import { getCompanySettings } from "@/lib/companySettings";

export const dynamic = "force-dynamic";

export default async function OfficialLettersPage({
  searchParams,
}: {
  searchParams: Promise<{
    employeeId?: string;
    template?: string;
    name?: string;
    position?: string;
    dept?: string;
  }>;
}) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    redirect("/login");
  }

  const userId = (session.user as any)?.id;
  const accessibleProjectIds = userId
    ? await getUserAccessibleProjectIds(userId)
    : null;

  const letterWhere = accessibleProjectIds !== null
    ? {
        OR: [
          { employeeId: null },
          { employee: { OR: [{ projectId: null }, { projectId: { in: accessibleProjectIds } }] } },
        ],
      }
    : undefined;

  const employeeWhere = accessibleProjectIds !== null
    ? { OR: [{ projectId: null }, { projectId: { in: accessibleProjectIds } }] }
    : undefined;

  const { employeeId, template, name, position, dept } = await searchParams;

  const [letters, employees, companySetting] = await Promise.all([
    prisma.officialLetter.findMany({
      where: letterWhere,
      include: {
        employee: true,
      },
      orderBy: {
        createdAt: "desc",
      },
    }),
    prisma.employee.findMany({
      where: employeeWhere,
      include: {
        project: { select: { name: true } },
      },
      orderBy: {
        firstName: "asc",
      },
    }),
    getCompanySettings(),
  ]);

  const serializedLetters = letters.map((l) => {
    let ccs: string[] = [];
    if (l.ccRecipients) {
      try {
        ccs = JSON.parse(l.ccRecipients);
      } catch {
        ccs = [l.ccRecipients];
      }
    }

    return {
      id: l.id,
      referenceNo: l.referenceNo,
      date: l.date.toISOString(),
      dateEt: l.dateEt,
      employeeId: l.employeeId,
      employeeName: l.employee
        ? `${l.employee.firstName} ${l.employee.lastName}`
        : l.recipientName,
      employeeCode: l.employee?.employeeCode || null,
      recipientName: l.recipientName,
      recipientAddress: l.recipientAddress,
      letterType: l.letterType,
      subject: l.subject,
      bodyText: l.bodyText,
      signatoryName: l.signatoryName,
      signatoryTitle: l.signatoryTitle,
      ccRecipients: ccs,
      status: l.status,
      createdAt: l.createdAt.toISOString(),
    };
  });

  const serializedEmployees = employees.map((e) => ({
    id: e.id,
    employeeCode: e.employeeCode,
    firstName: e.firstName,
    lastName: e.lastName,
    nameAmharic: e.nameAmharic || null,
    department: e.department,
    departmentAmharic: e.departmentAmharic || null,
    position: e.position,
    positionAmharic: e.positionAmharic || null,
    basicSalary: Number(e.basicSalary || 0),
    hireDate: e.hireDate.toISOString(),
    status: e.status,
    projectName: e.project?.name || null,
    location: e.location || null,
    employmentType: e.employmentType || null,
    isPensionExempt: e.isPensionExempt,
    pensionExemptReason: e.pensionExemptReason || null,
    hasOtherCompanyPension: e.hasOtherCompanyPension,
  }));

  const letterheadSettings = companySetting;

  return (
    <OfficialLettersClientView
      initialLetters={serializedLetters}
      employees={serializedEmployees}
      settings={letterheadSettings}
      preselectedEmployeeId={employeeId || null}
      preselectedTemplateId={template || null}
      prefilledRecipientName={name || null}
      prefilledPosition={position || null}
      prefilledDepartment={dept || null}
    />
  );
}

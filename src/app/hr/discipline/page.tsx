import React from "react";
import { prisma } from "@/lib/prisma";
import { DisciplineClientView } from "./DisciplineClientView";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { getUserAccessibleProjectIds } from "@/lib/projectAccess";

export const dynamic = "force-dynamic";

export default async function DisciplinaryPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    redirect("/login");
  }

  const userId = (session.user as any)?.id;
  const accessibleProjectIds = userId
    ? await getUserAccessibleProjectIds(userId)
    : null;

  const recordWhere = accessibleProjectIds !== null
    ? { OR: [{ projectId: null }, { projectId: { in: accessibleProjectIds } }] }
    : undefined;
  const projectWhere = accessibleProjectIds !== null
    ? { id: { in: accessibleProjectIds } }
    : undefined;

  const [records, employees, projects] = await Promise.all([
    prisma.disciplinaryRecord.findMany({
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
      orderBy: { effectiveDate: "desc" },
    }),
    prisma.employee.findMany({
      where: { status: "ACTIVE" },
      select: {
        id: true,
        employeeCode: true,
        firstName: true,
        lastName: true,
        department: true,
        position: true,
        basicSalary: true,
      },
      orderBy: { employeeCode: "asc" },
    }),
    prisma.project.findMany({
      where: projectWhere,
      select: {
        id: true,
        code: true,
        name: true,
        location: true,
      },
      orderBy: { code: "asc" },
    }),
  ]);

  const sanitizedRecords = records.map((rec) => ({
    ...rec,
    fineAmount: rec.fineAmount ? Number(rec.fineAmount) : null,
    employee: {
      ...rec.employee,
      basicSalary: Number(rec.employee.basicSalary),
    },
  }));

  const sanitizedEmployees = employees.map((emp) => ({
    ...emp,
    basicSalary: Number(emp.basicSalary),
  }));

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto">
      <DisciplineClientView
        records={sanitizedRecords as any}
        employees={sanitizedEmployees}
        projects={projects}
      />
    </div>
  );
}

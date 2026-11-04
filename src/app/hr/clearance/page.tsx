import React from "react";
import { prisma } from "@/lib/prisma";
import { ClearanceClientView } from "./ClearanceClientView";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { getUserAccessibleProjectIds } from "@/lib/projectAccess";

export const dynamic = "force-dynamic";

export default async function ClearancePage() {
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
    prisma.clearanceRecord.findMany({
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
      orderBy: { terminationDate: "desc" },
    }),
    prisma.employee.findMany({
      select: {
        id: true,
        employeeCode: true,
        firstName: true,
        lastName: true,
        department: true,
        position: true,
        basicSalary: true,
        hireDate: true,
      },
      orderBy: { employeeCode: "asc" },
    }),
    prisma.project.findMany({
      where: projectWhere,
      select: {
        id: true,
        code: true,
        name: true,
      },
      orderBy: { code: "asc" },
    }),
  ]);

  const sanitizedRecords = records.map((rec) => ({
    ...rec,
    tenureYears: Number(rec.tenureYears),
    dailyWage: Number(rec.dailyWage),
    severanceDays: Number(rec.severanceDays),
    severancePay: Number(rec.severancePay),
    unusedLeaveDays: Number(rec.unusedLeaveDays),
    unusedLeavePayout: Number(rec.unusedLeavePayout),
    noticePay: Number(rec.noticePay),
    grossTerminalBenefit: Number(rec.grossTerminalBenefit),
    deductions: Number(rec.deductions),
    netTerminalPay: Number(rec.netTerminalPay),
    hireDateSnapshot: rec.hireDateSnapshot.toISOString(),
    terminationDate: rec.terminationDate.toISOString(),
    disbursedAt: rec.disbursedAt ? rec.disbursedAt.toISOString() : null,
    createdAt: rec.createdAt.toISOString(),
    employee: {
      ...rec.employee,
      basicSalary: Number(rec.employee.basicSalary),
    },
  }));

  const sanitizedEmployees = employees.map((emp) => ({
    id: emp.id,
    employeeCode: emp.employeeCode,
    firstName: emp.firstName,
    lastName: emp.lastName,
    department: emp.department,
    position: emp.position,
    basicSalary: Number(emp.basicSalary),
    hireDate: emp.hireDate.toISOString(),
  }));

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto">
      <ClearanceClientView
        records={sanitizedRecords as any}
        employees={sanitizedEmployees}
        projects={projects}
      />
    </div>
  );
}

import React from "react";
import { prisma } from "@/lib/prisma";
import { ClearanceClientView } from "./ClearanceClientView";

export const dynamic = "force-dynamic";

export default async function ClearancePage() {
  const [records, employees, projects] = await Promise.all([
    prisma.clearanceRecord.findMany({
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
      select: {
        id: true,
        code: true,
        name: true,
      },
      orderBy: { code: "asc" },
    }),
  ]);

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
        records={records as any}
        employees={sanitizedEmployees}
        projects={projects}
      />
    </div>
  );
}

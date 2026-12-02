import React from "react";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { OrganizationClientView, DepartmentItem, DivisionItem } from "./OrganizationClientView";

export const metadata = {
  title: "Organization Structure & Grades (OM-01) | AGA ERP",
  description: "Organizational Hierarchy, Units & 10-Tier Salary Grade Scales (HR-OM-001 - HR-OM-017)",
};

export const dynamic = "force-dynamic";

export default async function OrganizationPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    redirect("/login");
  }
  const [units, grades, employeeCount, rawDepartments, empByDept, empByDiv, rawDivisions] = await Promise.all([
    prisma.organizationUnit.findMany({
      orderBy: { orderIndex: "asc" },
    }),
    prisma.salaryGradeScale.findMany({
      orderBy: { orderIndex: "asc" },
    }),
    prisma.employee.count({
      where: { status: "ACTIVE" },
    }),
    prisma.department.findMany({
      include: {
        _count: {
          select: { positions: true },
        },
      },
      orderBy: { code: "asc" },
    }),
    prisma.employee.groupBy({
      by: ["department"],
      _count: { id: true },
      where: { status: "ACTIVE" },
    }),
    prisma.employee.groupBy({
      by: ["division"],
      _count: { id: true },
      where: { status: "ACTIVE" },
    }),
    prisma.division.findMany({
      include: {
        department: true,
      },
      orderBy: { code: "asc" },
    }),
  ]);

  const deptStaffMap: Record<string, number> = {};
  empByDept.forEach((item) => {
    if (item.department) {
      deptStaffMap[item.department] = item._count.id;
    }
  });

  const divStaffMap: Record<string, number> = {};
  empByDiv.forEach((item) => {
    if (item.division) {
      divStaffMap[item.division] = item._count.id;
    }
  });

  const departments: DepartmentItem[] = rawDepartments.map((d) => ({
    id: d.id,
    code: d.code,
    name: d.name,
    nameAmharic: d.nameAmharic,
    division: d.division,
    headOfDepartment: d.headOfDepartment,
    costCenterCode: d.costCenterCode,
    description: d.description,
    isActive: d.isActive,
    positionCount: d._count.positions,
    activeStaffCount:
      deptStaffMap[d.name] ||
      deptStaffMap[d.code] ||
      0,
  }));

  const divisions: DivisionItem[] = rawDivisions.map((div) => ({
    id: div.id,
    code: div.code,
    name: div.name,
    nameAmharic: div.nameAmharic,
    note: div.note,
    departmentCode: div.departmentCode,
    departmentName: div.department ? `${div.department.code} - ${div.department.name}` : undefined,
    isActive: div.isActive,
  }));

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 pb-2 border-b border-slate-200 dark:border-slate-800">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300">
              Form Models OM-01 & OM-02
            </span>
            <span className="text-xs text-slate-500 font-mono">
              Sub-Module OM • Organization Management
            </span>
          </div>
          <h1 className="text-2xl font-black text-slate-900 dark:text-white mt-1">
            Organization Hierarchy & Salary Grade Bands (የድርጅታዊ መዋቅርና የደመወዝ እርከኖች)
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Maintain organizational hierarchy, division structures (HR-OM-002), 10-tier salary grade brackets with allowances (HR-OM-014), and statutory Ethiopian labor standards (HR-OM-017).
          </p>
        </div>
      </div>

      <OrganizationClientView
        units={units}
        grades={grades}
        employeeCount={employeeCount}
        departments={departments}
        divisions={divisions}
        divStaffMap={divStaffMap}
      />
    </div>
  );
}

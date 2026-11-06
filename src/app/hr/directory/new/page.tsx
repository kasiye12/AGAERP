import { prisma } from "@/lib/prisma";
import {
  NewEmployeeClientView,
  MasterDepartment,
  MasterDivision,
  MasterPosition,
  MasterGrade,
  MasterLocation,
  MasterGroup,
} from "./NewEmployeeClientView";

export const dynamic = "force-dynamic";

export default async function NewEmployeePage() {
  const [
    departmentsRaw,
    positionsRaw,
    gradesRaw,
    locationsRaw,
    groupsRaw,
    employeeCount,
    divisionsRaw,
  ] = await Promise.all([
    prisma.department?.findMany
      ? prisma.department.findMany({
          where: { isActive: true },
          orderBy: { code: "asc" },
        })
      : Promise.resolve([]),
    prisma.jobPosition?.findMany
      ? prisma.jobPosition.findMany({
          where: { isActive: true },
          orderBy: { code: "asc" },
        })
      : Promise.resolve([]),
    prisma.salaryGrade?.findMany
      ? prisma.salaryGrade.findMany({
          orderBy: { code: "asc" },
        })
      : Promise.resolve([]),
    prisma.workLocation?.findMany
      ? prisma.workLocation.findMany({
          orderBy: { code: "asc" },
        })
      : Promise.resolve([]),
    prisma.employeeGroup?.findMany
      ? prisma.employeeGroup.findMany({
          orderBy: { code: "asc" },
        })
      : Promise.resolve([]),
    prisma.employee.count(),
    prisma.division?.findMany
      ? prisma.division.findMany({
          where: { isActive: true },
          orderBy: { code: "asc" },
        })
      : Promise.resolve([]),
  ]);

  const departments: MasterDepartment[] = departmentsRaw.map((d) => ({
    id: d.id,
    code: d.code,
    name: d.name,
    nameAmharic: d.nameAmharic,
    division: d.division,
  }));

  const divisions: MasterDivision[] = divisionsRaw.map((div) => ({
    id: div.id,
    code: div.code,
    name: div.name,
    nameAmharic: div.nameAmharic,
    departmentCode: div.departmentCode,
  }));

  const positions: MasterPosition[] = positionsRaw.map((p) => ({
    id: p.id,
    code: p.code,
    title: p.title,
    titleAmharic: p.titleAmharic,
    departmentId: p.departmentId,
    gradeLevel: p.gradeLevel,
    minSalary: p.minSalary ? Number(p.minSalary) : null,
    maxSalary: p.maxSalary ? Number(p.maxSalary) : null,
  }));

  const salaryGrades: MasterGrade[] = gradesRaw.map((g) => ({
    id: g.id,
    code: g.code,
    name: g.name,
    minBasicSalary: Number(g.minBasicSalary),
    midBasicSalary: Number(g.midBasicSalary),
    maxBasicSalary: Number(g.maxBasicSalary),
    transportAllowance: Number(g.transportAllowance),
  }));

  const workLocations: MasterLocation[] = locationsRaw.map((l) => ({
    id: l.id,
    code: l.code,
    name: l.name,
    nameAmharic: l.nameAmharic,
    region: l.region,
    locationType: l.locationType,
  }));

  const employeeGroups: MasterGroup[] = groupsRaw.map((g) => ({
    id: g.id,
    code: g.code,
    name: g.name,
    nameAmharic: g.nameAmharic,
  }));

  const suggestedCode = `EMP-${String(employeeCount + 1).padStart(3, "0")}`;

  return (
    <NewEmployeeClientView
      departments={departments}
      divisions={divisions}
      positions={positions}
      salaryGrades={salaryGrades}
      workLocations={workLocations}
      employeeGroups={employeeGroups}
      suggestedCode={suggestedCode}
    />
  );
}

import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import {
  MasterDataClientView,
  SerializedDepartment,
  SerializedDivision,
  SerializedPosition,
  SerializedGrade,
  SerializedLocation,
  SerializedGroup,
  SerializedDocType,
  SerializedDisciplinary,
  SerializedSkill,
} from "./MasterDataClientView";

export const dynamic = "force-dynamic";

export default async function MasterDataPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    redirect("/login");
  }
  const [
    departmentsRaw,
    divisionsRaw,
    positionsRaw,
    gradesRaw,
    locationsRaw,
    groupsRaw,
    docTypesRaw,
    disciplinaryRaw,
    skillsRaw,
  ] = await Promise.all([
    prisma.department?.findMany
      ? prisma.department.findMany({
          include: {
            _count: {
              select: { positions: true },
            },
          },
          orderBy: { code: "asc" },
        })
      : Promise.resolve([]),
    prisma.division?.findMany
      ? prisma.division.findMany({
          include: {
            department: true,
          },
          orderBy: { code: "asc" },
        })
      : Promise.resolve([]),
    prisma.jobPosition?.findMany
      ? prisma.jobPosition.findMany({
          include: {
            department: true,
          },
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
    prisma.employeeDocType?.findMany
      ? prisma.employeeDocType.findMany({
          orderBy: { code: "asc" },
        })
      : Promise.resolve([]),
    prisma.disciplinaryType?.findMany
      ? prisma.disciplinaryType.findMany({
          orderBy: { code: "asc" },
        })
      : Promise.resolve([]),
    prisma.masterSkill?.findMany
      ? prisma.masterSkill.findMany({
          orderBy: { code: "asc" },
        })
      : Promise.resolve([]),
  ]);

  const departments: SerializedDepartment[] = departmentsRaw.map((d) => ({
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
  }));

  const divisions: SerializedDivision[] = divisionsRaw.map((div) => ({
    id: div.id,
    code: div.code,
    name: div.name,
    nameAmharic: div.nameAmharic,
    note: div.note,
    departmentCode: div.departmentCode,
    departmentName: div.department ? `${div.department.code} - ${div.department.name}` : undefined,
    departmentId: div.departmentId,
    isActive: div.isActive,
  }));

  const positions: SerializedPosition[] = positionsRaw.map((p) => ({
    id: p.id,
    code: p.code,
    title: p.title,
    titleAmharic: p.titleAmharic,
    departmentId: p.departmentId,
    departmentName: p.department ? `${p.department.code} - ${p.department.name}` : undefined,
    gradeLevel: p.gradeLevel,
    minSalary: p.minSalary ? Number(p.minSalary) : null,
    maxSalary: p.maxSalary ? Number(p.maxSalary) : null,
    educationRequirement: p.educationRequirement,
    experienceYears: p.experienceYears,
    jobType: p.jobType,
    description: p.description,
    isActive: p.isActive,
  }));

  const grades: SerializedGrade[] = gradesRaw.map((g) => ({
    id: g.id,
    code: g.code,
    name: g.name,
    minBasicSalary: Number(g.minBasicSalary),
    midBasicSalary: Number(g.midBasicSalary),
    maxBasicSalary: Number(g.maxBasicSalary),
    transportAllowance: Number(g.transportAllowance),
    responsibilityAllowance: Number(g.responsibilityAllowance),
    description: g.description,
    isActive: g.isActive,
  }));

  const locations: SerializedLocation[] = locationsRaw.map((l) => ({
    id: l.id,
    code: l.code,
    name: l.name,
    nameAmharic: l.nameAmharic,
    region: l.region,
    locationType: l.locationType,
    siteAllowancePercent: l.siteAllowancePercent ? Number(l.siteAllowancePercent) : 0,
    address: l.address,
    isActive: l.isActive,
  }));

  const groups: SerializedGroup[] = groupsRaw.map((gr) => ({
    id: gr.id,
    code: gr.code,
    name: gr.name,
    nameAmharic: gr.nameAmharic,
    pensionApplicable: gr.pensionApplicable,
    overtimeApplicable: gr.overtimeApplicable,
    leaveAccrualApplicable: gr.leaveAccrualApplicable,
    noticePeriodDays: gr.noticePeriodDays,
    isActive: gr.isActive,
  }));

  const docTypes: SerializedDocType[] = docTypesRaw.map((dt) => ({
    id: dt.id,
    code: dt.code,
    name: dt.name,
    nameAmharic: dt.nameAmharic,
    category: dt.category,
    isMandatory: dt.isMandatory,
    hasExpiry: dt.hasExpiry,
    isActive: dt.isActive,
  }));

  const disciplinary: SerializedDisciplinary[] = disciplinaryRaw.map((disc) => ({
    id: disc.id,
    code: disc.code,
    name: disc.name,
    nameAmharic: disc.nameAmharic,
    severity: disc.severity,
    labourLawArticle: disc.labourLawArticle,
    description: disc.description,
    isActive: disc.isActive,
  }));

  const skills: SerializedSkill[] = skillsRaw.map((s) => ({
    id: s.id,
    code: s.code,
    name: s.name,
    category: s.category,
    description: s.description,
    isActive: s.isActive,
  }));

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      <MasterDataClientView
        departments={departments}
        divisions={divisions}
        positions={positions}
        grades={grades}
        locations={locations}
        groups={groups}
        docTypes={docTypes}
        disciplinary={disciplinary}
        skills={skills}
      />
    </div>
  );
}

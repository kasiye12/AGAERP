import { prisma } from "@/lib/prisma";
import SafetyClientView, { SerializedSafetyIncident } from "./SafetyClientView";
import { IncidentEmployeeOption, IncidentProjectOption } from "./IncidentModals";
import { generateIncidentNumber } from "@/lib/statutorySafety";

export const dynamic = "force-dynamic";

export default async function SafetyIncidentsPage() {
  const [incidents, employees, projects] = await Promise.all([
    prisma.safetyIncident.findMany({
      include: {
        employee: true,
        project: true,
      },
      orderBy: { incidentDate: "desc" },
    }),
    prisma.employee.findMany({
      where: { status: { in: ["ACTIVE", "ON_LEAVE"] } },
      orderBy: { employeeCode: "asc" },
    }),
    prisma.project.findMany({
      select: { id: true, name: true, code: true },
      orderBy: { name: "asc" },
    }),
  ]);

  const incidentEmployees: IncidentEmployeeOption[] = employees.map((emp) => ({
    id: emp.id,
    employeeCode: emp.employeeCode,
    firstName: emp.firstName,
    lastName: emp.lastName,
    nameAmharic: emp.nameAmharic,
    department: emp.department,
    position: emp.position,
    basicSalary: Number(emp.basicSalary),
    projectId: emp.projectId,
  }));

  const serializedIncidents: SerializedSafetyIncident[] = incidents.map((inc, index) => ({
    id: inc.id,
    incidentNo: inc.incidentNo || generateIncidentNumber(incidents.length - index),
    employeeId: inc.employeeId,
    employeeCode: inc.employee.employeeCode,
    employeeName: `${inc.employee.firstName} ${inc.employee.lastName}`,
    employeeNameAmharic: inc.employee.nameAmharic,
    department: inc.employee.department,
    departmentAmharic: inc.employee.departmentAmharic,
    position: inc.employee.position,
    positionAmharic: inc.employee.positionAmharic,
    basicSalary: Number(inc.employee.basicSalary),
    projectName: inc.project?.name || null,
    incidentDate: inc.incidentDate.toISOString(),
    incidentDateEth: inc.incidentDateEth,
    timeOfDay: inc.timeOfDay,
    exactLocation: inc.exactLocation,
    shiftType: inc.shiftType,
    severity: inc.severity,
    injuryNature: inc.injuryNature,
    bodyPartAffected: inc.bodyPartAffected,
    incidentDescription: inc.incidentDescription,
    immediateCauses: inc.immediateCauses,
    rootCauses: inc.rootCauses,
    correctiveActions: inc.correctiveActions,
    preventativeMeasures: inc.preventativeMeasures,
    treatingHospital: inc.treatingHospital,
    attendingPhysician: inc.attendingPhysician,
    medicalCertificateNo: inc.medicalCertificateNo,
    disabilityPercentage: inc.disabilityPercentage ? Number(inc.disabilityPercentage) : null,
    lostWorkDays: inc.lostWorkDays,
    estimatedCompensation: inc.estimatedCompensation ? Number(inc.estimatedCompensation) : null,
    molsaNotified: inc.molsaNotified,
    molsaNoticeDate: inc.molsaNoticeDate ? inc.molsaNoticeDate.toISOString() : null,
    molsaReferenceNo: inc.molsaReferenceNo,
    safetyOfficerName: inc.safetyOfficerName,
    residentEngineerName: inc.residentEngineerName,
    status: inc.status,
    createdAt: inc.createdAt.toISOString(),
  }));

  return (
    <div className="container mx-auto p-4 sm:p-6 lg:p-8 space-y-6">
      <SafetyClientView
        incidents={serializedIncidents}
        employees={incidentEmployees}
        projects={projects}
      />
    </div>
  );
}

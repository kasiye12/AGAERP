import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { HealthClientView } from "./HealthClientView";

export const dynamic = "force-dynamic";

export default async function HealthAndSafetyPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    redirect("/login");
  }

  const [facilities, claims, employees] = await Promise.all([
    prisma.healthFacility.findMany({
      include: {
        medicalClaims: true,
      },
      orderBy: { name: "asc" },
    }),
    prisma.medicalClaim.findMany({
      include: {
        employee: true,
        facility: true,
      },
      orderBy: { filingDate: "desc" },
    }),
    prisma.employee.findMany({
      select: {
        id: true,
        firstName: true,
        lastName: true,
        employeeCode: true,
        department: true,
      },
      orderBy: { firstName: "asc" },
    }),
  ]);

  // Clean serialization for client component boundary
  const serializedClaims = claims.map((c) => ({
    id: c.id,
    claimNumber: c.claimNumber,
    employeeId: c.employeeId,
    employeeName: `${c.employee.firstName} ${c.employee.lastName}`,
    employeeCode: c.employee.employeeCode,
    department: c.employee.department,
    facilityId: c.facilityId,
    facilityName: c.facility.name,
    facilityType: c.facility.type,
    claimType: c.claimType,
    description: c.description,
    amountClaimed: Number(c.amountClaimed),
    amountApproved: c.amountApproved !== null ? Number(c.amountApproved) : null,
    incidentDate: c.incidentDate.toISOString(),
    filingDate: c.filingDate.toISOString(),
    status: c.status,
  }));

  const serializedFacilities = facilities.map((f) => ({
    id: f.id,
    facilityCode: f.facilityCode,
    name: f.name,
    type: f.type,
    location: f.location,
    contactNumber: f.contactNumber,
    status: f.status,
    claimsCount: f.medicalClaims.length,
  }));

  const serializedEmployees = employees.map((e) => ({
    id: e.id,
    name: `${e.firstName} ${e.lastName}`,
    code: e.employeeCode,
    department: e.department || "General Operations",
  }));

  return (
    <HealthClientView
      claims={serializedClaims}
      facilities={serializedFacilities}
      employees={serializedEmployees}
    />
  );
}

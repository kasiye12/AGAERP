import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import {
  OF002HealthClientView,
  SerializedMedicalClaimDossier,
  SerializedHealthFacilityDossier,
} from "./OF002HealthClientView";

export const dynamic = "force-dynamic";

export default async function OF002HealthReportPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    redirect("/login");
  }

  const [claimsRaw, facilitiesRaw] = await Promise.all([
    prisma.medicalClaim.findMany({
      include: {
        employee: {
          select: {
            id: true,
            employeeCode: true,
            firstName: true,
            lastName: true,
            department: true,
          },
        },
        facility: true,
      },
      orderBy: { filingDate: "desc" },
    }),
    prisma.healthFacility.findMany({
      include: {
        _count: { select: { medicalClaims: true } },
      },
      orderBy: { name: "asc" },
    }),
  ]);

  const claims: SerializedMedicalClaimDossier[] = claimsRaw.map((c) => ({
    id: c.id,
    claimNumber: c.claimNumber,
    employeeId: c.employeeId,
    employeeCode: c.employee.employeeCode,
    employeeName: `${c.employee.firstName} ${c.employee.lastName}`,
    department: c.employee.department || "General Operations",
    facilityId: c.facilityId,
    facilityCode: c.facility.facilityCode,
    facilityName: c.facility.name,
    facilityType: c.facility.type,
    claimType: c.claimType,
    description: c.description,
    amountClaimed: Number(c.amountClaimed),
    amountApproved:
      c.amountApproved !== null ? Number(c.amountApproved) : 0,
    incidentDate: c.incidentDate.toISOString(),
    filingDate: c.filingDate.toISOString(),
    status: c.status,
  }));

  const facilities: SerializedHealthFacilityDossier[] = facilitiesRaw.map(
    (f) => ({
      id: f.id,
      facilityCode: f.facilityCode,
      name: f.name,
      type: f.type,
      location: f.location,
      contactNumber: f.contactNumber || "—",
      status: f.status,
      claimsCount: f._count.medicalClaims,
    })
  );

  return <OF002HealthClientView claims={claims} facilities={facilities} />;
}

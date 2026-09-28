import { prisma } from "@/lib/prisma";
import { GeneralServiceClientView } from "./GeneralServiceClientView";
import { Wrench, ChevronRight } from "lucide-react";
import Link from "next/link";

export const dynamic = "force-dynamic";

export default async function GeneralServicePage() {
  const [
    rawRequests,
    rawBills,
    rawShifts,
    rawStaff,
    rawUsers,
    rawMedicalClaims,
    rawHealthFacilities,
  ] = await Promise.all([
    prisma.facilityRequest.findMany({
      include: { requestor: true },
      orderBy: { createdAt: "desc" },
    }),
    prisma.utilityBill.findMany({
      orderBy: { dueDate: "desc" },
    }),
    prisma.shiftAssignment.findMany({
      include: { staff: true },
      orderBy: { startTime: "desc" },
    }),
    prisma.serviceStaff.findMany({
      orderBy: { staffCode: "asc" },
    }),
    prisma.user.findMany({
      select: { id: true, firstName: true, lastName: true },
      orderBy: { firstName: "asc" },
    }),
    prisma.medicalClaim.findMany({
      select: { id: true, amountApproved: true, status: true },
    }),
    prisma.healthFacility.findMany({
      select: { id: true, name: true, type: true, location: true },
    }),
  ]);

  // Clean serialization for Client Component boundary
  const requests = rawRequests.map((r) => ({
    id: r.id,
    title: r.title,
    description: r.description,
    category: r.category,
    status: r.status,
    createdAt: r.createdAt.toISOString(),
    requestor: {
      id: r.requestor.id,
      firstName: r.requestor.firstName || "",
      lastName: r.requestor.lastName || "",
    },
  }));

  const bills = rawBills.map((b) => ({
    id: b.id,
    utilityType: b.utilityType,
    billingPeriod: b.billingPeriod,
    amount: Number(b.amount || 0),
    dueDate: b.dueDate.toISOString(),
    isPaid: b.isPaid,
    createdAt: b.createdAt.toISOString(),
  }));

  const shifts = rawShifts.map((s) => ({
    id: s.id,
    location: s.location,
    shiftType: s.shiftType,
    startTime: s.startTime.toISOString(),
    endTime: s.endTime.toISOString(),
    status: s.status,
    staff: {
      id: s.staff.id,
      staffCode: s.staff.staffCode,
      firstName: s.staff.firstName,
      lastName: s.staff.lastName,
      role: s.staff.role,
      employmentType: s.staff.employmentType,
      agencyName: s.staff.agencyName,
      status: s.staff.status,
    },
  }));

  const staff = rawStaff.map((s) => ({
    id: s.id,
    staffCode: s.staffCode,
    firstName: s.firstName,
    lastName: s.lastName,
    role: s.role,
    employmentType: s.employmentType,
    agencyName: s.agencyName,
    status: s.status,
  }));

  const users = rawUsers.map((u) => ({
    id: u.id,
    firstName: u.firstName || "",
    lastName: u.lastName || "",
  }));

  const totalApprovedMedical = rawMedicalClaims.reduce(
    (sum, c) => sum + Number(c.amountApproved || 0),
    0
  );

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Header and Breadcrumbs */}
      <div>
        <div className="flex items-center text-xs text-slate-500 dark:text-slate-400 gap-1.5 mb-2">
          <Link href="/" className="hover:text-blue-600 transition-colors">
            ERP Central
          </Link>
          <ChevronRight className="w-3.5 h-3.5" />
          <span className="font-semibold text-slate-800 dark:text-slate-200">
            General Services & Facilities (GS)
          </span>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2.5">
              <Wrench className="w-7 h-7 text-blue-600 dark:text-blue-400" />
              General Services Executive Command Center (GS)
            </h1>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Corporate facility maintenance tickets, Ethiopian public utility settlements (EEU/AAWSA/Ethio Telecom), compound security shifts, and workplace safety.
            </p>
          </div>
        </div>
      </div>

      {/* Main Client Hub */}
      <GeneralServiceClientView
        requests={requests}
        bills={bills}
        shifts={shifts}
        staff={staff}
        users={users}
        medicalClaimsCount={rawMedicalClaims.length}
        totalApprovedMedical={totalApprovedMedical}
        healthFacilitiesCount={rawHealthFacilities.length}
      />
    </div>
  );
}

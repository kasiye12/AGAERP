import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { FacilitiesClientView } from "./FacilitiesClientView";

export const dynamic = "force-dynamic";

export default async function FacilitiesPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    redirect("/login");
  }

  const [facilityReqs, utilityBills, shifts, staffList, users] = await Promise.all([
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
      include: { shifts: true },
      orderBy: { staffCode: "asc" },
    }),
    prisma.user.findMany({
      select: { id: true, firstName: true, lastName: true },
      orderBy: { firstName: "asc" },
    }),
  ]);

  // Clean serialization for client component boundary
  const serializedRequests = facilityReqs.map((r) => ({
    id: r.id,
    title: r.title,
    description: r.description,
    category: r.category,
    status: r.status,
    createdAt: r.createdAt.toISOString(),
    requestor: r.requestor
      ? {
          id: r.requestor.id,
          firstName: r.requestor.firstName || "",
          lastName: r.requestor.lastName || "",
        }
      : null,
  }));

  const serializedBills = utilityBills.map((b) => ({
    id: b.id,
    utilityType: b.utilityType,
    billingPeriod: b.billingPeriod,
    amount: Number(b.amount),
    dueDate: b.dueDate.toISOString(),
    isPaid: b.isPaid,
    createdAt: b.createdAt.toISOString(),
  }));

  const serializedStaff = staffList.map((s) => ({
    id: s.id,
    staffCode: s.staffCode,
    firstName: s.firstName,
    lastName: s.lastName,
    role: s.role,
    employmentType: s.employmentType,
    agencyName: s.agencyName,
    status: s.status,
    shiftsCount: s.shifts.length,
  }));

  const serializedShifts = shifts.map((s) => ({
    id: s.id,
    staffId: s.staffId,
    staffName: `${s.staff.firstName} ${s.staff.lastName}`,
    staffCode: s.staff.staffCode,
    staffRole: s.staff.role,
    location: s.location,
    shiftType: s.shiftType,
    startTime: s.startTime.toISOString(),
    endTime: s.endTime.toISOString(),
    status: s.status,
  }));

  const serializedUsers = users.map((u) => ({
    id: u.id,
    firstName: u.firstName || "",
    lastName: u.lastName || "",
  }));

  return (
    <FacilitiesClientView
      facilityRequests={serializedRequests}
      utilityBills={serializedBills}
      shifts={serializedShifts}
      staffList={serializedStaff}
      users={serializedUsers}
    />
  );
}

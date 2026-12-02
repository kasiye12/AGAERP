import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import {
  OF001FacilitiesClientView,
  SerializedFacilityBillDossier,
  SerializedFacilityWorkOrderDossier,
  SerializedFacilityShiftDossier,
  SerializedFacilityStaffDossier,
} from "./OF001FacilitiesClientView";

export const dynamic = "force-dynamic";

export default async function OF001FacilitiesReportPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    redirect("/login");
  }

  const [requestsRaw, billsRaw, shiftsRaw, staffRaw] = await Promise.all([
    prisma.facilityRequest.findMany({
      include: {
        requestor: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.utilityBill.findMany({
      orderBy: { dueDate: "desc" },
    }),
    prisma.shiftAssignment.findMany({
      include: {
        staff: {
          select: {
            staffCode: true,
            firstName: true,
            lastName: true,
            role: true,
            employmentType: true,
          },
        },
      },
      orderBy: { startTime: "desc" },
    }),
    prisma.serviceStaff.findMany({
      include: {
        _count: { select: { shifts: true } },
      },
      orderBy: { staffCode: "asc" },
    }),
  ]);

  const workOrders: SerializedFacilityWorkOrderDossier[] = requestsRaw.map((r, i) => ({
    id: r.id,
    refCode: `WO-${r.id.slice(0, 6).toUpperCase() || String(i + 1).padStart(3, "0")}`,
    title: r.title,
    description: r.description,
    category: r.category,
    status: r.status,
    createdAt: r.createdAt.toISOString(),
    requestorName: r.requestor
      ? `${r.requestor.firstName} ${r.requestor.lastName}`.trim()
      : "Campus Operations",
  }));

  const bills: SerializedFacilityBillDossier[] = billsRaw.map((b) => ({
    id: b.id,
    refCode: `UB-${b.id.slice(0, 6).toUpperCase()}`,
    utilityType: b.utilityType,
    billingPeriod: b.billingPeriod,
    amount: Number(b.amount),
    dueDate: b.dueDate.toISOString(),
    isPaid: b.isPaid,
    createdAt: b.createdAt.toISOString(),
  }));

  const shifts: SerializedFacilityShiftDossier[] = shiftsRaw.map((s) => ({
    id: s.id,
    staffCode: s.staff.staffCode,
    staffName: `${s.staff.firstName} ${s.staff.lastName}`.trim(),
    staffRole: s.staff.role,
    employmentType: s.staff.employmentType,
    location: s.location,
    shiftType: s.shiftType,
    startTime: s.startTime.toISOString(),
    endTime: s.endTime.toISOString(),
    status: s.status,
  }));

  const staffRoster: SerializedFacilityStaffDossier[] = staffRaw.map((st) => ({
    id: st.id,
    staffCode: st.staffCode,
    fullName: `${st.firstName} ${st.lastName}`.trim(),
    role: st.role,
    employmentType: st.employmentType,
    agencyName: st.agencyName || "In-House Corporate",
    status: st.status,
    shiftsCount: st._count.shifts,
  }));

  return (
    <OF001FacilitiesClientView
      workOrders={workOrders}
      bills={bills}
      shifts={shifts}
      staffRoster={staffRoster}
    />
  );
}

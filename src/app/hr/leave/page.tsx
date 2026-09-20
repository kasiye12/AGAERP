import { prisma } from "@/lib/prisma";
import LeaveClientView, { SerializedLeave, EmployeeLeaveBalance } from "./LeaveClientView";

export const dynamic = "force-dynamic";

export default async function LeaveManagementPage() {
  const [leaves, employees] = await Promise.all([
    prisma.leaveRequest.findMany({
      include: { employee: true },
      orderBy: { appliedAt: "desc" },
    }),
    prisma.employee.findMany({
      where: { status: { in: ["ACTIVE", "ON_LEAVE"] } },
      include: {
        leaveRequests: {
          where: { status: "APPROVED" },
        },
      },
      orderBy: { employeeCode: "asc" },
    }),
  ]);

  const serializedLeaves: SerializedLeave[] = leaves.map((l) => {
    const start = new Date(l.startDate);
    const end = new Date(l.endDate);
    const durationDays =
      Math.ceil((end.getTime() - start.getTime()) / (1000 * 3600 * 24)) + 1;

    return {
      id: l.id,
      employeeId: l.employeeId,
      employeeCode: l.employee.employeeCode,
      employeeName: `${l.employee.firstName} ${l.employee.lastName}`,
      department: l.employee.department,
      leaveType: l.leaveType,
      startDate: l.startDate.toISOString().split("T")[0],
      endDate: l.endDate.toISOString().split("T")[0],
      durationDays,
      reason: l.reason,
      status: l.status,
      appliedAt: l.appliedAt.toISOString().split("T")[0],
    };
  });

  const now = new Date();
  const employeeBalances: EmployeeLeaveBalance[] = employees.map((emp) => {
    const hireDate = new Date(emp.hireDate);
    const tenureYears = Math.floor(
      (now.getTime() - hireDate.getTime()) / (1000 * 60 * 60 * 24 * 365.25)
    );
    // Ethiopian Labour Proclamation 1156/2019 Art. 77: 16 days + 1 day per 2 years tenure
    const statutoryEntitlement = 16 + Math.floor(tenureYears / 2);

    let annualLeaveDaysTaken = 0;
    let sickLeaveDaysTaken = 0;

    emp.leaveRequests.forEach((req) => {
      const s = new Date(req.startDate);
      const e = new Date(req.endDate);
      const days = Math.ceil((e.getTime() - s.getTime()) / (1000 * 3600 * 24)) + 1;
      if (req.leaveType === "ANNUAL") annualLeaveDaysTaken += days;
      if (req.leaveType === "SICK") sickLeaveDaysTaken += days;
    });

    const remainingBalance = Math.max(0, statutoryEntitlement - annualLeaveDaysTaken);

    return {
      id: emp.id,
      employeeCode: emp.employeeCode,
      name: `${emp.firstName} ${emp.lastName}`,
      department: emp.department,
      position: emp.position,
      hireDate: emp.hireDate.toISOString().split("T")[0],
      tenureYears,
      statutoryEntitlement,
      annualLeaveDaysTaken,
      sickLeaveDaysTaken,
      remainingBalance,
    };
  });

  const departments = Array.from(new Set(employees.map((e) => e.department))).sort();

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      <LeaveClientView
        leaves={serializedLeaves}
        employees={employeeBalances}
        departments={departments}
      />
    </div>
  );
}

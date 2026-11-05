import { prisma } from "@/lib/prisma";
import LeaveClientView, { SerializedLeave, EmployeeLeaveBalance } from "./LeaveClientView";
import {
  calculateAnnualLeaveEntitlement,
  generateLeaveCertificateNumber,
} from "@/lib/statutoryLeave";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { getUserAccessibleProjectIds } from "@/lib/projectAccess";

export const dynamic = "force-dynamic";

export default async function LeaveManagementPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    redirect("/login");
  }

  const userId = (session.user as any)?.id;
  const accessibleProjectIds = userId
    ? await getUserAccessibleProjectIds(userId)
    : null;

  const leaveWhere = accessibleProjectIds !== null
    ? { employee: { OR: [{ projectId: null }, { projectId: { in: accessibleProjectIds } }] } }
    : undefined;

  const employeeWhere = {
    status: { in: ["ACTIVE", "ON_LEAVE"] },
    ...(accessibleProjectIds !== null
      ? { OR: [{ projectId: null }, { projectId: { in: accessibleProjectIds } }] }
      : {}),
  };

  const [leaves, employees] = await Promise.all([
    prisma.leaveRequest.findMany({
      where: leaveWhere,
      include: { employee: true },
      orderBy: { appliedAt: "desc" },
    }),
    prisma.employee.findMany({
      where: employeeWhere,
      include: {
        leaveRequests: {
          where: { status: "APPROVED" },
        },
      },
      orderBy: { employeeCode: "asc" },
    }),
  ]);

  const now = new Date();

  // Employee Balances with Exact Proclamation 1156/2019 Calculations
  const employeeBalances: EmployeeLeaveBalance[] = employees.map((emp) => {
    const tenure = calculateAnnualLeaveEntitlement(emp.hireDate, now);
    const statutoryEntitlement = tenure.statutoryDays;

    let annualLeaveDaysTaken = 0;
    let sickLeaveDaysTaken = 0;
    let maternityDaysTaken = 0;

    const oneYearAgo = new Date();
    oneYearAgo.setFullYear(oneYearAgo.getFullYear() - 1);

    emp.leaveRequests.forEach((req) => {
      const s = new Date(req.startDate);
      const e = new Date(req.endDate);
      const days = Math.ceil((e.getTime() - s.getTime()) / (1000 * 3600 * 24)) + 1;
      if (req.leaveType === "ANNUAL") annualLeaveDaysTaken += days;
      if (req.leaveType === "SICK" && e >= oneYearAgo) sickLeaveDaysTaken += days;
      if (req.leaveType === "MATERNITY") maternityDaysTaken += days;
    });

    const remainingBalance = Math.max(0, statutoryEntitlement - annualLeaveDaysTaken);

    return {
      id: emp.id,
      employeeCode: emp.employeeCode,
      name: `${emp.firstName} ${emp.lastName}`,
      nameAmharic: emp.nameAmharic,
      department: emp.department,
      departmentAmharic: emp.departmentAmharic,
      position: emp.position,
      positionAmharic: emp.positionAmharic,
      gender: emp.gender,
      hireDate: emp.hireDate.toISOString().split("T")[0],
      basicSalary: Number(emp.basicSalary),
      tenureYears: tenure.tenureYears,
      completedMonths: tenure.completedMonths,
      statutoryEntitlement,
      annualLeaveDaysTaken,
      sickLeaveDaysTaken,
      maternityDaysTaken,
      remainingBalance,
    };
  });

  const empBalanceMap = new Map(employeeBalances.map((b) => [b.id, b]));

  const serializedLeaves: SerializedLeave[] = leaves.map((l, index) => {
    const start = new Date(l.startDate);
    const end = new Date(l.endDate);
    const durationDays =
      Math.ceil((end.getTime() - start.getTime()) / (1000 * 3600 * 24)) + 1;

    const empBalance = empBalanceMap.get(l.employeeId);

    return {
      id: l.id,
      certificateNo: l.certificateNo || generateLeaveCertificateNumber(leaves.length - index),
      employeeId: l.employeeId,
      employeeCode: l.employee.employeeCode,
      employeeName: `${l.employee.firstName} ${l.employee.lastName}`,
      employeeNameAmharic: l.employee.nameAmharic,
      department: l.employee.department,
      departmentAmharic: l.employee.departmentAmharic,
      position: l.employee.position,
      positionAmharic: l.employee.positionAmharic,
      gender: l.employee.gender,
      hireDate: l.employee.hireDate.toISOString().split("T")[0],
      basicSalary: Number(l.employee.basicSalary),
      leaveType: l.leaveType,
      startDate: l.startDate.toISOString().split("T")[0],
      endDate: l.endDate.toISOString().split("T")[0],
      durationDays,
      reason: l.reason,
      status: l.status,
      appliedAt: l.appliedAt.toISOString().split("T")[0],
      // Statutory Fields
      medicalCertNo: l.medicalCertNo,
      hospitalName: l.hospitalName,
      isSuspended: l.isSuspended,
      suspendedDate: l.suspendedDate ? l.suspendedDate.toISOString().split("T")[0] : null,
      suspensionRemarks: l.suspensionRemarks,
      payTierBreakdown: l.payTierBreakdown,
      statutoryArticle: l.statutoryArticle,
      reviewedBy: l.reviewedBy,
      reviewedAt: l.reviewedAt ? l.reviewedAt.toISOString().split("T")[0] : null,
      remarks: l.remarks,
      annualLeaveDaysTaken: empBalance?.annualLeaveDaysTaken || 0,
      sickLeaveDaysTaken: empBalance?.sickLeaveDaysTaken || 0,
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

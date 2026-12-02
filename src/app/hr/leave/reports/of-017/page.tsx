import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { getUserAccessibleProjectIds } from "@/lib/projectAccess";
import {
  calculateAnnualLeaveEntitlement,
  generateLeaveCertificateNumber,
} from "@/lib/statutoryLeave";
import {
  OF017LeaveClientView,
  SerializedLeaveDossier,
  SerializedLeaveBalanceDossier,
} from "./OF017LeaveClientView";

export const dynamic = "force-dynamic";

export default async function OF017LeaveReportPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    redirect("/login");
  }

  const userId = (session.user as any)?.id;
  const accessibleProjectIds = userId
    ? await getUserAccessibleProjectIds(userId)
    : null;

  const leaveWhere =
    accessibleProjectIds !== null
      ? {
          employee: {
            OR: [{ projectId: null }, { projectId: { in: accessibleProjectIds } }],
          },
        }
      : undefined;

  const employeeWhere = {
    status: { in: ["ACTIVE", "ON_LEAVE"] },
    ...(accessibleProjectIds !== null
      ? { OR: [{ projectId: null }, { projectId: { in: accessibleProjectIds } }] }
      : {}),
  };

  const [leavesRaw, employeesRaw] = await Promise.all([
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
  const oneYearAgo = new Date();
  oneYearAgo.setFullYear(oneYearAgo.getFullYear() - 1);

  const balances: SerializedLeaveBalanceDossier[] = employeesRaw.map((emp) => {
    const tenure = calculateAnnualLeaveEntitlement(emp.hireDate, now);
    const statutoryEntitlement = tenure.statutoryDays;

    let annualLeaveDaysTaken = 0;
    let sickLeaveDaysTaken = 0;
    let maternityDaysTaken = 0;

    for (const req of emp.leaveRequests) {
      const s = new Date(req.startDate);
      const e = new Date(req.endDate);
      const days = Math.ceil((e.getTime() - s.getTime()) / (1000 * 3600 * 24)) + 1;
      if (req.leaveType === "ANNUAL") annualLeaveDaysTaken += days;
      if (req.leaveType === "SICK" && e >= oneYearAgo) sickLeaveDaysTaken += days;
      if (req.leaveType === "MATERNITY") maternityDaysTaken += days;
    }

    const remainingBalance = Math.max(0, statutoryEntitlement - annualLeaveDaysTaken);
    const basicSalary = Number(emp.basicSalary);
    // Proclamation 1156/2019 Art. 80: daily leave valuation (salary / 30 days * unused balance)
    const accruedLiabilityEtb = (basicSalary / 30) * remainingBalance;

    return {
      id: emp.id,
      employeeCode: emp.employeeCode,
      employeeName: `${emp.firstName} ${emp.lastName}`,
      department: emp.department || "General Operations",
      position: emp.position || "Staff",
      hireDate: emp.hireDate.toISOString().split("T")[0],
      basicSalary,
      tenureYears: tenure.tenureYears,
      statutoryEntitlement,
      annualLeaveDaysTaken,
      sickLeaveDaysTaken,
      maternityDaysTaken,
      remainingBalance,
      accruedLiabilityEtb,
    };
  });

  const balanceMap = new Map(balances.map((b) => [b.id, b]));

  const leaves: SerializedLeaveDossier[] = leavesRaw.map((l, index) => {
    const start = new Date(l.startDate);
    const end = new Date(l.endDate);
    const durationDays =
      Math.ceil((end.getTime() - start.getTime()) / (1000 * 3600 * 24)) + 1;

    const defaultArticle =
      l.leaveType === "ANNUAL"
        ? "Art. 77"
        : l.leaveType === "SICK"
        ? "Art. 85–86"
        : l.leaveType === "MATERNITY"
        ? "Art. 88"
        : l.leaveType === "PATERNITY"
        ? "Art. 81(2)"
        : "Art. 81";

    const bal = balanceMap.get(l.employeeId);

    return {
      id: l.id,
      certificateNo:
        l.certificateNo || generateLeaveCertificateNumber(leavesRaw.length - index),
      employeeId: l.employeeId,
      employeeCode: l.employee.employeeCode,
      employeeName: `${l.employee.firstName} ${l.employee.lastName}`,
      department: l.employee.department || "General Operations",
      position: l.employee.position || "Staff",
      leaveType: l.leaveType,
      statutoryArticle: l.statutoryArticle || defaultArticle,
      startDate: l.startDate.toISOString().split("T")[0],
      endDate: l.endDate.toISOString().split("T")[0],
      durationDays,
      status: l.status,
      appliedAt: l.appliedAt.toISOString().split("T")[0],
      reason: l.reason || "Statutory leave application",
      medicalCertNo: l.medicalCertNo,
      hospitalName: l.hospitalName,
      isSuspended: l.isSuspended,
      suspensionRemarks: l.suspensionRemarks,
      remainingBalance: bal?.remainingBalance ?? 0,
    };
  });

  return <OF017LeaveClientView leaves={leaves} balances={balances} />;
}

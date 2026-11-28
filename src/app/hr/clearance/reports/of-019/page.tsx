import React from "react";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { OF019ClientView } from "./OF019ClientView";
import { redirect } from "next/navigation";

export const metadata = {
  title: "OF/AGA/HR/019 Employee Clearance & Terminal Settlement Dossier • TNT ERP",
  description: "Official Labour Proclamation No. 1156/2019 Terminal Benefit Settlement & Article 45 Certificate of Service Dossier.",
};

export default async function EmployeeClearanceReportPage() {
  const session = await getServerSession(authOptions);
  if (!session) {
    redirect("/auth/signin");
  }

  const [recordsRaw, projects] = await Promise.all([
    prisma.clearanceRecord.findMany({
      orderBy: [{ terminationDate: "desc" }, { createdAt: "desc" }],
      include: {
        employee: {
          select: {
            id: true,
            employeeCode: true,
            firstName: true,
            lastName: true,
            nameAmharic: true,
            position: true,
            positionAmharic: true,
            department: true,
            departmentAmharic: true,
            hireDate: true,
            basicSalary: true,
            location: true,
            tinNumber: true,
            pensionId: true,
          },
        },
        project: {
          select: {
            id: true,
            code: true,
            name: true,
            location: true,
          },
        },
      },
    }),
    prisma.project.findMany({
      select: {
        id: true,
        code: true,
        name: true,
      },
      orderBy: { name: "asc" },
    }),
  ]);

  const serializedRecords = recordsRaw.map((r) => {
    const isFullyCleared = Boolean(
      r.siteToolsCleared &&
      r.storeInventoryCleared &&
      r.fleetTransportCleared &&
      r.financeSettled &&
      r.itAccessRevoked &&
      r.securityPassReturned
    );

    return {
      id: r.id,
      clearanceNo: r.clearanceNo,
      employeeId: r.employeeId,
      employeeCode: r.employee?.employeeCode || "N/A",
      employeeName: `${r.employee?.firstName || ""} ${r.employee?.lastName || ""}`.trim() || "Unknown Employee",
      employeeNameAmharic: r.employee?.nameAmharic || null,
      position: r.employee?.position || "Staff",
      positionAmharic: r.employee?.positionAmharic || null,
      department: r.employee?.department || "General Operations",
      departmentAmharic: r.employee?.departmentAmharic || null,
      basicSalary: Number(r.employee?.basicSalary) || 0,
      location: r.employee?.location || "Head Office",
      projectId: r.projectId,
      projectCode: r.project?.code || null,
      projectName: r.project?.name || null,
      hireDate: r.hireDateSnapshot ? r.hireDateSnapshot.toISOString() : (r.employee?.hireDate ? r.employee.hireDate.toISOString() : new Date().toISOString()),
      terminationDate: r.terminationDate ? r.terminationDate.toISOString() : new Date().toISOString(),
      terminationDateEth: r.terminationDateEth || null,
      terminationType: r.terminationType,
      reasonDescription: r.reasonDescription || null,
      tenureYears: Number(r.tenureYears) || 0,
      tenureMonths: r.tenureMonths || 0,
      dailyWage: Number(r.dailyWage) || 0,
      severanceDays: Number(r.severanceDays) || 0,
      severancePay: Number(r.severancePay) || 0,
      unusedLeaveDays: Number(r.unusedLeaveDays) || 0,
      unusedLeavePayout: Number(r.unusedLeavePayout) || 0,
      noticePay: Number(r.noticePay) || 0,
      grossTerminalBenefit: Number(r.grossTerminalBenefit) || 0,
      deductions: Number(r.deductions) || 0,
      netTerminalPay: Number(r.netTerminalPay) || 0,
      // 6-Department Handover Checklist
      siteToolsCleared: Boolean(r.siteToolsCleared),
      siteToolsOfficer: r.siteToolsOfficer || null,
      siteToolsDate: r.siteToolsDate ? r.siteToolsDate.toISOString() : null,
      storeInventoryCleared: Boolean(r.storeInventoryCleared),
      storeKeeperOfficer: r.storeKeeperOfficer || null,
      storeKeeperDate: r.storeKeeperDate ? r.storeKeeperDate.toISOString() : null,
      fleetTransportCleared: Boolean(r.fleetTransportCleared),
      fleetOfficer: r.fleetOfficer || null,
      fleetDate: r.fleetDate ? r.fleetDate.toISOString() : null,
      financeSettled: Boolean(r.financeSettled),
      financeOfficer: r.financeOfficer || null,
      financeDate: r.financeDate ? r.financeDate.toISOString() : null,
      itAccessRevoked: Boolean(r.itAccessRevoked),
      itOfficer: r.itOfficer || null,
      itDate: r.itDate ? r.itDate.toISOString() : null,
      securityPassReturned: Boolean(r.securityPassReturned),
      securityOfficer: r.securityOfficer || null,
      securityDate: r.securityDate ? r.securityDate.toISOString() : null,
      isFullyCleared,
      // Art. 45 Certificate of Service
      jobSummary: r.jobSummary || null,
      conductGrade: r.conductGrade || "EXCELLENT",
      certificateNotes: r.certificateNotes || null,
      status: r.status,
      disbursedAt: r.disbursedAt ? r.disbursedAt.toISOString() : null,
      approvedBy: r.approvedBy || null,
      createdAt: r.createdAt.toISOString(),
      updatedAt: r.updatedAt.toISOString(),
    };
  });

  return (
    <OF019ClientView
      initialRecords={serializedRecords}
      projects={projects}
    />
  );
}

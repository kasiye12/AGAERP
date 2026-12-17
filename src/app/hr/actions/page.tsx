import React from "react";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import PersonnelActionsClientView from "./PersonnelActionsClientView";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Personnel Lifecycle & Mobility Operations | AGA ERP",
  description:
    "Enterprise HR personnel operations: site transfers, absconding AWOL notices, resignation & exit settlements, promotions, passport safe custody, expense reimbursements, and airline ticketing.",
};

export const dynamic = "force-dynamic";

export default async function PersonnelActionsPage({
  searchParams,
}: {
  searchParams?: Promise<{ action?: string; employeeId?: string }>;
}) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    redirect("/login");
  }
  const sp = (await searchParams) || {};
  const [
    actions,
    passports,
    reimbursements,
    tickets,
    employees,
    projects,
  ] = await Promise.all([
    prisma.personnelAction.findMany({
      orderBy: { effectiveDate: "desc" },
      take: 200,
      include: {
        employee: {
          select: {
            id: true,
            employeeCode: true,
            firstName: true,
            lastName: true,
            position: true,
            department: true,
            basicSalary: true,
          },
        },
      },
    }),
    prisma.passportRecord.findMany({
      orderBy: { expiryDate: "asc" },
      include: {
        employee: {
          select: {
            id: true,
            employeeCode: true,
            firstName: true,
            lastName: true,
            position: true,
          },
        },
      },
    }),
    prisma.reimbursementRequest.findMany({
      orderBy: { expenseDate: "desc" },
      include: {
        employee: {
          select: {
            id: true,
            employeeCode: true,
            firstName: true,
            lastName: true,
            position: true,
          },
        },
      },
    }),
    prisma.airlineTicket.findMany({
      orderBy: { departureDate: "desc" },
      include: {
        employee: {
          select: {
            id: true,
            employeeCode: true,
            firstName: true,
            lastName: true,
            position: true,
          },
        },
      },
    }),
    prisma.employee.findMany({
      orderBy: { firstName: "asc" },
      select: {
        id: true,
        employeeCode: true,
        firstName: true,
        lastName: true,
        position: true,
        department: true,
        basicSalary: true,
        location: true,
        status: true,
        projectId: true,
      },
    }),
    prisma.project.findMany({
      orderBy: { name: "asc" },
      select: {
        id: true,
        code: true,
        name: true,
        location: true,
      },
    }),
  ]);

  // Format records for client consumption
  const serializedActions = actions.map((a) => ({
    id: a.id,
    actionNumber: a.actionNumber,
    actionType: a.actionType,
    title: a.title,
    status: a.status,
    effectiveDate: a.effectiveDate.toISOString(),
    employeeId: a.employeeId,
    employee: {
      id: a.employee.id,
      employeeCode: a.employee.employeeCode,
      firstName: a.employee.firstName,
      lastName: a.employee.lastName,
      position: a.employee.position,
      department: a.employee.department,
      basicSalary: Number(a.employee.basicSalary),
    },
    fromProjectName: a.fromProjectName,
    toProjectName: a.toProjectName,
    fromLocation: a.fromLocation,
    toLocation: a.toLocation,
    transferAllowance: a.transferAllowance ? Number(a.transferAllowance) : null,
    housingType: a.housingType,
    bulkBatchRef: a.bulkBatchRef,
    previousPosition: a.previousPosition,
    newPosition: a.newPosition,
    previousGrade: a.previousGrade,
    newGrade: a.newGrade,
    previousSalary: a.previousSalary ? Number(a.previousSalary) : null,
    newSalary: a.newSalary ? Number(a.newSalary) : null,
    salaryIncrement: a.salaryIncrement ? Number(a.salaryIncrement) : null,
    lastDutyDate: a.lastDutyDate ? a.lastDutyDate.toISOString() : null,
    policeReportRef: a.policeReportRef,
    payrollFrozen: a.payrollFrozen,
    unreturnedAssets: a.unreturnedAssets,
    cancellationType: a.cancellationType,
    noticePeriodDays: a.noticePeriodDays,
    clearanceRef: a.clearanceRef,
    netSettlement: a.netSettlement ? Number(a.netSettlement) : null,
    rehireDesignation: a.rehireDesignation,
    rehireSalary: a.rehireSalary ? Number(a.rehireSalary) : null,
    changeField: a.changeField,
    oldValue: a.oldValue,
    newValue: a.newValue,
    reason: a.reason,
    remarks: a.remarks,
    requestedBy: a.requestedBy,
    approvedBy: a.approvedBy,
    approvedAt: a.approvedAt ? a.approvedAt.toISOString() : null,
    officialLetterRef: a.officialLetterRef,
    previousServiceYears: a.previousServiceYears ? Number(a.previousServiceYears) : null,
  }));

  const serializedPassports = passports.map((p) => ({
    id: p.id,
    recordNumber: p.recordNumber,
    employeeId: p.employeeId,
    employee: {
      id: p.employee.id,
      employeeCode: p.employee.employeeCode,
      firstName: p.employee.firstName,
      lastName: p.employee.lastName,
      position: p.employee.position,
    },
    passportNumber: p.passportNumber,
    nationality: p.nationality,
    expiryDate: p.expiryDate.toISOString(),
    custodyStatus: p.custodyStatus,
    safeBoxLocation: p.safeBoxLocation,
    releasedDate: p.releasedDate ? p.releasedDate.toISOString() : null,
    releasedTo: p.releasedTo,
    releaseReason: p.releaseReason,
    expectedReturnDate: p.expectedReturnDate ? p.expectedReturnDate.toISOString() : null,
    visaNumber: p.visaNumber,
    visaExpiryDate: p.visaExpiryDate ? p.visaExpiryDate.toISOString() : null,
    workPermitNumber: p.workPermitNumber,
    workPermitExpiry: p.workPermitExpiry ? p.workPermitExpiry.toISOString() : null,
    remarks: p.remarks,
  }));

  const serializedReimbursements = reimbursements.map((r) => ({
    id: r.id,
    claimNumber: r.claimNumber,
    employeeId: r.employeeId,
    employee: {
      id: r.employee.id,
      employeeCode: r.employee.employeeCode,
      firstName: r.employee.firstName,
      lastName: r.employee.lastName,
      position: r.employee.position,
    },
    category: r.category,
    title: r.title,
    description: r.description,
    expenseDate: r.expenseDate.toISOString(),
    amount: Number(r.amount),
    currency: r.currency,
    receiptInvoiceNo: r.receiptInvoiceNo,
    merchantName: r.merchantName,
    projectName: r.projectName,
    status: r.status,
    approvedAmount: r.approvedAmount ? Number(r.approvedAmount) : null,
    paymentVoucherNo: r.paymentVoucherNo,
    paymentDate: r.paymentDate ? r.paymentDate.toISOString() : null,
    approvedBy: r.approvedBy,
  }));

  const serializedTickets = tickets.map((t) => ({
    id: t.id,
    requestNumber: t.requestNumber,
    employeeId: t.employeeId,
    employee: {
      id: t.employee.id,
      employeeCode: t.employee.employeeCode,
      firstName: t.employee.firstName,
      lastName: t.employee.lastName,
      position: t.employee.position,
    },
    tripType: t.tripType,
    purpose: t.purpose,
    urgency: t.urgency,
    departureCity: t.departureCity,
    destinationCity: t.destinationCity,
    departureDate: t.departureDate.toISOString(),
    returnDate: t.returnDate ? t.returnDate.toISOString() : null,
    travelClass: t.travelClass,
    passengerCount: t.passengerCount,
    status: t.status,
    airlineName: t.airlineName,
    flightNumber: t.flightNumber,
    pnrNumber: t.pnrNumber,
    eTicketNumber: t.eTicketNumber,
    ticketFare: t.ticketFare ? Number(t.ticketFare) : null,
    baggageAllowance: t.baggageAllowance,
    issuedAt: t.issuedAt ? t.issuedAt.toISOString() : null,
    issuedBy: t.issuedBy,
    ticketNotes: t.ticketNotes,
  }));

  const serializedEmployees = employees.map((e) => ({
    id: e.id,
    employeeCode: e.employeeCode,
    firstName: e.firstName,
    lastName: e.lastName,
    position: e.position,
    department: e.department,
    basicSalary: Number(e.basicSalary),
    location: e.location,
    status: e.status,
    projectId: e.projectId,
  }));

  return (
    <div className="flex-1 w-full bg-slate-50 min-h-screen">
      <PersonnelActionsClientView
        actions={serializedActions}
        passports={serializedPassports}
        reimbursements={serializedReimbursements}
        tickets={serializedTickets}
        employees={serializedEmployees}
        projects={projects}
        initialAction={sp.action}
        initialEmployeeId={sp.employeeId}
      />
    </div>
  );
}

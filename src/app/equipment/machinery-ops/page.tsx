import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { getUserAccessibleProjectIds } from "@/lib/projectAccess";
import MachineryOpsClientView from "./MachineryOpsClientView";
import {
  SerializedOpMgtAgreement,
  SerializedTimeRegister,
  SerializedLessorAdvance,
  SerializedMonthlyPaymentRequest,
  SimpleProjectOption,
  SimpleEmployeeOption,
} from "./types";

export const dynamic = "force-dynamic";

export default async function MachineryOpsPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    redirect("/login");
  }

  const userId = (session.user as any)?.id;
  const accessibleProjectIds = userId
    ? await getUserAccessibleProjectIds(userId, "EQUIPMENT_REQUESTS")
    : null;

  const projectScopeWhere =
    accessibleProjectIds !== null
      ? {
          OR: [{ projectId: null }, { projectId: { in: accessibleProjectIds } }],
        }
      : undefined;

  const [agreementsRaw, registersRaw, advancesRaw, paymentsRaw, projectsRaw, employeesRaw] =
    await Promise.all([
      prisma.equipmentRentalAgreement.findMany({
        where: projectScopeWhere,
        orderBy: { createdAt: "desc" },
        include: {
          project: { select: { id: true, code: true, name: true, location: true } },
          dumpTruckSlabs: { orderBy: { serNo: "asc" } },
        },
      }),
      prisma.machineryTimeRegister.findMany({
        where: projectScopeWhere,
        orderBy: { gcDate: "desc" },
        take: 150,
        include: {
          project: { select: { id: true, code: true, name: true } },
          lines: { orderBy: { rowOrder: "asc" } },
        },
      }),
      prisma.lessorAdvancePayment.findMany({
        where: projectScopeWhere,
        orderBy: { issueDate: "desc" },
        include: {
          project: { select: { id: true, name: true } },
        },
      }),
      prisma.rentedMachineryPaymentRequest.findMany({
        where: projectScopeWhere,
        orderBy: { dateTo: "desc" },
        include: {
          project: { select: { id: true, name: true } },
          issuedMaterials: { orderBy: { issueDate: "asc" } },
        },
      }),
      prisma.project.findMany({
        where:
          accessibleProjectIds !== null
            ? { id: { in: accessibleProjectIds } }
            : undefined,
        orderBy: { name: "asc" },
        select: { id: true, code: true, name: true, location: true },
      }),
      prisma.employee.findMany({
        where: { status: "ACTIVE" },
        orderBy: { firstName: "asc" },
        select: { id: true, employeeCode: true, firstName: true, lastName: true, position: true },
      }),
    ]);

  const agreements: SerializedOpMgtAgreement[] = agreementsRaw.map((a) => ({
    id: a.id,
    agreementNo: a.agreementNo,
    manualRefNo: a.manualRefNo,
    agreementDate: a.agreementDate.toISOString(),
    agreementDateEth: a.agreementDateEth,
    agreementType: a.agreementType,
    vendorOrCustomerName: a.vendorOrCustomerName,
    ownerNameAmharic: a.ownerNameAmharic,
    vendorOrCustomerTin: a.vendorOrCustomerTin,
    licenceType: a.licenceType,
    location: a.location,
    contactPhone: a.contactPhone,
    contactPerson: a.contactPerson,
    projectId: a.projectId,
    projectName: a.project?.name || null,
    projectCode: a.project?.code || null,
    equipmentId: a.equipmentId,
    equipmentName: a.equipmentName,
    plateNumber: a.plateNumber || "",
    category: a.category || "Heavy Machinery",
    mfgYear: a.mfgYear,
    makeModel: a.makeModel,
    kmHrReading: Number(a.kmHrReading || 0),
    capacityM3Hp: a.capacityM3Hp,
    fuelFilledLiters: Number(a.fuelFilledLiters || 0),
    contractDuration: a.contractDuration,
    status: a.status,
    minHourPerDay: Number(a.minHourPerDay || 0),
    fuelMode: a.fuelMode,
    operatorName: a.operatorName,
    agreedHourlyRate: Number(a.agreedHourlyRate || 0),
    idleHourlyRate: Number(a.idleHourlyRate || 0),
    agreedDailyRate: Number(a.agreedDailyRate || 0),
    nightDailyRate: Number(a.nightDailyRate || 0),
    gasOilRate: Number(a.gasOilRate || 0),
    gasOilSubsidyUnitAmt: Number(a.gasOilSubsidyUnitAmt || 0),
    termsAndConditions: a.termsAndConditions,
    preparedBy: a.preparedBy,
    checkedBy: a.checkedBy,
    isVoid: a.isVoid,
    isLocked: a.isLocked,
    isChecked: a.isChecked,
    dumpTruckSlabs: a.dumpTruckSlabs.map((s) => ({
      id: s.id,
      serNo: s.serNo,
      fromKm: Number(s.fromKm),
      toKm: Number(s.toKm),
      ratePerM3Km: Number(s.ratePerM3Km),
    })),
    createdAt: a.createdAt.toISOString(),
  }));

  const registers: SerializedTimeRegister[] = registersRaw.map((r) => ({
    id: r.id,
    refNo: r.refNo,
    projectId: r.projectId,
    projectName: r.project?.name || null,
    gcDate: r.gcDate.toISOString(),
    ethDate: r.ethDate,
    shift: r.shift,
    timeFormat: r.timeFormat,
    isVoid: r.isVoid,
    isLocked: r.isLocked,
    isChecked: r.isChecked,
    preparedBy: r.preparedBy,
    checkedBy: r.checkedBy,
    approvedBy: r.approvedBy,
    remarks: r.remarks,
    lines: r.lines.map((l) => ({
      id: l.id,
      rowOrder: l.rowOrder,
      agreementId: l.agreementId,
      equipmentId: l.equipmentId,
      equipType: l.equipType,
      plateNo: l.plateNo,
      firstHalfStart: l.firstHalfStart || "",
      firstHalfEnd: l.firstHalfEnd || "",
      secondHalfStart: l.secondHalfStart || "",
      secondHalfEnd: l.secondHalfEnd || "",
      workedHrs: Number(l.workedHrs),
      idleHrs: Number(l.idleHrs),
      idleReason: l.idleReason || "",
      downHrs: Number(l.downHrs),
      downReason: l.downReason || "",
      engineInitial: Number(l.engineInitial),
      engineFinal: Number(l.engineFinal),
      engineDiff: Number(l.engineDiff),
      fuelLtrs: Number(l.fuelLtrs),
      hrKmReading: Number(l.hrKmReading),
      operator1stHalf: l.operator1stHalf || "",
      operator2ndHalf: l.operator2ndHalf || "",
      typeOfWork: l.typeOfWork || "Miscellaneous",
      remarks: l.remarks || "",
    })),
    createdAt: r.createdAt.toISOString(),
  }));

  const advances: SerializedLessorAdvance[] = advancesRaw.map((a) => ({
    id: a.id,
    refNo: a.refNo,
    issueDate: a.issueDate.toISOString(),
    issueDateEth: a.issueDateEth,
    agreementId: a.agreementId,
    lessorName: a.lessorName,
    equipType: a.equipType,
    plateNo: a.plateNo,
    projectId: a.projectId,
    projectName: a.project?.name || a.projectName || null,
    advanceAmount: Number(a.advanceAmount),
    returnDate: a.returnDate ? a.returnDate.toISOString() : null,
    returnDateEth: a.returnDateEth,
    isVoid: a.isVoid,
    isLocked: a.isLocked,
    isChecked: a.isChecked,
    remark: a.remark,
    preparedBy: a.preparedBy,
    checkedBy: a.checkedBy,
    approvedBy: a.approvedBy,
    receivedBy: a.receivedBy,
    createdAt: a.createdAt.toISOString(),
  }));

  const payments: SerializedMonthlyPaymentRequest[] = paymentsRaw.map((p) => ({
    id: p.id,
    requestNo: p.requestNo,
    contractNo: p.contractNo,
    manualRefNo: p.manualRefNo,
    contractDateEth: p.contractDateEth,
    cpvNo: p.cpvNo,
    agreementId: p.agreementId,
    projectId: p.projectId,
    projectName: p.project?.name || null,
    lessorName: p.lessorName,
    tinNo: p.tinNo,
    licenceType: p.licenceType,
    plateNo: p.plateNo,
    equipType: p.equipType,
    dateFrom: p.dateFrom.toISOString(),
    dateFromEth: p.dateFromEth,
    dateTo: p.dateTo.toISOString(),
    dateToEth: p.dateToEth,
    opHrs: Number(p.opHrs),
    idleHrs: Number(p.idleHrs),
    downHrs: Number(p.downHrs),
    opRate: Number(p.opRate),
    idleRate: Number(p.idleRate),
    amountOpHrs: Number(p.amountOpHrs),
    amountIdleHrs: Number(p.amountIdleHrs),
    workExecutedTotal: Number(p.workExecutedTotal),
    advanceTaken: Number(p.advanceTaken),
    totalLessAdvance: Number(p.totalLessAdvance),
    taxRatePercent: Number(p.taxRatePercent),
    vatOrTotAmount: Number(p.vatOrTotAmount),
    invoiceFromCustomer: Number(p.invoiceFromCustomer),
    applyWht: p.applyWht,
    whtRatePercent: Number(p.whtRatePercent),
    withholdingTax: Number(p.withholdingTax),
    issuedMaterialsCost: Number(p.issuedMaterialsCost),
    miscellaneousCosts: Number(p.miscellaneousCosts),
    netPayment: Number(p.netPayment),
    invoiceToCustomer: Number(p.invoiceToCustomer),
    remark: p.remark,
    checkedBy: p.checkedBy,
    approvedBy: p.approvedBy,
    authorizedBy: p.authorizedBy,
    status: p.status,
    isVoid: p.isVoid,
    isLocked: p.isLocked,
    issuedMaterials: p.issuedMaterials.map((m) => ({
      id: m.id,
      issueDate: m.issueDate.toISOString(),
      issueDateEth: m.issueDateEth || "",
      sivOrVoucherNo: m.sivOrVoucherNo || "",
      itemDescription: m.itemDescription,
      unit: m.unit || "Pcs",
      quantity: Number(m.quantity),
      unitCost: Number(m.unitCost),
      totalCost: Number(m.totalCost),
      costCategory: m.costCategory,
      remarks: m.remarks || "",
    })),
    createdAt: p.createdAt.toISOString(),
  }));

  const projects: SimpleProjectOption[] = projectsRaw.map((p) => ({
    id: p.id,
    code: p.code,
    name: p.name,
    location: p.location,
  }));

  const employees: SimpleEmployeeOption[] = employeesRaw.map((e) => ({
    id: e.id,
    employeeCode: e.employeeCode,
    fullName: `${e.firstName} ${e.lastName}`.trim(),
    position: e.position,
  }));

  return (
    <MachineryOpsClientView
      agreements={agreements}
      registers={registers}
      advances={advances}
      payments={payments}
      projects={projects}
      employees={employees}
    />
  );
}

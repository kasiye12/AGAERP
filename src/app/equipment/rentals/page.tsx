import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getUserAccessibleProjectIds } from "@/lib/projectAccess";
import RentalAgreementsClientView from "./RentalAgreementsClientView";
import {
  SerializedRentalAgreement,
  SerializedPaymentCertificate,
  ProjectOption,
  EquipmentOption,
} from "./RentalModals";

export const dynamic = "force-dynamic";

export default async function EquipmentRentalsPage() {
  const session = await getServerSession(authOptions);
  const userId = (session?.user as any)?.id;
  const accessibleProjectIds = userId
    ? await getUserAccessibleProjectIds(userId, "EQUIPMENT_REQUESTS")
    : null;

  const [agreements, certificates, projects, equipmentList] = await Promise.all([
    prisma.equipmentRentalAgreement.findMany({
      where:
        accessibleProjectIds !== null
          ? {
              OR: [
                { projectId: null },
                { projectId: { in: accessibleProjectIds } },
              ],
            }
          : undefined,
      orderBy: { createdAt: "desc" },
      include: {
        project: {
          select: { id: true, code: true, name: true, location: true },
        },
        equipment: {
          select: { id: true, equipmentCode: true, name: true, plateNumber: true, category: true },
        },
      },
    }),
    prisma.equipmentPaymentCertificate.findMany({
      where:
        accessibleProjectIds !== null
          ? {
              agreement: {
                OR: [
                  { projectId: null },
                  { projectId: { in: accessibleProjectIds } },
                ],
              },
            }
          : undefined,
      orderBy: { certificateDate: "desc" },
      include: {
        agreement: {
          include: {
            project: {
              select: { id: true, code: true, name: true, location: true },
            },
            equipment: {
              select: { id: true, equipmentCode: true, name: true, plateNumber: true, category: true },
            },
          },
        },
        paymentVoucher: true,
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
    prisma.equipment.findMany({
      orderBy: { name: "asc" },
      select: { id: true, equipmentCode: true, name: true, plateNumber: true, category: true },
    }),
  ]);

  const serializedAgreements: SerializedRentalAgreement[] = agreements.map((a) => ({
    id: a.id,
    agreementNo: a.agreementNo,
    agreementDate: a.agreementDate.toISOString(),
    agreementDateEth: a.agreementDateEth,
    agreementType: a.agreementType,
    vendorOrCustomerName: a.vendorOrCustomerName,
    vendorOrCustomerTin: a.vendorOrCustomerTin,
    licenseNumber: a.licenseNumber,
    contactPhone: a.contactPhone,
    contactPerson: a.contactPerson,
    bankName: a.bankName,
    bankAccount: a.bankAccount,
    location: a.location,
    projectId: a.projectId,
    project: a.project
      ? {
          id: a.project.id,
          code: a.project.code,
          name: a.project.name,
          location: a.project.location,
        }
      : null,
    equipmentId: a.equipmentId,
    equipment: a.equipment
      ? {
          id: a.equipment.id,
          equipmentCode: a.equipment.equipmentCode,
          name: a.equipment.name,
          plateNumber: a.equipment.plateNumber,
          category: a.equipment.category,
        }
      : null,
    equipmentName: a.equipmentName,
    equipmentCode: a.equipmentCode,
    plateNumber: a.plateNumber,
    chassisNo: a.chassisNo,
    category: a.category,
    fuelMode: a.fuelMode,
    operatorIncluded: a.operatorIncluded,
    operatorName: a.operatorName,
    agreedHourlyRate: Number(a.agreedHourlyRate),
    agreedDailyRate: a.agreedDailyRate ? Number(a.agreedDailyRate) : null,
    minMonthlyHours: a.minMonthlyHours ? Number(a.minMonthlyHours) : null,
    overtimeMultiplier: a.overtimeMultiplier ? Number(a.overtimeMultiplier) : null,
    advancePaymentAmount: Number(a.advancePaymentAmount),
    advanceRecoveryRatePercent: Number(a.advanceRecoveryRatePercent),
    advanceRecoveredAmount: Number(a.advanceRecoveredAmount),
    mobilizationFee: a.mobilizationFee ? Number(a.mobilizationFee) : null,
    demobilizationFee: a.demobilizationFee ? Number(a.demobilizationFee) : null,
    vatRate: Number(a.vatRate),
    whtRate: Number(a.whtRate),
    status: a.status,
    startDate: a.startDate.toISOString(),
    endDate: a.endDate ? a.endDate.toISOString() : null,
    termsAndConditions: a.termsAndConditions,
    preparedBy: a.preparedBy,
    approvedBy: a.approvedBy,
    createdAt: a.createdAt.toISOString(),
  }));

  const serializedCertificates: SerializedPaymentCertificate[] = certificates.map((c) => ({
    id: c.id,
    certificateNo: c.certificateNo,
    certificateDate: c.certificateDate.toISOString(),
    certificateDateEth: c.certificateDateEth,
    agreementId: c.agreementId,
    agreement: c.agreement
      ? {
          id: c.agreement.id,
          agreementNo: c.agreement.agreementNo,
          agreementDate: c.agreement.agreementDate.toISOString(),
          agreementDateEth: c.agreement.agreementDateEth,
          agreementType: c.agreement.agreementType,
          vendorOrCustomerName: c.agreement.vendorOrCustomerName,
          vendorOrCustomerTin: c.agreement.vendorOrCustomerTin,
          licenseNumber: c.agreement.licenseNumber,
          contactPhone: c.agreement.contactPhone,
          contactPerson: c.agreement.contactPerson,
          bankName: c.agreement.bankName,
          bankAccount: c.agreement.bankAccount,
          location: c.agreement.location,
          projectId: c.agreement.projectId,
          project: c.agreement.project
            ? {
                id: c.agreement.project.id,
                code: c.agreement.project.code,
                name: c.agreement.project.name,
                location: c.agreement.project.location,
              }
            : null,
          equipmentId: c.agreement.equipmentId,
          equipment: c.agreement.equipment
            ? {
                id: c.agreement.equipment.id,
                equipmentCode: c.agreement.equipment.equipmentCode,
                name: c.agreement.equipment.name,
                plateNumber: c.agreement.equipment.plateNumber,
                category: c.agreement.equipment.category,
              }
            : null,
          equipmentName: c.agreement.equipmentName,
          equipmentCode: c.agreement.equipmentCode,
          plateNumber: c.agreement.plateNumber,
          chassisNo: c.agreement.chassisNo,
          category: c.agreement.category,
          fuelMode: c.agreement.fuelMode,
          operatorIncluded: c.agreement.operatorIncluded,
          operatorName: c.agreement.operatorName,
          agreedHourlyRate: Number(c.agreement.agreedHourlyRate),
          agreedDailyRate: c.agreement.agreedDailyRate ? Number(c.agreement.agreedDailyRate) : null,
          minMonthlyHours: c.agreement.minMonthlyHours ? Number(c.agreement.minMonthlyHours) : null,
          overtimeMultiplier: c.agreement.overtimeMultiplier ? Number(c.agreement.overtimeMultiplier) : null,
          advancePaymentAmount: Number(c.agreement.advancePaymentAmount),
          advanceRecoveryRatePercent: Number(c.agreement.advanceRecoveryRatePercent),
          advanceRecoveredAmount: Number(c.agreement.advanceRecoveredAmount),
          mobilizationFee: c.agreement.mobilizationFee ? Number(c.agreement.mobilizationFee) : null,
          demobilizationFee: c.agreement.demobilizationFee ? Number(c.agreement.demobilizationFee) : null,
          vatRate: Number(c.agreement.vatRate),
          whtRate: Number(c.agreement.whtRate),
          status: c.agreement.status,
          startDate: c.agreement.startDate.toISOString(),
          endDate: c.agreement.endDate ? c.agreement.endDate.toISOString() : null,
          termsAndConditions: c.agreement.termsAndConditions,
          preparedBy: c.agreement.preparedBy,
          approvedBy: c.agreement.approvedBy,
          createdAt: c.agreement.createdAt.toISOString(),
        }
      : null,
    periodStart: c.periodStart.toISOString(),
    periodEnd: c.periodEnd.toISOString(),
    openingSmu: Number(c.openingSmu),
    closingSmu: Number(c.closingSmu),
    totalHours: Number(c.totalHours),
    workingHours: Number(c.workingHours),
    idleHours: Number(c.idleHours),
    breakdownHours: Number(c.breakdownHours),
    agreedHourlyRate: Number(c.agreedHourlyRate),
    grossAmount: Number(c.grossAmount),
    advanceBalanceBefore: Number(c.advanceBalanceBefore),
    advanceRecoveryRatePercent: Number(c.advanceRecoveryRatePercent),
    advanceRecoveryAmount: Number(c.advanceRecoveryAmount),
    advanceBalanceAfter: Number(c.advanceBalanceAfter),
    fuelDeductions: Number(c.fuelDeductions),
    fuelLitersSupplied: c.fuelLitersSupplied ? Number(c.fuelLitersSupplied) : null,
    otherDeductions: Number(c.otherDeductions),
    deductionRemarks: c.deductionRemarks,
    netBeforeTax: Number(c.netBeforeTax),
    vatRate: Number(c.vatRate),
    vatAmount: Number(c.vatAmount),
    whtRate: Number(c.whtRate),
    whtAmount: Number(c.whtAmount),
    netPayable: Number(c.netPayable),
    status: c.status,
    timekeeperName: c.timekeeperName,
    residentEngineerName: c.residentEngineerName,
    approvedByName: c.approvedByName,
    remarks: c.remarks,
    paymentVoucherId: c.paymentVoucherId,
    createdAt: c.createdAt.toISOString(),
  }));

  const serializedProjects: ProjectOption[] = projects.map((p) => ({
    id: p.id,
    code: p.code,
    name: p.name,
    location: p.location,
  }));

  const serializedEquipment: EquipmentOption[] = equipmentList.map((e) => ({
    id: e.id,
    equipmentCode: e.equipmentCode,
    name: e.name,
    plateNumber: e.plateNumber,
    category: e.category,
  }));

  return (
    <RentalAgreementsClientView
      agreements={serializedAgreements}
      certificates={serializedCertificates}
      projects={serializedProjects}
      availableEquipment={serializedEquipment}
    />
  );
}

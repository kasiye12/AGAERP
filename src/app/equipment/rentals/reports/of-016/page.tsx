import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { getUserAccessibleProjectIds } from "@/lib/projectAccess";
import {
  OF016ClientView,
  SerializedEquipmentPaymentCertificate,
} from "./OF016ClientView";

export const dynamic = "force-dynamic";

export default async function OF016EquipmentRentalReportPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    redirect("/login");
  }

  const userId = (session?.user as any)?.id;
  const accessibleProjectIds = userId
    ? await getUserAccessibleProjectIds(userId)
    : null;

  const certWhere =
    accessibleProjectIds !== null
      ? {
          agreement: {
            OR: [
              { projectId: null },
              { projectId: { in: accessibleProjectIds } },
            ],
          },
        }
      : {};

  const projectWhere =
    accessibleProjectIds !== null
      ? { id: { in: accessibleProjectIds } }
      : {};

  const [certsRaw, projectsRaw] = await Promise.all([
    prisma.equipmentPaymentCertificate.findMany({
      where: certWhere,
      include: {
        agreement: {
          include: {
            project: {
              select: {
                id: true,
                code: true,
                name: true,
              },
            },
          },
        },
        paymentVoucher: {
          select: {
            id: true,
            voucherNo: true,
            status: true,
          },
        },
      },
      orderBy: { certificateDate: "desc" },
    }),
    prisma.project.findMany({
      where: projectWhere,
      select: {
        id: true,
        code: true,
        name: true,
      },
      orderBy: { code: "asc" },
    }),
  ]);

  const certificates: SerializedEquipmentPaymentCertificate[] = certsRaw.map((c) => ({
    id: c.id,
    certificateNo: c.certificateNo,
    formCode: "MODEL EPC-01",
    docRef: "OF/AGA/EAMD/016",
    issueNo: "01 • 2026",
    certificateDate: c.certificateDate.toISOString(),
    certificateDateEth: c.certificateDateEth,
    periodStart: c.periodStart.toISOString(),
    periodEnd: c.periodEnd.toISOString(),
    agreementId: c.agreementId,
    agreement: c.agreement
      ? {
          agreementNo: c.agreement.agreementNo,
          agreementType: c.agreement.agreementType,
          vendorOrCustomerName: c.agreement.vendorOrCustomerName,
          vendorOrCustomerTin: c.agreement.vendorOrCustomerTin,
          equipmentName: c.agreement.equipmentName,
          equipmentCode: c.agreement.equipmentCode,
          plateNumber: c.agreement.plateNumber,
          category: c.agreement.category,
          fuelMode: c.agreement.fuelMode,
          projectId: c.agreement.projectId,
          project: c.agreement.project
            ? {
                code: c.agreement.project.code,
                name: c.agreement.project.name,
              }
            : null,
        }
      : null,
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
    paymentVoucherId: c.paymentVoucherId,
    paymentVoucher: c.paymentVoucher
      ? {
          voucherNo: c.paymentVoucher.voucherNo,
          status: c.paymentVoucher.status,
        }
      : null,
    timekeeperName: c.timekeeperName,
    residentEngineerName: c.residentEngineerName,
    approvedByName: c.approvedByName,
    remarks: c.remarks,
    createdAt: c.createdAt.toISOString(),
    updatedAt: c.updatedAt.toISOString(),
  }));

  const projects = projectsRaw.map((p) => ({
    id: p.id,
    code: p.code,
    name: p.name,
  }));

  const vendorSet = new Set<string>();
  certsRaw.forEach((c) => {
    if (c.agreement?.vendorOrCustomerName) {
      vendorSet.add(c.agreement.vendorOrCustomerName);
    }
  });
  const vendors = Array.from(vendorSet).sort();

  return (
    <OF016ClientView
      certificates={certificates}
      projects={projects}
      vendors={vendors}
    />
  );
}

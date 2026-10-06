"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { formatEthiopianDate } from "@/lib/ethiopianCalendar";

/**
 * Generate sequential Payment Voucher Number: PV-YYYY-XXXX
 */
async function generatePaymentVoucherNo(): Promise<string> {
  const currentYear = new Date().getFullYear();
  const prefix = `PV-${currentYear}-`;

  const lastVoucher = await prisma.paymentVoucher.findFirst({
    where: { voucherNo: { startsWith: prefix } },
    orderBy: { voucherNo: "desc" },
    select: { voucherNo: true },
  });

  let nextSequence = 1;
  if (lastVoucher?.voucherNo) {
    const parts = lastVoucher.voucherNo.split("-");
    const lastNum = parseInt(parts[2], 10);
    if (!isNaN(lastNum)) {
      nextSequence = lastNum + 1;
    }
  }

  return `${prefix}${String(nextSequence).padStart(4, "0")}`;
}

export async function createCertificate(
  projectId: string,
  formData: FormData
): Promise<void> {
  const subContractorId = (formData.get("subContractorId") as string)?.trim();
  const certificateNo = (formData.get("certificateNo") as string)?.trim();
  const description = (formData.get("description") as string)?.trim();
  const unit = (formData.get("unit") as string)?.trim() || "LS";
  const rate = Math.max(0, parseFloat(formData.get("rate") as string) || 0);
  const previousQty = Math.max(0, parseFloat(formData.get("previousQty") as string) || 0);
  const currentQty = Math.max(0, parseFloat(formData.get("currentQty") as string) || 0);
  const materialFuelDeduction = Math.max(0, parseFloat(formData.get("materialFuelDeduction") as string) || 0);
  const otherDeductions = Math.max(0, parseFloat(formData.get("otherDeductions") as string) || 0);

  if (!subContractorId || !certificateNo || !description) {
    throw new Error("Missing required certificate fields.");
  }

  const subContractor = await prisma.subContractor.findUnique({
    where: { id: subContractorId },
    include: { project: true },
  });

  if (!subContractor) {
    throw new Error("Subcontractor not found.");
  }

  // 1. Gross executed work valuation: Current Qty * Rate
  const grossAmount = Math.round(currentQty * rate * 100) / 100;

  // 2. Advance payment amortization:
  // Remaining advance = advancePayment - recoveredAdvance
  const totalAdvance = Number(subContractor.advancePayment || 0);
  const recoveredAdvanceSoFar = Number(subContractor.recoveredAdvance || 0);
  const remainingAdvance = Math.max(0, totalAdvance - recoveredAdvanceSoFar);

  const recoveryRate = Number(subContractor.advanceRecoveryRate || 20.0);
  const advanceDeduction = Math.min(
    Math.round(grossAmount * (recoveryRate / 100) * 100) / 100,
    remainingAdvance
  );

  // 3. 5% FIDIC Retention Guarantee
  const retentionRate = Number(subContractor.retentionRate || 5.0);
  const retentionDeduction = Math.round(grossAmount * (retentionRate / 100) * 100) / 100;

  // 4. Statutory Taxes
  // VAT 15% (Proc. 285/2002)
  const vatRate = 15.0;
  const vatAmount = Math.round(grossAmount * 0.15 * 100) / 100;

  // Withholding Tax 3% (Proc. 979/2016 Art. 92)
  const whtRate = 3.0;
  const whtAmount = Math.round(grossAmount * 0.03 * 100) / 100;

  // 5. Deductions & Net Payable
  const totalDeductions =
    advanceDeduction +
    retentionDeduction +
    materialFuelDeduction +
    otherDeductions +
    whtAmount;

  const totalGrossWithVat = grossAmount + vatAmount;
  const netPayable = Math.max(0, Math.round((totalGrossWithVat - totalDeductions) * 100) / 100);

  let createdCertId = "";

  await prisma.$transaction(async (tx) => {
    // A. Generate Model PV-01 Payment Voucher in Accounts Payable
    const voucherNo = await generatePaymentVoucherNo();
    const now = new Date();
    const ethDateStr = formatEthiopianDate(now, "short");

    const paymentVoucher = await tx.paymentVoucher.create({
      data: {
        voucherNo,
        voucherDate: now,
        voucherDateEth: `${ethDateStr} ዓ.ም`,
        payeeType: "SUBCONTRACTOR",
        payeeName: subContractor.name,
        payeeTin: subContractor.tinNumber,
        payeeVatNo: subContractor.vatNumber,
        category: "SUBCONTRACT_WORK",
        projectId,
        subContractorId,
        ipcNumber: certificateNo,
        description: `Subcontractor IPC ${certificateNo} - ${subContractor.name} (${subContractor.trade}) - ${description}`,
        grossAmount,
        vatRate,
        vatAmount,
        totalInvoiceAmount: totalGrossWithVat,
        whtRate,
        whtAmount,
        retentionRate,
        retentionAmount: retentionDeduction,
        advanceRecovery: advanceDeduction,
        otherDeductions: materialFuelDeduction + otherDeductions,
        netPayable,
        status: "APPROVED",
        preparedBy: "Senior Site Quantity Surveyor",
        auditedBy: "Project Resident Engineer",
        approvedBy: "General Manager",
      },
    });

    // B. Create PaymentCertificate record
    const cert = await tx.paymentCertificate.create({
      data: {
        subContractorId,
        certificateNo,
        description,
        unit,
        rate,
        previousQty,
        currentQty,
        amount: grossAmount,
        grossAmount,
        advanceDeduction,
        retentionDeduction,
        materialFuelDeduction,
        otherDeductions,
        vatRate,
        vatAmount,
        whtRate,
        whtAmount,
        netPayable,
        status: "APPROVED",
        paymentVoucherId: paymentVoucher.id,
      },
    });

    createdCertId = cert.id;

    // C. Update Subcontractor cumulative recovered advance & cumulative retention
    await tx.subContractor.update({
      where: { id: subContractorId },
      data: {
        recoveredAdvance: { increment: advanceDeduction },
        cumulativeRetention: { increment: retentionDeduction },
      },
    });

    // D. Audit Trail
    await tx.auditLog.create({
      data: {
        action: "CREATE_PAYMENT_CERTIFICATE",
        entity: "PaymentCertificate",
        entityId: cert.id,
        changes: {
          certificateNo,
          subContractorId,
          subContractorName: subContractor.name,
          projectId,
          grossAmount,
          advanceDeduction,
          retentionDeduction,
          materialFuelDeduction,
          vatAmount,
          whtAmount,
          netPayable,
          voucherNo,
          status: "APPROVED",
        },
      },
    });
  });

  revalidatePath(`/projects/${projectId}/subcontractors`);
  revalidatePath("/finance/payables");
  redirect(`/contracts/certificates/${createdCertId}`);
}

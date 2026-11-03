"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { requireProjectTaskAccess } from "@/lib/projectAccess";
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

export interface CertificateItemPayload {
  boqItemId?: string | null;
  itemNumber: string;
  description: string;
  unit: string;
  rate: number;
  contractQty: number;
  contractAmount: number;
  previousQty: number;
  previousAmount: number;
  currentQty: number;
  currentAmount: number;
  todateQty: number;
  todateAmount: number;
  remark?: string;
}

export async function getSubcontractorPriorPayments(subContractorId: string) {
  try {
    const priorCerts = await prisma.paymentCertificate.findMany({
      where: { subContractorId },
      include: {
        items: true,
      },
      orderBy: { createdAt: "asc" },
    });

    const executedByBoqId: Record<string, { qty: number; amount: number }> = {};
    const executedByItemNum: Record<string, { qty: number; amount: number }> = {};
    const executedByDesc: Record<string, { qty: number; amount: number }> = {};

    for (const cert of priorCerts) {
      if (cert.items && cert.items.length > 0) {
        for (const item of cert.items) {
          const q = Number(item.currentQty) || 0;
          const a = Number(item.currentAmount) || 0;

          if (item.boqItemId) {
            executedByBoqId[item.boqItemId] = {
              qty: (executedByBoqId[item.boqItemId]?.qty || 0) + q,
              amount: (executedByBoqId[item.boqItemId]?.amount || 0) + a,
            };
          }
          if (item.itemNumber) {
            executedByItemNum[item.itemNumber] = {
              qty: (executedByItemNum[item.itemNumber]?.qty || 0) + q,
              amount: (executedByItemNum[item.itemNumber]?.amount || 0) + a,
            };
          }
          if (item.description) {
            const key = item.description.trim().toLowerCase();
            executedByDesc[key] = {
              qty: (executedByDesc[key]?.qty || 0) + q,
              amount: (executedByDesc[key]?.amount || 0) + a,
            };
          }
        }
      } else {
        const q = Number(cert.currentQty) || 0;
        const a = Number(cert.amount) || 0;
        if (cert.description) {
          const key = cert.description.trim().toLowerCase();
          executedByDesc[key] = {
            qty: (executedByDesc[key]?.qty || 0) + q,
            amount: (executedByDesc[key]?.amount || 0) + a,
          };
        }
      }
    }

    return {
      success: true,
      priorCertsCount: priorCerts.length,
      executedByBoqId,
      executedByItemNum,
      executedByDesc,
    };
  } catch (error: any) {
    console.error("Error fetching subcontractor prior payments:", error);
    return {
      success: false,
      error: error.message,
      priorCertsCount: 0,
      executedByBoqId: {},
      executedByItemNum: {},
      executedByDesc: {},
    };
  }
}

export async function createCertificate(
  projectId: string,
  formData: FormData
): Promise<void> {
  const session = await getServerSession(authOptions);
  const actorId = (session?.user as any)?.id;
  if (actorId && projectId) {
    const access = await requireProjectTaskAccess(actorId, projectId, "SUBCONTRACTORS");
    if (!access.allowed) {
      throw new Error(access.message || "Access Restricted: You lack SUBCONTRACTORS clearance for this project.");
    }
  }

  const subContractorId = (formData.get("subContractorId") as string)?.trim();
  const certificateNo = (formData.get("certificateNo") as string)?.trim();
  let description = (formData.get("description") as string)?.trim();
  let unit = (formData.get("unit") as string)?.trim() || "LS";
  let rate = Math.max(0, parseFloat(formData.get("rate") as string) || 0);
  let previousQty = Math.max(0, parseFloat(formData.get("previousQty") as string) || 0);
  let currentQty = Math.max(0, parseFloat(formData.get("currentQty") as string) || 0);
  const materialFuelDeduction = Math.max(0, parseFloat(formData.get("materialFuelDeduction") as string) || 0);
  const otherDeductions = Math.max(0, parseFloat(formData.get("otherDeductions") as string) || 0);
  const itemsJson = (formData.get("itemsJson") as string)?.trim();

  let parsedItems: CertificateItemPayload[] = [];
  if (itemsJson) {
    try {
      parsedItems = JSON.parse(itemsJson);
    } catch (e) {
      console.warn("Failed to parse itemsJson in createCertificate:", e);
    }
  }

  if (parsedItems.length > 0 && !description) {
    description = parsedItems[0].description;
  }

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

  // 1. Gross executed work valuation
  let grossAmount = 0;
  if (parsedItems.length > 0) {
    grossAmount = Math.round(parsedItems.reduce((acc, it) => acc + (Number(it.currentAmount) || 0), 0) * 100) / 100;
    unit = parsedItems[0].unit || "LS";
    rate = Number(parsedItems[0].rate) || 0;
    previousQty = parsedItems.reduce((acc, it) => acc + (Number(it.previousQty) || 0), 0);
    currentQty = parsedItems.reduce((acc, it) => acc + (Number(it.currentQty) || 0), 0);
  } else {
    grossAmount = Math.round(currentQty * rate * 100) / 100;
  }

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

    // B. Create PaymentCertificate record and child items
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
        items: parsedItems.length > 0
          ? {
              create: parsedItems.map((it) => ({
                boqItemId: it.boqItemId || null,
                itemNumber: it.itemNumber,
                description: it.description,
                unit: it.unit,
                rate: Number(it.rate) || 0,
                contractQty: Number(it.contractQty) || 0,
                contractAmount: Number(it.contractAmount) || 0,
                previousQty: Number(it.previousQty) || 0,
                previousAmount: Number(it.previousAmount) || 0,
                currentQty: Number(it.currentQty) || 0,
                currentAmount: Number(it.currentAmount) || 0,
                todateQty: Number(it.todateQty) || 0,
                todateAmount: Number(it.todateAmount) || 0,
                remark: it.remark || null,
              })),
            }
          : undefined,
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
          itemsCount: parsedItems.length,
          status: "APPROVED",
        },
      },
    });
  });

  revalidatePath(`/projects/${projectId}/subcontractors`);
  revalidatePath("/finance/payables");
  revalidatePath("/contracts/certificates");
  redirect(`/contracts/certificates/${createdCertId}`);
}


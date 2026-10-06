"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";

export async function getNextPettyCashVoucherNumber(floatId: string) {
  try {
    const float = await prisma.siteImprestFloat.findUnique({
      where: { id: floatId },
    });
    if (!float) return `PCV/TNT/2026/0001`;

    const codePart = float.floatCode.replace("IMP-", "").replace(/-\d+$/, "");
    const count = await prisma.pettyCashVoucher.count({
      where: { imprestFloatId: floatId },
    });
    const nextSeq = String(count + 1).padStart(3, "0");
    return `PCV/${codePart}/2026/${nextSeq}`;
  } catch (error) {
    console.error("Error generating PCV number:", error);
    return `PCV/TNT/2026/0001`;
  }
}

export async function issuePettyCashVoucher(formData: {
  imprestFloatId: string;
  payeeName: string;
  category: string;
  description: string;
  amount: number;
  receiptRef?: string;
  paidBy: string;
  verifiedBy?: string;
  approvedBy?: string;
}) {
  try {
    const float = await prisma.siteImprestFloat.findUnique({
      where: { id: formData.imprestFloatId },
    });

    if (!float) {
      return { success: false, error: "Site Imprest Float account not found." };
    }

    if (float.status !== "ACTIVE") {
      return { success: false, error: "This Imprest Float is currently frozen or closed." };
    }

    const currentBal = Number(float.currentCashBalance);
    if (formData.amount > currentBal) {
      return {
        success: false,
        error: `Insufficient cash in safe! Requested ${formData.amount.toLocaleString()} ETB, but current balance is ${currentBal.toLocaleString()} ETB.`,
      };
    }

    const voucherNo = await getNextPettyCashVoucherNumber(formData.imprestFloatId);

    const result = await prisma.$transaction(async (tx) => {
      // 1. Create the Petty Cash Voucher
      const voucher = await tx.pettyCashVoucher.create({
        data: {
          voucherNo,
          docRef: "OF/TNT/FIN/042",
          imprestFloatId: formData.imprestFloatId,
          voucherDate: new Date(),
          payeeName: formData.payeeName,
          category: formData.category,
          description: formData.description,
          amount: formData.amount,
          receiptRef: formData.receiptRef || null,
          paidBy: formData.paidBy,
          verifiedBy: formData.verifiedBy || null,
          approvedBy: formData.approvedBy || null,
          status: "SETTLED",
        },
      });

      // 2. Decrement physical cash balance, increment unreplenished total
      const updatedFloat = await tx.siteImprestFloat.update({
        where: { id: formData.imprestFloatId },
        data: {
          currentCashBalance: {
            decrement: formData.amount,
          },
          unreplenishedVouchersTotal: {
            increment: formData.amount,
          },
        },
      });

      // 3. Log audit event
      await tx.auditLog.create({
        data: {
          action: "CREATE",
          entity: "PettyCashVoucher",
          entityId: voucher.id,
          changes: {
            summary: `Issued PCV ${voucherNo} for ${formData.amount.toLocaleString()} ETB to ${formData.payeeName}. Float remaining: ${Number(updatedFloat.currentCashBalance).toLocaleString()} ETB.`,
            amount: formData.amount,
            payee: formData.payeeName,
          },
        },
      });

      return { voucher, updatedFloat };
    });

    revalidatePath("/finance/petty-cash");
    revalidatePath("/finance");
    return { success: true, voucher: result.voucher };
  } catch (error: any) {
    console.error("Error issuing petty cash voucher:", error);
    return { success: false, error: error.message || "Failed to issue petty cash voucher." };
  }
}

export async function requestImprestReplenishment(formData: {
  imprestFloatId: string;
  voucherIds: string[];
  requestedBy: string;
  remarks?: string;
}) {
  try {
    const float = await prisma.siteImprestFloat.findUnique({
      where: { id: formData.imprestFloatId },
    });

    if (!float) {
      return { success: false, error: "Site Imprest Float not found." };
    }

    if (formData.voucherIds.length === 0) {
      return { success: false, error: "Select at least one settled voucher to replenish." };
    }

    const vouchers = await prisma.pettyCashVoucher.findMany({
      where: {
        id: { in: formData.voucherIds },
        imprestFloatId: formData.imprestFloatId,
        status: "SETTLED",
      },
    });

    if (vouchers.length === 0) {
      return { success: false, error: "No eligible settled vouchers found for replenishment." };
    }

    const totalAmount = vouchers.reduce((acc, v) => acc + Number(v.amount), 0);
    const count = await prisma.imprestReplenishment.count();
    const replenishmentNo = `IMP-REP/2026/${String(count + 1).padStart(3, "0")}`;

    const replenishment = await prisma.$transaction(async (tx) => {
      // 1. Create replenishment batch
      const rep = await tx.imprestReplenishment.create({
        data: {
          replenishmentNo,
          docRef: "OF/TNT/FIN/043",
          imprestFloatId: formData.imprestFloatId,
          requestDate: new Date(),
          amountRequested: totalAmount,
          vouchersCount: vouchers.length,
          status: "REQUESTED",
          requestedBy: formData.requestedBy,
          remarks: formData.remarks || `Imprest replenishment batch of ${vouchers.length} vouchers totaling ${totalAmount.toLocaleString()} ETB.`,
        },
      });

      // 2. Link vouchers to this replenishment
      await tx.pettyCashVoucher.updateMany({
        where: {
          id: { in: vouchers.map((v) => v.id) },
        },
        data: {
          replenishmentId: rep.id,
          status: "INCLUDED_IN_REPLENISHMENT",
        },
      });

      // 3. Log audit event
      await tx.auditLog.create({
        data: {
          action: "CREATE",
          entity: "ImprestReplenishment",
          entityId: rep.id,
          changes: {
            summary: `Submitted replenishment ${replenishmentNo} for ${totalAmount.toLocaleString()} ETB (${vouchers.length} vouchers) by ${formData.requestedBy}.`,
            amount: totalAmount,
            vouchersCount: vouchers.length,
          },
        },
      });

      return rep;
    });

    revalidatePath("/finance/petty-cash");
    return { success: true, replenishment };
  } catch (error: any) {
    console.error("Error creating replenishment request:", error);
    return { success: false, error: error.message || "Failed to create replenishment request." };
  }
}

export async function approveAndDisburseReplenishment(formData: {
  replenishmentId: string;
  approvedBy: string;
  disbursementMethod?: string;
  generatePV?: boolean;
}) {
  try {
    const replenishment = await prisma.imprestReplenishment.findUnique({
      where: { id: formData.replenishmentId },
      include: { imprestFloat: { include: { project: true } } },
    });

    if (!replenishment) {
      return { success: false, error: "Replenishment record not found." };
    }

    if (replenishment.status === "DISBURSED") {
      return { success: false, error: "This replenishment has already been disbursed." };
    }

    const amount = Number(replenishment.amountRequested);
    const method = formData.disbursementMethod || "BANK_TRANSFER";

    await prisma.$transaction(async (tx) => {
      let linkedPvNo = replenishment.linkedPaymentVoucherNo;

      if (formData.generatePV && !linkedPvNo) {
        const pvCount = await tx.paymentVoucher.count();
        linkedPvNo = `PV-2026-${String(pvCount + 101).padStart(4, "0")}`;

        await tx.paymentVoucher.create({
          data: {
            voucherNo: linkedPvNo,
            voucherDate: new Date(),
            voucherDateEth: "መስከረም 2019 ዓ.ም",
            payeeType: "EMPLOYEE",
            payeeName: replenishment.imprestFloat.custodianName,
            bankName: replenishment.imprestFloat.bankAccountRef?.split("-")[0]?.trim() || "Commercial Bank of Ethiopia",
            bankAccountNo: replenishment.imprestFloat.bankAccountRef?.split("-")[1]?.trim() || "1000293847291",
            paymentMethod: method,
            projectId: replenishment.imprestFloat.projectId,
            description: `Site Imprest Float Replenishment (${replenishment.replenishmentNo}) for ${replenishment.imprestFloat.location}`,
            category: "SITE_OPERATIONS",
            grossAmount: amount,
            totalInvoiceAmount: amount,
            netPayable: amount,
            status: "APPROVED",
            preparedBy: formData.approvedBy,
            approvedBy: formData.approvedBy,
          },
        });
      }

      // 1. Update replenishment status
      await tx.imprestReplenishment.update({
        where: { id: formData.replenishmentId },
        data: {
          status: "DISBURSED",
          approvedBy: formData.approvedBy,
          disbursementMethod: method,
          disbursementDate: new Date(),
          linkedPaymentVoucherNo: linkedPvNo,
        },
      });

      // 2. Restore float cash balance and reset unreplenished total
      await tx.siteImprestFloat.update({
        where: { id: replenishment.imprestFloatId },
        data: {
          currentCashBalance: {
            increment: amount,
          },
          unreplenishedVouchersTotal: {
            decrement: amount,
          },
          lastReplenishedDate: new Date(),
        },
      });

      // 3. Mark vouchers as SETTLED/ARCHIVED
      await tx.pettyCashVoucher.updateMany({
        where: { replenishmentId: formData.replenishmentId },
        data: {
          status: "SETTLED",
        },
      });

      // 4. Audit entry
      await tx.auditLog.create({
        data: {
          action: "UPDATE",
          entity: "ImprestReplenishment",
          entityId: replenishment.id,
          changes: {
            summary: `Approved & Disbursed replenishment ${replenishment.replenishmentNo} (${amount.toLocaleString()} ETB). Linked PV: ${linkedPvNo || "None"}. Approved by ${formData.approvedBy}.`,
            amount,
            approvedBy: formData.approvedBy,
          },
        },
      });
    });

    revalidatePath("/finance/petty-cash");
    revalidatePath("/finance");
    return { success: true };
  } catch (error: any) {
    console.error("Error approving replenishment:", error);
    return { success: false, error: error.message || "Failed to disburse replenishment." };
  }
}

export async function reconcileCashCount(formData: {
  floatId: string;
  countedCash: number;
  auditorName: string;
  denominationBreakdown: Record<string, number>;
  remarks?: string;
}) {
  try {
    const float = await prisma.siteImprestFloat.findUnique({
      where: { id: formData.floatId },
    });

    if (!float) {
      return { success: false, error: "Site Imprest Float not found." };
    }

    const currentBal = Number(float.currentCashBalance);
    const variance = formData.countedCash - currentBal;

    await prisma.$transaction(async (tx) => {
      // 1. Update audit date and sync balance if necessary
      await tx.siteImprestFloat.update({
        where: { id: formData.floatId },
        data: {
          lastAuditDate: new Date(),
          currentCashBalance: formData.countedCash, // update to actual counted cash
        },
      });

      // 2. Record audit log with exact breakdown
      await tx.auditLog.create({
        data: {
          action: "UPDATE",
          entity: "SiteImprestFloat",
          entityId: float.id,
          changes: {
            summary: `Surprise Vault Cash Count for ${float.floatCode}: Physical Cash ${formData.countedCash.toLocaleString()} ETB vs Ledger ${currentBal.toLocaleString()} ETB (Variance: ${variance >= 0 ? "+" : ""}${variance.toLocaleString()} ETB). Counted by ${formData.auditorName}.`,
            countedCash: formData.countedCash,
            variance,
            denominations: formData.denominationBreakdown,
            remarks: formData.remarks || "No remarks",
          },
        },
      });
    });

    revalidatePath("/finance/petty-cash");
    return { success: true, variance };
  } catch (error: any) {
    console.error("Error reconciling cash count:", error);
    return { success: false, error: error.message || "Failed to reconcile cash count." };
  }
}

export async function createSiteImprestFloat(formData: {
  floatCode: string;
  projectId: string;
  custodianName: string;
  custodianPhone?: string;
  location: string;
  authorizedCeiling: number;
  lowFloatThreshold?: number;
  bankAccountRef?: string;
}) {
  try {
    const existing = await prisma.siteImprestFloat.findUnique({
      where: { floatCode: formData.floatCode },
    });
    if (existing) {
      return { success: false, error: `Float code ${formData.floatCode} already exists.` };
    }

    const float = await prisma.siteImprestFloat.create({
      data: {
        floatCode: formData.floatCode,
        projectId: formData.projectId,
        custodianName: formData.custodianName,
        custodianPhone: formData.custodianPhone || null,
        location: formData.location,
        authorizedCeiling: formData.authorizedCeiling,
        currentCashBalance: formData.authorizedCeiling, // Initial cash disbursed
        unreplenishedVouchersTotal: 0,
        lowFloatThreshold: formData.lowFloatThreshold || formData.authorizedCeiling * 0.25,
        bankAccountRef: formData.bankAccountRef || null,
        status: "ACTIVE",
        lastReplenishedDate: new Date(),
        lastAuditDate: new Date(),
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "CREATE",
        entity: "SiteImprestFloat",
        entityId: float.id,
        changes: {
          summary: `Created new Site Imprest Float ${float.floatCode} with ceiling ${formData.authorizedCeiling.toLocaleString()} ETB for custodian ${formData.custodianName}.`,
        },
      },
    });

    revalidatePath("/finance/petty-cash");
    return { success: true, float };
  } catch (error: any) {
    console.error("Error creating site imprest float:", error);
    return { success: false, error: error.message || "Failed to create float account." };
  }
}

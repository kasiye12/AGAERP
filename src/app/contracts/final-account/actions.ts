"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { formatEthiopianDate } from "@/lib/ethiopianCalendar";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { requireModulePermission } from "@/lib/permissions";
import { requireProjectTaskAccess } from "@/lib/projectAccess";

/**
 * Generate sequential Final Payment Certificate Number: FPC/YYYY/XXXX
 */
export async function getNextFpcNumber(): Promise<string> {
  const currentYear = new Date().getFullYear();
  const prefix = `FPC/${currentYear}/`;

  const count = await prisma.subcontractorFinalAccount.count({
    where: {
      fpcNumber: {
        startsWith: prefix,
      },
    },
  });

  return `${prefix}${(count + 1).toString().padStart(4, "0")}`;
}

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

/**
 * Create a new Subcontractor Final Account & FPC (Form OF-061)
 */
export async function createSubcontractorFinalAccount(formData: FormData) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return { success: false, message: "Unauthorized: Active session required." };
    }
    const perm = await requireModulePermission(undefined, "CONTRACTS", "CREATE", "CON_MANAGE_VARIATIONS");
    if (!perm.allowed) {
      return { success: false, message: perm.message || "Permission Denied: Unauthorized to create subcontractor final accounts." };
    }

    const subContractorId = (formData.get("subContractorId") as string)?.trim();
    const projectId = (formData.get("projectId") as string)?.trim();
    const actorId = (session?.user as any)?.id || perm.userId || "";
    if (actorId && projectId) {
      const access = await requireProjectTaskAccess(actorId, projectId, "SUBCONTRACTORS");
      if (!access.allowed) {
        return { success: false, message: access.message || "Access Restricted: You lack SUBCONTRACTORS clearance for this project." };
      }
    }
    const title = (formData.get("title") as string)?.trim();
    const scopeSummary = (formData.get("scopeSummary") as string)?.trim();

    const originalContractSum = Math.max(0, parseFloat((formData.get("originalContractSum") as string) || "0"));
    const approvedVariationsSum = parseFloat((formData.get("approvedVariationsSum") as string) || "0");
    const claimsDayworksSum = Math.max(0, parseFloat((formData.get("claimsDayworksSum") as string) || "0"));
    
    const previousIpcGrossPaid = Math.max(0, parseFloat((formData.get("previousIpcGrossPaid") as string) || "0"));
    const advancePaid = Math.max(0, parseFloat((formData.get("advancePaid") as string) || "0"));
    const advanceRecovered = Math.max(0, parseFloat((formData.get("advanceRecovered") as string) || "0"));
    
    const retentionWithheldTotal = Math.max(0, parseFloat((formData.get("retentionWithheldTotal") as string) || "0"));
    const retentionReleasedFinal = Math.max(0, parseFloat((formData.get("retentionReleasedFinal") as string) || "0"));
    
    const contraChargesTotal = Math.max(0, parseFloat((formData.get("contraChargesTotal") as string) || "0"));
    const liquidatedDamagesTotal = Math.max(0, parseFloat((formData.get("liquidatedDamagesTotal") as string) || "0"));
    const otherAdjustments = parseFloat((formData.get("otherAdjustments") as string) || "0");

    const takingOverDateStr = (formData.get("takingOverDate") as string) || null;
    const defectLiabilityEndDateStr = (formData.get("defectLiabilityEndDate") as string) || null;
    const dischargeDeedRef = (formData.get("dischargeDeedRef") as string) || null;
    const status = (formData.get("status") as string) || "APPROVED";

    if (!subContractorId || !projectId || !title || !scopeSummary) {
      return { success: false, message: "Missing required final account fields." };
    }

    const subContractor = await prisma.subContractor.findUnique({
      where: { id: subContractorId },
    });

    if (!subContractor) {
      return { success: false, message: "Subcontractor not found." };
    }

    // 1. Final Contract Value
    const finalContractValue = Math.round((originalContractSum + approvedVariationsSum + claimsDayworksSum) * 100) / 100;

    // 2. Advance Unrecovered
    const advanceUnrecovered = Math.max(0, advancePaid - advanceRecovered);

    // 3. Gross Value of Work Remaining (Final Contract Value - Previous IPC Gross Paid)
    const grossFinalWorkDelta = finalContractValue - previousIpcGrossPaid;

    // 4. Net Base Final Settlement:
    // Work balance + Retention released - Advance unrecovered - Contra-charges - Liquidated damages + Other adjustments
    const netBaseSettlement =
      grossFinalWorkDelta +
      retentionReleasedFinal -
      advanceUnrecovered -
      contraChargesTotal -
      liquidatedDamagesTotal +
      otherAdjustments;

    // 5. Statutory Taxes: VAT 15% on gross work balance (if positive), WHT 2%
    let vatAmountFinal = 0;
    let whtAmountFinal = 0;
    if (grossFinalWorkDelta > 0) {
      vatAmountFinal = Math.round(grossFinalWorkDelta * 0.15 * 100) / 100;
      whtAmountFinal = Math.round(grossFinalWorkDelta * 0.02 * 100) / 100;
    }

    const netFinalPayable = Math.round((netBaseSettlement + vatAmountFinal - whtAmountFinal) * 100) / 100;
    const settlementDirection =
      netFinalPayable >= 0 ? "PAYABLE_TO_SUBCONTRACTOR" : "RECOVERABLE_FROM_SUBCONTRACTOR";

    const fpcNumber = await getNextFpcNumber();

    let createdId = "";

    await prisma.$transaction(async (tx) => {
      let paymentVoucherId: string | null = null;

      if (status === "APPROVED" && netFinalPayable > 0) {
        // Generate Model PV-01 Payment Voucher in Accounts Payable
        const voucherNo = await generatePaymentVoucherNo();
        const now = new Date();
        const ethDateStr = formatEthiopianDate(now, "short");

        const pv = await tx.paymentVoucher.create({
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
            ipcNumber: fpcNumber,
            description: `Final Account & FPC ${fpcNumber} - ${subContractor.name} (${subContractor.trade}) - ${title}`,
            grossAmount: Math.max(0, grossFinalWorkDelta),
            vatRate: 15.0,
            vatAmount: vatAmountFinal,
            totalInvoiceAmount: Math.max(0, grossFinalWorkDelta) + vatAmountFinal,
            whtRate: 2.0,
            whtAmount: whtAmountFinal,
            retentionRate: 0.0,
            retentionAmount: 0.0,
            advanceRecovery: advanceUnrecovered,
            otherDeductions: contraChargesTotal + liquidatedDamagesTotal,
            netPayable: netFinalPayable,
            status: "APPROVED",
            preparedBy: "Senior Site Quantity Surveyor",
            auditedBy: "Resident Project Manager",
            approvedBy: "General Manager",
          },
        });

        paymentVoucherId = pv.id;
      }

      const fpc = await tx.subcontractorFinalAccount.create({
        data: {
          fpcNumber,
          formCode: "FORM OF-061",
          docRef: "OF/AGA/CON/061",
          issueNo: "02 • 2026",
          subContractorId,
          projectId,
          title,
          scopeSummary,
          originalContractSum,
          approvedVariationsSum,
          claimsDayworksSum,
          finalContractValue,
          previousIpcGrossPaid,
          advancePaid,
          advanceRecovered,
          advanceUnrecovered,
          retentionWithheldTotal,
          retentionReleasedFinal,
          contraChargesTotal,
          liquidatedDamagesTotal,
          otherAdjustments,
          vatRate: 15.0,
          vatAmountFinal,
          whtRate: 2.0,
          whtAmountFinal,
          netFinalPayable,
          settlementDirection,
          takingOverDate: takingOverDateStr ? new Date(takingOverDateStr) : null,
          defectLiabilityEndDate: defectLiabilityEndDateStr ? new Date(defectLiabilityEndDateStr) : null,
          dischargeDeedRef,
          status,
          paymentVoucherId,
          preparedBy: "Senior Site Quantity Surveyor",
          verifiedBy: "Resident Project Manager",
          certifiedBy: "Commercial & Contracts Director",
          approvedBy: "General Manager",
          subcontractorRep: subContractor.contactPerson || "Authorized Subcontractor Representative",
        },
      });

      createdId = fpc.id;

      // Audit Log
      await tx.auditLog.create({
        data: {
          action: "CREATE_FINAL_ACCOUNT",
          entity: "SubcontractorFinalAccount",
          entityId: fpc.id,
          changes: {
            fpcNumber,
            subContractorId,
            projectId,
            finalContractValue,
            netFinalPayable,
            settlementDirection,
            status,
          },
        },
      });
    });

    revalidatePath("/contracts/final-account");
    revalidatePath("/contracts/certificates");
    revalidatePath("/finance/payables");

    return {
      success: true,
      message: `Final Account & Certificate ${fpcNumber} created successfully!`,
      finalAccountId: createdId,
    };
  } catch (error: any) {
    console.error("Error creating final account:", error);
    return {
      success: false,
      message: error?.message || "Failed to create final account statement.",
    };
  }
}

/**
 * Update Final Account Status (e.g. Approve or sign discharge)
 */
export async function updateFinalAccountStatus(id: string, newStatus: string) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return { success: false, message: "Unauthorized: Active session required." };
    }
    const perm = await requireModulePermission(undefined, "CONTRACTS", "UPDATE", "CON_MANAGE_VARIATIONS");
    if (!perm.allowed) {
      return { success: false, message: perm.message || "Permission Denied: Unauthorized to update final account status." };
    }

    const fpc = await prisma.subcontractorFinalAccount.findUnique({
      where: { id },
      include: { subContractor: true },
    });

    if (!fpc) {
      return { success: false, message: "Final Account record not found." };
    }

    const actorId = (session?.user as any)?.id || perm.userId || "";
    if (actorId && fpc.projectId) {
      const access = await requireProjectTaskAccess(actorId, fpc.projectId, "SUBCONTRACTORS");
      if (!access.allowed) {
        return { success: false, message: access.message || "Access Restricted: You lack SUBCONTRACTORS clearance for this project." };
      }
    }

    await prisma.$transaction(async (tx) => {
      let paymentVoucherId = fpc.paymentVoucherId;

      if (newStatus === "APPROVED" && !fpc.paymentVoucherId && Number(fpc.netFinalPayable) > 0) {
        const voucherNo = await generatePaymentVoucherNo();
        const now = new Date();
        const ethDateStr = formatEthiopianDate(now, "short");

        const pv = await tx.paymentVoucher.create({
          data: {
            voucherNo,
            voucherDate: now,
            voucherDateEth: `${ethDateStr} ዓ.ም`,
            payeeType: "SUBCONTRACTOR",
            payeeName: fpc.subContractor.name,
            payeeTin: fpc.subContractor.tinNumber,
            payeeVatNo: fpc.subContractor.vatNumber,
            category: "SUBCONTRACT_WORK",
            projectId: fpc.projectId,
            subContractorId: fpc.subContractorId,
            ipcNumber: fpc.fpcNumber,
            description: `Final Account & FPC ${fpc.fpcNumber} - ${fpc.subContractor.name} - ${fpc.title}`,
            grossAmount: Math.max(0, Number(fpc.finalContractValue) - Number(fpc.previousIpcGrossPaid)),
            vatRate: Number(fpc.vatRate),
            vatAmount: Number(fpc.vatAmountFinal),
            totalInvoiceAmount: Number(fpc.netFinalPayable),
            whtRate: Number(fpc.whtRate),
            whtAmount: Number(fpc.whtAmountFinal),
            retentionRate: 0.0,
            retentionAmount: 0.0,
            advanceRecovery: Number(fpc.advanceUnrecovered),
            otherDeductions: Number(fpc.contraChargesTotal) + Number(fpc.liquidatedDamagesTotal),
            netPayable: Number(fpc.netFinalPayable),
            status: "APPROVED",
            preparedBy: "Senior Site Quantity Surveyor",
            auditedBy: "Resident Project Manager",
            approvedBy: "General Manager",
          },
        });

        paymentVoucherId = pv.id;
      }

      await tx.subcontractorFinalAccount.update({
        where: { id },
        data: {
          status: newStatus,
          paymentVoucherId,
        },
      });

      await tx.auditLog.create({
        data: {
          action: "UPDATE_FINAL_ACCOUNT_STATUS",
          entity: "SubcontractorFinalAccount",
          entityId: id,
          changes: { oldStatus: fpc.status, newStatus },
        },
      });
    });

    revalidatePath("/contracts/final-account");
    revalidatePath("/finance/payables");

    return { success: true, message: `Final Account status updated to ${newStatus}.` };
  } catch (error: any) {
    console.error("Error updating final account status:", error);
    return { success: false, message: error?.message || "Failed to update status." };
  }
}

/**
 * Delete draft Final Account
 */
export async function deleteFinalAccount(id: string) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return { success: false, message: "Unauthorized: Active session required." };
    }
    const perm = await requireModulePermission(undefined, "CONTRACTS", "DELETE", "CON_MANAGE_VARIATIONS");
    if (!perm.allowed) {
      return { success: false, message: perm.message || "Permission Denied: Unauthorized to delete final account." };
    }

    const fpc = await prisma.subcontractorFinalAccount.findUnique({
      where: { id },
    });

    if (!fpc) {
      return { success: false, message: "Final Account record not found." };
    }

    const actorId = (session?.user as any)?.id || perm.userId || "";
    if (actorId && fpc.projectId) {
      const access = await requireProjectTaskAccess(actorId, fpc.projectId, "SUBCONTRACTORS");
      if (!access.allowed) {
        return { success: false, message: access.message || "Access Restricted: You lack SUBCONTRACTORS clearance for this project." };
      }
    }

    if (fpc.status === "PAID") {
      return {
        success: false,
        message: "Cannot delete a Final Account certificate that has already been settled and marked PAID.",
      };
    }

    await prisma.$transaction(async (tx) => {
      if (fpc.paymentVoucherId) {
        await tx.paymentVoucher.delete({
          where: { id: fpc.paymentVoucherId },
        });
      }

      await tx.subcontractorFinalAccount.delete({
        where: { id },
      });

      await tx.auditLog.create({
        data: {
          action: "DELETE_FINAL_ACCOUNT",
          entity: "SubcontractorFinalAccount",
          entityId: id,
          changes: { fpcNumber: fpc.fpcNumber },
        },
      });
    });

    revalidatePath("/contracts/final-account");
    revalidatePath("/finance/payables");

    return { success: true, message: "Final Account record deleted successfully." };
  } catch (error: any) {
    console.error("Error deleting final account:", error);
    return { success: false, message: error?.message || "Failed to delete record." };
  }
}

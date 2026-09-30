"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";

export async function createBankGuarantee(formData: FormData) {
  try {
    const contractId = formData.get("contractId") as string;
    const guaranteeNo = (formData.get("guaranteeNo") as string)?.trim();
    const guaranteeType = (formData.get("guaranteeType") as string) || "ADVANCE_PAYMENT";
    const issuingBank = (formData.get("issuingBank") as string)?.trim();
    const bankBranch = (formData.get("bankBranch") as string)?.trim() || null;
    const beneficiary = (formData.get("beneficiary") as string)?.trim();
    const amount = parseFloat(formData.get("amount") as string) || 0;
    const issueDateStr = formData.get("issueDate") as string;
    const effectiveDateStr = formData.get("effectiveDate") as string;
    const expiryDateStr = formData.get("expiryDate") as string;
    const claimPeriodDays = parseInt(formData.get("claimPeriodDays") as string) || 28;
    const cpoNumber = (formData.get("cpoNumber") as string)?.trim() || null;
    const collateralRef = (formData.get("collateralRef") as string)?.trim() || null;
    const remarks = (formData.get("remarks") as string)?.trim() || null;

    if (!contractId || !guaranteeNo || !issuingBank || !beneficiary || amount <= 0 || !expiryDateStr) {
      return { success: false, error: "Please provide all required fields (Guarantee No, Bank, Beneficiary, Amount, Expiry Date)." };
    }

    const issueDate = issueDateStr ? new Date(issueDateStr) : new Date();
    const effectiveDate = effectiveDateStr ? new Date(effectiveDateStr) : issueDate;
    const expiryDate = new Date(expiryDateStr);

    const existing = await prisma.bankGuarantee.findUnique({
      where: { guaranteeNo },
    });

    if (existing) {
      return { success: false, error: `Bank Guarantee reference '${guaranteeNo}' already exists in the registry.` };
    }

    const guarantee = await prisma.bankGuarantee.create({
      data: {
        guaranteeNo,
        guaranteeType,
        issuingBank,
        bankBranch,
        beneficiary,
        amount,
        amortizedAmount: 0.00,
        issueDate,
        effectiveDate,
        expiryDate,
        claimPeriodDays,
        status: "ACTIVE",
        cpoNumber,
        collateralRef,
        remarks,
        contractId,
      },
    });

    revalidatePath("/contracts");
    revalidatePath("/analytics");
    return { success: true, guaranteeId: guarantee.id };
  } catch (error: any) {
    console.error("Error creating bank guarantee:", error);
    return { success: false, error: error.message || "Failed to issue bank guarantee" };
  }
}

export async function amortizeBankGuarantee(formData: FormData) {
  try {
    const id = formData.get("id") as string;
    const recoveryAmount = parseFloat(formData.get("recoveryAmount") as string) || 0;
    const ipcReference = (formData.get("ipcReference") as string)?.trim() || "Interim Certificate";
    const deductionNotes = (formData.get("deductionNotes") as string)?.trim();

    if (!id || recoveryAmount <= 0) {
      return { success: false, error: "Please enter a valid recovery amount greater than 0 ETB." };
    }

    const current = await prisma.bankGuarantee.findUnique({
      where: { id },
    });

    if (!current) {
      return { success: false, error: "Bank Guarantee record not found." };
    }

    const currentAmortized = Number(current.amortizedAmount);
    const totalFaceValue = Number(current.amount);
    const newAmortized = currentAmortized + recoveryAmount;

    if (newAmortized > totalFaceValue) {
      return {
        success: false,
        error: `Recovery amount (${recoveryAmount.toLocaleString()} ETB) exceeds outstanding balance of ${(totalFaceValue - currentAmortized).toLocaleString()} ETB.`,
      };
    }

    const isFullyAmortized = newAmortized >= totalFaceValue;
    const updatedStatus = isFullyAmortized ? "AMORTIZED" : current.status;

    const existingRemarks = current.remarks ? current.remarks + " | " : "";
    const updateLog = `Amortized +${recoveryAmount.toLocaleString()} ETB via ${ipcReference}${deductionNotes ? ` (${deductionNotes})` : ""}`;

    await prisma.bankGuarantee.update({
      where: { id },
      data: {
        amortizedAmount: newAmortized,
        status: updatedStatus,
        remarks: (existingRemarks + updateLog).slice(0, 1000),
      },
    });

    revalidatePath("/contracts");
    revalidatePath("/analytics");
    return { success: true, isFullyAmortized };
  } catch (error: any) {
    console.error("Error amortizing bank guarantee:", error);
    return { success: false, error: error.message || "Failed to process amortization" };
  }
}

export async function extendBankGuarantee(formData: FormData) {
  try {
    const id = formData.get("id") as string;
    const newExpiryDateStr = formData.get("newExpiryDate") as string;
    const riderReference = (formData.get("riderReference") as string)?.trim() || "Bank Extension Rider";
    const reason = (formData.get("reason") as string)?.trim();

    if (!id || !newExpiryDateStr) {
      return { success: false, error: "Please provide a valid new expiry date." };
    }

    const current = await prisma.bankGuarantee.findUnique({
      where: { id },
    });

    if (!current) {
      return { success: false, error: "Bank Guarantee record not found." };
    }

    const newExpiryDate = new Date(newExpiryDateStr);
    if (newExpiryDate <= new Date(current.expiryDate)) {
      return { success: false, error: "The new expiry date must be later than the existing expiry date." };
    }

    const existingRemarks = current.remarks ? current.remarks + " | " : "";
    const extensionLog = `Extended to ${newExpiryDateStr} via ${riderReference}${reason ? ` (${reason})` : ""}`;

    await prisma.bankGuarantee.update({
      where: { id },
      data: {
        expiryDate: newExpiryDate,
        status: "EXTENDED",
        remarks: (existingRemarks + extensionLog).slice(0, 1000),
      },
    });

    revalidatePath("/contracts");
    revalidatePath("/analytics");
    return { success: true };
  } catch (error: any) {
    console.error("Error extending bank guarantee:", error);
    return { success: false, error: error.message || "Failed to extend validity" };
  }
}

export async function releaseBankGuarantee(id: string, dischargeReason?: string) {
  try {
    const current = await prisma.bankGuarantee.findUnique({
      where: { id },
    });

    if (!current) {
      return { success: false, error: "Bank Guarantee record not found." };
    }

    const existingRemarks = current.remarks ? current.remarks + " | " : "";
    const releaseLog = `Discharged & Released: ${dischargeReason || "Client final acceptance / TOC issuance verified"}`;

    await prisma.bankGuarantee.update({
      where: { id },
      data: {
        status: "RELEASED",
        remarks: (existingRemarks + releaseLog).slice(0, 1000),
      },
    });

    revalidatePath("/contracts");
    revalidatePath("/analytics");
    return { success: true };
  } catch (error: any) {
    console.error("Error releasing bank guarantee:", error);
    return { success: false, error: error.message || "Failed to release guarantee" };
  }
}

export async function deleteBankGuarantee(id: string) {
  try {
    await prisma.bankGuarantee.delete({
      where: { id },
    });

    revalidatePath("/contracts");
    revalidatePath("/analytics");
    return { success: true };
  } catch (error: any) {
    console.error("Error deleting bank guarantee:", error);
    return { success: false, error: error.message || "Failed to delete guarantee record" };
  }
}

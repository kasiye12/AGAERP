"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { requireModulePermission } from "@/lib/permissions";
import { requireProjectTaskAccess } from "@/lib/projectAccess";
import {
  validateFormData,
  CreateBankGuaranteeSchema,
  AmortizeBankGuaranteeSchema,
  ExtendBankGuaranteeSchema,
} from "@/lib/validation";

export async function createBankGuarantee(formData: FormData) {
  try {
    const perm = await requireModulePermission(undefined, "CONTRACTS", "CREATE", "CON_MANAGE_VARIATIONS");
    if (!perm.allowed) {
      return { success: false, error: perm.message };
    }

    const validation = validateFormData(CreateBankGuaranteeSchema, formData);
    if (!validation.success) {
      return { success: false, error: validation.error };
    }

    const {
      contractId,
      guaranteeNo,
      guaranteeType,
      issuingBank,
      bankBranch,
      beneficiary,
      amount,
      issueDate: issueDateStr,
      effectiveDate: effectiveDateStr,
      expiryDate: expiryDateStr,
      claimPeriodDays = 28,
      cpoNumber,
      collateralRef,
      remarks,
    } = validation.data;

    const issueDate = issueDateStr ? new Date(issueDateStr) : new Date();
    const effectiveDate = effectiveDateStr ? new Date(effectiveDateStr) : issueDate;
    const expiryDate = new Date(expiryDateStr);

    const contract = await prisma.contract.findUnique({
      where: { id: contractId },
    });
    if (!contract) return { success: false, error: "Contract not found." };
    if (contract.projectId) {
      const access = await requireProjectTaskAccess(perm.userId || "", contract.projectId, "VIEW_FINANCIALS");
      if (!access.allowed) {
        return { success: false, error: access.message || "Access Restricted: You lack VIEW_FINANCIALS clearance for this project." };
      }
    }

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
        claimPeriodDays: claimPeriodDays ?? 28,
        status: "ACTIVE",
        cpoNumber,
        collateralRef,
        remarks,
        contractId,
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "CREATE_BANK_GUARANTEE",
        entity: "BankGuarantee",
        entityId: guarantee.id,
        changes: {
          guaranteeNo,
          guaranteeType,
          issuingBank,
          amount,
          expiryDate: expiryDate.toISOString(),
          contractId,
        },
      },
    });

    revalidatePath("/contracts");
    revalidatePath("/contracts/guarantees");
    revalidatePath("/analytics");
    return { success: true, guaranteeId: guarantee.id };
  } catch (error: any) {
    console.error("Error creating bank guarantee:", error);
    return { success: false, error: error.message || "Failed to issue bank guarantee" };
  }
}

export async function amortizeBankGuarantee(formData: FormData) {
  try {
    const perm = await requireModulePermission(undefined, "CONTRACTS", "UPDATE", "CON_MANAGE_VARIATIONS");
    if (!perm.allowed) {
      return { success: false, error: perm.message };
    }

    const validation = validateFormData(AmortizeBankGuaranteeSchema, formData);
    if (!validation.success) {
      return { success: false, error: validation.error };
    }

    const { id, recoveryAmount, ipcReference, deductionNotes } = validation.data;

    const current = await prisma.bankGuarantee.findUnique({
      where: { id },
      include: { contract: true },
    });

    if (!current) {
      return { success: false, error: "Bank Guarantee record not found." };
    }

    if (current.contract?.projectId) {
      const access = await requireProjectTaskAccess(perm.userId || "", current.contract.projectId, "VIEW_FINANCIALS");
      if (!access.allowed) {
        return { success: false, error: access.message || "Access Restricted: You lack VIEW_FINANCIALS clearance for this project." };
      }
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

    await prisma.auditLog.create({
      data: {
        action: "AMORTIZE_BANK_GUARANTEE",
        entity: "BankGuarantee",
        entityId: id,
        changes: {
          guaranteeNo: current.guaranteeNo,
          recoveryAmount,
          newAmortized,
          ipcReference,
        },
      },
    });

    revalidatePath("/contracts");
    revalidatePath("/contracts/guarantees");
    revalidatePath("/analytics");
    return { success: true, isFullyAmortized };
  } catch (error: any) {
    console.error("Error amortizing bank guarantee:", error);
    return { success: false, error: error.message || "Failed to process amortization" };
  }
}

export async function extendBankGuarantee(formData: FormData) {
  try {
    const perm = await requireModulePermission(undefined, "CONTRACTS", "UPDATE", "CON_MANAGE_VARIATIONS");
    if (!perm.allowed) {
      return { success: false, error: perm.message };
    }

    const validation = validateFormData(ExtendBankGuaranteeSchema, formData);
    if (!validation.success) {
      return { success: false, error: validation.error };
    }

    const { id, newExpiryDate: newExpiryDateStr, riderReference, reason } = validation.data;

    const current = await prisma.bankGuarantee.findUnique({
      where: { id },
      include: { contract: true },
    });

    if (!current) {
      return { success: false, error: "Bank Guarantee record not found." };
    }

    if (current.contract?.projectId) {
      const access = await requireProjectTaskAccess(perm.userId || "", current.contract.projectId, "VIEW_FINANCIALS");
      if (!access.allowed) {
        return { success: false, error: access.message || "Access Restricted: You lack VIEW_FINANCIALS clearance for this project." };
      }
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

    await prisma.auditLog.create({
      data: {
        action: "EXTEND_BANK_GUARANTEE",
        entity: "BankGuarantee",
        entityId: id,
        changes: {
          guaranteeNo: current.guaranteeNo,
          previousExpiryDate: current.expiryDate,
          newExpiryDate,
          riderReference,
        },
      },
    });

    revalidatePath("/contracts");
    revalidatePath("/contracts/guarantees");
    revalidatePath("/analytics");
    return { success: true };
  } catch (error: any) {
    console.error("Error extending bank guarantee:", error);
    return { success: false, error: error.message || "Failed to extend validity" };
  }
}

export async function releaseBankGuarantee(id: string, dischargeReason?: string) {
  try {
    const perm = await requireModulePermission(undefined, "CONTRACTS", "UPDATE", "CON_MANAGE_VARIATIONS");
    if (!perm.allowed) {
      return { success: false, error: perm.message };
    }

    if (!id || typeof id !== "string") {
      return { success: false, error: "Valid Bank Guarantee ID is required." };
    }

    const current = await prisma.bankGuarantee.findUnique({
      where: { id },
      include: { contract: true },
    });

    if (!current) {
      return { success: false, error: "Bank Guarantee record not found." };
    }

    if (current.contract?.projectId) {
      const access = await requireProjectTaskAccess(perm.userId || "", current.contract.projectId, "VIEW_FINANCIALS");
      if (!access.allowed) {
        return { success: false, error: access.message || "Access Restricted: You lack VIEW_FINANCIALS clearance for this project." };
      }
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

    await prisma.auditLog.create({
      data: {
        action: "RELEASE_BANK_GUARANTEE",
        entity: "BankGuarantee",
        entityId: id,
        changes: {
          guaranteeNo: current.guaranteeNo,
          dischargeReason,
        },
      },
    });

    revalidatePath("/contracts");
    revalidatePath("/contracts/guarantees");
    revalidatePath("/analytics");
    return { success: true };
  } catch (error: any) {
    console.error("Error releasing bank guarantee:", error);
    return { success: false, error: error.message || "Failed to release guarantee" };
  }
}

export async function deleteBankGuarantee(id: string) {
  try {
    const perm = await requireModulePermission(undefined, "CONTRACTS", "DELETE", "CON_MANAGE_VARIATIONS");
    if (!perm.allowed) {
      return { success: false, error: perm.message };
    }

    if (!id || typeof id !== "string") {
      return { success: false, error: "Valid Bank Guarantee ID is required." };
    }

    const current = await prisma.bankGuarantee.findUnique({
      where: { id },
      include: { contract: true },
    });

    if (!current) {
      return { success: false, error: "Bank Guarantee record not found." };
    }

    if (current.contract?.projectId) {
      const access = await requireProjectTaskAccess(perm.userId || "", current.contract.projectId, "VIEW_FINANCIALS");
      if (!access.allowed) {
        return { success: false, error: access.message || "Access Restricted: You lack VIEW_FINANCIALS clearance for this project." };
      }
    }

    await prisma.bankGuarantee.delete({
      where: { id },
    });

    await prisma.auditLog.create({
      data: {
        action: "DELETE_BANK_GUARANTEE",
        entity: "BankGuarantee",
        entityId: id,
        changes: {
          guaranteeNo: current.guaranteeNo,
          guaranteeType: current.guaranteeType,
          amount: Number(current.amount),
        },
      },
    });

    revalidatePath("/contracts");
    revalidatePath("/contracts/guarantees");
    revalidatePath("/analytics");
    return { success: true };
  } catch (error: any) {
    console.error("Error deleting bank guarantee:", error);
    return { success: false, error: error.message || "Failed to delete guarantee record" };
  }
}

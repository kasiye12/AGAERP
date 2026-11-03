"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { requireModulePermission } from "@/lib/permissions";
import { requireProjectTaskAccess } from "@/lib/projectAccess";

export async function getNextReleaseCertificateNumber() {
  try {
    const count = await prisma.retentionReleaseCertificate.count();
    return `RET-REL/2026/${String(count + 1).padStart(3, "0")}`;
  } catch (error) {
    console.error("Error generating release certificate number:", error);
    return `RET-REL/2026/001`;
  }
}

export async function getNextRetentionAccountNumber(subcontractorName: string) {
  try {
    const prefix = subcontractorName.slice(0, 3).toUpperCase().replace(/[^A-Z]/g, "SUB");
    const count = await prisma.subcontractorRetentionAccount.count();
    return `RET-${prefix}-${String(count + 1).padStart(3, "0")}`;
  } catch (error) {
    console.error("Error generating retention account number:", error);
    return `RET-ACC-2026-001`;
  }
}

export async function createRetentionAccount(formData: {
  subContractorId: string;
  projectId: string;
  subcontractSum: number;
  retentionRate?: number;
  dlpDurationMonths?: number;
}) {
  try {
    const perm = await requireModulePermission(undefined, "CONTRACTS", "CREATE", "CON_MANAGE_VARIATIONS");
    if (!perm.allowed) {
      return { success: false, error: perm.message || "Permission Denied: Unauthorized to create retention accounts." };
    }
    const access = await requireProjectTaskAccess(perm.userId || "", formData.projectId, "SUBCONTRACTORS");
    if (!access.allowed) {
      return { success: false, error: access.message || "Access Restricted: You lack SUBCONTRACTORS clearance for this project." };
    }

    const sub = await prisma.subContractor.findUnique({
      where: { id: formData.subContractorId },
    });
    if (!sub) return { success: false, error: "Subcontractor not found." };

    const rate = formData.retentionRate || 5.0;
    const ceiling = (formData.subcontractSum * rate) / 100;
    const accountNo = await getNextRetentionAccountNumber(sub.name);

    const account = await prisma.subcontractorRetentionAccount.create({
      data: {
        accountNo,
        subContractorId: formData.subContractorId,
        projectId: formData.projectId,
        subcontractSum: formData.subcontractSum,
        retentionRate: rate,
        retentionCeiling: ceiling,
        totalWithheld: 0.0,
        totalReleased: 0.0,
        currentBalance: 0.0,
        bankGuaranteeSecured: 0.0,
        dlpDurationMonths: formData.dlpDurationMonths || 12,
        status: "HOLDING",
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "CREATE",
        entity: "SubcontractorRetentionAccount",
        entityId: account.id,
        changes: {
          summary: `Created Retention Escrow Account ${accountNo} for ${sub.name} (Ceiling: ${ceiling.toLocaleString()} ETB @ ${rate}%).`,
          subcontractSum: formData.subcontractSum,
          ceiling,
        },
      },
    });

    revalidatePath("/contracts/retention");
    return { success: true, account };
  } catch (error: any) {
    console.error("Error creating retention account:", error);
    return { success: false, error: error.message || "Failed to create retention account." };
  }
}

export async function recordRetentionWithholding(formData: {
  accountId: string;
  amount: number;
  ipcRef?: string;
}) {
  try {
    const perm = await requireModulePermission(undefined, "CONTRACTS", "UPDATE", "CON_MANAGE_VARIATIONS");
    if (!perm.allowed) {
      return { success: false, error: perm.message || "Permission Denied: Unauthorized to record retention withholding." };
    }
    const account = await prisma.subcontractorRetentionAccount.findUnique({
      where: { id: formData.accountId },
      include: { subContractor: true },
    });
    if (!account) return { success: false, error: "Retention account not found." };

    const access = await requireProjectTaskAccess(perm.userId || "", account.projectId, "SUBCONTRACTORS");
    if (!access.allowed) {
      return { success: false, error: access.message || "Access Restricted: You lack SUBCONTRACTORS clearance for this project." };
    }

    const updated = await prisma.$transaction(async (tx) => {
      const acc = await tx.subcontractorRetentionAccount.update({
        where: { id: formData.accountId },
        data: {
          totalWithheld: { increment: formData.amount },
          currentBalance: { increment: formData.amount },
        },
      });

      await tx.auditLog.create({
        data: {
          action: "UPDATE",
          entity: "SubcontractorRetentionAccount",
          entityId: acc.id,
          changes: {
            summary: `Accumulated ${formData.amount.toLocaleString()} ETB retention withholding from ${formData.ipcRef || "IPC"}. Total balance: ${Number(acc.currentBalance).toLocaleString()} ETB.`,
            amount: formData.amount,
            ipcRef: formData.ipcRef || "IPC",
          },
        },
      });

      return acc;
    });

    revalidatePath("/contracts/retention");
    return { success: true, account: updated };
  } catch (error: any) {
    console.error("Error recording retention withholding:", error);
    return { success: false, error: error.message || "Failed to record withholding." };
  }
}

export async function issueRetentionReleaseCertificate(formData: {
  retentionAccountId: string;
  releaseType: string; // TRANCHE_1_TOC, TRANCHE_2_DLC, BG_SUBSTITUTION, AD_HOC_PARTIAL
  amountReleased: number;
  completionCertRef?: string;
  disbursementMethod?: string;
  preparedBy: string;
  verifiedBy?: string;
  approvedBy?: string;
  generatePaymentVoucher?: boolean;
  remarks?: string;
}) {
  try {
    const perm = await requireModulePermission(undefined, "CONTRACTS", "CREATE", "CON_MANAGE_VARIATIONS");
    if (!perm.allowed) {
      return { success: false, error: perm.message || "Permission Denied: Unauthorized to issue retention release certificate." };
    }
    const account = await prisma.subcontractorRetentionAccount.findUnique({
      where: { id: formData.retentionAccountId },
      include: { subContractor: true, project: true },
    });

    if (!account) {
      return { success: false, error: "Retention account not found." };
    }

    const access = await requireProjectTaskAccess(perm.userId || "", account.projectId, "SUBCONTRACTORS");
    if (!access.allowed) {
      return { success: false, error: access.message || "Access Restricted: You lack SUBCONTRACTORS clearance for this project." };
    }

    const currentBal = Number(account.currentBalance);
    if (formData.releaseType !== "BG_SUBSTITUTION" && formData.amountReleased > currentBal) {
      return {
        success: false,
        error: `Requested release of ${formData.amountReleased.toLocaleString()} ETB exceeds current escrow balance of ${currentBal.toLocaleString()} ETB.`,
      };
    }

    const releaseCertNo = await getNextReleaseCertificateNumber();
    const method = formData.disbursementMethod || "BANK_TRANSFER";

    const result = await prisma.$transaction(async (tx) => {
      let linkedPvNo: string | null = null;

      // Optional automatic Payment Voucher (PV-01) integration
      if (formData.generatePaymentVoucher) {
        const pvCount = await tx.paymentVoucher.count();
        linkedPvNo = `PV-2026-${String(pvCount + 201).padStart(4, "0")}`;

        await tx.paymentVoucher.create({
          data: {
            voucherNo: linkedPvNo,
            voucherDate: new Date(),
            voucherDateEth: "ጥቅምት 2019 ዓ.ም",
            payeeType: "SUBCONTRACTOR",
            payeeName: account.subContractor.name,
            payeeTin: account.subContractor.tinNumber || null,
            payeeVatNo: account.subContractor.vatNumber || null,
            bankName: "Commercial Bank of Ethiopia",
            bankAccountNo: "1000849201923",
            paymentMethod: method,
            projectId: account.projectId,
            subContractorId: account.subContractorId,
            description: `Subcontractor Retention Release (${releaseCertNo}) - ${formData.releaseType} under FIDIC Clause 14.9`,
            category: "SUBCONTRACT_WORK",
            grossAmount: formData.amountReleased,
            totalInvoiceAmount: formData.amountReleased,
            netPayable: formData.amountReleased,
            status: "APPROVED",
            preparedBy: formData.preparedBy,
            approvedBy: formData.approvedBy || formData.preparedBy,
          },
        });
      }

      // 1. Create the Retention Release Certificate
      const cert = await tx.retentionReleaseCertificate.create({
        data: {
          releaseCertNo,
          docRef: "OF/AGA/CON/054",
          retentionAccountId: formData.retentionAccountId,
          releaseType: formData.releaseType,
          releaseDate: new Date(),
          amountReleased: formData.amountReleased,
          completionCertRef: formData.completionCertRef || null,
          linkedPaymentVoucherNo: linkedPvNo,
          disbursementMethod: method,
          preparedBy: formData.preparedBy,
          verifiedBy: formData.verifiedBy || null,
          approvedBy: formData.approvedBy || null,
          status: "DISBURSED",
          disbursedDate: new Date(),
          remarks:
            formData.remarks ||
            `Retention disbursement of ${formData.amountReleased.toLocaleString()} ETB under ${formData.releaseType}.`,
        },
      });

      // 2. Update the account balances
      const newBalance = Math.max(0, currentBal - formData.amountReleased);
      let newStatus = account.status;
      if (formData.releaseType === "BG_SUBSTITUTION") {
        newStatus = "BG_SUBSTITUTED";
      } else if (formData.releaseType === "TRANCHE_1_TOC") {
        newStatus = "TRANCHE_1_RELEASED";
      } else if (newBalance === 0 || formData.releaseType === "TRANCHE_2_DLC") {
        newStatus = "FULLY_RELEASED";
      }

      const updatedAccount = await tx.subcontractorRetentionAccount.update({
        where: { id: formData.retentionAccountId },
        data: {
          totalReleased: { increment: formData.amountReleased },
          currentBalance: newBalance,
          status: newStatus,
        },
      });

      // 3. Audit log
      await tx.auditLog.create({
        data: {
          action: "CREATE",
          entity: "RetentionReleaseCertificate",
          entityId: cert.id,
          changes: {
            summary: `Issued Retention Release Certificate ${releaseCertNo} for ${formData.amountReleased.toLocaleString()} ETB to ${account.subContractor.name}. Linked PV: ${linkedPvNo || "None"}.`,
            amount: formData.amountReleased,
            releaseType: formData.releaseType,
          },
        },
      });

      return { cert, updatedAccount };
    });

    revalidatePath("/contracts/retention");
    revalidatePath("/finance/payables");
    return { success: true, certificate: result.cert };
  } catch (error: any) {
    console.error("Error issuing retention release certificate:", error);
    return { success: false, error: error.message || "Failed to issue retention release certificate." };
  }
}

export async function registerBankGuarantee(formData: {
  retentionAccountId: string;
  guaranteeNo: string;
  issuingBank: string;
  branchName?: string;
  guaranteeType?: string;
  guaranteeAmount: number;
  issueDate: Date;
  expiryDate: Date;
  claimPeriodDays?: number;
  physicalCopyLocation?: string;
  verifiedBy: string;
  notes?: string;
}) {
  try {
    const perm = await requireModulePermission(undefined, "CONTRACTS", "CREATE", "CON_MANAGE_VARIATIONS");
    if (!perm.allowed) {
      return { success: false, error: perm.message || "Permission Denied: Unauthorized to register bank guarantee." };
    }
    const account = await prisma.subcontractorRetentionAccount.findUnique({
      where: { id: formData.retentionAccountId },
      include: { subContractor: true },
    });
    if (!account) return { success: false, error: "Retention account not found." };

    const access = await requireProjectTaskAccess(perm.userId || "", account.projectId, "SUBCONTRACTORS");
    if (!access.allowed) {
      return { success: false, error: access.message || "Access Restricted: You lack SUBCONTRACTORS clearance for this project." };
    }

    const bg = await prisma.$transaction(async (tx) => {
      const guarantee = await tx.retentionBankGuarantee.create({
        data: {
          guaranteeNo: formData.guaranteeNo,
          retentionAccountId: formData.retentionAccountId,
          issuingBank: formData.issuingBank,
          branchName: formData.branchName || null,
          guaranteeType: formData.guaranteeType || "RETENTION_BOND",
          guaranteeAmount: formData.guaranteeAmount,
          issueDate: formData.issueDate,
          expiryDate: formData.expiryDate,
          claimPeriodDays: formData.claimPeriodDays || 30,
          physicalCopyLocation: formData.physicalCopyLocation || "HQ Central Finance Safe #2",
          status: "ACTIVE",
          verifiedBy: formData.verifiedBy,
          notes: formData.notes || null,
        },
      });

      await tx.subcontractorRetentionAccount.update({
        where: { id: formData.retentionAccountId },
        data: {
          bankGuaranteeSecured: { increment: formData.guaranteeAmount },
        },
      });

      await tx.auditLog.create({
        data: {
          action: "CREATE",
          entity: "RetentionBankGuarantee",
          entityId: guarantee.id,
          changes: {
            summary: `Registered Bank Guarantee ${formData.guaranteeNo} (${formData.guaranteeAmount.toLocaleString()} ETB) from ${formData.issuingBank} for ${account.subContractor.name}.`,
            amount: formData.guaranteeAmount,
            bank: formData.issuingBank,
          },
        },
      });

      return guarantee;
    });

    revalidatePath("/contracts/retention");
    return { success: true, guarantee: bg };
  } catch (error: any) {
    console.error("Error registering bank guarantee:", error);
    return { success: false, error: error.message || "Failed to register bank guarantee." };
  }
}

export async function transitionDLPStatus(formData: {
  accountId: string;
  dlpStatus: string; // ACTIVE_WORKS, DLP_IN_PROGRESS, DLP_EXPIRED_CLEARED
  dlpStartDate?: Date;
  dlpEndDate?: Date;
}) {
  try {
    const perm = await requireModulePermission(undefined, "CONTRACTS", "UPDATE", "CON_MANAGE_VARIATIONS");
    if (!perm.allowed) {
      return { success: false, error: perm.message || "Permission Denied: Unauthorized to update DLP status." };
    }
    const account = await prisma.subcontractorRetentionAccount.findUnique({
      where: { id: formData.accountId },
    });
    if (!account) return { success: false, error: "Retention account not found." };

    const access = await requireProjectTaskAccess(perm.userId || "", account.projectId, "SUBCONTRACTORS");
    if (!access.allowed) {
      return { success: false, error: access.message || "Access Restricted: You lack SUBCONTRACTORS clearance for this project." };
    }

    const updated = await prisma.subcontractorRetentionAccount.update({
      where: { id: formData.accountId },
      data: {
        dlpStatus: formData.dlpStatus,
        dlpStartDate: formData.dlpStartDate || undefined,
        dlpEndDate: formData.dlpEndDate || undefined,
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "UPDATE",
        entity: "SubcontractorRetentionAccount",
        entityId: formData.accountId,
        changes: {
          summary: `Updated Defects Liability Period (DLP) status to ${formData.dlpStatus}.`,
          dlpStatus: formData.dlpStatus,
        },
      },
    });

    revalidatePath("/contracts/retention");
    return { success: true, account: updated };
  } catch (error: any) {
    console.error("Error updating DLP status:", error);
    return { success: false, error: error.message || "Failed to update DLP status." };
  }
}

export async function deleteRetentionAccount(id: string) {
  try {
    const perm = await requireModulePermission(undefined, "CONTRACTS", "DELETE", "CON_MANAGE_VARIATIONS");
    if (!perm.allowed) {
      return { success: false, error: perm.message || "Permission Denied: Unauthorized to delete retention account." };
    }
    const account = await prisma.subcontractorRetentionAccount.findUnique({
      where: { id },
      include: {
        releases: true,
        bankGuarantees: true,
      },
    });

    if (!account) {
      return { success: false, error: "Retention account not found." };
    }

    const access = await requireProjectTaskAccess(perm.userId || "", account.projectId, "SUBCONTRACTORS");
    if (!access.allowed) {
      return { success: false, error: access.message || "Access Restricted: You lack SUBCONTRACTORS clearance for this project." };
    }

    if (Number(account.totalWithheld) > 0 || account.releases.length > 0 || account.bankGuarantees.length > 0) {
      return {
        success: false,
        error: "Cannot delete retention account with accumulated withholdings, release certificates, or active bank guarantees.",
      };
    }

    await prisma.subcontractorRetentionAccount.delete({
      where: { id },
    });

    await prisma.auditLog.create({
      data: {
        action: "DELETE",
        entity: "SubcontractorRetentionAccount",
        entityId: id,
        changes: {
          summary: `Deleted retention account ${account.accountNo}.`,
        },
      },
    });

    revalidatePath("/contracts/retention");
    return { success: true };
  } catch (error: any) {
    console.error("Error deleting retention account:", error);
    return { success: false, error: error.message || "Failed to delete retention account." };
  }
}

export async function deleteRetentionReleaseCertificate(id: string) {
  try {
    const perm = await requireModulePermission(undefined, "CONTRACTS", "DELETE", "CON_MANAGE_VARIATIONS");
    if (!perm.allowed) {
      return { success: false, error: perm.message || "Permission Denied: Unauthorized to delete release certificate." };
    }
    const cert = await prisma.retentionReleaseCertificate.findUnique({
      where: { id },
      include: { retentionAccount: true },
    });

    if (!cert) {
      return { success: false, error: "Release certificate not found." };
    }

    const access = await requireProjectTaskAccess(perm.userId || "", cert.retentionAccount.projectId, "SUBCONTRACTORS");
    if (!access.allowed) {
      return { success: false, error: access.message || "Access Restricted: You lack SUBCONTRACTORS clearance for this project." };
    }

    await prisma.$transaction(async (tx) => {
      // Revert released amount back to account balance
      await tx.subcontractorRetentionAccount.update({
        where: { id: cert.retentionAccountId },
        data: {
          totalReleased: { decrement: cert.amountReleased },
          currentBalance: { increment: cert.amountReleased },
          status: "HOLDING",
        },
      });

      // If linked payment voucher exists, delete it
      if (cert.linkedPaymentVoucherNo) {
        await tx.paymentVoucher.deleteMany({
          where: { voucherNo: cert.linkedPaymentVoucherNo },
        });
      }

      await tx.retentionReleaseCertificate.delete({
        where: { id },
      });

      await tx.auditLog.create({
        data: {
          action: "DELETE",
          entity: "RetentionReleaseCertificate",
          entityId: id,
          changes: {
            summary: `Deleted retention release certificate ${cert.releaseCertNo} and restored ${Number(cert.amountReleased).toLocaleString()} ETB to escrow.`,
          },
        },
      });
    });

    revalidatePath("/contracts/retention");
    revalidatePath("/finance/payables");
    return { success: true };
  } catch (error: any) {
    console.error("Error deleting release certificate:", error);
    return { success: false, error: error.message || "Failed to delete release certificate." };
  }
}

export async function deleteRetentionBankGuarantee(id: string) {
  try {
    const perm = await requireModulePermission(undefined, "CONTRACTS", "DELETE", "CON_MANAGE_VARIATIONS");
    if (!perm.allowed) {
      return { success: false, error: perm.message || "Permission Denied: Unauthorized to delete bank guarantee." };
    }
    const bg = await prisma.retentionBankGuarantee.findUnique({
      where: { id },
      include: { retentionAccount: true },
    });

    if (!bg) {
      return { success: false, error: "Bank guarantee not found." };
    }

    const access = await requireProjectTaskAccess(perm.userId || "", bg.retentionAccount.projectId, "SUBCONTRACTORS");
    if (!access.allowed) {
      return { success: false, error: access.message || "Access Restricted: You lack SUBCONTRACTORS clearance for this project." };
    }

    await prisma.$transaction(async (tx) => {
      await tx.subcontractorRetentionAccount.update({
        where: { id: bg.retentionAccountId },
        data: {
          bankGuaranteeSecured: { decrement: bg.guaranteeAmount },
        },
      });

      await tx.retentionBankGuarantee.delete({
        where: { id },
      });

      await tx.auditLog.create({
        data: {
          action: "DELETE",
          entity: "RetentionBankGuarantee",
          entityId: id,
          changes: {
            summary: `Deleted retention bank guarantee ${bg.guaranteeNo} (${Number(bg.guaranteeAmount).toLocaleString()} ETB).`,
          },
        },
      });
    });

    revalidatePath("/contracts/retention");
    return { success: true };
  } catch (error: any) {
    console.error("Error deleting retention bank guarantee:", error);
    return { success: false, error: error.message || "Failed to delete bank guarantee." };
  }
}

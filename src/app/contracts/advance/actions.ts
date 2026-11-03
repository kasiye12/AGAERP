"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { requireModulePermission } from "@/lib/permissions";
import { requireProjectTaskAccess } from "@/lib/projectAccess";

export async function getNextRecoveryNumber() {
  try {
    const count = await prisma.advanceAmortizationRecovery.count();
    return `ADV-REC/2026/${String(count + 1).padStart(3, "0")}`;
  } catch (error) {
    console.error("Error generating recovery number:", error);
    return `ADV-REC/2026/001`;
  }
}

export async function getNextAdvanceAccountNumber(subcontractorName: string) {
  try {
    const prefix = subcontractorName.slice(0, 3).toUpperCase().replace(/[^A-Z]/g, "SUB");
    const count = await prisma.subcontractorAdvanceAccount.count();
    return `ADV-${prefix}-${String(count + 1).padStart(3, "0")}`;
  } catch (error) {
    console.error("Error generating advance account number:", error);
    return `ADV-ACC-2026-001`;
  }
}

export async function getNextReductionCertNumber() {
  try {
    const count = await prisma.advanceAmortizationRecovery.count({
      where: { guaranteeReductionRef: { not: null } },
    });
    return `APG-RED/2026/${String(count + 1).padStart(3, "0")}`;
  } catch (error) {
    console.error("Error generating reduction cert number:", error);
    return `APG-RED/2026/001`;
  }
}

export async function createAdvanceAccount(formData: {
  subContractorId: string;
  projectId: string;
  contractAgreementRef?: string;
  subcontractSum: number;
  advanceRate?: number;
  totalAdvanceDisbursed?: number;
  amortizationRate?: number;
  paymentVoucherRef?: string;
  disbursementDate?: Date;
  notes?: string;
}) {
  try {
    const perm = await requireModulePermission(undefined, "CONTRACTS", "CREATE", "CON_MANAGE_VARIATIONS");
    if (!perm.allowed) {
      return { success: false, error: perm.message || "Permission Denied: Unauthorized to create advance accounts." };
    }
    const access = await requireProjectTaskAccess(perm.userId || "", formData.projectId, "SUBCONTRACTORS");
    if (!access.allowed) {
      return { success: false, error: access.message || "Access Restricted: You lack SUBCONTRACTORS clearance for this project." };
    }

    const sub = await prisma.subContractor.findUnique({
      where: { id: formData.subContractorId },
    });
    if (!sub) return { success: false, error: "Subcontractor not found." };

    const project = await prisma.project.findUnique({
      where: { id: formData.projectId },
    });
    if (!project) return { success: false, error: "Project not found." };

    const advRate = formData.advanceRate || 20.0;
    const amortRate = formData.amortizationRate || 20.0;
    const disbursed =
      formData.totalAdvanceDisbursed !== undefined && formData.totalAdvanceDisbursed > 0
        ? formData.totalAdvanceDisbursed
        : (formData.subcontractSum * advRate) / 100;

    const accountNo = await getNextAdvanceAccountNumber(sub.name);

    const account = await prisma.subcontractorAdvanceAccount.create({
      data: {
        advanceAccountNo: accountNo,
        subContractorId: formData.subContractorId,
        projectId: formData.projectId,
        contractAgreementRef: formData.contractAgreementRef || sub.agreementNo || null,
        subcontractSum: formData.subcontractSum,
        advanceRate: advRate,
        totalAdvanceDisbursed: disbursed,
        disbursementDate: formData.disbursementDate || new Date(),
        paymentVoucherRef: formData.paymentVoucherRef || null,
        amortizationRate: amortRate,
        cumulativeAmortized: 0.0,
        unamortizedBalance: disbursed,
        status: "ACTIVE_DISBURSED",
        notes: formData.notes || null,
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "CREATE",
        entity: "SubcontractorAdvanceAccount",
        entityId: account.id,
        changes: {
          summary: `Created Advance Account ${accountNo} for ${sub.name} (Disbursed: ${disbursed.toLocaleString()} ETB @ ${advRate}%).`,
          subcontractSum: formData.subcontractSum,
          totalAdvanceDisbursed: disbursed,
          amortizationRate: amortRate,
        },
      },
    });

    revalidatePath("/contracts/advance");
    return { success: true, account };
  } catch (error: any) {
    console.error("Error creating advance account:", error);
    return { success: false, error: error.message || "Failed to create advance account." };
  }
}

export async function recordAmortizationRecovery(formData: {
  advanceAccountId: string;
  ipcReference: string;
  ipcGrossCertified: number;
  amortizationRateApplied?: number;
  preparedBy: string;
  verifiedBy?: string;
  approvedBy?: string;
  remarks?: string;
}) {
  try {
    const perm = await requireModulePermission(undefined, "CONTRACTS", "CREATE", "CON_MANAGE_VARIATIONS");
    if (!perm.allowed) {
      return { success: false, error: perm.message || "Permission Denied: Unauthorized to record advance amortization." };
    }
    const account = await prisma.subcontractorAdvanceAccount.findUnique({
      where: { id: formData.advanceAccountId },
      include: {
        subContractor: true,
        project: true,
        bankGuarantees: { where: { status: { in: ["ACTIVE", "REDUCED"] } } },
      },
    });

    if (!account) return { success: false, error: "Advance account not found." };

    const access = await requireProjectTaskAccess(perm.userId || "", account.projectId, "SUBCONTRACTORS");
    if (!access.allowed) {
      return { success: false, error: access.message || "Access Restricted: You lack SUBCONTRACTORS clearance for this project." };
    }

    const currentUnamortized = Number(account.unamortizedBalance);
    if (currentUnamortized <= 0) {
      return { success: false, error: "Advance payment is already 100% amortized and recovered." };
    }

    const rate = formData.amortizationRateApplied || Number(account.amortizationRate) || 20.0;
    const computedRecovery = (formData.ipcGrossCertified * rate) / 100;
    const actualRecovery = Math.min(computedRecovery, currentUnamortized);
    const balanceAfter = Math.max(0, currentUnamortized - actualRecovery);

    const recoveryRef = await getNextRecoveryNumber();
    const reductionCertRef = await getNextReductionCertNumber();

    const result = await prisma.$transaction(async (tx) => {
      // 1. Create Amortization Recovery Record
      const recovery = await tx.advanceAmortizationRecovery.create({
        data: {
          recoveryRef,
          docRef: "OF/AGA/CON/055",
          advanceAccountId: formData.advanceAccountId,
          ipcReference: formData.ipcReference,
          ipcGrossCertified: formData.ipcGrossCertified,
          amortizationRateApplied: rate,
          recoveryAmount: actualRecovery,
          balanceBefore: currentUnamortized,
          balanceAfter,
          recoveryDate: new Date(),
          guaranteeReductionRef: reductionCertRef,
          preparedBy: formData.preparedBy,
          verifiedBy: formData.verifiedBy || null,
          approvedBy: formData.approvedBy || null,
          status: "CERTIFIED",
          remarks:
            formData.remarks ||
            `Amortization deduction of ${actualRecovery.toLocaleString()} ETB (${rate}%) from gross IPC ${formData.ipcReference}.`,
        },
      });

      // 2. Update Advance Account Balances and Status
      const newStatus = balanceAfter === 0 ? "FULLY_RECOVERED" : "AMORTIZING";
      const updatedAccount = await tx.subcontractorAdvanceAccount.update({
        where: { id: formData.advanceAccountId },
        data: {
          cumulativeAmortized: { increment: actualRecovery },
          unamortizedBalance: balanceAfter,
          status: newStatus,
        },
      });

      // 3. Progressively reduce linked Advance Payment Guarantee (APG) if available
      if (account.bankGuarantees && account.bankGuarantees.length > 0) {
        const activeBg = account.bankGuarantees[0];
        const newBgAmount = Math.max(0, Number(activeBg.currentGuaranteeAmount) - actualRecovery);
        const bgStatus = newBgAmount === 0 ? "DISCHARGED" : "REDUCED";

        await tx.advanceBankGuarantee.update({
          where: { id: activeBg.id },
          data: {
            currentGuaranteeAmount: newBgAmount,
            cumulativeReduction: { increment: actualRecovery },
            reductionCertRef,
            status: bgStatus,
          },
        });
      }

      // 4. Update Subcontractor Master recoveredAdvance cache
      await tx.subContractor.update({
        where: { id: account.subContractorId },
        data: {
          recoveredAdvance: { increment: actualRecovery },
        },
      });

      // 5. Audit Log
      await tx.auditLog.create({
        data: {
          action: "CREATE",
          entity: "AdvanceAmortizationRecovery",
          entityId: recovery.id,
          changes: {
            summary: `Certified Advance Recovery ${recoveryRef} (${actualRecovery.toLocaleString()} ETB) from ${formData.ipcReference} for ${account.subContractor.name}. Remaining balance: ${balanceAfter.toLocaleString()} ETB.`,
            recoveryAmount: actualRecovery,
            balanceAfter,
            ipcReference: formData.ipcReference,
            reductionCertRef,
          },
        },
      });

      return { recovery, updatedAccount };
    });

    revalidatePath("/contracts/advance");
    revalidatePath("/contracts");
    return { success: true, recovery: result.recovery };
  } catch (error: any) {
    console.error("Error recording amortization recovery:", error);
    return { success: false, error: error.message || "Failed to record amortization recovery." };
  }
}

export async function registerAdvanceGuarantee(formData: {
  advanceAccountId: string;
  guaranteeNo: string;
  issuingBank: string;
  branchName?: string;
  guaranteeType?: string;
  initialGuaranteeAmount: number;
  issueDate: Date;
  expiryDate: Date;
  physicalCopyLocation?: string;
  verifiedBy: string;
  notes?: string;
}) {
  try {
    const perm = await requireModulePermission(undefined, "CONTRACTS", "CREATE", "CON_MANAGE_VARIATIONS");
    if (!perm.allowed) {
      return { success: false, error: perm.message || "Permission Denied: Unauthorized to register advance guarantees." };
    }
    const account = await prisma.subcontractorAdvanceAccount.findUnique({
      where: { id: formData.advanceAccountId },
      include: { subContractor: true },
    });
    if (!account) return { success: false, error: "Advance account not found." };

    const access = await requireProjectTaskAccess(perm.userId || "", account.projectId, "SUBCONTRACTORS");
    if (!access.allowed) {
      return { success: false, error: access.message || "Access Restricted: You lack SUBCONTRACTORS clearance for this project." };
    }

    const bg = await prisma.$transaction(async (tx) => {
      const guarantee = await tx.advanceBankGuarantee.create({
        data: {
          guaranteeNo: formData.guaranteeNo,
          advanceAccountId: formData.advanceAccountId,
          issuingBank: formData.issuingBank,
          branchName: formData.branchName || null,
          guaranteeType: formData.guaranteeType || "ADVANCE_PAYMENT_GUARANTEE",
          initialGuaranteeAmount: formData.initialGuaranteeAmount,
          currentGuaranteeAmount: formData.initialGuaranteeAmount,
          cumulativeReduction: 0.0,
          issueDate: formData.issueDate,
          expiryDate: formData.expiryDate,
          physicalCopyLocation: formData.physicalCopyLocation || "HQ Central Finance Vault Safe #01",
          status: "ACTIVE",
          verifiedBy: formData.verifiedBy,
          notes: formData.notes || null,
        },
      });

      await tx.auditLog.create({
        data: {
          action: "CREATE",
          entity: "AdvanceBankGuarantee",
          entityId: guarantee.id,
          changes: {
            summary: `Registered Advance Payment Guarantee ${formData.guaranteeNo} (${formData.initialGuaranteeAmount.toLocaleString()} ETB) from ${formData.issuingBank} for ${account.subContractor.name}.`,
            amount: formData.initialGuaranteeAmount,
            bank: formData.issuingBank,
          },
        },
      });

      return guarantee;
    });

    revalidatePath("/contracts/advance");
    return { success: true, guarantee: bg };
  } catch (error: any) {
    console.error("Error registering advance guarantee:", error);
    return { success: false, error: error.message || "Failed to register advance guarantee." };
  }
}

export async function issueGuaranteeReductionCertificate(formData: {
  guaranteeId: string;
  reductionAmount: number;
  reductionCertRef?: string;
  authorizedBy: string;
  notes?: string;
}) {
  try {
    const perm = await requireModulePermission(undefined, "CONTRACTS", "UPDATE", "CON_MANAGE_VARIATIONS");
    if (!perm.allowed) {
      return { success: false, error: perm.message || "Permission Denied: Unauthorized to issue reduction certificates." };
    }
    const guarantee = await prisma.advanceBankGuarantee.findUnique({
      where: { id: formData.guaranteeId },
      include: { advanceAccount: { include: { subContractor: true } } },
    });
    if (!guarantee) return { success: false, error: "Advance guarantee not found." };

    const access = await requireProjectTaskAccess(perm.userId || "", guarantee.advanceAccount.projectId, "SUBCONTRACTORS");
    if (!access.allowed) {
      return { success: false, error: access.message || "Access Restricted: You lack SUBCONTRACTORS clearance for this project." };
    }

    const currentAmount = Number(guarantee.currentGuaranteeAmount);
    if (formData.reductionAmount > currentAmount) {
      return {
        success: false,
        error: `Reduction amount (${formData.reductionAmount.toLocaleString()} ETB) exceeds active guarantee sum of ${currentAmount.toLocaleString()} ETB.`,
      };
    }

    const certRef = formData.reductionCertRef || (await getNextReductionCertNumber());
    const newAmount = Math.max(0, currentAmount - formData.reductionAmount);
    const newStatus = newAmount === 0 ? "DISCHARGED" : "REDUCED";

    const updated = await prisma.$transaction(async (tx) => {
      const g = await tx.advanceBankGuarantee.update({
        where: { id: formData.guaranteeId },
        data: {
          currentGuaranteeAmount: newAmount,
          cumulativeReduction: { increment: formData.reductionAmount },
          reductionCertRef: certRef,
          status: newStatus,
        },
      });

      await tx.auditLog.create({
        data: {
          action: "UPDATE",
          entity: "AdvanceBankGuarantee",
          entityId: g.id,
          changes: {
            summary: `Endorsed Guarantee Reduction Cert ${certRef}: Reduced ${formData.reductionAmount.toLocaleString()} ETB. New active bond sum: ${newAmount.toLocaleString()} ETB (${newStatus}).`,
            reductionAmount: formData.reductionAmount,
            newAmount,
            authorizedBy: formData.authorizedBy,
          },
        },
      });

      return g;
    });

    revalidatePath("/contracts/advance");
    return { success: true, guarantee: updated };
  } catch (error: any) {
    console.error("Error issuing guarantee reduction certificate:", error);
    return { success: false, error: error.message || "Failed to issue reduction certificate." };
  }
}

export async function deleteAdvanceAccount(id: string) {
  try {
    const perm = await requireModulePermission(undefined, "CONTRACTS", "DELETE", "CON_MANAGE_VARIATIONS");
    if (!perm.allowed) {
      return { success: false, error: perm.message || "Permission Denied: Unauthorized to delete advance account." };
    }
    const account = await prisma.subcontractorAdvanceAccount.findUnique({
      where: { id },
      include: {
        recoveries: true,
        bankGuarantees: true,
      },
    });

    if (!account) {
      return { success: false, error: "Advance account not found." };
    }

    const access = await requireProjectTaskAccess(perm.userId || "", account.projectId, "SUBCONTRACTORS");
    if (!access.allowed) {
      return { success: false, error: access.message || "Access Restricted: You lack SUBCONTRACTORS clearance for this project." };
    }

    if (Number(account.cumulativeAmortized) > 0 || account.recoveries.length > 0 || account.bankGuarantees.length > 0) {
      return {
        success: false,
        error: "Cannot delete advance account with recorded amortization recoveries or active bank guarantees.",
      };
    }

    await prisma.subcontractorAdvanceAccount.delete({
      where: { id },
    });

    await prisma.auditLog.create({
      data: {
        action: "DELETE",
        entity: "SubcontractorAdvanceAccount",
        entityId: id,
        changes: {
          summary: `Deleted advance account ${account.advanceAccountNo}.`,
        },
      },
    });

    revalidatePath("/contracts/advance");
    return { success: true };
  } catch (error: any) {
    console.error("Error deleting advance account:", error);
    return { success: false, error: error.message || "Failed to delete advance account." };
  }
}

export async function deleteAmortizationRecovery(id: string) {
  try {
    const perm = await requireModulePermission(undefined, "CONTRACTS", "DELETE", "CON_MANAGE_VARIATIONS");
    if (!perm.allowed) {
      return { success: false, error: perm.message || "Permission Denied: Unauthorized to delete amortization recovery." };
    }
    const rec = await prisma.advanceAmortizationRecovery.findUnique({
      where: { id },
      include: {
        advanceAccount: {
          include: { bankGuarantees: true },
        },
      },
    });

    if (!rec) {
      return { success: false, error: "Amortization recovery record not found." };
    }

    const access = await requireProjectTaskAccess(perm.userId || "", rec.advanceAccount.projectId, "SUBCONTRACTORS");
    if (!access.allowed) {
      return { success: false, error: access.message || "Access Restricted: You lack SUBCONTRACTORS clearance for this project." };
    }

    const recAmount = Number(rec.recoveryAmount);

    await prisma.$transaction(async (tx) => {
      // 1. Revert Advance Account Balances and Status
      const currentUnamortized = Number(rec.advanceAccount.unamortizedBalance);
      const newUnamortized = currentUnamortized + recAmount;
      const newCumulative = Math.max(0, Number(rec.advanceAccount.cumulativeAmortized) - recAmount);
      const newStatus = newCumulative === 0 ? "ACTIVE_DISBURSED" : "AMORTIZING";

      await tx.subcontractorAdvanceAccount.update({
        where: { id: rec.advanceAccountId },
        data: {
          cumulativeAmortized: newCumulative,
          unamortizedBalance: newUnamortized,
          status: newStatus,
        },
      });

      // 2. Revert Subcontractor Master recoveredAdvance cache
      await tx.subContractor.update({
        where: { id: rec.advanceAccount.subContractorId },
        data: {
          recoveredAdvance: { decrement: recAmount },
        },
      });

      // 3. Revert Bank Guarantee Reduction if applicable
      if (rec.advanceAccount.bankGuarantees && rec.advanceAccount.bankGuarantees.length > 0) {
        const activeBg = rec.advanceAccount.bankGuarantees[0];
        await tx.advanceBankGuarantee.update({
          where: { id: activeBg.id },
          data: {
            currentGuaranteeAmount: { increment: recAmount },
            cumulativeReduction: { decrement: recAmount },
            status: "ACTIVE",
          },
        });
      }

      // 4. Delete the recovery
      await tx.advanceAmortizationRecovery.delete({
        where: { id },
      });

      // 5. Audit Log
      await tx.auditLog.create({
        data: {
          action: "DELETE",
          entity: "AdvanceAmortizationRecovery",
          entityId: id,
          changes: {
            summary: `Deleted advance recovery ${rec.recoveryRef} and restored ${recAmount.toLocaleString()} ETB to unamortized balance.`,
          },
        },
      });
    });

    revalidatePath("/contracts/advance");
    return { success: true };
  } catch (error: any) {
    console.error("Error deleting amortization recovery:", error);
    return { success: false, error: error.message || "Failed to delete amortization recovery." };
  }
}

export async function deleteAdvanceGuarantee(id: string) {
  try {
    const perm = await requireModulePermission(undefined, "CONTRACTS", "DELETE", "CON_MANAGE_VARIATIONS");
    if (!perm.allowed) {
      return { success: false, error: perm.message || "Permission Denied: Unauthorized to delete advance guarantee." };
    }
    const bg = await prisma.advanceBankGuarantee.findUnique({
      where: { id },
      include: { advanceAccount: true },
    });

    if (!bg) {
      return { success: false, error: "Advance bank guarantee not found." };
    }

    const access = await requireProjectTaskAccess(perm.userId || "", bg.advanceAccount.projectId, "SUBCONTRACTORS");
    if (!access.allowed) {
      return { success: false, error: access.message || "Access Restricted: You lack SUBCONTRACTORS clearance for this project." };
    }

    await prisma.advanceBankGuarantee.delete({
      where: { id },
    });

    await prisma.auditLog.create({
      data: {
        action: "DELETE",
        entity: "AdvanceBankGuarantee",
        entityId: id,
        changes: {
          summary: `Deleted advance bank guarantee ${bg.guaranteeNo}.`,
        },
      },
    });

    revalidatePath("/contracts/advance");
    return { success: true };
  } catch (error: any) {
    console.error("Error deleting advance guarantee:", error);
    return { success: false, error: error.message || "Failed to delete advance guarantee." };
  }
}

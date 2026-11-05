"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { requireModulePermission } from "@/lib/permissions";
import { requireProjectTaskAccess } from "@/lib/projectAccess";
import { validateTransactionDatePeriod } from "@/lib/closingManager";
import {
  validateFormData,
  validateInput,
  CreateAccountSchema,
  UpdateAccountSchema,
  PostBalancedJournalSchema,
} from "@/lib/validation";

export async function createAccount(
  formData: FormData
): Promise<{ success: boolean; message?: string }> {
  try {
    const auth = await requireModulePermission(undefined, "FINANCE", "CREATE");
    if (!auth.allowed) {
      return { success: false, message: auth.message || "Unauthorized to create accounts." };
    }

    const validation = validateFormData(CreateAccountSchema, formData);
    if (!validation.success) {
      return { success: false, message: validation.error };
    }
    const { accountCode, accountName, type, initialBalance } = validation.data;

    const existing = await prisma.account.findUnique({
      where: { accountCode },
    });

    if (existing) {
      return {
        success: false,
        message: `Account code "${accountCode}" already exists (${existing.accountName}).`,
      };
    }

    const account = await prisma.account.create({
      data: {
        accountCode,
        accountName,
        type,
        balance: initialBalance || 0.0,
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "CREATE_ACCOUNT",
        entity: "Account",
        entityId: account.id,
        changes: {
          accountCode,
          accountName,
          type,
          initialBalance,
          createdBy: auth.username,
        },
      },
    });

    revalidatePath("/finance/ledger");
    revalidatePath("/finance/statements");
    revalidatePath("/finance");
    return {
      success: true,
      message: `Account "${accountCode} - ${accountName}" created successfully.`,
    };
  } catch (error: any) {
    console.error("Error creating account:", error);
    return {
      success: false,
      message: error.message || "Failed to create account.",
    };
  }
}

export async function updateAccount(
  id: string,
  formData: FormData
): Promise<{ success: boolean; message?: string }> {
  try {
    const auth = await requireModulePermission(undefined, "FINANCE", "UPDATE");
    if (!auth.allowed) {
      return { success: false, message: auth.message || "Unauthorized to update accounts." };
    }

    formData.set("id", id);
    const validation = validateFormData(UpdateAccountSchema, formData);
    if (!validation.success) {
      return { success: false, message: validation.error };
    }
    const { accountCode, accountName, type } = validation.data;

    const existing = await prisma.account.findUnique({
      where: { id },
    });

    if (!existing) {
      return { success: false, message: "Account not found." };
    }

    // Check code collision with other account
    if (accountCode !== existing.accountCode) {
      const duplicateCode = await prisma.account.findUnique({
        where: { accountCode },
      });
      if (duplicateCode) {
        return {
          success: false,
          message: `Account code "${accountCode}" is already in use by "${duplicateCode.accountName}".`,
        };
      }
    }

    const updated = await prisma.account.update({
      where: { id },
      data: {
        accountCode,
        accountName,
        type,
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "UPDATE_ACCOUNT",
        entity: "Account",
        entityId: updated.id,
        changes: {
          previous: {
            accountCode: existing.accountCode,
            accountName: existing.accountName,
            type: existing.type,
          },
          updated: {
            accountCode,
            accountName,
            type,
          },
          updatedBy: auth.username,
        },
      },
    });

    revalidatePath("/finance/ledger");
    revalidatePath("/finance/statements");
    revalidatePath("/finance");
    return {
      success: true,
      message: `Account "${accountCode} - ${accountName}" updated successfully.`,
    };
  } catch (error: any) {
    console.error("Error updating account:", error);
    return {
      success: false,
      message: error.message || "Failed to update account.",
    };
  }
}

export async function deleteAccount(
  id: string
): Promise<{ success: boolean; message?: string }> {
  try {
    const auth = await requireModulePermission(undefined, "FINANCE", "DELETE");
    if (!auth.allowed) {
      return { success: false, message: auth.message || "Unauthorized to delete accounts." };
    }

    const account = await prisma.account.findUnique({
      where: { id },
      include: {
        _count: {
          select: { transactions: true },
        },
      },
    });

    if (!account) {
      return { success: false, message: "Account not found." };
    }

    if (account._count.transactions > 0) {
      return {
        success: false,
        message: `Cannot delete account "${account.accountCode}" because it contains ${account._count.transactions} posted transactions. Under AABE & IFRS audit standards, accounts with transaction history cannot be purged.`,
      };
    }

    if (Math.abs(Number(account.balance)) > 0.001) {
      return {
        success: false,
        message: `Cannot delete account "${account.accountCode}" with a non-zero balance (${Number(account.balance).toLocaleString()} ETB). Please clear the balance with an adjusting journal voucher first.`,
      };
    }

    await prisma.account.delete({
      where: { id },
    });

    await prisma.auditLog.create({
      data: {
        action: "DELETE_ACCOUNT",
        entity: "Account",
        entityId: id,
        changes: {
          accountCode: account.accountCode,
          accountName: account.accountName,
          type: account.type,
          deletedBy: auth.username,
        },
      },
    });

    revalidatePath("/finance/ledger");
    revalidatePath("/finance/statements");
    revalidatePath("/finance");
    return {
      success: true,
      message: `Account "${account.accountCode} - ${account.accountName}" deleted successfully.`,
    };
  } catch (error: any) {
    console.error("Error deleting account:", error);
    return {
      success: false,
      message: error.message || "Failed to delete account.",
    };
  }
}

export async function postBalancedJournal(
  voucherData: {
    reference: string;
    description: string;
    transactionDate: string;
    projectId?: string | null;
    entries: {
      accountId: string;
      type: "DEBIT" | "CREDIT";
      amount: number;
    }[];
  }
): Promise<{ success: boolean; message?: string }> {
  try {
    const auth = await requireModulePermission(undefined, "FINANCE", "CREATE");
    if (!auth.allowed) {
      return { success: false, message: auth.message || "Unauthorized to post journal vouchers." };
    }

    const validation = validateInput(PostBalancedJournalSchema, voucherData);
    if (!validation.success) {
      return { success: false, message: validation.error };
    }
    const { reference, description, transactionDate, projectId, entries } = validation.data;

    if (auth.userId && projectId && projectId !== "NONE") {
      const taskAccess = await requireProjectTaskAccess(auth.userId, projectId, "VIEW_FINANCIALS");
      if (!taskAccess.allowed) {
        return { success: false, message: taskAccess.message };
      }
    }

    const totalDebit = entries
      .filter((e) => e.type === "DEBIT")
      .reduce((sum, e) => sum + Number(e.amount), 0);

    const totalCredit = entries
      .filter((e) => e.type === "CREDIT")
      .reduce((sum, e) => sum + Number(e.amount), 0);

    const txDate = transactionDate ? new Date(transactionDate) : new Date();

    const periodCheck = await validateTransactionDatePeriod(txDate, auth.userId);
    if (!periodCheck.allowed) {
      return { success: false, message: periodCheck.message };
    }

    // Execute in transactional block
    await prisma.$transaction(async (tx) => {
      for (const entry of entries) {
        const account = await tx.account.findUnique({
          where: { id: entry.accountId },
        });

        if (!account) {
          throw new Error(`Account ID ${entry.accountId} not found.`);
        }

        let balanceDelta = 0;
        if (account.type === "ASSET" || account.type === "EXPENSE") {
          balanceDelta = entry.type === "DEBIT" ? entry.amount : -entry.amount;
        } else {
          balanceDelta = entry.type === "CREDIT" ? entry.amount : -entry.amount;
        }

        await tx.transaction.create({
          data: {
            accountId: entry.accountId,
            type: entry.type,
            amount: entry.amount,
            description,
            reference,
            projectId: projectId || null,
            transactionDate: txDate,
          },
        });

        await tx.account.update({
          where: { id: entry.accountId },
          data: {
            balance: {
              increment: balanceDelta,
            },
          },
        });
      }

      await tx.auditLog.create({
        data: {
          action: "POST_BALANCED_JOURNAL",
          entity: "Transaction",
          entityId: reference,
          changes: {
            reference,
            description,
            totalDebit,
            totalCredit,
            linesCount: entries.length,
            postedBy: auth.username,
          },
        },
      });
    });

    revalidatePath("/finance/ledger");
    revalidatePath("/finance/statements");
    revalidatePath("/finance");
    return {
      success: true,
      message: `Journal Voucher "${reference}" posted successfully (${totalDebit.toLocaleString()} ETB).`,
    };
  } catch (error: any) {
    console.error("Error posting balanced journal:", error);
    return {
      success: false,
      message: error.message || "Failed to post balanced journal entry.",
    };
  }
}

export async function deleteJournalVoucher(
  reference: string
): Promise<{ success: boolean; message?: string }> {
  try {
    const auth = await requireModulePermission(undefined, "FINANCE", "DELETE");
    if (!auth.allowed) {
      return { success: false, message: auth.message || "Unauthorized to delete journal vouchers." };
    }

    if (!reference || reference.trim() === "") {
      return { success: false, message: "Valid voucher reference required." };
    }

    const txRecords = await prisma.transaction.findMany({
      where: { reference },
      include: { account: true },
    });

    if (txRecords.length === 0) {
      return { success: false, message: `No transactions found under voucher reference "${reference}".` };
    }

    if (auth.userId) {
      for (const entry of txRecords) {
        if (entry.projectId) {
          const taskAccess = await requireProjectTaskAccess(auth.userId, entry.projectId, "VIEW_FINANCIALS");
          if (!taskAccess.allowed) {
            return { success: false, message: taskAccess.message };
          }
        }
      }
    }

    await prisma.$transaction(async (tx) => {
      // Revert account balances
      for (const entry of txRecords) {
        let reverseDelta = 0;
        if (entry.account.type === "ASSET" || entry.account.type === "EXPENSE") {
          reverseDelta = entry.type === "DEBIT" ? -Number(entry.amount) : Number(entry.amount);
        } else {
          reverseDelta = entry.type === "CREDIT" ? -Number(entry.amount) : Number(entry.amount);
        }

        await tx.account.update({
          where: { id: entry.accountId },
          data: {
            balance: {
              increment: reverseDelta,
            },
          },
        });
      }

      // Delete the transactions
      await tx.transaction.deleteMany({
        where: { reference },
      });

      await tx.auditLog.create({
        data: {
          action: "DELETE_JOURNAL_VOUCHER",
          entity: "Transaction",
          entityId: reference,
          changes: {
            reference,
            deletedEntriesCount: txRecords.length,
            deletedBy: auth.username,
          },
        },
      });
    });

    revalidatePath("/finance/ledger");
    revalidatePath("/finance/statements");
    revalidatePath("/finance");
    return {
      success: true,
      message: `Journal Voucher "${reference}" (${txRecords.length} entries) successfully reversed and deleted.`,
    };
  } catch (error: any) {
    console.error("Error deleting journal voucher:", error);
    return {
      success: false,
      message: error.message || "Failed to delete journal voucher.",
    };
  }
}

export async function deleteTransaction(
  id: string
): Promise<{ success: boolean; message?: string }> {
  try {
    const auth = await requireModulePermission(undefined, "FINANCE", "DELETE");
    if (!auth.allowed) {
      return { success: false, message: auth.message || "Unauthorized to delete transactions." };
    }

    const txRecord = await prisma.transaction.findUnique({
      where: { id },
      include: { account: true },
    });

    if (!txRecord) {
      return { success: false, message: "Transaction record not found." };
    }

    if (auth.userId && txRecord.projectId) {
      const taskAccess = await requireProjectTaskAccess(auth.userId, txRecord.projectId, "VIEW_FINANCIALS");
      if (!taskAccess.allowed) {
        return { success: false, message: taskAccess.message };
      }
    }

    await prisma.$transaction(async (tx) => {
      let reverseDelta = 0;
      if (txRecord.account.type === "ASSET" || txRecord.account.type === "EXPENSE") {
        reverseDelta = txRecord.type === "DEBIT" ? -Number(txRecord.amount) : Number(txRecord.amount);
      } else {
        reverseDelta = txRecord.type === "CREDIT" ? -Number(txRecord.amount) : Number(txRecord.amount);
      }

      await tx.account.update({
        where: { id: txRecord.accountId },
        data: {
          balance: {
            increment: reverseDelta,
          },
        },
      });

      await tx.transaction.delete({
        where: { id },
      });

      await tx.auditLog.create({
        data: {
          action: "DELETE_TRANSACTION",
          entity: "Transaction",
          entityId: id,
          changes: {
            reference: txRecord.reference,
            accountId: txRecord.accountId,
            amount: Number(txRecord.amount),
            type: txRecord.type,
            deletedBy: auth.username,
          },
        },
      });
    });

    revalidatePath("/finance/ledger");
    revalidatePath("/finance/statements");
    revalidatePath("/finance");
    return {
      success: true,
      message: "Transaction entry successfully reversed and deleted.",
    };
  } catch (error: any) {
    console.error("Error deleting transaction:", error);
    return {
      success: false,
      message: error.message || "Failed to delete transaction.",
    };
  }
}

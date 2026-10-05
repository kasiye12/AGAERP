"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import {
  validateFormData,
  validateInput,
  CreateAccountSchema,
  PostBalancedJournalSchema,
} from "@/lib/validation";

export async function createAccount(
  formData: FormData
): Promise<{ success: boolean; message?: string }> {
  try {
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
    const validation = validateInput(PostBalancedJournalSchema, voucherData);
    if (!validation.success) {
      return { success: false, message: validation.error };
    }
    const { reference, description, transactionDate, projectId, entries } = validation.data;

    const totalDebit = entries
      .filter((e) => e.type === "DEBIT")
      .reduce((sum, e) => sum + Number(e.amount), 0);

    const totalCredit = entries
      .filter((e) => e.type === "CREDIT")
      .reduce((sum, e) => sum + Number(e.amount), 0);

    const txDate = transactionDate ? new Date(transactionDate) : new Date();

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

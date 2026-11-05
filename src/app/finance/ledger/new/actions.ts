"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { validateFormData, PostJournalEntrySchema } from "@/lib/validation";
import { requireModulePermission } from "@/lib/permissions";
import { requireProjectTaskAccess } from "@/lib/projectAccess";
import { validateTransactionDatePeriod } from "@/lib/closingManager";

export async function postJournalEntry(formData: FormData): Promise<void> {
  const auth = await requireModulePermission(undefined, "FINANCE", "CREATE");
  if (!auth.allowed) {
    throw new Error(auth.message || "Unauthorized to post journal entries.");
  }

  const validation = validateFormData(PostJournalEntrySchema, formData);
  if (!validation.success) {
    throw new Error(validation.error);
  }
  const {
    accountId,
    type,
    amount,
    description,
    reference: rawRef,
    projectId,
    transactionDate: dateStr,
  } = validation.data;

  if (auth.userId && projectId && projectId !== "NONE") {
    const taskAccess = await requireProjectTaskAccess(auth.userId, projectId, "VIEW_FINANCIALS");
    if (!taskAccess.allowed) {
      throw new Error(taskAccess.message || "Access Restricted: You lack VIEW_FINANCIALS clearance for this project.");
    }
  }

  const reference = rawRef || `JV-${Date.now().toString().slice(-5)}`;
  const transactionDate = dateStr ? new Date(dateStr) : new Date();

  const periodCheck = await validateTransactionDatePeriod(transactionDate, auth.userId);
  if (!periodCheck.allowed) {
    throw new Error(periodCheck.message);
  }

  const account = await prisma.account.findUnique({
    where: { id: accountId }
  });

  if (!account) {
    throw new Error("Account not found.");
  }

  // Calculate balance adjustment based on normal account balances
  // Assets & Expenses increase with DEBIT, decrease with CREDIT
  // Liabilities, Equity & Revenue increase with CREDIT, decrease with DEBIT
  let balanceDelta = 0;
  if (account.type === "ASSET" || account.type === "EXPENSE") {
    balanceDelta = type === "DEBIT" ? amount : -amount;
  } else {
    balanceDelta = type === "CREDIT" ? amount : -amount;
  }

  await prisma.$transaction([
    prisma.transaction.create({
      data: {
        accountId,
        type,
        amount,
        description,
        reference,
        projectId,
        transactionDate
      }
    }),
    prisma.account.update({
      where: { id: accountId },
      data: {
        balance: {
          increment: balanceDelta
        }
      }
    })
  ]);

  revalidatePath("/finance");
  revalidatePath("/finance/ledger");
  revalidatePath("/finance/statements");
  redirect("/finance/ledger");
}

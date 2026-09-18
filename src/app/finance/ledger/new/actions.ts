"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

export async function postJournalEntry(formData: FormData): Promise<void> {
  const accountId = formData.get("accountId") as string;
  const type = formData.get("type") as "DEBIT" | "CREDIT";
  const amount = parseFloat(formData.get("amount") as string);
  const description = formData.get("description") as string;
  const reference = (formData.get("reference") as string) || `JV-${Date.now().toString().slice(-5)}`;
  const projectIdRaw = formData.get("projectId") as string;
  const projectId = projectIdRaw || null;
  const dateStr = formData.get("transactionDate") as string;
  const transactionDate = dateStr ? new Date(dateStr) : new Date();

  if (!accountId || !type || isNaN(amount) || amount <= 0 || !description) {
    throw new Error("Invalid journal entry details.");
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

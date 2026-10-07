"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";

export async function getNextReconciliationNumber(bankName: string = "CBE"): Promise<string> {
  const currentYear = new Date().getFullYear();
  const bankPrefix = bankName.toLowerCase().includes("awash")
    ? "AWASH"
    : bankName.toLowerCase().includes("dashen")
    ? "DASHEN"
    : bankName.toLowerCase().includes("abyssinia")
    ? "BOA"
    : "CBE";

  const count = await prisma.bankReconciliation.count();
  const nextSeq = String(count + 1).padStart(4, "0");
  return `BR-${bankPrefix}-${currentYear}-${nextSeq}`;
}

export async function createBankAccount(formData: FormData) {
  try {
    const accountNumber = (formData.get("accountNumber") as string)?.trim();
    const bankName = (formData.get("bankName") as string)?.trim();
    const branchName = (formData.get("branchName") as string)?.trim();
    const accountType = (formData.get("accountType") as string) || "OPERATING";
    const currency = (formData.get("currency") as string) || "ETB";
    const glAccountCode = (formData.get("glAccountCode") as string)?.trim() || "1000";
    const initialBookBalance = parseFloat(formData.get("currentBookBalance") as string) || 0;
    const initialBankBalance = parseFloat(formData.get("currentBankBalance") as string) || initialBookBalance;
    const signatories = (formData.get("signatories") as string)?.trim() || null;
    const projectId = (formData.get("projectId") as string) || null;

    if (!accountNumber || !bankName || !branchName) {
      return { success: false, error: "Account number, bank name, and branch name are required." };
    }

    const existing = await prisma.bankAccount.findUnique({
      where: { accountNumber },
    });
    if (existing) {
      return { success: false, error: `Bank account '${accountNumber}' already exists in registry.` };
    }

    const bankAccount = await prisma.bankAccount.create({
      data: {
        accountNumber,
        bankName,
        branchName,
        accountType,
        currency,
        glAccountCode,
        currentBookBalance: initialBookBalance,
        currentBankBalance: initialBankBalance,
        status: "ACTIVE",
        signatories,
        projectId: projectId && projectId !== "NONE" ? projectId : null,
      },
    });

    revalidatePath("/finance/reconciliation");
    revalidatePath("/finance");
    return { success: true, id: bankAccount.id };
  } catch (err: any) {
    console.error("Error creating bank account:", err);
    return { success: false, error: err.message || "Failed to create bank account." };
  }
}

export async function createBankReconciliation(formData: FormData) {
  try {
    const bankAccountId = formData.get("bankAccountId") as string;
    const periodStartStr = formData.get("periodStart") as string;
    const periodEndStr = formData.get("periodEnd") as string;
    const periodNameEth = (formData.get("periodNameEth") as string)?.trim();
    const fiscalYear = (formData.get("fiscalYear") as string)?.trim() || "2017 E.C. / 2026 G.C.";
    
    const statementEndingBalance = parseFloat(formData.get("statementEndingBalance") as string) || 0;
    const bookEndingBalance = parseFloat(formData.get("bookEndingBalance") as string) || 0;
    const depositsInTransit = parseFloat(formData.get("depositsInTransit") as string) || 0;
    const outstandingChecks = parseFloat(formData.get("outstandingChecks") as string) || 0;
    const bankDirectCredits = parseFloat(formData.get("bankDirectCredits") as string) || 0;
    const bankDirectDebits = parseFloat(formData.get("bankDirectDebits") as string) || 0;

    const notes = (formData.get("notes") as string)?.trim() || null;
    const preparedBy = (formData.get("preparedBy") as string)?.trim() || "Senior Treasury Accountant";

    if (!bankAccountId || !periodStartStr || !periodEndStr || !periodNameEth) {
      return { success: false, error: "Bank account, start/end dates, and period name are mandatory." };
    }

    const bankAccount = await prisma.bankAccount.findUnique({
      where: { id: bankAccountId },
    });
    if (!bankAccount) {
      return { success: false, error: "Bank account not found." };
    }

    const reconciliationNo = await getNextReconciliationNumber(bankAccount.bankName);

    // Adjusted calculations
    const adjustedBankBalance = statementEndingBalance + depositsInTransit - outstandingChecks;
    const adjustedBookBalance = bookEndingBalance + bankDirectCredits - bankDirectDebits;
    const discrepancy = Math.round((adjustedBankBalance - adjustedBookBalance) * 100) / 100;
    const status = Math.abs(discrepancy) < 0.01 ? "BALANCED" : "DISCREPANT";

    const reconciliation = await prisma.bankReconciliation.create({
      data: {
        reconciliationNo,
        formCode: "MODEL BR-01",
        docRef: "OF/TNT/FIN/015",
        issueNo: "01 • 2026",
        bankAccountId,
        periodStart: new Date(periodStartStr),
        periodEnd: new Date(periodEndStr),
        periodNameEth,
        fiscalYear,
        statementEndingBalance,
        depositsInTransit,
        outstandingChecks,
        bankDirectCredits,
        bankDirectDebits,
        bookEndingBalance,
        adjustedBankBalance,
        adjustedBookBalance,
        discrepancy,
        status,
        notes,
        preparedBy,
        verifiedBy: "Internal Audit Inspector",
        approvedBy: "Finance & Commercial Director",
      },
    });

    // Update bank account's last reported balances
    await prisma.bankAccount.update({
      where: { id: bankAccountId },
      data: {
        currentBankBalance: statementEndingBalance,
        currentBookBalance: bookEndingBalance,
      },
    });

    revalidatePath("/finance/reconciliation");
    revalidatePath("/finance");
    return { success: true, id: reconciliation.id, reconciliationNo };
  } catch (err: any) {
    console.error("Error creating bank reconciliation:", err);
    return { success: false, error: err.message || "Failed to create bank reconciliation statement." };
  }
}

export async function addReconciliationItem(formData: FormData) {
  try {
    const reconciliationId = formData.get("reconciliationId") as string;
    const itemType = formData.get("itemType") as string;
    const itemDateStr = formData.get("itemDate") as string;
    const itemDateEth = (formData.get("itemDateEth") as string)?.trim() || null;
    const reference = (formData.get("reference") as string)?.trim();
    const payeeOrPayer = (formData.get("payeeOrPayer") as string)?.trim();
    const amount = parseFloat(formData.get("amount") as string) || 0;
    const notes = (formData.get("notes") as string)?.trim() || null;

    if (!reconciliationId || !itemType || !reference || !payeeOrPayer || amount <= 0) {
      return { success: false, error: "All item fields with positive amount are required." };
    }

    const rec = await prisma.bankReconciliation.findUnique({
      where: { id: reconciliationId },
      include: { items: true },
    });
    if (!rec) {
      return { success: false, error: "Reconciliation record not found." };
    }

    await prisma.bankReconciliationItem.create({
      data: {
        reconciliationId,
        itemType,
        itemDate: itemDateStr ? new Date(itemDateStr) : new Date(),
        itemDateEth,
        reference,
        payeeOrPayer,
        amount,
        status: "OUTSTANDING",
        notes,
      },
    });

    // Recalculate totals
    const allItems = await prisma.bankReconciliationItem.findMany({
      where: { reconciliationId },
    });

    const depositsInTransit = allItems
      .filter((i) => i.itemType === "DEPOSIT_IN_TRANSIT" && i.status === "OUTSTANDING")
      .reduce((sum, i) => sum + Number(i.amount), 0);

    const outstandingChecks = allItems
      .filter((i) => i.itemType === "OUTSTANDING_CHECK" && i.status === "OUTSTANDING")
      .reduce((sum, i) => sum + Number(i.amount), 0);

    const bankDirectCredits = allItems
      .filter((i) => i.itemType === "DIRECT_CREDIT")
      .reduce((sum, i) => sum + Number(i.amount), 0);

    const bankDirectDebits = allItems
      .filter((i) => i.itemType === "BANK_CHARGE")
      .reduce((sum, i) => sum + Number(i.amount), 0);

    const stmtBal = Number(rec.statementEndingBalance);
    const bookBal = Number(rec.bookEndingBalance);
    const adjustedBank = stmtBal + depositsInTransit - outstandingChecks;
    const adjustedBook = bookBal + bankDirectCredits - bankDirectDebits;
    const discrepancy = Math.round((adjustedBank - adjustedBook) * 100) / 100;
    const status = Math.abs(discrepancy) < 0.01 ? "BALANCED" : "DISCREPANT";

    await prisma.bankReconciliation.update({
      where: { id: reconciliationId },
      data: {
        depositsInTransit,
        outstandingChecks,
        bankDirectCredits,
        bankDirectDebits,
        adjustedBankBalance: adjustedBank,
        adjustedBookBalance: adjustedBook,
        discrepancy,
        status,
      },
    });

    revalidatePath("/finance/reconciliation");
    return { success: true };
  } catch (err: any) {
    console.error("Error adding reconciliation item:", err);
    return { success: false, error: err.message || "Failed to add item." };
  }
}

export async function toggleItemCleared(itemId: string, isCleared: boolean) {
  try {
    const item = await prisma.bankReconciliationItem.findUnique({
      where: { id: itemId },
    });
    if (!item) {
      return { success: false, error: "Item not found." };
    }

    await prisma.bankReconciliationItem.update({
      where: { id: itemId },
      data: {
        status: isCleared ? "CLEARED" : "OUTSTANDING",
        clearedDate: isCleared ? new Date() : null,
      },
    });

    // Recompute parent reconciliation
    const allItems = await prisma.bankReconciliationItem.findMany({
      where: { reconciliationId: item.reconciliationId },
    });
    const rec = await prisma.bankReconciliation.findUnique({
      where: { id: item.reconciliationId },
    });

    if (rec) {
      const depositsInTransit = allItems
        .filter((i) => i.itemType === "DEPOSIT_IN_TRANSIT" && i.status === "OUTSTANDING")
        .reduce((sum, i) => sum + Number(i.amount), 0);

      const outstandingChecks = allItems
        .filter((i) => i.itemType === "OUTSTANDING_CHECK" && i.status === "OUTSTANDING")
        .reduce((sum, i) => sum + Number(i.amount), 0);

      const stmtBal = Number(rec.statementEndingBalance);
      const bookBal = Number(rec.bookEndingBalance);
      const directCredits = Number(rec.bankDirectCredits);
      const directDebits = Number(rec.bankDirectDebits);

      const adjustedBank = stmtBal + depositsInTransit - outstandingChecks;
      const adjustedBook = bookBal + directCredits - directDebits;
      const discrepancy = Math.round((adjustedBank - adjustedBook) * 100) / 100;
      const status = Math.abs(discrepancy) < 0.01 ? "BALANCED" : "DISCREPANT";

      await prisma.bankReconciliation.update({
        where: { id: rec.id },
        data: {
          depositsInTransit,
          outstandingChecks,
          adjustedBankBalance: adjustedBank,
          adjustedBookBalance: adjustedBook,
          discrepancy,
          status,
        },
      });
    }

    revalidatePath("/finance/reconciliation");
    return { success: true };
  } catch (err: any) {
    console.error("Error toggling item clearance:", err);
    return { success: false, error: err.message || "Failed to update item clearance." };
  }
}

export async function approveBankReconciliation(id: string, approverName: string = "Finance & Commercial Director") {
  try {
    const rec = await prisma.bankReconciliation.findUnique({
      where: { id },
    });
    if (!rec) {
      return { success: false, error: "Reconciliation not found." };
    }

    await prisma.bankReconciliation.update({
      where: { id },
      data: {
        status: "APPROVED",
        approvedBy: approverName,
        approvedDate: new Date(),
      },
    });

    revalidatePath("/finance/reconciliation");
    return { success: true };
  } catch (err: any) {
    console.error("Error approving reconciliation:", err);
    return { success: false, error: err.message || "Failed to approve reconciliation." };
  }
}

export async function deleteBankReconciliation(id: string) {
  try {
    await prisma.bankReconciliation.delete({
      where: { id },
    });

    revalidatePath("/finance/reconciliation");
    return { success: true };
  } catch (err: any) {
    console.error("Error deleting reconciliation:", err);
    return { success: false, error: err.message || "Failed to delete reconciliation." };
  }
}

export async function deleteBankAccount(id: string) {
  try {
    const count = await prisma.bankReconciliation.count({
      where: { bankAccountId: id },
    });
    if (count > 0) {
      return {
        success: false,
        error: "Cannot delete bank account with existing reconciliation statements. Please archive or keep record.",
      };
    }

    await prisma.bankAccount.delete({
      where: { id },
    });

    revalidatePath("/finance/reconciliation");
    return { success: true };
  } catch (err: any) {
    console.error("Error deleting bank account:", err);
    return { success: false, error: err.message || "Failed to delete bank account." };
  }
}

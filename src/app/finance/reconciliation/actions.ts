"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { requireModulePermission } from "@/lib/permissions";
import { requireProjectTaskAccess } from "@/lib/projectAccess";
import {
  CreateBankAccountSchema,
  UpdateBankAccountSchema,
  CreateBankReconciliationSchema,
  UpdateBankReconciliationSchema,
  CreateReconciliationItemSchema,
  UpdateReconciliationItemSchema,
  validateFormData,
} from "@/lib/validation";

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

// -------------------------------------------------------------
// 1. BANK ACCOUNT ACTIONS
// -------------------------------------------------------------

export async function createBankAccount(formData: FormData) {
  try {
    const auth = await requireModulePermission(undefined, "FINANCE", "CREATE", "FIN_MANAGE_BANK_ACCOUNTS");
    if (!auth.allowed) {
      return { success: false, error: auth.message, message: auth.message };
    }

    const validation = validateFormData(CreateBankAccountSchema, formData);
    if (!validation.success) {
      return { success: false, error: validation.error, message: validation.error };
    }

    const {
      accountNumber,
      bankName,
      branchName,
      accountType,
      currency,
      glAccountCode,
      currentBookBalance,
      currentBankBalance,
      signatories,
      projectId,
      status,
    } = validation.data;

    if (auth.userId && projectId && projectId !== "NONE") {
      const taskAccess = await requireProjectTaskAccess(auth.userId, projectId, "VIEW_FINANCIALS");
      if (!taskAccess.allowed) {
        return { success: false, error: taskAccess.message, message: taskAccess.message };
      }
    }

    const existing = await prisma.bankAccount.findUnique({
      where: { accountNumber },
    });
    if (existing) {
      return {
        success: false,
        error: `Bank account '${accountNumber}' already exists in registry.`,
        message: `Bank account '${accountNumber}' already exists in registry.`,
      };
    }

    const bankAccount = await prisma.bankAccount.create({
      data: {
        accountNumber,
        bankName,
        branchName,
        accountType,
        currency: currency || "ETB",
        glAccountCode: glAccountCode || "1000",
        currentBookBalance: currentBookBalance || 0,
        currentBankBalance: currentBankBalance || 0,
        status: status || "ACTIVE",
        signatories: signatories || null,
        projectId: projectId && projectId !== "NONE" ? projectId : null,
      },
    });

    revalidatePath("/finance/reconciliation");
    revalidatePath("/finance");
    return { success: true, id: bankAccount.id };
  } catch (err: any) {
    console.error("Error creating bank account:", err);
    return { success: false, error: err.message || "Failed to create bank account.", message: err.message };
  }
}

export async function updateBankAccount(formData: FormData) {
  try {
    const auth = await requireModulePermission(undefined, "FINANCE", "UPDATE", "FIN_MANAGE_BANK_ACCOUNTS");
    if (!auth.allowed) {
      return { success: false, error: auth.message, message: auth.message };
    }

    const validation = validateFormData(UpdateBankAccountSchema, formData);
    if (!validation.success) {
      return { success: false, error: validation.error, message: validation.error };
    }

    const {
      id,
      accountNumber,
      bankName,
      branchName,
      accountType,
      currency,
      glAccountCode,
      currentBookBalance,
      currentBankBalance,
      signatories,
      projectId,
      status,
    } = validation.data;

    const existing = await prisma.bankAccount.findUnique({
      where: { id },
    });
    if (!existing) {
      return { success: false, error: "Bank account not found.", message: "Bank account not found." };
    }

    const targetProjId = (projectId && projectId !== "NONE" ? projectId : null) || existing.projectId;
    if (auth.userId && targetProjId) {
      const taskAccess = await requireProjectTaskAccess(auth.userId, targetProjId, "VIEW_FINANCIALS");
      if (!taskAccess.allowed) {
        return { success: false, error: taskAccess.message, message: taskAccess.message };
      }
    }

    // Check account number uniqueness if changed
    if (accountNumber !== existing.accountNumber) {
      const duplicate = await prisma.bankAccount.findUnique({
        where: { accountNumber },
      });
      if (duplicate && duplicate.id !== id) {
        return {
          success: false,
          error: `Account number '${accountNumber}' is already registered to another institution.`,
          message: `Account number '${accountNumber}' is already registered to another institution.`,
        };
      }
    }

    const updated = await prisma.bankAccount.update({
      where: { id },
      data: {
        accountNumber,
        bankName,
        branchName,
        accountType,
        currency: currency || "ETB",
        glAccountCode: glAccountCode || "1000",
        currentBookBalance: currentBookBalance ?? existing.currentBookBalance,
        currentBankBalance: currentBankBalance ?? existing.currentBankBalance,
        signatories: signatories !== undefined ? signatories : existing.signatories,
        projectId: projectId && projectId !== "NONE" ? projectId : null,
        status: status || existing.status,
      },
    });

    revalidatePath("/finance/reconciliation");
    revalidatePath("/finance");
    return { success: true, id: updated.id };
  } catch (err: any) {
    console.error("Error updating bank account:", err);
    return { success: false, error: err.message || "Failed to update bank account.", message: err.message };
  }
}

export async function deleteBankAccount(id: string) {
  try {
    const auth = await requireModulePermission(undefined, "FINANCE", "DELETE", "FIN_MANAGE_BANK_ACCOUNTS");
    if (!auth.allowed) {
      return { success: false, error: auth.message, message: auth.message };
    }

    const existing = await prisma.bankAccount.findUnique({
      where: { id },
    });
    if (!existing) {
      return { success: false, error: "Bank account not found.", message: "Bank account not found." };
    }

    if (auth.userId && existing.projectId) {
      const taskAccess = await requireProjectTaskAccess(auth.userId, existing.projectId, "VIEW_FINANCIALS");
      if (!taskAccess.allowed) {
        return { success: false, error: taskAccess.message, message: taskAccess.message };
      }
    }

    const count = await prisma.bankReconciliation.count({
      where: { bankAccountId: id },
    });
    if (count > 0) {
      return {
        success: false,
        error: "Cannot delete bank account with existing reconciliation statements. Please decommission or set status to DORMANT.",
        message: "Cannot delete bank account with existing reconciliation statements. Please decommission or set status to DORMANT.",
      };
    }

    await prisma.bankAccount.delete({
      where: { id },
    });

    revalidatePath("/finance/reconciliation");
    revalidatePath("/finance");
    return { success: true };
  } catch (err: any) {
    console.error("Error deleting bank account:", err);
    return { success: false, error: err.message || "Failed to delete bank account.", message: err.message };
  }
}

// -------------------------------------------------------------
// 2. BANK RECONCILIATION STATEMENT ACTIONS
// -------------------------------------------------------------

export async function createBankReconciliation(formData: FormData) {
  try {
    const auth = await requireModulePermission(undefined, "FINANCE", "CREATE", "FIN_MANAGE_RECONCILIATION");
    if (!auth.allowed) {
      return { success: false, error: auth.message, message: auth.message };
    }

    const validation = validateFormData(CreateBankReconciliationSchema, formData);
    if (!validation.success) {
      return { success: false, error: validation.error, message: validation.error };
    }

    const {
      bankAccountId,
      periodStart,
      periodEnd,
      periodNameEth,
      fiscalYear,
      statementEndingBalance,
      bookEndingBalance,
      depositsInTransit,
      outstandingChecks,
      bankDirectCredits,
      bankDirectDebits,
      notes,
      preparedBy,
      verifiedBy,
      approvedBy,
    } = validation.data;

    const bankAccount = await prisma.bankAccount.findUnique({
      where: { id: bankAccountId },
    });
    if (!bankAccount) {
      return { success: false, error: "Bank account not found.", message: "Bank account not found." };
    }

    if (auth.userId && bankAccount.projectId) {
      const taskAccess = await requireProjectTaskAccess(auth.userId, bankAccount.projectId, "VIEW_FINANCIALS");
      if (!taskAccess.allowed) {
        return { success: false, error: taskAccess.message, message: taskAccess.message };
      }
    }

    const reconciliationNo = await getNextReconciliationNumber(bankAccount.bankName);

    // Adjusted calculations
    const adjustedBankBalance = (statementEndingBalance || 0) + (depositsInTransit || 0) - (outstandingChecks || 0);
    const adjustedBookBalance = (bookEndingBalance || 0) + (bankDirectCredits || 0) - (bankDirectDebits || 0);
    const discrepancy = Math.round((adjustedBankBalance - adjustedBookBalance) * 100) / 100;
    const status = Math.abs(discrepancy) < 0.01 ? "BALANCED" : "DISCREPANT";

    const reconciliation = await prisma.bankReconciliation.create({
      data: {
        reconciliationNo,
        formCode: "MODEL BR-01",
        docRef: "OF/AGA/FIN/015",
        issueNo: "01 • 2026",
        bankAccountId,
        periodStart: new Date(periodStart),
        periodEnd: new Date(periodEnd),
        periodNameEth,
        fiscalYear: fiscalYear || "2017 E.C. / 2026 G.C.",
        statementEndingBalance: statementEndingBalance || 0,
        depositsInTransit: depositsInTransit || 0,
        outstandingChecks: outstandingChecks || 0,
        bankDirectCredits: bankDirectCredits || 0,
        bankDirectDebits: bankDirectDebits || 0,
        bookEndingBalance: bookEndingBalance || 0,
        adjustedBankBalance,
        adjustedBookBalance,
        discrepancy,
        status,
        notes: notes || null,
        preparedBy: preparedBy || auth.username || "Senior Treasury Accountant",
        verifiedBy: verifiedBy || "Internal Audit Inspector",
        approvedBy: approvedBy || "Finance & Commercial Director",
      },
    });

    // Update bank account's current balances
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
    return { success: false, error: err.message || "Failed to create bank reconciliation statement.", message: err.message };
  }
}

export async function updateBankReconciliation(formData: FormData) {
  try {
    const auth = await requireModulePermission(undefined, "FINANCE", "UPDATE", "FIN_MANAGE_RECONCILIATION");
    if (!auth.allowed) {
      return { success: false, error: auth.message, message: auth.message };
    }

    const validation = validateFormData(UpdateBankReconciliationSchema, formData);
    if (!validation.success) {
      return { success: false, error: validation.error, message: validation.error };
    }

    const {
      id,
      periodNameEth,
      fiscalYear,
      notes,
      statementEndingBalance,
      bookEndingBalance,
      preparedBy,
      verifiedBy,
      approvedBy,
    } = validation.data;

    const rec = await prisma.bankReconciliation.findUnique({
      where: { id },
      include: { items: true, bankAccount: true },
    });
    if (!rec) {
      return { success: false, error: "Reconciliation statement not found.", message: "Reconciliation statement not found." };
    }

    if (auth.userId && rec.bankAccount?.projectId) {
      const taskAccess = await requireProjectTaskAccess(auth.userId, rec.bankAccount.projectId, "VIEW_FINANCIALS");
      if (!taskAccess.allowed) {
        return { success: false, error: taskAccess.message, message: taskAccess.message };
      }
    }

    const newStmtBal = (statementEndingBalance !== undefined && statementEndingBalance !== null) ? Number(statementEndingBalance) : Number(rec.statementEndingBalance);
    const newBookBal = (bookEndingBalance !== undefined && bookEndingBalance !== null) ? Number(bookEndingBalance) : Number(rec.bookEndingBalance);
    const depTransit = Number(rec.depositsInTransit);
    const outChecks = Number(rec.outstandingChecks);
    const directCredits = Number(rec.bankDirectCredits);
    const directDebits = Number(rec.bankDirectDebits);

    const adjustedBank = newStmtBal + depTransit - outChecks;
    const adjustedBook = newBookBal + directCredits - directDebits;
    const discrepancy = Math.round((adjustedBank - adjustedBook) * 100) / 100;
    const status = Math.abs(discrepancy) < 0.01 ? "BALANCED" : "DISCREPANT";

    const updated = await prisma.bankReconciliation.update({
      where: { id },
      data: {
        periodNameEth: periodNameEth || rec.periodNameEth,
        fiscalYear: fiscalYear || rec.fiscalYear,
        notes: notes !== undefined ? notes : rec.notes,
        statementEndingBalance: newStmtBal,
        bookEndingBalance: newBookBal,
        adjustedBankBalance: adjustedBank,
        adjustedBookBalance: adjustedBook,
        discrepancy,
        status: rec.status === "APPROVED" ? "APPROVED" : status,
        preparedBy: preparedBy || rec.preparedBy,
        verifiedBy: verifiedBy || rec.verifiedBy,
        approvedBy: approvedBy || rec.approvedBy,
      },
    });

    // Update parent bank account
    await prisma.bankAccount.update({
      where: { id: rec.bankAccountId },
      data: {
        currentBankBalance: newStmtBal,
        currentBookBalance: newBookBal,
      },
    });

    revalidatePath("/finance/reconciliation");
    revalidatePath("/finance");
    return { success: true, id: updated.id };
  } catch (err: any) {
    console.error("Error updating bank reconciliation:", err);
    return { success: false, error: err.message || "Failed to update bank reconciliation.", message: err.message };
  }
}

export async function deleteBankReconciliation(id: string) {
  try {
    const auth = await requireModulePermission(undefined, "FINANCE", "DELETE", "FIN_MANAGE_RECONCILIATION");
    if (!auth.allowed) {
      return { success: false, error: auth.message, message: auth.message };
    }

    const rec = await prisma.bankReconciliation.findUnique({
      where: { id },
      include: { bankAccount: true },
    });
    if (!rec) {
      return { success: false, error: "Reconciliation not found.", message: "Reconciliation not found." };
    }

    if (auth.userId && rec.bankAccount?.projectId) {
      const taskAccess = await requireProjectTaskAccess(auth.userId, rec.bankAccount.projectId, "VIEW_FINANCIALS");
      if (!taskAccess.allowed) {
        return { success: false, error: taskAccess.message, message: taskAccess.message };
      }
    }

    if (rec.status === "APPROVED" && auth.roleName !== "ROLE_SYS_ADMIN" && !auth.roleName?.toLowerCase().includes("administrator")) {
      return {
        success: false,
        error: "Cannot delete an APPROVED bank reconciliation statement. Executive audit reversal required.",
        message: "Cannot delete an APPROVED bank reconciliation statement. Executive audit reversal required.",
      };
    }

    await prisma.bankReconciliation.delete({
      where: { id },
    });

    revalidatePath("/finance/reconciliation");
    revalidatePath("/finance");
    return { success: true };
  } catch (err: any) {
    console.error("Error deleting reconciliation:", err);
    return { success: false, error: err.message || "Failed to delete reconciliation.", message: err.message };
  }
}

export async function approveBankReconciliation(id: string, approverName: string = "Finance & Commercial Director") {
  try {
    const auth = await requireModulePermission(undefined, "FINANCE", "APPROVE", "FIN_MANAGE_RECONCILIATION");
    if (!auth.allowed) {
      return { success: false, error: auth.message, message: auth.message };
    }

    const rec = await prisma.bankReconciliation.findUnique({
      where: { id },
      include: { bankAccount: true },
    });
    if (!rec) {
      return { success: false, error: "Reconciliation not found.", message: "Reconciliation not found." };
    }

    if (auth.userId && rec.bankAccount?.projectId) {
      const taskAccess = await requireProjectTaskAccess(auth.userId, rec.bankAccount.projectId, "VIEW_FINANCIALS");
      if (!taskAccess.allowed) {
        return { success: false, error: taskAccess.message, message: taskAccess.message };
      }
    }

    if (Math.abs(Number(rec.discrepancy)) > 0.01) {
      return {
        success: false,
        error: `Cannot approve reconciliation with unresolved variance of ETB ${Math.abs(Number(rec.discrepancy)).toFixed(2)}. Parity required.`,
        message: `Cannot approve reconciliation with unresolved variance of ETB ${Math.abs(Number(rec.discrepancy)).toFixed(2)}. Parity required.`,
      };
    }

    await prisma.bankReconciliation.update({
      where: { id },
      data: {
        status: "APPROVED",
        approvedBy: approverName || auth.username || "Finance & Commercial Director",
        approvedDate: new Date(),
      },
    });

    revalidatePath("/finance/reconciliation");
    return { success: true };
  } catch (err: any) {
    console.error("Error approving reconciliation:", err);
    return { success: false, error: err.message || "Failed to approve reconciliation.", message: err.message };
  }
}

// -------------------------------------------------------------
// 3. RECONCILIATION ITEMS ACTIONS
// -------------------------------------------------------------

async function recalculateReconciliationTotals(reconciliationId: string) {
  const allItems = await prisma.bankReconciliationItem.findMany({
    where: { reconciliationId },
  });

  const rec = await prisma.bankReconciliation.findUnique({
    where: { id: reconciliationId },
  });
  if (!rec) return;

  const depositsInTransit = allItems
    .filter((i) => i.itemType === "DEPOSIT_IN_TRANSIT" && i.status === "OUTSTANDING")
    .reduce((sum, i) => sum + Number(i.amount), 0);

  const outstandingChecks = allItems
    .filter((i) => i.itemType === "OUTSTANDING_CHECK" && i.status === "OUTSTANDING")
    .reduce((sum, i) => sum + Number(i.amount), 0);

  const bankDirectCredits = allItems
    .filter((i) => i.itemType === "DIRECT_CREDIT" && i.status === "OUTSTANDING")
    .reduce((sum, i) => sum + Number(i.amount), 0);

  const bankDirectDebits = allItems
    .filter((i) => i.itemType === "BANK_CHARGE" && i.status === "OUTSTANDING")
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
      status: rec.status === "APPROVED" ? "APPROVED" : status,
    },
  });
}

export async function addReconciliationItem(formData: FormData) {
  try {
    const auth = await requireModulePermission(undefined, "FINANCE", "CREATE", "FIN_MANAGE_RECONCILIATION");
    if (!auth.allowed) {
      return { success: false, error: auth.message, message: auth.message };
    }

    const validation = validateFormData(CreateReconciliationItemSchema, formData);
    if (!validation.success) {
      return { success: false, error: validation.error, message: validation.error };
    }

    const {
      reconciliationId,
      itemType,
      itemDate,
      itemDateEth,
      reference,
      payeeOrPayer,
      amount,
      notes,
    } = validation.data;

    const rec = await prisma.bankReconciliation.findUnique({
      where: { id: reconciliationId },
      include: { bankAccount: true },
    });
    if (!rec) {
      return { success: false, error: "Reconciliation record not found.", message: "Reconciliation record not found." };
    }

    if (auth.userId && rec.bankAccount?.projectId) {
      const taskAccess = await requireProjectTaskAccess(auth.userId, rec.bankAccount.projectId, "VIEW_FINANCIALS");
      if (!taskAccess.allowed) {
        return { success: false, error: taskAccess.message, message: taskAccess.message };
      }
    }

    await prisma.bankReconciliationItem.create({
      data: {
        reconciliationId,
        itemType,
        itemDate: itemDate ? new Date(itemDate) : new Date(),
        itemDateEth: itemDateEth || null,
        reference,
        payeeOrPayer,
        amount,
        status: "OUTSTANDING",
        notes: notes || null,
      },
    });

    await recalculateReconciliationTotals(reconciliationId);

    revalidatePath("/finance/reconciliation");
    return { success: true };
  } catch (err: any) {
    console.error("Error adding reconciliation item:", err);
    return { success: false, error: err.message || "Failed to add item.", message: err.message };
  }
}

export async function updateReconciliationItem(formData: FormData) {
  try {
    const auth = await requireModulePermission(undefined, "FINANCE", "UPDATE", "FIN_MANAGE_RECONCILIATION");
    if (!auth.allowed) {
      return { success: false, error: auth.message, message: auth.message };
    }

    const validation = validateFormData(UpdateReconciliationItemSchema, formData);
    if (!validation.success) {
      return { success: false, error: validation.error, message: validation.error };
    }

    const {
      id,
      itemType,
      itemDate,
      itemDateEth,
      reference,
      payeeOrPayer,
      amount,
      status,
      notes,
    } = validation.data;

    const existing = await prisma.bankReconciliationItem.findUnique({
      where: { id },
      include: { reconciliation: { include: { bankAccount: true } } },
    });
    if (!existing) {
      return { success: false, error: "Item not found.", message: "Item not found." };
    }

    if (auth.userId && existing.reconciliation?.bankAccount?.projectId) {
      const taskAccess = await requireProjectTaskAccess(auth.userId, existing.reconciliation.bankAccount.projectId, "VIEW_FINANCIALS");
      if (!taskAccess.allowed) {
        return { success: false, error: taskAccess.message, message: taskAccess.message };
      }
    }

    await prisma.bankReconciliationItem.update({
      where: { id },
      data: {
        itemType,
        itemDate: itemDate ? new Date(itemDate) : existing.itemDate,
        itemDateEth: itemDateEth !== undefined ? itemDateEth : existing.itemDateEth,
        reference,
        payeeOrPayer,
        amount,
        status,
        clearedDate: status === "CLEARED" ? new Date() : null,
        notes: notes !== undefined ? notes : existing.notes,
      },
    });

    await recalculateReconciliationTotals(existing.reconciliationId);

    revalidatePath("/finance/reconciliation");
    return { success: true };
  } catch (err: any) {
    console.error("Error updating reconciliation item:", err);
    return { success: false, error: err.message || "Failed to update item.", message: err.message };
  }
}

export async function deleteReconciliationItem(id: string) {
  try {
    const auth = await requireModulePermission(undefined, "FINANCE", "DELETE", "FIN_MANAGE_RECONCILIATION");
    if (!auth.allowed) {
      return { success: false, error: auth.message, message: auth.message };
    }

    const existing = await prisma.bankReconciliationItem.findUnique({
      where: { id },
      include: { reconciliation: { include: { bankAccount: true } } },
    });
    if (!existing) {
      return { success: false, error: "Item not found.", message: "Item not found." };
    }

    if (auth.userId && existing.reconciliation?.bankAccount?.projectId) {
      const taskAccess = await requireProjectTaskAccess(auth.userId, existing.reconciliation.bankAccount.projectId, "VIEW_FINANCIALS");
      if (!taskAccess.allowed) {
        return { success: false, error: taskAccess.message, message: taskAccess.message };
      }
    }

    const recId = existing.reconciliationId;

    await prisma.bankReconciliationItem.delete({
      where: { id },
    });

    await recalculateReconciliationTotals(recId);

    revalidatePath("/finance/reconciliation");
    return { success: true };
  } catch (err: any) {
    console.error("Error deleting reconciliation item:", err);
    return { success: false, error: err.message || "Failed to delete item.", message: err.message };
  }
}

export async function toggleItemCleared(itemId: string, isCleared: boolean) {
  try {
    const auth = await requireModulePermission(undefined, "FINANCE", "UPDATE", "FIN_MANAGE_RECONCILIATION");
    if (!auth.allowed) {
      return { success: false, error: auth.message, message: auth.message };
    }

    const item = await prisma.bankReconciliationItem.findUnique({
      where: { id: itemId },
      include: { reconciliation: { include: { bankAccount: true } } },
    });
    if (!item) {
      return { success: false, error: "Item not found.", message: "Item not found." };
    }

    if (auth.userId && item.reconciliation?.bankAccount?.projectId) {
      const taskAccess = await requireProjectTaskAccess(auth.userId, item.reconciliation.bankAccount.projectId, "VIEW_FINANCIALS");
      if (!taskAccess.allowed) {
        return { success: false, error: taskAccess.message, message: taskAccess.message };
      }
    }

    await prisma.bankReconciliationItem.update({
      where: { id: itemId },
      data: {
        status: isCleared ? "CLEARED" : "OUTSTANDING",
        clearedDate: isCleared ? new Date() : null,
      },
    });

    await recalculateReconciliationTotals(item.reconciliationId);

    revalidatePath("/finance/reconciliation");
    return { success: true };
  } catch (err: any) {
    console.error("Error toggling item clearance:", err);
    return { success: false, error: err.message || "Failed to update item clearance.", message: err.message };
  }
}

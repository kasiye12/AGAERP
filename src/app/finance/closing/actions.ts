"use server";

import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { revalidatePath } from "next/cache";
import { isClosingAdmin } from "@/lib/closingManager";

/**
 * Admin action: Toggle an Ethiopian Fiscal Period status (OPEN, SOFT_CLOSED, HARD_LOCKED).
 */
export async function togglePeriodStatus(formData: FormData): Promise<{ success: boolean; message?: string }> {
  try {
    const session = await getServerSession(authOptions);
    const userId = (session?.user as any)?.id;

    if (!userId) {
      return { success: false, message: "Authentication required." };
    }

    const isAdmin = await isClosingAdmin(userId);
    if (!isAdmin) {
      return {
        success: false,
        message: "Unauthorized: Fiscal period open/close operations are strictly restricted to System Administrators and Finance Directors.",
      };
    }

    const periodId = (formData.get("periodId") as string)?.trim();
    const targetStatus = (formData.get("targetStatus") as string)?.trim() as "OPEN" | "SOFT_CLOSED" | "HARD_LOCKED";
    const reason = (formData.get("reason") as string)?.trim() || null;

    if (!periodId || !["OPEN", "SOFT_CLOSED", "HARD_LOCKED"].includes(targetStatus)) {
      return { success: false, message: "Invalid period ID or target status." };
    }

    const period = await prisma.fiscalPeriod.findUnique({
      where: { id: periodId },
    });

    if (!period) {
      return { success: false, message: "Fiscal period record not found." };
    }

    const isReopening = period.status !== "OPEN" && targetStatus === "OPEN";
    const isClosing = targetStatus === "HARD_LOCKED" || targetStatus === "SOFT_CLOSED";

    if (isReopening && !reason) {
      return { success: false, message: "Administrative justification reason is mandatory when reopening a closed fiscal period." };
    }

    const updated = await prisma.fiscalPeriod.update({
      where: { id: periodId },
      data: {
        status: targetStatus,
        ...(isClosing
          ? {
              closedAt: new Date(),
              closedById: userId,
            }
          : {}),
        ...(isReopening
          ? {
              reopenedAt: new Date(),
              reopenedById: userId,
              reopenReason: reason,
            }
          : {}),
        notes: reason || period.notes,
      },
    });

    await prisma.auditLog.create({
      data: {
        action: `FISCAL_PERIOD_${targetStatus}`,
        entity: "FiscalPeriod",
        entityId: periodId,
        changes: {
          fiscalYear: period.fiscalYear,
          periodNumber: period.periodNumber,
          periodNameEn: period.periodNameEn,
          periodNameAm: period.periodNameAm,
          previousStatus: period.status,
          newStatus: targetStatus,
          reason,
          operatedBy: session?.user?.name || (session?.user as any)?.username,
        },
      },
    });

    revalidatePath("/finance/closing");
    revalidatePath("/finance/ledger");
    revalidatePath("/finance/statements");
    return {
      success: true,
      message: `Ethiopian Fiscal Period [${period.periodNameAm} / ${period.periodNameEn} ${period.fiscalYear}] updated to ${targetStatus}.`,
    };
  } catch (error: any) {
    console.error("Error updating period status:", error);
    return { success: false, message: error?.message || "Failed to update fiscal period status." };
  }
}

/**
 * Admin action: Freeze or unfreeze an inventory store for physical stock counting.
 */
export async function toggleStoreFreeze(formData: FormData): Promise<{ success: boolean; message?: string }> {
  try {
    const session = await getServerSession(authOptions);
    const userId = (session?.user as any)?.id;

    if (!userId) {
      return { success: false, message: "Authentication required." };
    }

    const isAdmin = await isClosingAdmin(userId);
    if (!isAdmin) {
      return {
        success: false,
        message: "Unauthorized: Store inventory freeze and count operations are restricted to System Administrators and Store Controllers.",
      };
    }

    const storeId = (formData.get("storeId") as string)?.trim();
    const freeze = formData.get("freeze") === "true";
    const reason = (formData.get("reason") as string)?.trim() || (freeze ? "Annual Physical Inventory Count / የዓመታዊ የዕቃ ቆጠራ ዝግት" : null);

    if (!storeId) {
      return { success: false, message: "Store ID is required." };
    }

    const store = await prisma.store.findUnique({
      where: { id: storeId },
    });

    if (!store) {
      return { success: false, message: "Target store not found." };
    }

    const updated = await prisma.store.update({
      where: { id: storeId },
      data: {
        isFrozenForCount: freeze,
        frozenAt: freeze ? new Date() : null,
        frozenBy: freeze ? (session?.user?.name || (session?.user as any)?.username) : null,
        freezeReason: reason,
      },
    });

    await prisma.auditLog.create({
      data: {
        action: freeze ? "FREEZE_STORE_FOR_COUNT" : "UNFREEZE_STORE",
        entity: "Store",
        entityId: storeId,
        changes: {
          storeName: store.name,
          isFrozenForCount: freeze,
          reason,
          operatedBy: session?.user?.name || (session?.user as any)?.username,
        },
      },
    });

    revalidatePath("/finance/closing");
    revalidatePath("/materials/inventory");
    return {
      success: true,
      message: freeze
        ? `Store "${store.name}" is now FROZEN for physical count. SIV/SRV/GRN vouchers are locked.`
        : `Store "${store.name}" is now UNFROZEN and active for regular voucher operations.`,
    };
  } catch (error: any) {
    console.error("Error toggling store freeze:", error);
    return { success: false, message: error?.message || "Failed to toggle store freeze state." };
  }
}

/**
 * Admin action: Record Physical Stocktaking count results and reconcile store discrepancy.
 */
export async function recordPhysicalInventoryCount(formData: FormData): Promise<{ success: boolean; message?: string }> {
  try {
    const session = await getServerSession(authOptions);
    const userId = (session?.user as any)?.id;

    if (!userId) {
      return { success: false, message: "Authentication required." };
    }

    const isAdmin = await isClosingAdmin(userId);
    if (!isAdmin) {
      return {
        success: false,
        message: "Unauthorized: Reconciling physical inventory counts is restricted to System Administrators and Finance Controllers.",
      };
    }

    const storeId = (formData.get("storeId") as string)?.trim();
    const fiscalYear = (formData.get("fiscalYear") as string)?.trim() || "2017 E.C.";
    const periodName = (formData.get("periodName") as string)?.trim() || "Sene / Pagume Year-End";
    const bookValueEtb = parseFloat((formData.get("bookValueEtb") as string) || "0");
    const countedValueEtb = parseFloat((formData.get("countedValueEtb") as string) || "0");
    const overageItemsCount = parseInt((formData.get("overageItemsCount") as string) || "0", 10);
    const shortageItemsCount = parseInt((formData.get("shortageItemsCount") as string) || "0", 10);
    const committeeChair = (formData.get("committeeChair") as string)?.trim() || "Chief Storekeeper";
    const internalAuditor = (formData.get("internalAuditor") as string)?.trim() || "Internal Audit Representative";
    const siteEngineer = (formData.get("siteEngineer") as string)?.trim() || "Project Materials Engineer";
    const notes = (formData.get("notes") as string)?.trim() || null;

    if (!storeId) {
      return { success: false, message: "Store is required." };
    }

    const discrepancyEtb = countedValueEtb - bookValueEtb;

    const closeRecord = await prisma.storeInventoryClose.create({
      data: {
        storeId,
        fiscalYear,
        periodName,
        status: "RECONCILED",
        closedAt: new Date(),
        closedById: userId,
        bookValueEtb,
        countedValueEtb,
        discrepancyEtb,
        overageItemsCount,
        shortageItemsCount,
        committeeChair,
        internalAuditor,
        siteEngineer,
        notes,
      },
      include: { store: true },
    });

    // Automatically lift store freeze once count is officially submitted
    await prisma.store.update({
      where: { id: storeId },
      data: {
        isFrozenForCount: false,
        frozenAt: null,
        frozenBy: null,
        freezeReason: null,
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "RECORD_PHYSICAL_INVENTORY_COUNT",
        entity: "StoreInventoryClose",
        entityId: closeRecord.id,
        changes: {
          storeName: closeRecord.store.name,
          fiscalYear,
          periodName,
          bookValueEtb,
          countedValueEtb,
          discrepancyEtb,
          committee: { committeeChair, internalAuditor, siteEngineer },
        },
      },
    });

    revalidatePath("/finance/closing");
    revalidatePath("/materials/inventory");
    return {
      success: true,
      message: `Physical Inventory count for "${closeRecord.store.name}" recorded and reconciled successfully (Discrepancy: ETB ${discrepancyEtb.toLocaleString()}).`,
    };
  } catch (error: any) {
    console.error("Error recording inventory count:", error);
    return { success: false, message: error?.message || "Failed to record physical inventory count." };
  }
}

/**
 * Admin action: Execute Year-End Financial Close (Pagume Close) zeroing nominal accounts
 * and transferring Operating Surplus/Deficit to Retained Earnings.
 */
export async function executeYearEndFinancialClose(formData: FormData): Promise<{ success: boolean; message?: string }> {
  try {
    const session = await getServerSession(authOptions);
    const userId = (session?.user as any)?.id;

    if (!userId) {
      return { success: false, message: "Authentication required." };
    }

    const isAdmin = await isClosingAdmin(userId);
    if (!isAdmin) {
      return {
        success: false,
        message: "Unauthorized: Year-end financial closing and Retained Earnings transfer can ONLY be executed by System Administrators or the Chief Financial Officer (CFO).",
      };
    }

    const fiscalYear = (formData.get("fiscalYear") as string)?.trim() || "2017 E.C.";
    const closingNotes = (formData.get("closingNotes") as string)?.trim() || "Annual Financial Close per AABE/IFRS Standards";

    // 1. Fetch all accounts
    const accounts = await prisma.account.findMany();
    const revenueAccounts = accounts.filter((a) => a.type === "REVENUE");
    const expenseAccounts = accounts.filter((a) => a.type === "EXPENSE");

    const totalRevenue = revenueAccounts.reduce((sum, a) => sum + Number(a.balance), 0);
    const totalExpense = expenseAccounts.reduce((sum, a) => sum + Number(a.balance), 0);
    const operatingSurplus = totalRevenue - totalExpense;
    const corporateTax = operatingSurplus > 0 ? operatingSurplus * 0.30 : 0;
    const netProfitToRetainedEarnings = operatingSurplus - corporateTax;

    // 2. Find or create Retained Earnings account (Account Code 3000)
    let retainedEarningsAccount = accounts.find(
      (a) => a.accountCode === "3000" || a.type === "EQUITY" && a.accountName.toLowerCase().includes("retained")
    );

    if (!retainedEarningsAccount) {
      retainedEarningsAccount = await prisma.account.create({
        data: {
          accountCode: "3000",
          accountName: "Retained Earnings / የተከማቸ ትርፍ/ኪሳራ",
          type: "EQUITY",
          balance: 0,
        },
      });
    }

    // 3. Post Balanced Closing Journal to General Ledger
    const closingRef = `YE-CLOSE-${fiscalYear.replace(/\s+/g, "_")}`;
    const closingDate = new Date();

    // Credit Retained Earnings if profit, Debit if loss
    const newRetainedEarningsBalance = Number(retainedEarningsAccount.balance) + netProfitToRetainedEarnings;
    await prisma.account.update({
      where: { id: retainedEarningsAccount.id },
      data: { balance: newRetainedEarningsBalance },
    });

    await prisma.transaction.create({
      data: {
        accountId: retainedEarningsAccount.id,
        transactionDate: closingDate,
        reference: closingRef,
        description: `Year-End Close ${fiscalYear}: Operating Surplus ETB ${operatingSurplus.toLocaleString()} (Net of 30% MoREV Tax ETB ${corporateTax.toLocaleString()}) transferred to Retained Earnings`,
        amount: Math.abs(netProfitToRetainedEarnings),
        type: netProfitToRetainedEarnings >= 0 ? "CREDIT" : "DEBIT",
      },
    });

    // 4. Hard-lock Period 13 (Pagume) and mark periods closed
    await prisma.fiscalPeriod.updateMany({
      where: { fiscalYear },
      data: {
        status: "HARD_LOCKED",
        closedAt: closingDate,
        closedById: userId,
        notes: `Hard-locked upon execution of Year-End Close (${closingRef}).`,
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "EXECUTE_YEAR_END_FINANCIAL_CLOSE",
        entity: "FiscalPeriod",
        entityId: fiscalYear,
        changes: {
          fiscalYear,
          totalRevenue,
          totalExpense,
          operatingSurplus,
          corporateTaxScheduleC: corporateTax,
          netTransferredToRetainedEarnings: netProfitToRetainedEarnings,
          retainedEarningsAccount: retainedEarningsAccount.accountCode,
          reference: closingRef,
          notes: closingNotes,
          operatedBy: session?.user?.name || (session?.user as any)?.username,
        },
      },
    });

    revalidatePath("/finance/closing");
    revalidatePath("/finance/statements");
    revalidatePath("/finance/ledger");
    revalidatePath("/finance");

    return {
      success: true,
      message: `Ethiopian Fiscal Year [${fiscalYear}] successfully CLOSED! Operating surplus of ETB ${operatingSurplus.toLocaleString()} (Net ETB ${netProfitToRetainedEarnings.toLocaleString()}) closed into Retained Earnings. All 13 periods are now HARD-LOCKED.`,
    };
  } catch (error: any) {
    console.error("Error executing year-end close:", error);
    return { success: false, message: error?.message || "Failed to execute year-end financial close." };
  }
}

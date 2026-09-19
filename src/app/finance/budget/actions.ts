"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";

export async function createBudgetAllocation(formData: FormData): Promise<{ success: boolean; message?: string }> {
  try {
    const fiscalYear = (formData.get("fiscalYear") as string)?.trim();
    const budgetType = (formData.get("budgetType") as string) || "PROJECT";
    const projectId = (formData.get("projectId") as string)?.trim() || null;
    const department = (formData.get("department") as string)?.trim() || null;
    const totalAmountStr = formData.get("totalAmount") as string;
    const allocatedAmountStr = formData.get("allocatedAmount") as string;
    let budgetCode = (formData.get("budgetCode") as string)?.trim();
    const status = (formData.get("status") as string) || "APPROVED";

    if (!fiscalYear || !totalAmountStr) {
      return { success: false, message: "Fiscal year and total budget ceiling are required." };
    }

    if (budgetType === "PROJECT" && !projectId) {
      return { success: false, message: "Please select a target project." };
    }

    if (budgetType === "DEPARTMENT" && !department) {
      return { success: false, message: "Please specify a corporate department." };
    }

    const totalAmount = parseFloat(totalAmountStr);
    const allocatedAmount = allocatedAmountStr ? parseFloat(allocatedAmountStr) : totalAmount;

    if (!budgetCode) {
      const yearPrefix = fiscalYear.slice(0, 4);
      const count = await prisma.budget.count();
      budgetCode = `BDG-${yearPrefix}-${String(count + 1).padStart(3, "0")}`;
    }

    const budget = await prisma.budget.create({
      data: {
        budgetCode,
        fiscalYear,
        department: budgetType === "DEPARTMENT" ? department : null,
        projectId: budgetType === "PROJECT" ? projectId : null,
        totalAmount,
        allocatedAmount,
        utilizedAmount: 0.0,
        status,
      },
      include: {
        project: true,
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "CREATE_BUDGET_ALLOCATION",
        entity: "Budget",
        entityId: budget.id,
        changes: {
          budgetCode,
          fiscalYear,
          target: budget.project ? budget.project.name : budget.department,
          totalAmount,
          allocatedAmount,
          status,
        },
      },
    });

    revalidatePath("/finance/budget");
    revalidatePath("/finance");
    return { success: true };
  } catch (error: any) {
    return { success: false, message: error?.message || "Failed to create budget allocation." };
  }
}

export async function recordBudgetExpenditure(formData: FormData): Promise<{ success: boolean; message?: string }> {
  try {
    const budgetId = formData.get("budgetId") as string;
    const amountStr = formData.get("amount") as string;
    const description = (formData.get("description") as string)?.trim();

    if (!budgetId || !amountStr || !description) {
      return { success: false, message: "Budget ID, expense amount, and description are required." };
    }

    const expenseAmount = parseFloat(amountStr);
    if (expenseAmount <= 0) {
      return { success: false, message: "Expense amount must be greater than zero." };
    }

    const currentBudget = await prisma.budget.findUnique({
      where: { id: budgetId },
      include: { project: true },
    });

    if (!currentBudget) {
      return { success: false, message: "Budget envelope not found." };
    }

    const newUtilized = Number(currentBudget.utilizedAmount) + expenseAmount;
    const isExhausted = newUtilized >= Number(currentBudget.totalAmount);

    const updated = await prisma.budget.update({
      where: { id: budgetId },
      data: {
        utilizedAmount: newUtilized,
        status: isExhausted ? "EXHAUSTED" : currentBudget.status,
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "RECORD_BUDGET_EXPENDITURE",
        entity: "Budget",
        entityId: budgetId,
        changes: {
          budgetCode: currentBudget.budgetCode,
          target: currentBudget.project ? currentBudget.project.name : currentBudget.department,
          expenseAmount,
          description,
          previousUtilized: Number(currentBudget.utilizedAmount),
          newUtilized,
          totalCeiling: Number(currentBudget.totalAmount),
        },
      },
    });

    revalidatePath("/finance/budget");
    revalidatePath("/finance");
    return { success: true };
  } catch (error: any) {
    return { success: false, message: error?.message || "Failed to record budget expenditure." };
  }
}

export async function reviseBudgetAllocation(formData: FormData): Promise<{ success: boolean; message?: string }> {
  try {
    const budgetId = formData.get("budgetId") as string;
    const totalAmountStr = formData.get("totalAmount") as string;
    const allocatedAmountStr = formData.get("allocatedAmount") as string;
    const reason = (formData.get("reason") as string)?.trim();

    if (!budgetId || !totalAmountStr || !reason) {
      return { success: false, message: "Budget ID, revised ceiling amount, and justification reason are required." };
    }

    const newTotal = parseFloat(totalAmountStr);
    const newAllocated = allocatedAmountStr ? parseFloat(allocatedAmountStr) : newTotal;

    const current = await prisma.budget.findUnique({
      where: { id: budgetId },
      include: { project: true },
    });

    if (!current) {
      return { success: false, message: "Budget envelope not found." };
    }

    const updated = await prisma.budget.update({
      where: { id: budgetId },
      data: {
        totalAmount: newTotal,
        allocatedAmount: newAllocated,
        status: "REVISED",
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "REVISE_BUDGET_ALLOCATION",
        entity: "Budget",
        entityId: budgetId,
        changes: {
          budgetCode: current.budgetCode,
          target: current.project ? current.project.name : current.department,
          previousTotal: Number(current.totalAmount),
          newTotal,
          previousAllocated: Number(current.allocatedAmount),
          newAllocated,
          reason,
        },
      },
    });

    revalidatePath("/finance/budget");
    revalidatePath("/finance");
    return { success: true };
  } catch (error: any) {
    return { success: false, message: error?.message || "Failed to revise budget allocation." };
  }
}

export async function transferBudgetFunds(formData: FormData): Promise<{ success: boolean; message?: string }> {
  try {
    const sourceBudgetId = formData.get("sourceBudgetId") as string;
    const targetBudgetId = formData.get("targetBudgetId") as string;
    const amountStr = formData.get("amount") as string;
    const justification = (formData.get("justification") as string)?.trim();

    if (!sourceBudgetId || !targetBudgetId || !amountStr || !justification) {
      return { success: false, message: "Source budget, target budget, transfer amount, and justification are required." };
    }

    if (sourceBudgetId === targetBudgetId) {
      return { success: false, message: "Source and destination budgets cannot be identical." };
    }

    const transferAmount = parseFloat(amountStr);
    if (transferAmount <= 0) {
      return { success: false, message: "Transfer amount must be greater than zero." };
    }

    const sourceBudget = await prisma.budget.findUnique({
      where: { id: sourceBudgetId },
      include: { project: true },
    });

    const targetBudget = await prisma.budget.findUnique({
      where: { id: targetBudgetId },
      include: { project: true },
    });

    if (!sourceBudget || !targetBudget) {
      return { success: false, message: "One or both budget records were not found." };
    }

    const availableHeadroom = Number(sourceBudget.allocatedAmount) - Number(sourceBudget.utilizedAmount);
    if (transferAmount > availableHeadroom) {
      return {
        success: false,
        message: `Insufficient unutilized headroom in source budget (${availableHeadroom.toLocaleString()} ETB available).`,
      };
    }

    await prisma.$transaction([
      prisma.budget.update({
        where: { id: sourceBudgetId },
        data: {
          allocatedAmount: Number(sourceBudget.allocatedAmount) - transferAmount,
          totalAmount: Number(sourceBudget.totalAmount) - transferAmount,
          status: "REVISED",
        },
      }),
      prisma.budget.update({
        where: { id: targetBudgetId },
        data: {
          allocatedAmount: Number(targetBudget.allocatedAmount) + transferAmount,
          totalAmount: Number(targetBudget.totalAmount) + transferAmount,
          status: "REVISED",
        },
      }),
    ]);

    await prisma.auditLog.create({
      data: {
        action: "TRANSFER_BUDGET_FUNDS",
        entity: "Budget",
        entityId: targetBudgetId,
        changes: {
          fromBudget: `${sourceBudget.budgetCode} (${sourceBudget.project?.name || sourceBudget.department})`,
          toBudget: `${targetBudget.budgetCode} (${targetBudget.project?.name || targetBudget.department})`,
          transferAmount,
          justification,
        },
      },
    });

    revalidatePath("/finance/budget");
    revalidatePath("/finance");
    return { success: true };
  } catch (error: any) {
    return { success: false, message: error?.message || "Failed to transfer budget funds." };
  }
}

"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { requireModulePermission } from "@/lib/permissions";
import { requireProjectTaskAccess } from "@/lib/projectAccess";
import {
  validateFormData,
  CreateBudgetAllocationSchema,
  UpdateBudgetAllocationSchema,
  RecordBudgetExpenditureSchema,
  ReviseBudgetAllocationSchema,
  TransferBudgetFundsSchema,
} from "@/lib/validation";

export async function createBudgetAllocation(formData: FormData): Promise<{ success: boolean; message?: string }> {
  try {
    const perm = await requireModulePermission(undefined, "FINANCE", "CREATE");
    if (!perm.allowed) {
      return { success: false, message: perm.message };
    }

    const validation = validateFormData(CreateBudgetAllocationSchema, formData);
    if (!validation.success) {
      return { success: false, message: validation.error };
    }
    const {
      fiscalYear,
      budgetType,
      projectId,
      department,
      totalAmount,
      allocatedAmount: rawAllocated,
      budgetCode: rawBudgetCode,
      status,
    } = validation.data;

    if (perm.userId && budgetType === "PROJECT" && projectId) {
      const taskAccess = await requireProjectTaskAccess(perm.userId, projectId, "VIEW_FINANCIALS");
      if (!taskAccess.allowed) {
        return { success: false, message: taskAccess.message };
      }
    }

    const allocatedAmount = rawAllocated ?? totalAmount;
    let budgetCode = rawBudgetCode;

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
    const perm = await requireModulePermission(undefined, "FINANCE", "CREATE");
    if (!perm.allowed) {
      return { success: false, message: perm.message };
    }

    const validation = validateFormData(RecordBudgetExpenditureSchema, formData);
    if (!validation.success) {
      return { success: false, message: validation.error };
    }
    const { budgetId, amount: expenseAmount, description } = validation.data;

    const currentBudget = await prisma.budget.findUnique({
      where: { id: budgetId },
      include: { project: true },
    });

    if (!currentBudget) {
      return { success: false, message: "Budget envelope not found." };
    }

    if (perm.userId && currentBudget.projectId) {
      const taskAccess = await requireProjectTaskAccess(perm.userId, currentBudget.projectId, "VIEW_FINANCIALS");
      if (!taskAccess.allowed) {
        return { success: false, message: taskAccess.message };
      }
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
    const perm = await requireModulePermission(undefined, "FINANCE", "UPDATE");
    if (!perm.allowed) {
      return { success: false, message: perm.message };
    }

    const validation = validateFormData(ReviseBudgetAllocationSchema, formData);
    if (!validation.success) {
      return { success: false, message: validation.error };
    }
    const { budgetId, totalAmount: newTotal, allocatedAmount: rawAllocated, reason } = validation.data;
    const newAllocated = rawAllocated ?? newTotal;

    const current = await prisma.budget.findUnique({
      where: { id: budgetId },
      include: { project: true },
    });

    if (!current) {
      return { success: false, message: "Budget envelope not found." };
    }

    if (perm.userId && current.projectId) {
      const taskAccess = await requireProjectTaskAccess(perm.userId, current.projectId, "VIEW_FINANCIALS");
      if (!taskAccess.allowed) {
        return { success: false, message: taskAccess.message };
      }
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
    const perm = await requireModulePermission(undefined, "FINANCE", "APPROVE");
    if (!perm.allowed) {
      return { success: false, message: perm.message };
    }

    const validation = validateFormData(TransferBudgetFundsSchema, formData);
    if (!validation.success) {
      return { success: false, message: validation.error };
    }
    const { sourceBudgetId, targetBudgetId, amount: transferAmount, justification } = validation.data;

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

    if (perm.userId && sourceBudget.projectId) {
      const taskAccess = await requireProjectTaskAccess(perm.userId, sourceBudget.projectId, "VIEW_FINANCIALS");
      if (!taskAccess.allowed) {
        return { success: false, message: taskAccess.message };
      }
    }
    if (perm.userId && targetBudget.projectId) {
      const taskAccess = await requireProjectTaskAccess(perm.userId, targetBudget.projectId, "VIEW_FINANCIALS");
      if (!taskAccess.allowed) {
        return { success: false, message: taskAccess.message };
      }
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

export async function updateBudgetAllocation(formData: FormData): Promise<{ success: boolean; message?: string }> {
  try {
    const perm = await requireModulePermission(undefined, "FINANCE", "UPDATE");
    if (!perm.allowed) {
      return { success: false, message: perm.message };
    }

    const validation = validateFormData(UpdateBudgetAllocationSchema, formData);
    if (!validation.success) {
      return { success: false, message: validation.error };
    }

    const {
      budgetId,
      fiscalYear,
      totalAmount,
      allocatedAmount: rawAllocated,
      status,
      budgetType,
      projectId,
      department,
    } = validation.data;

    const allocatedAmount = rawAllocated ?? totalAmount;

    const current = await prisma.budget.findUnique({
      where: { id: budgetId },
      include: { project: true },
    });

    if (!current) {
      return { success: false, message: "Budget envelope not found." };
    }

    const targetProjId = (budgetType === "PROJECT" ? projectId : null) || current.projectId;
    if (perm.userId && targetProjId) {
      const taskAccess = await requireProjectTaskAccess(perm.userId, targetProjId, "VIEW_FINANCIALS");
      if (!taskAccess.allowed) {
        return { success: false, message: taskAccess.message };
      }
    }

    const utilized = Number(current.utilizedAmount);
    if (totalAmount < utilized) {
      return {
        success: false,
        message: `Total ceiling cannot be reduced below the already utilized spend of ${utilized.toLocaleString()} ETB.`,
      };
    }

    const updated = await prisma.budget.update({
      where: { id: budgetId },
      data: {
        fiscalYear,
        totalAmount,
        allocatedAmount,
        status,
        department: budgetType === "DEPARTMENT" ? department : null,
        projectId: budgetType === "PROJECT" ? projectId : null,
      },
      include: { project: true },
    });

    await prisma.auditLog.create({
      data: {
        action: "UPDATE_BUDGET_ALLOCATION",
        entity: "Budget",
        entityId: budgetId,
        changes: {
          budgetCode: current.budgetCode,
          oldTotal: Number(current.totalAmount),
          newTotal: totalAmount,
          oldAllocated: Number(current.allocatedAmount),
          newAllocated: allocatedAmount,
          oldTarget: current.project ? current.project.name : current.department,
          newTarget: updated.project ? updated.project.name : updated.department,
          status,
        },
      },
    });

    revalidatePath("/finance/budget");
    revalidatePath("/finance");
    return { success: true };
  } catch (error: any) {
    console.error("Error updating budget allocation:", error);
    return { success: false, message: error?.message || "Failed to update budget allocation." };
  }
}

export async function deleteBudgetAllocation(budgetId: string): Promise<{ success: boolean; message?: string }> {
  try {
    const perm = await requireModulePermission(undefined, "FINANCE", "DELETE");
    if (!perm.allowed) {
      return { success: false, message: perm.message };
    }

    const budget = await prisma.budget.findUnique({
      where: { id: budgetId },
      include: { project: true },
    });

    if (!budget) {
      return { success: false, message: "Budget record not found." };
    }

    if (perm.userId && budget.projectId) {
      const taskAccess = await requireProjectTaskAccess(perm.userId, budget.projectId, "VIEW_FINANCIALS");
      if (!taskAccess.allowed) {
        return { success: false, message: taskAccess.message };
      }
    }

    const utilized = Number(budget.utilizedAmount);
    if (utilized > 0) {
      return {
        success: false,
        message: `Cannot delete budget envelope ${budget.budgetCode} because ${utilized.toLocaleString()} ETB of expenditures have already been recorded against it. Revise or close the envelope instead.`,
      };
    }

    await prisma.$transaction(async (tx) => {
      await tx.budget.delete({
        where: { id: budgetId },
      });

      await tx.auditLog.create({
        data: {
          action: "DELETE_BUDGET_ALLOCATION",
          entity: "Budget",
          entityId: budgetId,
          changes: {
            budgetCode: budget.budgetCode,
            target: budget.project ? budget.project.name : budget.department,
            totalAmount: Number(budget.totalAmount),
            fiscalYear: budget.fiscalYear,
          },
        },
      });
    });

    revalidatePath("/finance/budget");
    revalidatePath("/finance");
    return { success: true };
  } catch (error: any) {
    console.error("Error deleting budget allocation:", error);
    return { success: false, message: error?.message || "Failed to delete budget allocation." };
  }
}


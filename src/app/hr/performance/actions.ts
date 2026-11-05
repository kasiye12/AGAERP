"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import {
  calculateWeightedAppraisalScore,
  calculateMeritCompensation,
  generateAppraisalNumber,
} from "@/lib/performanceAppraisal";
import { validateFormData, CreatePerformanceAppraisalSchema, UpdatePerformanceAppraisalSchema } from "@/lib/validation";
import { requireModulePermission } from "@/lib/permissions";
import { checkUserProjectAccess } from "@/lib/projectAccess";

function safeRevalidate(path: string) {
  try {
    revalidatePath(path);
  } catch {
    // Ignore outside request context
  }
}

export async function createPerformanceAppraisal(
  formData: FormData
): Promise<{ success: boolean; message?: string; appraisalNo?: string }> {
  try {
    const auth = await requireModulePermission(undefined, "HR", "CREATE", "HRM_MANAGE_PERSONNEL");
    if (!auth.allowed) {
      return { success: false, message: auth.message };
    }

    const vResult = validateFormData(CreatePerformanceAppraisalSchema, formData);
    if (!vResult.success) {
      return { success: false, message: vResult.error };
    }

    const {
      employeeId,
      reviewPeriod,
      cycleType,
      qualityScore,
      timelinessScore,
      safetyScore,
      leadershipScore,
      resourceScore,
      feedback,
      strengths,
      improvements,
      recommendedAction,
      incrementPercent: customIncrement,
      bonusAmount: customBonus,
      proposedGrade,
      evaluatorName,
      evaluatorTitle,
      reviewerId,
    } = vResult.data;

    const employee = await prisma.employee.findUnique({
      where: { id: employeeId },
    });

    if (!employee) {
      return { success: false, message: "Employee not found." };
    }

    if (employee.projectId && auth.userId) {
      const hasAccess = await checkUserProjectAccess(auth.userId, employee.projectId);
      if (!hasAccess) {
        return { success: false, message: "Unauthorized: You do not have clearance to evaluate employees on this project." };
      }
    }

    // Weighted Score Calculation
    const scoring = calculateWeightedAppraisalScore({
      qualityScore,
      timelinessScore,
      safetyScore,
      leadershipScore,
      resourceScore,
    });

    const merit = calculateMeritCompensation(
      Number(employee.basicSalary),
      scoring.overallScore,
      customIncrement !== null ? customIncrement : undefined,
      customBonus !== null ? customBonus : undefined
    );

    const count = await prisma.performanceReview.count();
    const appraisalNo = generateAppraisalNumber(count + 1);

    const review = await prisma.performanceReview.create({
      data: {
        employeeId,
        appraisalNo,
        reviewPeriod,
        cycleType,
        score: scoring.overallScore,
        overallRating: scoring.ratingBracket.rating,
        qualityScore,
        timelinessScore,
        safetyScore,
        leadershipScore,
        resourceScore,
        feedback,
        strengths,
        improvements,
        recommendedAction,
        incrementPercent: merit.incrementPercent,
        bonusAmount: merit.bonusAmount,
        proposedGrade,
        reviewerId: reviewerId || "REV-ADMIN",
        evaluatorName,
        evaluatorTitle,
        status: "APPROVED",
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "CREATE_PERFORMANCE_APPRAISAL",
        entity: "PerformanceReview",
        entityId: review.id,
        changes: {
          appraisalNo,
          employee: `${employee.firstName} ${employee.lastName} (${employee.employeeCode})`,
          department: employee.department,
          reviewPeriod,
          score: scoring.overallScore,
          rating: scoring.ratingBracket.labelEn,
          recommendedAction,
          incrementPercent: merit.incrementPercent,
          bonusAmount: merit.bonusAmount,
        },
      },
    });

    safeRevalidate("/hr/performance");
    safeRevalidate("/hr");
    safeRevalidate(`/hr/employee/${employeeId}`);

    return {
      success: true,
      appraisalNo,
      message: `Performance appraisal (${appraisalNo}) recorded for ${employee.firstName} ${employee.lastName} with Score ${scoring.overallScore}/5.0 (${scoring.ratingBracket.labelEn}).`,
    };
  } catch (error: any) {
    console.error("Error creating performance appraisal:", error);
    return { success: false, message: error.message || "Failed to create performance appraisal." };
  }
}

export async function updatePerformanceAppraisal(
  formData: FormData
): Promise<{ success: boolean; message?: string }> {
  try {
    const auth = await requireModulePermission(undefined, "HR", "UPDATE", "HRM_MANAGE_PERSONNEL");
    if (!auth.allowed) {
      return { success: false, message: auth.message };
    }

    const vResult = validateFormData(UpdatePerformanceAppraisalSchema, formData);
    if (!vResult.success) {
      return { success: false, message: vResult.error };
    }

    const {
      id,
      reviewPeriod,
      cycleType,
      qualityScore,
      timelinessScore,
      safetyScore,
      leadershipScore,
      resourceScore,
      feedback,
      strengths,
      improvements,
      recommendedAction,
      incrementPercent: customIncrement,
      bonusAmount: customBonus,
      proposedGrade,
      evaluatorName,
      evaluatorTitle,
    } = vResult.data;

    const existing = await prisma.performanceReview.findUnique({
      where: { id },
      include: { employee: true },
    });

    if (!existing) {
      return { success: false, message: "Appraisal not found." };
    }

    if (existing.employee.projectId && auth.userId) {
      const hasAccess = await checkUserProjectAccess(auth.userId, existing.employee.projectId);
      if (!hasAccess) {
        return { success: false, message: "Unauthorized: You do not have clearance to update appraisals for this project." };
      }
    }

    // Weighted Score Calculation
    const scoring = calculateWeightedAppraisalScore({
      qualityScore,
      timelinessScore,
      safetyScore,
      leadershipScore,
      resourceScore,
    });

    const merit = calculateMeritCompensation(
      Number(existing.employee.basicSalary),
      scoring.overallScore,
      customIncrement !== null ? customIncrement : undefined,
      customBonus !== null ? customBonus : undefined
    );

    await prisma.performanceReview.update({
      where: { id },
      data: {
        reviewPeriod,
        cycleType,
        score: scoring.overallScore,
        overallRating: scoring.ratingBracket.rating,
        qualityScore,
        timelinessScore,
        safetyScore,
        leadershipScore,
        resourceScore,
        feedback,
        strengths: strengths || null,
        improvements: improvements || null,
        recommendedAction,
        incrementPercent: merit.incrementPercent,
        bonusAmount: merit.bonusAmount,
        proposedGrade: proposedGrade || null,
        evaluatorName: evaluatorName || existing.evaluatorName,
        evaluatorTitle: evaluatorTitle || existing.evaluatorTitle,
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "UPDATE_PERFORMANCE_APPRAISAL",
        entity: "PerformanceReview",
        entityId: id,
        changes: {
          appraisalNo: existing.appraisalNo,
          employee: `${existing.employee.firstName} ${existing.employee.lastName}`,
          reviewPeriod,
          score: scoring.overallScore,
          rating: scoring.ratingBracket.labelEn,
          recommendedAction,
          incrementPercent: merit.incrementPercent,
          bonusAmount: merit.bonusAmount,
        },
      },
    });

    safeRevalidate("/hr/performance");
    safeRevalidate("/hr");
    safeRevalidate(`/hr/employee/${existing.employeeId}`);

    return {
      success: true,
      message: `Performance appraisal (${existing.appraisalNo}) updated successfully with score ${scoring.overallScore}/5.0 (${scoring.ratingBracket.labelEn}).`,
    };
  } catch (error: any) {
    console.error("Error updating performance appraisal:", error);
    return { success: false, message: error.message || "Failed to update appraisal." };
  }
}

export async function submitEmployeeComments(
  id: string,
  comments: string
): Promise<{ success: boolean; message?: string }> {
  try {
    const auth = await requireModulePermission(undefined, "HR", "UPDATE", "HRM_MANAGE_PERSONNEL");
    if (!auth.allowed) {
      return { success: false, message: auth.message };
    }

    if (!id || typeof id !== "string" || !id.trim() || !comments || typeof comments !== "string" || !comments.trim()) {
      return { success: false, message: "Valid appraisal ID and employee comments are required." };
    }

    const review = await prisma.performanceReview.findUnique({
      where: { id: id.trim() },
      include: { employee: true },
    });

    if (!review) {
      return { success: false, message: "Appraisal not found." };
    }

    if (review.employee.projectId && auth.userId) {
      const hasAccess = await checkUserProjectAccess(auth.userId, review.employee.projectId);
      if (!hasAccess) {
        return { success: false, message: "Unauthorized: You do not have clearance to delete appraisals for this project." };
      }
    }

    await prisma.performanceReview.update({
      where: { id: id.trim() },
      data: {
        employeeComments: comments.trim(),
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "SUBMIT_APPRAISEE_COMMENTS",
        entity: "PerformanceReview",
        entityId: id.trim(),
        changes: {
          appraisalNo: review.appraisalNo,
          employee: `${review.employee.firstName} ${review.employee.lastName}`,
          employeeComments: comments.trim(),
        },
      },
    });

    safeRevalidate("/hr/performance");
    safeRevalidate(`/hr/employee/${review.employeeId}`);

    return { success: true, message: "Employee appraisal comments submitted successfully." };
  } catch (error: any) {
    console.error("Error submitting employee comments:", error);
    return { success: false, message: error.message || "Failed to submit comments." };
  }
}

export async function deletePerformanceAppraisal(
  id: string
): Promise<{ success: boolean; message?: string }> {
  try {
    const auth = await requireModulePermission(undefined, "HR", "DELETE", "HRM_MANAGE_PERSONNEL");
    if (!auth.allowed) {
      return { success: false, message: auth.message };
    }

    if (!id || typeof id !== "string" || !id.trim()) {
      return { success: false, message: "Valid appraisal ID is required." };
    }

    const review = await prisma.performanceReview.findUnique({
      where: { id: id.trim() },
      include: { employee: true },
    });

    if (!review) {
      return { success: false, message: "Appraisal not found." };
    }

    if (review.employee.projectId && auth.userId) {
      const hasAccess = await checkUserProjectAccess(auth.userId, review.employee.projectId);
      if (!hasAccess) {
        return { success: false, message: "Unauthorized: You do not have clearance to delete appraisals for this project." };
      }
    }

    await prisma.performanceReview.delete({
      where: { id: id.trim() },
    });

    await prisma.auditLog.create({
      data: {
        action: "DELETE_PERFORMANCE_APPRAISAL",
        entity: "PerformanceReview",
        entityId: id,
        changes: {
          appraisalNo: review.appraisalNo,
          employee: `${review.employee.firstName} ${review.employee.lastName}`,
        },
      },
    });

    safeRevalidate("/hr/performance");
    safeRevalidate(`/hr/employee/${review.employeeId}`);

    return { success: true, message: "Performance appraisal deleted." };
  } catch (error: any) {
    console.error("Error deleting performance appraisal:", error);
    return { success: false, message: error.message || "Failed to delete appraisal." };
  }
}

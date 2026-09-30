"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import {
  calculateWeightedAppraisalScore,
  calculateMeritCompensation,
  generateAppraisalNumber,
} from "@/lib/performanceAppraisal";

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
    const employeeId = (formData.get("employeeId") as string)?.trim();
    const reviewPeriod = (formData.get("reviewPeriod") as string)?.trim();
    const cycleType = (formData.get("cycleType") as string)?.trim() || "ANNUAL";
    const qualityScore = parseFloat((formData.get("qualityScore") as string) || "4.0");
    const timelinessScore = parseFloat((formData.get("timelinessScore") as string) || "4.0");
    const safetyScore = parseFloat((formData.get("safetyScore") as string) || "4.0");
    const leadershipScore = parseFloat((formData.get("leadershipScore") as string) || "4.0");
    const resourceScore = parseFloat((formData.get("resourceScore") as string) || "4.0");

    const feedback = (formData.get("feedback") as string)?.trim();
    const strengths = (formData.get("strengths") as string)?.trim() || null;
    const improvements = (formData.get("improvements") as string)?.trim() || null;
    const recommendedAction = (formData.get("recommendedAction") as string)?.trim() || "SALARY_INCREMENT";
    const customIncrementStr = formData.get("incrementPercent") as string;
    const customBonusStr = formData.get("bonusAmount") as string;
    const proposedGrade = (formData.get("proposedGrade") as string)?.trim() || null;

    const evaluatorName = (formData.get("evaluatorName") as string)?.trim() || "Resident Project Engineer";
    const evaluatorTitle = (formData.get("evaluatorTitle") as string)?.trim() || "Site Supervisor";
    const reviewerId = (formData.get("reviewerId") as string)?.trim() || "REV-ADMIN";

    if (!employeeId || !reviewPeriod || !feedback) {
      return { success: false, message: "Employee, review period, and qualitative feedback are required." };
    }

    const employee = await prisma.employee.findUnique({
      where: { id: employeeId },
    });

    if (!employee) {
      return { success: false, message: "Employee not found." };
    }

    // Weighted Score Calculation
    const scoring = calculateWeightedAppraisalScore({
      qualityScore,
      timelinessScore,
      safetyScore,
      leadershipScore,
      resourceScore,
    });

    const customIncrement = customIncrementStr ? parseFloat(customIncrementStr) : undefined;
    const customBonus = customBonusStr ? parseFloat(customBonusStr) : undefined;

    const merit = calculateMeritCompensation(
      Number(employee.basicSalary),
      scoring.overallScore,
      customIncrement,
      customBonus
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
        reviewerId,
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

export async function submitEmployeeComments(
  id: string,
  comments: string
): Promise<{ success: boolean; message?: string }> {
  try {
    const review = await prisma.performanceReview.findUnique({
      where: { id },
      include: { employee: true },
    });

    if (!review) {
      return { success: false, message: "Appraisal not found." };
    }

    await prisma.performanceReview.update({
      where: { id },
      data: {
        employeeComments: comments,
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "SUBMIT_APPRAISEE_COMMENTS",
        entity: "PerformanceReview",
        entityId: id,
        changes: {
          appraisalNo: review.appraisalNo,
          employee: `${review.employee.firstName} ${review.employee.lastName}`,
          employeeComments: comments,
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
    const review = await prisma.performanceReview.findUnique({
      where: { id },
      include: { employee: true },
    });

    if (!review) {
      return { success: false, message: "Appraisal not found." };
    }

    await prisma.performanceReview.delete({
      where: { id },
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

"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import {
  validateFormData,
  CreateDisputeAdjudicationSchema,
} from "@/lib/validation";
import { generateDocumentSecurityHash } from "@/lib/documentSecurity";
import { requireModulePermission } from "@/lib/permissions";
import { requireProjectTaskAccess } from "@/lib/projectAccess";

/**
 * Generate sequential Dispute Reference Number: DAB-YYYY-DISP-XXXX
 */
export async function getNextDisputeNumber(): Promise<string> {
  const currentYear = new Date().getFullYear();
  const prefix = `DAB-${currentYear}-DISP-`;

  const lastRecord = await prisma.disputeAdjudication.findFirst({
    where: {
      disputeNo: {
        startsWith: prefix,
      },
    },
    orderBy: {
      disputeNo: "desc",
    },
  });

  if (!lastRecord) {
    return `${prefix}0001`;
  }

  const parts = lastRecord.disputeNo.split("-");
  const lastSeq = parseInt(parts[parts.length - 1], 10);
  const nextSeq = isNaN(lastSeq) ? 1 : lastSeq + 1;
  return `${prefix}${nextSeq.toString().padStart(4, "0")}`;
}

/**
 * Create a new Dispute Adjudication Board Referral & Decision Record (Model DAB-01 / FIDIC Cl. 20.2-20.8)
 */
export async function createDisputeAdjudication(formData: FormData) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return {
        success: false,
        error: "Unauthorized: Active session required to submit DAB dispute referral.",
      };
    }

    const perm = await requireModulePermission(undefined, "CONTRACTS", "CREATE", "CON_MANAGE_VARIATIONS");
    if (!perm.allowed) {
      return { success: false, error: perm.message };
    }

    const vResult = validateFormData(CreateDisputeAdjudicationSchema, formData);
    if (!vResult.success) {
      return { success: false, error: vResult.error };
    }

    const {
      contractId,
      projectId,
      claimId,
      title,
      disputeType,
      referralParty,
      referralDate,
      referralDateEth,
      statutoryDeadline84,
      dabBoardType,
      chairmanName,
      contractorMember,
      employerMember,
      adjudicatorFeePerDay,
      claimedAmount,
      claimedEotDays,
      engineerDeterminationAmount,
      engineerDeterminationEot,
      hearingDate,
      hearingLocation,
      dabDecisionDate,
      awardedAmount,
      awardedEotDays,
      dabDecisionSummary,
      interestRate,
      nodSubmitted,
      nodDate,
      nodParty,
      nodRef,
      statutoryNodDeadline28,
      amicableSettlementExpiry,
      arbitrationForum,
      arbitrationRef,
      arbitrationTribunal,
      arbitrationAwardAmount,
      arbitrationAwardEotDays,
      status,
      contractorRepresentative,
      supervisingConsultant,
      employerRepresentative,
      adjudicatorSignatory,
    } = vResult.data;

    if (projectId) {
      const taskAccess = await requireProjectTaskAccess(perm.userId || (session.user as any)?.id || "", projectId, "VIEW_FINANCIALS");
      if (!taskAccess.allowed) {
        return { success: false, error: taskAccess.message };
      }
    }

    // Automatic calculation of statutory deadlines
    const refDateObj = new Date(referralDate);
    const deadline84Obj = statutoryDeadline84
      ? new Date(statutoryDeadline84)
      : new Date(refDateObj.getTime() + 84 * 24 * 60 * 60 * 1000);

    const nodDeadline28Obj = dabDecisionDate
      ? new Date(new Date(dabDecisionDate).getTime() + 28 * 24 * 60 * 60 * 1000)
      : null;

    const amicableExpiryObj = nodDate
      ? new Date(new Date(nodDate).getTime() + 56 * 24 * 60 * 60 * 1000)
      : null;

    const disputeNo = await getNextDisputeNumber();

    // Cryptographic security hash
    const sec = generateDocumentSecurityHash({
      referenceNumber: disputeNo,
      documentType: "MODEL_DAB_01",
      title: `DAB Dispute • ${title}`,
      department: "CONTRACTS_COMMERCIAL",
      issueDate: dabDecisionDate ? new Date(dabDecisionDate) : refDateObj,
      projectId: projectId || undefined,
      totalValuation: awardedAmount > 0 ? Number(awardedAmount) : Number(claimedAmount),
    });

    const newDispute = await prisma.disputeAdjudication.create({
      data: {
        disputeNo,
        formCode: "MODEL DAB-01",
        docRef: "OF/AGA/CON/073",
        issueNo: "01 • 2026",
        title,
        disputeType,
        referralParty,
        referralDate: refDateObj,
        referralDateEth: referralDateEth || null,
        statutoryDeadline84: deadline84Obj,

        dabBoardType,
        chairmanName,
        contractorMember: contractorMember || null,
        employerMember: employerMember || null,
        adjudicatorFeePerDay,

        claimedAmount,
        claimedEotDays,
        engineerDeterminationAmount,
        engineerDeterminationEot,

        hearingDate: hearingDate ? new Date(hearingDate) : null,
        hearingLocation: hearingLocation || "Addis Ababa (AACCSA / Site Office)",
        dabDecisionDate: dabDecisionDate ? new Date(dabDecisionDate) : null,
        awardedAmount,
        awardedEotDays,
        dabDecisionSummary: dabDecisionSummary || null,
        interestRate,

        nodSubmitted,
        nodDate: nodDate ? new Date(nodDate) : null,
        nodParty: nodParty || null,
        nodRef: nodRef || null,
        statutoryNodDeadline28: nodDeadline28Obj,
        amicableSettlementExpiry: amicableExpiryObj,

        arbitrationForum: arbitrationForum || null,
        arbitrationRef: arbitrationRef || null,
        arbitrationTribunal: arbitrationTribunal || null,
        arbitrationAwardAmount: arbitrationAwardAmount || null,
        arbitrationAwardEotDays: arbitrationAwardEotDays || null,

        status: status || (dabDecisionDate ? "DECISION_ISSUED_BINDING" : "IN_ADJUDICATION"),

        contractorRepresentative:
          contractorRepresentative || "Eng. Dawit Tadesse (Senior Commercial Director)",
        supervisingConsultant:
          supervisingConsultant || "Eng. Fikru Haile (Chief Resident Engineer)",
        employerRepresentative:
          employerRepresentative || "Ato Getachew Molla (ERA / AACRA Director General)",
        adjudicatorSignatory:
          adjudicatorSignatory || "Eng. Zewdu Mekonnen (DAB Board Chairman / Chartered Arbitrator)",

        securityHash: sec.sha256Hash,
        securityLevel: "RESTRICTED",

        contractId,
        projectId: projectId || null,
        claimId: claimId || null,
      },
    });

    // Update parent claim status if referenced
    if (claimId) {
      await prisma.contractClaim.update({
        where: { id: claimId },
        data: {
          status: "REFERRED_TO_DAB",
        },
      });
    }

    // Immutable Audit Log
    try {
      await prisma.auditLog.create({
        data: {
          action: "CREATE",
          entity: "DisputeAdjudication",
          entityId: newDispute.id,
          userId: (session.user as any)?.id || null,
          changes: {
            disputeNo: newDispute.disputeNo,
            title: newDispute.title,
            claimedAmount: Number(newDispute.claimedAmount),
            claimedEotDays: newDispute.claimedEotDays,
            awardedAmount: Number(newDispute.awardedAmount),
            status: newDispute.status,
            securityHash: sec.sha256Hash,
          },
        },
      });
    } catch (auditErr) {
      console.warn("Audit log creation warning:", auditErr);
    }

    revalidatePath("/contracts/disputes");
    return {
      success: true,
      dispute: newDispute,
    };
  } catch (error: any) {
    console.error("Error creating Dispute Adjudication:", error);
    return {
      success: false,
      error: error.message || "Failed to submit Dispute Adjudication record.",
    };
  }
}

/**
 * Update Dispute Adjudication status, hearing, decision, or NOD details
 */
export async function updateDisputeStatus(id: string, formData: FormData) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return { success: false, error: "Unauthorized" };
    }

    const perm = await requireModulePermission(undefined, "CONTRACTS", "UPDATE", "CON_MANAGE_VARIATIONS");
    if (!perm.allowed) {
      return { success: false, error: perm.message };
    }

    const dispute = await prisma.disputeAdjudication.findUnique({
      where: { id },
    });

    if (!dispute) {
      return { success: false, error: "Dispute record not found." };
    }

    if (dispute.projectId) {
      const taskAccess = await requireProjectTaskAccess(perm.userId || (session.user as any)?.id || "", dispute.projectId, "VIEW_FINANCIALS");
      if (!taskAccess.allowed) {
        return { success: false, error: taskAccess.message };
      }
    }

    const status = formData.get("status") as string;
    const dabDecisionDateStr = formData.get("dabDecisionDate") as string;
    const awardedAmountStr = formData.get("awardedAmount") as string;
    const awardedEotDaysStr = formData.get("awardedEotDays") as string;
    const dabDecisionSummary = formData.get("dabDecisionSummary") as string;
    const interestRateStr = formData.get("interestRate") as string;

    const nodSubmittedRaw = formData.get("nodSubmitted");
    const nodSubmitted = nodSubmittedRaw === "true" || nodSubmittedRaw === "on";
    const nodDateStr = formData.get("nodDate") as string;
    const nodParty = formData.get("nodParty") as string;
    const nodRef = formData.get("nodRef") as string;

    const arbitrationForum = formData.get("arbitrationForum") as string;
    const arbitrationAwardAmountStr = formData.get("arbitrationAwardAmount") as string;
    const arbitrationAwardEotDaysStr = formData.get("arbitrationAwardEotDays") as string;

    const hearingDateStr = formData.get("hearingDate") as string;
    const hearingLocation = formData.get("hearingLocation") as string;

    const dabDecisionDate = dabDecisionDateStr ? new Date(dabDecisionDateStr) : dispute.dabDecisionDate;
    const awardedAmount = awardedAmountStr ? parseFloat(awardedAmountStr) : Number(dispute.awardedAmount);
    const awardedEotDays = awardedEotDaysStr ? parseInt(awardedEotDaysStr, 10) : dispute.awardedEotDays;

    const nodDate = nodDateStr ? new Date(nodDateStr) : dispute.nodDate;
    const nodDeadline28 = dabDecisionDate
      ? new Date(dabDecisionDate.getTime() + 28 * 24 * 60 * 60 * 1000)
      : dispute.statutoryNodDeadline28;

    const amicableExpiry = nodDate
      ? new Date(nodDate.getTime() + 56 * 24 * 60 * 60 * 1000)
      : dispute.amicableSettlementExpiry;

    // Recalculate security hash
    const sec = generateDocumentSecurityHash({
      referenceNumber: dispute.disputeNo,
      documentType: "MODEL_DAB_01",
      title: `DAB Dispute • ${dispute.title}`,
      department: "CONTRACTS_COMMERCIAL",
      issueDate: dabDecisionDate || dispute.referralDate,
      projectId: dispute.projectId || undefined,
      totalValuation: awardedAmount > 0 ? awardedAmount : Number(dispute.claimedAmount),
    });

    const updated = await prisma.disputeAdjudication.update({
      where: { id },
      data: {
        status: status || dispute.status,
        hearingDate: hearingDateStr ? new Date(hearingDateStr) : dispute.hearingDate,
        hearingLocation: hearingLocation || dispute.hearingLocation,
        dabDecisionDate,
        awardedAmount,
        awardedEotDays,
        dabDecisionSummary: dabDecisionSummary || dispute.dabDecisionSummary,
        interestRate: interestRateStr ? parseFloat(interestRateStr) : dispute.interestRate,

        nodSubmitted,
        nodDate,
        nodParty: nodParty || dispute.nodParty,
        nodRef: nodRef || dispute.nodRef,
        statutoryNodDeadline28: nodDeadline28,
        amicableSettlementExpiry: amicableExpiry,

        arbitrationForum: arbitrationForum || dispute.arbitrationForum,
        arbitrationAwardAmount: arbitrationAwardAmountStr
          ? parseFloat(arbitrationAwardAmountStr)
          : dispute.arbitrationAwardAmount,
        arbitrationAwardEotDays: arbitrationAwardEotDaysStr
          ? parseInt(arbitrationAwardEotDaysStr, 10)
          : dispute.arbitrationAwardEotDays,

        securityHash: sec.sha256Hash,
      },
    });

    try {
      await prisma.auditLog.create({
        data: {
          action: "UPDATE",
          entity: "DisputeAdjudication",
          entityId: id,
          userId: (session.user as any)?.id || null,
          changes: {
            oldStatus: dispute.status,
            newStatus: updated.status,
            awardedAmount: Number(updated.awardedAmount),
            awardedEotDays: updated.awardedEotDays,
            nodSubmitted: updated.nodSubmitted,
          },
        },
      });
    } catch (auditErr) {
      console.warn("Audit log creation warning:", auditErr);
    }

    revalidatePath("/contracts/disputes");
    return { success: true, dispute: updated };
  } catch (error: any) {
    console.error("Error updating Dispute Adjudication:", error);
    return { success: false, error: error.message || "Failed to update dispute status." };
  }
}

/**
 * Delete a Dispute Adjudication record
 */
export async function deleteDisputeAdjudication(id: string) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return { success: false, error: "Unauthorized" };
    }

    const perm = await requireModulePermission(undefined, "CONTRACTS", "DELETE", "CON_MANAGE_VARIATIONS");
    if (!perm.allowed) {
      return { success: false, error: perm.message };
    }

    const dispute = await prisma.disputeAdjudication.findUnique({
      where: { id },
    });

    if (!dispute) {
      return { success: false, error: "Dispute record not found." };
    }

    if (dispute.projectId) {
      const taskAccess = await requireProjectTaskAccess(perm.userId || (session.user as any)?.id || "", dispute.projectId, "VIEW_FINANCIALS");
      if (!taskAccess.allowed) {
        return { success: false, error: taskAccess.message };
      }
    }

    await prisma.disputeAdjudication.delete({
      where: { id },
    });

    try {
      await prisma.auditLog.create({
        data: {
          action: "DELETE",
          entity: "DisputeAdjudication",
          entityId: id,
          userId: (session.user as any)?.id || null,
          changes: {
            deletedDisputeNo: dispute.disputeNo,
            title: dispute.title,
          },
        },
      });
    } catch (auditErr) {
      console.warn("Audit log creation warning:", auditErr);
    }

    revalidatePath("/contracts/disputes");
    return { success: true };
  } catch (error: any) {
    console.error("Error deleting Dispute Adjudication:", error);
    return { success: false, error: error.message || "Failed to delete dispute record." };
  }
}

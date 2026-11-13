"use server";

import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { revalidatePath } from "next/cache";
import {
  STANDARD_ETHIOPIAN_CHECK_TEMPLATES,
  generateReprintAuthToken,
  CheckTemplateFieldPositions,
} from "@/lib/checkPrinting";

// Helper to get active user
async function getActiveUser() {
  let session = null;
  try {
    session = await getServerSession(authOptions);
  } catch (e) {
    // Graceful fallback for non-request contexts
  }
  const username = session?.user?.username || (session?.user as any)?.name || "system_user";
  const role = (session?.user as any)?.role || "User";
  const isAdmin =
    (session?.user as any)?.role?.code === "ROLE_SYS_ADMIN" ||
    (session?.user as any)?.role?.name?.toLowerCase().includes("admin") ||
    session?.user?.username === "admin";

  return {
    username,
    role,
    userId: (session?.user as any)?.id || username,
    isAdmin,
  };
}

// ============================================================================
// 1. CHECK PRINT TEMPLATE ACTIONS
// ============================================================================

export async function getCheckTemplates() {
  try {
    let templates = await prisma.checkPrintTemplate.findMany({
      orderBy: [{ isDefault: "desc" }, { name: "asc" }],
    });

    // Seed defaults if empty
    if (templates.length === 0) {
      for (const tpl of STANDARD_ETHIOPIAN_CHECK_TEMPLATES) {
        await prisma.checkPrintTemplate.create({
          data: {
            code: tpl.code,
            name: tpl.name,
            bankName: tpl.bankName,
            description: tpl.description,
            isDefault: tpl.isDefault,
            checkWidthMm: tpl.checkWidthMm,
            checkHeightMm: tpl.checkHeightMm,
            orientation: tpl.orientation,
            feedDirection: tpl.feedDirection,
            fontFamily: tpl.fontFamily,
            currency: tpl.currency,
            currencyWords: tpl.currencyWords,
            fractionWords: tpl.fractionWords,
            amountPrefix: tpl.amountPrefix,
            amountSuffix: tpl.amountSuffix,
            wordsPrefix: tpl.wordsPrefix,
            wordsSuffix: tpl.wordsSuffix,
            accountPayeeCross: tpl.accountPayeeCross,
            accountPayeeText: tpl.accountPayeeText,
            strikeBearer: tpl.strikeBearer,
            printCheckNumber: tpl.printCheckNumber,
            printVoucherRef: tpl.printVoucherRef,
            printSignatoryLabels: tpl.printSignatoryLabels,
            fieldPositions: JSON.stringify(tpl.fieldPositions),
          },
        });
      }
      templates = await prisma.checkPrintTemplate.findMany({
        orderBy: [{ isDefault: "desc" }, { name: "asc" }],
      });
    }

    return templates.map((t) => ({
      ...t,
      fieldPositions: JSON.parse(t.fieldPositions as string) as CheckTemplateFieldPositions,
    }));
  } catch (error: any) {
    console.error("Failed to fetch check templates:", error);
    throw new Error(error.message || "Failed to fetch check templates");
  }
}

export async function getCheckTemplateById(id: string) {
  try {
    const template = await prisma.checkPrintTemplate.findUnique({
      where: { id },
      include: {
        bankAccounts: {
          select: { id: true, bankName: true, accountNumber: true, branchName: true },
        },
      },
    });

    if (!template) return null;

    return {
      ...template,
      fieldPositions: JSON.parse(template.fieldPositions as string) as CheckTemplateFieldPositions,
    };
  } catch (error: any) {
    console.error("Failed to get check template:", error);
    throw new Error(error.message || "Failed to get check template");
  }
}

export async function createCheckTemplate(data: {
  code: string;
  name: string;
  bankName: string;
  description?: string;
  isDefault?: boolean;
  checkWidthMm: number;
  checkHeightMm: number;
  orientation?: string;
  feedDirection?: string;
  fontFamily?: string;
  currency?: string;
  currencyWords?: string;
  fractionWords?: string;
  amountPrefix?: string;
  amountSuffix?: string;
  wordsPrefix?: string;
  wordsSuffix?: string;
  accountPayeeCross?: boolean;
  accountPayeeText?: string;
  strikeBearer?: boolean;
  printCheckNumber?: boolean;
  printVoucherRef?: boolean;
  printSignatoryLabels?: boolean;
  fieldPositions: CheckTemplateFieldPositions;
}) {
  try {
    if (data.isDefault) {
      await prisma.checkPrintTemplate.updateMany({
        where: { bankName: data.bankName },
        data: { isDefault: false },
      });
    }

    const template = await prisma.checkPrintTemplate.create({
      data: {
        code: data.code.toUpperCase().trim(),
        name: data.name.trim(),
        bankName: data.bankName.trim(),
        description: data.description?.trim() || null,
        isDefault: Boolean(data.isDefault),
        checkWidthMm: Number(data.checkWidthMm),
        checkHeightMm: Number(data.checkHeightMm),
        orientation: data.orientation || "LANDSCAPE",
        feedDirection: data.feedDirection || "RIGHT_FIRST",
        fontFamily: data.fontFamily || "'Courier Prime', 'Courier New', Courier, monospace",
        currency: data.currency || "ETB",
        currencyWords: data.currencyWords || "Birr",
        fractionWords: data.fractionWords || "Cents",
        amountPrefix: data.amountPrefix ?? "**ETB ",
        amountSuffix: data.amountSuffix ?? "**",
        wordsPrefix: data.wordsPrefix ?? "***",
        wordsSuffix: data.wordsSuffix ?? "ONLY ***",
        accountPayeeCross: data.accountPayeeCross ?? true,
        accountPayeeText: data.accountPayeeText ?? "A/C PAYEE ONLY",
        strikeBearer: data.strikeBearer ?? true,
        printCheckNumber: data.printCheckNumber ?? false,
        printVoucherRef: data.printVoucherRef ?? true,
        printSignatoryLabels: data.printSignatoryLabels ?? true,
        fieldPositions: JSON.stringify(data.fieldPositions),
      },
    });

    revalidatePath("/finance/checks");
    return { success: true, template };
  } catch (error: any) {
    console.error("Failed to create check template:", error);
    return { success: false, error: error.message || "Failed to create check template" };
  }
}

export async function updateCheckTemplate(
  id: string,
  data: Partial<{
    name: string;
    bankName: string;
    description: string;
    isDefault: boolean;
    checkWidthMm: number;
    checkHeightMm: number;
    orientation: string;
    feedDirection: string;
    fontFamily: string;
    currency: string;
    currencyWords: string;
    fractionWords: string;
    amountPrefix: string;
    amountSuffix: string;
    wordsPrefix: string;
    wordsSuffix: string;
    accountPayeeCross: boolean;
    accountPayeeText: string;
    strikeBearer: boolean;
    printCheckNumber: boolean;
    printVoucherRef: boolean;
    printSignatoryLabels: boolean;
    fieldPositions: CheckTemplateFieldPositions;
    status: string;
  }>
) {
  try {
    const existing = await prisma.checkPrintTemplate.findUnique({ where: { id } });
    if (!existing) return { success: false, error: "Template not found" };

    if (data.isDefault && (data.bankName || existing.bankName)) {
      await prisma.checkPrintTemplate.updateMany({
        where: { bankName: data.bankName || existing.bankName, id: { not: id } },
        data: { isDefault: false },
      });
    }

    const updatePayload: any = { ...data };
    if (data.fieldPositions) {
      updatePayload.fieldPositions = JSON.stringify(data.fieldPositions);
    }
    if (data.checkWidthMm !== undefined) updatePayload.checkWidthMm = Number(data.checkWidthMm);
    if (data.checkHeightMm !== undefined) updatePayload.checkHeightMm = Number(data.checkHeightMm);

    const template = await prisma.checkPrintTemplate.update({
      where: { id },
      data: updatePayload,
    });

    revalidatePath("/finance/checks");
    return { success: true, template };
  } catch (error: any) {
    console.error("Failed to update check template:", error);
    return { success: false, error: error.message || "Failed to update check template" };
  }
}

export async function duplicateCheckTemplate(id: string, newCode?: string, newName?: string) {
  try {
    const original = await prisma.checkPrintTemplate.findUnique({ where: { id } });
    if (!original) return { success: false, error: "Original template not found" };

    const randomSuffix = Math.floor(100 + Math.random() * 900);
    const code = (newCode || `${original.code}-COPY-${randomSuffix}`).toUpperCase().trim();
    const name = newName || `${original.name} (Copy)`;

    const duplicated = await prisma.checkPrintTemplate.create({
      data: {
        code,
        name,
        bankName: original.bankName,
        description: `Duplicated from ${original.name}`,
        isDefault: false,
        checkWidthMm: original.checkWidthMm,
        checkHeightMm: original.checkHeightMm,
        orientation: original.orientation,
        feedDirection: original.feedDirection,
        fontFamily: original.fontFamily,
        currency: original.currency,
        currencyWords: original.currencyWords,
        fractionWords: original.fractionWords,
        amountPrefix: original.amountPrefix,
        amountSuffix: original.amountSuffix,
        wordsPrefix: original.wordsPrefix,
        wordsSuffix: original.wordsSuffix,
        accountPayeeCross: original.accountPayeeCross,
        accountPayeeText: original.accountPayeeText,
        strikeBearer: original.strikeBearer,
        printCheckNumber: original.printCheckNumber,
        printVoucherRef: original.printVoucherRef,
        printSignatoryLabels: original.printSignatoryLabels,
        fieldPositions: original.fieldPositions as any,
      },
    });

    revalidatePath("/finance/checks");
    return { success: true, template: duplicated };
  } catch (error: any) {
    console.error("Failed to duplicate template:", error);
    return { success: false, error: error.message || "Failed to duplicate template" };
  }
}

export async function deleteCheckTemplate(id: string) {
  try {
    const inUse = await prisma.bankCheck.count({ where: { templateId: id } });
    if (inUse > 0) {
      return {
        success: false,
        error: `Cannot delete template: it is referenced by ${inUse} bank check(s). You can mark it INACTIVE instead.`,
      };
    }

    await prisma.checkPrintTemplate.delete({ where: { id } });
    revalidatePath("/finance/checks");
    return { success: true };
  } catch (error: any) {
    console.error("Failed to delete check template:", error);
    return { success: false, error: error.message || "Failed to delete check template" };
  }
}

export async function setDefaultCheckTemplate(id: string) {
  try {
    const template = await prisma.checkPrintTemplate.findUnique({ where: { id } });
    if (!template) return { success: false, error: "Template not found" };

    await prisma.checkPrintTemplate.updateMany({
      where: { bankName: template.bankName },
      data: { isDefault: false },
    });

    await prisma.checkPrintTemplate.update({
      where: { id },
      data: { isDefault: true },
    });

    revalidatePath("/finance/checks");
    return { success: true };
  } catch (error: any) {
    console.error("Failed to set default template:", error);
    return { success: false, error: error.message || "Failed to set default template" };
  }
}

// ============================================================================
// 2. BANK CHECK REGISTER ACTIONS
// ============================================================================

export async function getBankChecks(filter?: {
  status?: string;
  bankAccountId?: string;
  search?: string;
}) {
  try {
    const where: any = {};

    if (filter?.status && filter.status !== "ALL") {
      where.status = filter.status;
    }

    if (filter?.bankAccountId && filter.bankAccountId !== "ALL") {
      where.bankAccountId = filter.bankAccountId;
    }

    if (filter?.search) {
      const q = filter.search.trim();
      where.OR = [
        { checkNumber: { contains: q, mode: "insensitive" } },
        { payeeName: { contains: q, mode: "insensitive" } },
        { memo: { contains: q, mode: "insensitive" } },
      ];
    }

    const checks = await prisma.bankCheck.findMany({
      where,
      include: {
        bankAccount: {
          select: { id: true, bankName: true, accountNumber: true, branchName: true, currency: true },
        },
        template: {
          select: { id: true, code: true, name: true, checkWidthMm: true, checkHeightMm: true },
        },
        paymentVoucher: {
          select: { id: true, voucherNo: true, payeeName: true, netPayable: true, status: true },
        },
        reprintRequests: {
          orderBy: { requestedAt: "desc" },
          take: 1,
        },
      },
      orderBy: { createdAt: "desc" },
    });

    return checks;
  } catch (error: any) {
    console.error("Failed to fetch bank checks:", error);
    throw new Error(error.message || "Failed to fetch bank checks");
  }
}

export async function getBankCheckById(id: string) {
  try {
    const check = await prisma.bankCheck.findUnique({
      where: { id },
      include: {
        bankAccount: true,
        template: true,
        paymentVoucher: true,
        reprintRequests: {
          orderBy: { requestedAt: "desc" },
        },
        printLogs: {
          orderBy: { printedAt: "desc" },
        },
      },
    });

    if (!check) return null;

    let parsedFieldPositions: CheckTemplateFieldPositions | null = null;
    if (check.template?.fieldPositions) {
      parsedFieldPositions = JSON.parse(check.template.fieldPositions as string);
    }

    return {
      ...check,
      template: check.template
        ? {
            ...check.template,
            fieldPositions: parsedFieldPositions,
          }
        : null,
    };
  } catch (error: any) {
    console.error("Failed to get bank check:", error);
    throw new Error(error.message || "Failed to get bank check");
  }
}

export async function createBankCheck(data: {
  bankAccountId: string;
  templateId?: string;
  checkNumber: string;
  payeeName: string;
  amount: number;
  checkDate?: string;
  paymentVoucherId?: string;
  memo?: string;
  isAccountPayee?: boolean;
  isBearerStruck?: boolean;
}) {
  try {
    const user = await getActiveUser();

    // Check duplicate check number for the same bank account
    const existing = await prisma.bankCheck.findFirst({
      where: {
        bankAccountId: data.bankAccountId,
        checkNumber: data.checkNumber.trim(),
      },
    });

    if (existing) {
      return {
        success: false,
        error: `Check number "${data.checkNumber}" has already been registered for this bank account (Status: ${existing.status}).`,
      };
    }

    // Resolve template if not specified
    let templateId = data.templateId;
    if (!templateId) {
      const bankAccount = await prisma.bankAccount.findUnique({
        where: { id: data.bankAccountId },
        include: { defaultTemplate: true },
      });

      if (bankAccount?.defaultTemplateId) {
        templateId = bankAccount.defaultTemplateId;
      } else {
        const defaultTpl = await prisma.checkPrintTemplate.findFirst({
          where: {
            bankName: bankAccount?.bankName,
            isDefault: true,
          },
        });
        templateId = defaultTpl?.id || (await prisma.checkPrintTemplate.findFirst())?.id;
      }
    }

    const check = await prisma.bankCheck.create({
      data: {
        checkNumber: data.checkNumber.trim(),
        bankAccountId: data.bankAccountId,
        templateId: templateId || null,
        paymentVoucherId: data.paymentVoucherId || null,
        payeeName: data.payeeName.trim(),
        amount: Number(data.amount),
        currency: "ETB",
        checkDate: data.checkDate ? new Date(data.checkDate) : new Date(),
        memo: data.memo?.trim() || null,
        status: "ISSUED",
        isAccountPayee: data.isAccountPayee ?? true,
        isBearerStruck: data.isBearerStruck ?? true,
        printCount: 0,
        isLockedForReprint: false,
      },
    });

    // Create initial audit log
    await prisma.checkPrintLog.create({
      data: {
        checkId: check.id,
        checkNumber: check.checkNumber,
        payeeName: check.payeeName,
        amount: check.amount,
        printType: "CHECK_ISSUED",
        attemptNumber: 0,
        printedBy: user.userId,
        printedByName: user.username,
        status: "SUCCESS",
        notes: `Check leaf registered with status ISSUED.`,
      },
    });

    revalidatePath("/finance/checks");
    return { success: true, check };
  } catch (error: any) {
    console.error("Failed to create bank check:", error);
    return { success: false, error: error.message || "Failed to create bank check" };
  }
}

export async function voidBankCheck(checkId: string, reason: string) {
  try {
    const user = await getActiveUser();
    const check = await prisma.bankCheck.findUnique({ where: { id: checkId } });
    if (!check) return { success: false, error: "Check not found" };

    if (check.status === "CLEARED") {
      return { success: false, error: "Cannot void a check that has already been cleared by the bank." };
    }

    await prisma.bankCheck.update({
      where: { id: checkId },
      data: {
        status: "VOIDED",
        isLockedForReprint: true,
      },
    });

    await prisma.checkPrintLog.create({
      data: {
        checkId,
        checkNumber: check.checkNumber,
        payeeName: check.payeeName,
        amount: check.amount,
        printType: "CHECK_VOIDED",
        attemptNumber: check.printCount,
        printedBy: user.userId,
        printedByName: user.username,
        status: "SUCCESS",
        notes: `Check marked VOID: ${reason}`,
      },
    });

    revalidatePath("/finance/checks");
    return { success: true };
  } catch (error: any) {
    console.error("Failed to void check:", error);
    return { success: false, error: error.message || "Failed to void check" };
  }
}

export async function markCheckCleared(checkId: string) {
  try {
    const user = await getActiveUser();
    const check = await prisma.bankCheck.findUnique({ where: { id: checkId } });
    if (!check) return { success: false, error: "Check not found" };

    await prisma.bankCheck.update({
      where: { id: checkId },
      data: {
        status: "CLEARED",
        isLockedForReprint: true,
      },
    });

    await prisma.checkPrintLog.create({
      data: {
        checkId,
        checkNumber: check.checkNumber,
        payeeName: check.payeeName,
        amount: check.amount,
        printType: "CHECK_CLEARED",
        attemptNumber: check.printCount,
        printedBy: user.userId,
        printedByName: user.username,
        status: "SUCCESS",
        notes: "Check confirmed cleared by bank statement.",
      },
    });

    revalidatePath("/finance/checks");
    return { success: true };
  } catch (error: any) {
    console.error("Failed to clear check:", error);
    return { success: false, error: error.message || "Failed to clear check" };
  }
}

// ============================================================================
// 3. CHECK PRINTING SECURITY, ELIGIBILITY & EXECUTION ACTIONS
// ============================================================================

export async function verifyCheckPrintEligibility(checkId: string, authToken?: string) {
  try {
    const check = await prisma.bankCheck.findUnique({
      where: { id: checkId },
      include: {
        bankAccount: true,
        template: true,
        reprintRequests: {
          where: { status: "APPROVED", isTokenUsed: false },
          orderBy: { reviewedAt: "desc" },
          take: 1,
        },
      },
    });

    if (!check) {
      return { eligible: false, reason: "Check record not found." };
    }

    if (check.status === "VOIDED") {
      return { eligible: false, reason: "This check has been VOIDED and cannot be printed." };
    }

    if (check.status === "CLEARED") {
      return { eligible: false, reason: "This check has already CLEARED the bank and cannot be printed." };
    }

    // ORIGINAL FIRST PRINT:
    if (check.printCount === 0 && check.status === "ISSUED") {
      return {
        eligible: true,
        isReprint: false,
        check,
        watermarkText: null,
      };
    }

    // REPRINT ATTEMPT:
    const activeApproval = check.reprintRequests[0];

    if (!authToken && !activeApproval) {
      return {
        eligible: false,
        isReprint: true,
        requiresAuthorization: true,
        reason:
          "SECURITY LOCK: This check has already been printed. To prevent fraudulent duplicates, reprinting requires an approved Reprint Authorization with a valid security token.",
        check,
      };
    }

    const tokenToValidate = authToken || activeApproval?.authToken;
    if (!tokenToValidate) {
      return {
        eligible: false,
        isReprint: true,
        requiresAuthorization: true,
        reason: "Missing reprint authorization token.",
        check,
      };
    }

    const matchingRequest = await prisma.checkReprintRequest.findFirst({
      where: {
        checkId,
        authToken: tokenToValidate,
        status: "APPROVED",
        isTokenUsed: false,
      },
    });

    if (!matchingRequest) {
      return {
        eligible: false,
        isReprint: true,
        requiresAuthorization: true,
        reason:
          "INVALID TOKEN: The reprint authorization token is invalid, expired, or has already been used.",
        check,
      };
    }

    if (matchingRequest.tokenExpiresAt && new Date() > matchingRequest.tokenExpiresAt) {
      return {
        eligible: false,
        isReprint: true,
        requiresAuthorization: true,
        reason: "EXPIRED TOKEN: The reprint authorization token has expired. Please submit a new request.",
        check,
      };
    }

    return {
      eligible: true,
      isReprint: true,
      requestId: matchingRequest.id,
      authToken: tokenToValidate,
      watermarkText: `REPRINT #${check.printCount + 1} • AUTH: ${matchingRequest.authToken} • ${new Date().toLocaleDateString("en-GB")}`,
      check,
    };
  } catch (error: any) {
    console.error("Error verifying check print eligibility:", error);
    return { eligible: false, reason: error.message || "Failed to verify check print authorization." };
  }
}

export async function executeCheckPrint(
  checkId: string,
  options?: {
    templateId?: string;
    authToken?: string;
    ipAddress?: string;
    userAgent?: string;
  }
) {
  try {
    const user = await getActiveUser();

    // Verify eligibility on server
    const verification = await verifyCheckPrintEligibility(checkId, options?.authToken);

    if (!verification.eligible) {
      if (verification.check) {
        await prisma.checkPrintLog.create({
          data: {
            checkId,
            checkNumber: verification.check.checkNumber,
            payeeName: verification.check.payeeName,
            amount: verification.check.amount,
            printType: "BLOCKED_ATTEMPT",
            attemptNumber: (verification.check.printCount ?? 0) + 1,
            printedBy: user.userId,
            printedByName: user.username,
            clientIp: options?.ipAddress || null,
            userAgent: options?.userAgent || null,
            status: "UNAUTHORIZED_BLOCKED",
            notes: `Blocked print attempt: ${verification.reason}`,
          },
        });
      }

      return {
        success: false,
        error: verification.reason || "Unauthorized print attempt blocked by security policy.",
      };
    }

    const check = verification.check!;
    const isReprint = verification.isReprint || check.printCount > 0;
    const newPrintCount = check.printCount + 1;
    const watermarkText = isReprint ? verification.watermarkText : null;

    // Use transaction to atomically lock and update check + consume token
    await prisma.$transaction(async (tx) => {
      // If reprint with requestId, consume token
      if (isReprint && verification.requestId) {
        await tx.checkReprintRequest.update({
          where: { id: verification.requestId },
          data: {
            status: "CONSUMED",
            isTokenUsed: true,
            tokenUsedAt: new Date(),
          },
        });
      }

      // Update check
      await tx.bankCheck.update({
        where: { id: checkId },
        data: {
          status: "PRINTED",
          printCount: newPrintCount,
          firstPrintedAt: check.firstPrintedAt || new Date(),
          firstPrintedBy: check.firstPrintedBy || user.userId,
          firstPrintedByName: check.firstPrintedByName || user.username,
          lastPrintedAt: new Date(),
          lastPrintedBy: user.userId,
          lastPrintedByName: user.username,
          isLockedForReprint: true,
          templateId: options?.templateId || check.templateId,
        },
      });

      // Write immutable print audit log
      await tx.checkPrintLog.create({
        data: {
          checkId,
          checkNumber: check.checkNumber,
          payeeName: check.payeeName,
          amount: check.amount,
          printType: isReprint ? "AUTHORIZED_REPRINT" : "ORIGINAL",
          attemptNumber: newPrintCount,
          printedBy: user.userId,
          printedByName: user.username,
          reprintRequestId: verification.requestId || null,
          watermarkText,
          clientIp: options?.ipAddress || null,
          userAgent: options?.userAgent || null,
          status: "SUCCESS",
          notes: isReprint
            ? `Authorized reprint #${newPrintCount} executed under token ${verification.authToken}.`
            : "Original physical check printed successfully.",
        },
      });
    });

    revalidatePath("/finance/checks");
    revalidatePath(`/finance/checks/print/${checkId}`);

    return {
      success: true,
      isReprint,
      printCount: newPrintCount,
      watermarkText,
    };
  } catch (error: any) {
    console.error("Failed to execute check print:", error);
    return { success: false, error: error.message || "Failed to execute check print" };
  }
}

// ============================================================================
// 4. REPRINT REQUEST & ADMIN AUTHORIZATION ACTIONS
// ============================================================================

export async function submitCheckReprintRequest(
  checkId: string,
  data: {
    reasonCategory: string;
    reason: string;
    spoiledCheckLeafNo?: string;
  }
) {
  try {
    const user = await getActiveUser();

    const check = await prisma.bankCheck.findUnique({ where: { id: checkId } });
    if (!check) return { success: false, error: "Check not found" };

    if (!data.reason?.trim() || data.reason.trim().length < 5) {
      return { success: false, error: "A detailed reason (at least 5 characters) is required for check reprint." };
    }

    const request = await prisma.checkReprintRequest.create({
      data: {
        checkId,
        requestedBy: user.userId,
        requestedByName: user.username,
        reasonCategory: data.reasonCategory || "OTHER",
        reason: data.reason.trim(),
        spoiledCheckLeafNo: data.spoiledCheckLeafNo?.trim() || null,
        status: "PENDING",
      },
    });

    await prisma.bankCheck.update({
      where: { id: checkId },
      data: { status: "REPRINT_REQUESTED" },
    });

    await prisma.checkPrintLog.create({
      data: {
        checkId,
        checkNumber: check.checkNumber,
        payeeName: check.payeeName,
        amount: check.amount,
        printType: "REPRINT_REQUESTED",
        attemptNumber: check.printCount,
        printedBy: user.userId,
        printedByName: user.username,
        reprintRequestId: request.id,
        status: "SUCCESS",
        notes: `Reprint request submitted [${data.reasonCategory}]: ${data.reason}. Spoiled leaf: ${data.spoiledCheckLeafNo || "N/A"}`,
      },
    });

    revalidatePath("/finance/checks");
    return { success: true, request };
  } catch (error: any) {
    console.error("Failed to submit check reprint request:", error);
    return { success: false, error: error.message || "Failed to submit reprint request" };
  }
}

export async function reviewCheckReprintRequest(
  requestId: string,
  data: {
    decision: "APPROVE" | "REJECT";
    adminNotes?: string;
    expiresInHours?: number;
  }
) {
  try {
    const user = await getActiveUser();

    if (!user.isAdmin) {
      return {
        success: false,
        error: "ACCESS DENIED: Only authorized administrators can approve or reject check reprints.",
      };
    }

    const request = await prisma.checkReprintRequest.findUnique({
      where: { id: requestId },
      include: { check: true },
    });

    if (!request) return { success: false, error: "Reprint request not found" };
    if (request.status !== "PENDING") {
      return { success: false, error: `This request has already been ${request.status.toLowerCase()}.` };
    }

    const isApprove = data.decision === "APPROVE";
    const authToken = isApprove ? generateReprintAuthToken() : null;
    const hours = data.expiresInHours || 24;
    const expiresAt = isApprove ? new Date(Date.now() + hours * 60 * 60 * 1000) : null;

    await prisma.$transaction(async (tx) => {
      await tx.checkReprintRequest.update({
        where: { id: requestId },
        data: {
          status: isApprove ? "APPROVED" : "REJECTED",
          reviewedBy: user.userId,
          reviewedByName: user.username,
          reviewedAt: new Date(),
          adminNotes: data.adminNotes?.trim() || null,
          authToken,
          tokenExpiresAt: expiresAt,
          isTokenUsed: false,
        },
      });

      await tx.bankCheck.update({
        where: { id: request.checkId },
        data: {
          status: isApprove ? "REPRINT_AUTHORIZED" : "PRINTED",
        },
      });

      await tx.checkPrintLog.create({
        data: {
          checkId: request.checkId,
          checkNumber: request.check.checkNumber,
          payeeName: request.check.payeeName,
          amount: request.check.amount,
          printType: isApprove ? "REPRINT_APPROVED" : "REPRINT_REJECTED",
          attemptNumber: request.check.printCount,
          printedBy: user.userId,
          printedByName: user.username,
          reprintRequestId: requestId,
          approvedBy: isApprove ? user.username : null,
          status: "SUCCESS",
          notes: isApprove
            ? `Admin approved check reprint. Token generated: ${authToken} (Expires in ${hours}h). Admin notes: ${data.adminNotes || "None"}`
            : `Admin rejected check reprint. Reason: ${data.adminNotes || "Request denied by administrator."}`,
        },
      });
    });

    revalidatePath("/finance/checks");
    return {
      success: true,
      decision: data.decision,
      authToken,
      expiresAt,
    };
  } catch (error: any) {
    console.error("Failed to review check reprint request:", error);
    return { success: false, error: error.message || "Failed to review reprint request" };
  }
}

export async function directAdminAuthorizeReprint(
  checkId: string,
  data: {
    reason: string;
    expiresInHours?: number;
  }
) {
  try {
    const user = await getActiveUser();

    if (!user.isAdmin) {
      return {
        success: false,
        error: "ACCESS DENIED: Administrator privilege required for direct reprint authorization.",
      };
    }

    const check = await prisma.bankCheck.findUnique({ where: { id: checkId } });
    if (!check) return { success: false, error: "Check not found" };

    const authToken = generateReprintAuthToken();
    const hours = data.expiresInHours || 24;
    const expiresAt = new Date(Date.now() + hours * 60 * 60 * 1000);

    const request = await prisma.checkReprintRequest.create({
      data: {
        checkId,
        requestedBy: user.userId,
        requestedByName: user.username,
        reasonCategory: "ADMIN_OVERRIDE",
        reason: data.reason.trim(),
        status: "APPROVED",
        reviewedBy: user.userId,
        reviewedByName: user.username,
        reviewedAt: new Date(),
        adminNotes: `Direct administrator authorization by ${user.username}`,
        authToken,
        tokenExpiresAt: expiresAt,
        isTokenUsed: false,
      },
    });

    await prisma.bankCheck.update({
      where: { id: checkId },
      data: { status: "REPRINT_AUTHORIZED" },
    });

    await prisma.checkPrintLog.create({
      data: {
        checkId,
        checkNumber: check.checkNumber,
        payeeName: check.payeeName,
        amount: check.amount,
        printType: "REPRINT_APPROVED",
        attemptNumber: check.printCount,
        printedBy: user.userId,
        printedByName: user.username,
        reprintRequestId: request.id,
        approvedBy: user.username,
        status: "SUCCESS",
        notes: `Administrator direct override authorization. Single-use Token: ${authToken} (Expires in ${hours}h). Reason: ${data.reason}`,
      },
    });

    revalidatePath("/finance/checks");
    return { success: true, authToken, expiresAt };
  } catch (error: any) {
    console.error("Failed direct admin authorize reprint:", error);
    return { success: false, error: error.message || "Failed to authorize reprint" };
  }
}

// ============================================================================
// 5. SECURITY AUDIT LOGS & STATS
// ============================================================================

export async function getCheckPrintLogs(checkId?: string, limit: number = 100) {
  try {
    const where: any = {};
    if (checkId) where.checkId = checkId;

    const logs = await prisma.checkPrintLog.findMany({
      where,
      include: {
        check: {
          select: {
            id: true,
            checkNumber: true,
            payeeName: true,
            amount: true,
            bankAccount: { select: { bankName: true, accountNumber: true } },
          },
        },
        reprintRequest: {
          select: {
            reasonCategory: true,
            reason: true,
            reviewedBy: true,
            authToken: true,
          },
        },
      },
      orderBy: { printedAt: "desc" },
      take: limit,
    });

    return logs;
  } catch (error: any) {
    console.error("Failed to fetch check print logs:", error);
    throw new Error(error.message || "Failed to fetch check print logs");
  }
}

export async function getCheckSecurityStats() {
  try {
    const totalChecks = await prisma.bankCheck.count();
    const printedChecks = await prisma.bankCheck.count({ where: { status: "PRINTED" } });
    const pendingReprintRequests = await prisma.checkReprintRequest.count({
      where: { status: "PENDING" },
    });
    const approvedReprints = await prisma.checkReprintRequest.count({
      where: { status: { in: ["APPROVED", "CONSUMED"] } },
    });
    const blockedAttempts = await prisma.checkPrintLog.count({
      where: { printType: "BLOCKED_ATTEMPT" },
    });
    const activeTemplates = await prisma.checkPrintTemplate.count({
      where: { status: "ACTIVE" },
    });

    return {
      totalChecks,
      printedChecks,
      pendingReprintRequests,
      approvedReprints,
      blockedAttempts,
      activeTemplates,
    };
  } catch (error: any) {
    console.error("Failed to get check security stats:", error);
    return {
      totalChecks: 0,
      printedChecks: 0,
      pendingReprintRequests: 0,
      approvedReprints: 0,
      blockedAttempts: 0,
      activeTemplates: 0,
    };
  }
}

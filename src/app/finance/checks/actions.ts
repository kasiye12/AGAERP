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

function safeRevalidate(path: string) {
  try {
    revalidatePath(path);
  } catch (err) {
    // Graceful fallback for non-request contexts
  }
}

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
    } else {
      // Ensure default CBE template has latest branch and CBE standards
      const cbe = templates.find((t) => t.code === "TPL-CBE-STD-01");
      if (cbe) {
        const parsed = JSON.parse(cbe.fieldPositions as string);
        if (!parsed.branch) {
          const defaultCbe = STANDARD_ETHIOPIAN_CHECK_TEMPLATES[0];
          await prisma.checkPrintTemplate.update({
            where: { id: cbe.id },
            data: {
              amountPrefix: defaultCbe.amountPrefix,
              amountSuffix: defaultCbe.amountSuffix,
              wordsPrefix: defaultCbe.wordsPrefix,
              wordsSuffix: defaultCbe.wordsSuffix,
              fieldPositions: JSON.stringify(defaultCbe.fieldPositions),
            },
          });
          templates = await prisma.checkPrintTemplate.findMany({
            orderBy: [{ isDefault: "desc" }, { name: "asc" }],
          });
        }
      }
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
          include: {
            project: { select: { id: true, code: true, name: true } },
            supplier: { select: { id: true, name: true } },
            subContractor: { select: { id: true, name: true } },
          },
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

    if (existing && existing.status !== "AVAILABLE") {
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

    let voucherNo: string | null = null;
    if (data.paymentVoucherId) {
      const pv = await prisma.paymentVoucher.findUnique({
        where: { id: data.paymentVoucherId },
      });
      if (pv) {
        voucherNo = pv.voucherNo;
        await prisma.paymentVoucher.update({
          where: { id: pv.id },
          data: {
            checkOrReferenceNo: data.checkNumber.trim(),
            paymentMethod: "CHECK",
          },
        });
      }
    }

    let check;
    if (existing && existing.status === "AVAILABLE") {
      check = await prisma.bankCheck.update({
        where: { id: existing.id },
        data: {
          templateId: templateId || existing.templateId || null,
          paymentVoucherId: data.paymentVoucherId || null,
          voucherNo: voucherNo || existing.voucherNo || null,
          payeeName: data.payeeName.trim(),
          amount: Number(data.amount),
          currency: "ETB",
          checkDate: data.checkDate ? new Date(data.checkDate) : new Date(),
          memo: data.memo?.trim() || null,
          status: "ISSUED",
          isAccountPayee: data.isAccountPayee ?? true,
          isBearerStruck: data.isBearerStruck ?? true,
        },
      });

      if (existing.chequeBookId) {
        await prisma.chequeBook.update({
          where: { id: existing.chequeBookId },
          data: {
            usedLeaves: { increment: 1 },
            availableLeaves: { decrement: 1 },
          },
        });
      }
    } else {
      check = await prisma.bankCheck.create({
        data: {
          checkNumber: data.checkNumber.trim(),
          bankAccountId: data.bankAccountId,
          templateId: templateId || null,
          paymentVoucherId: data.paymentVoucherId || null,
          voucherNo: voucherNo || null,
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
    }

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

/**
 * Explicitly links a Cheque ID to a Payment Requisition (PaymentVoucher)
 */
export async function linkCheckToPaymentVoucher(checkId: string, paymentVoucherId: string) {
  try {
    const user = await getActiveUser();
    const check = await prisma.bankCheck.findUnique({ where: { id: checkId } });
    if (!check) return { success: false, error: "Cheque not found." };

    const voucher = await prisma.paymentVoucher.findUnique({ where: { id: paymentVoucherId } });
    if (!voucher) return { success: false, error: "Payment Requisition / Voucher not found." };

    // Update cheque with voucher reference
    const updatedCheck = await prisma.bankCheck.update({
      where: { id: checkId },
      data: {
        paymentVoucherId: voucher.id,
        voucherNo: voucher.voucherNo,
        payeeName:
          check.payeeName && check.payeeName !== "AVAILABLE BLANK LEAF"
            ? check.payeeName
            : voucher.payeeName,
        payeeNameAmharic: voucher.payeeNameAmharic || check.payeeNameAmharic || null,
        amount: Number(voucher.netPayable) > 0 ? voucher.netPayable : check.amount,
        status: check.status === "AVAILABLE" ? "ISSUED" : check.status,
        memo:
          check.memo && !check.memo.startsWith("Blank leaf")
            ? check.memo
            : `Payment Requisition ${voucher.voucherNo}: ${voucher.description.slice(0, 80)}`,
      },
    });

    // Update voucher with cheque reference and paymentMethod
    await prisma.paymentVoucher.update({
      where: { id: voucher.id },
      data: {
        checkOrReferenceNo: check.checkNumber,
        paymentMethod: "CHECK",
      },
    });

    // Audit log
    await prisma.checkPrintLog.create({
      data: {
        checkId: check.id,
        checkNumber: check.checkNumber,
        payeeName: updatedCheck.payeeName,
        amount: updatedCheck.amount,
        printType: "CHECK_REQUISITION_LINKED",
        attemptNumber: check.printCount,
        printedBy: user.userId,
        printedByName: user.username,
        status: "SUCCESS",
        notes: `Cheque № ${check.checkNumber} linked to Payment Requisition ${voucher.voucherNo} (${voucher.payeeName} - ETB ${Number(voucher.netPayable).toLocaleString()}).`,
      },
    });

    revalidatePath("/finance/checks");
    revalidatePath("/finance/payables");
    return { success: true, check: updatedCheck };
  } catch (error: any) {
    console.error("Failed to link cheque to payment requisition:", error);
    return { success: false, error: error.message || "Failed to link cheque to requisition" };
  }
}

/**
 * Retrieves full Payment Requisition details by voucher ID or Voucher No for the modal certificate
 */
export async function getPaymentVoucherDetails(voucherIdOrNo: string) {
  try {
    const voucher = await prisma.paymentVoucher.findFirst({
      where: {
        OR: [{ id: voucherIdOrNo }, { voucherNo: voucherIdOrNo }],
      },
      include: {
        project: { select: { id: true, code: true, name: true } },
        supplier: { select: { id: true, name: true } },
        subContractor: { select: { id: true, name: true } },
      },
    });
    if (voucher) {
      return { success: true, voucher };
    }

    // Fallback 1: Check NonInventoryPayment
    const nip = await prisma.nonInventoryPayment.findFirst({
      where: {
        OR: [{ id: voucherIdOrNo }, { requestNo: voucherIdOrNo }],
      },
      include: { project: true },
    });
    if (nip) {
      return {
        success: true,
        voucher: {
          id: nip.id,
          voucherNo: nip.requestNo,
          voucherDate: nip.requestDate,
          voucherDateEth: nip.requestDateEth || "—",
          payeeType: nip.payeeType || "EMPLOYEE",
          payeeName: nip.payeeName,
          payeeNameAmharic: null,
          bankName: nip.bankName,
          bankAccountNo: nip.bankAccountNo,
          paymentMethod: nip.paymentMethod,
          checkOrReferenceNo: nip.chequeNo || nip.referenceNo,
          projectName: nip.project?.name || null,
          projectCode: nip.project?.code || null,
          description: `${nip.category}: ${nip.title} - ${nip.description}`,
          category: nip.category,
          grossAmount: Number(nip.amount),
          vatRate: 0,
          vatAmount: Number(nip.vatAmount || 0),
          totalInvoiceAmount: Number(nip.amount),
          whtRate: 2,
          whtAmount: Number(nip.whtAmount || 0),
          retentionRate: 0,
          retentionAmount: 0,
          advanceRecovery: 0,
          otherDeductions: 0,
          netPayable: Number(nip.netPayable),
          status: nip.status,
          preparedBy: nip.requestedBy,
          auditedBy: nip.auditedBy,
          approvedBy: nip.approvedBy,
          disbursedBy: nip.disbursedBy,
          disbursedAt: nip.disbursedAt,
          glJournalPosted: nip.glJournalPosted,
          glJournalRef: nip.glJournalRef,
          createdAt: nip.createdAt,
        },
      };
    }

    // Fallback 2: Check EmployeeLoan
    const loan = await prisma.employeeLoan.findFirst({
      where: {
        OR: [{ id: voucherIdOrNo }, { loanNo: voucherIdOrNo }],
      },
      include: { employee: true, project: true },
    });
    if (loan) {
      const empName = loan.employee
        ? loan.employee.nameAmharic || `${loan.employee.firstName} ${loan.employee.lastName}`
        : "Employee";
      return {
        success: true,
        voucher: {
          id: loan.id,
          voucherNo: loan.loanNo,
          voucherDate: loan.requestedAt,
          voucherDateEth: "—",
          payeeType: "EMPLOYEE",
          payeeName: empName,
          payeeNameAmharic: loan.employee?.nameAmharic || null,
          bankName: loan.disbursementAccount || "Commercial Bank of Ethiopia",
          bankAccountNo: null,
          paymentMethod: loan.disbursementMode || "CHECK",
          checkOrReferenceNo: loan.disbursementRef,
          projectName: loan.project?.name || null,
          projectCode: loan.project?.code || null,
          description: `Staff Loan / Salary Advance (${loan.loanType}): ${loan.purpose} - Repayment over ${loan.repaymentPeriod} months`,
          category: "PROFESSIONAL_FEES",
          grossAmount: Number(loan.principalAmount),
          vatRate: 0,
          vatAmount: 0,
          totalInvoiceAmount: Number(loan.principalAmount),
          whtRate: 0,
          whtAmount: 0,
          retentionRate: 0,
          retentionAmount: 0,
          advanceRecovery: 0,
          otherDeductions: 0,
          netPayable: Number(loan.principalAmount),
          status: loan.status === "ACTIVE" ? "DISBURSED" : loan.status,
          preparedBy: "HR Loan Administrator",
          auditedBy: loan.reviewedBy,
          approvedBy: loan.approvedBy,
          disbursedBy: loan.disbursedBy,
          disbursedAt: loan.disbursedAt,
          glJournalPosted: true,
          glJournalRef: `JV-LN-${loan.loanNo}`,
          createdAt: loan.createdAt,
        },
      };
    }

    return { success: false, error: "Payment Requisition not found." };
  } catch (error: any) {
    return { success: false, error: error.message };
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

    if (check.paymentVoucherId) {
      await prisma.paymentVoucher.update({
        where: { id: check.paymentVoucherId },
        data: { status: "DISBURSED" },
      }).catch(() => null);
    }
    if (check.voucherNo) {
      await prisma.paymentVoucher.updateMany({
        where: { voucherNo: check.voucherNo, status: { not: "DISBURSED" } },
        data: { status: "DISBURSED" },
      }).catch(() => null);
      await prisma.nonInventoryPayment.updateMany({
        where: { requestNo: check.voucherNo, status: { not: "DISBURSED" } },
        data: { status: "DISBURSED" },
      }).catch(() => null);
      await prisma.employeeLoan.updateMany({
        where: { loanNo: check.voucherNo, status: { not: "ACTIVE" } },
        data: { status: "ACTIVE" },
      }).catch(() => null);
    }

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
    revalidatePath("/finance/payables");
    revalidatePath("/finance/non-inventory");
    revalidatePath("/hr/loans");
    revalidatePath("/finance/statements");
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
    if (check.printCount === 0 && (check.status === "ISSUED" || check.status === "AVAILABLE")) {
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

      // Automatically update linked Payment Requisition / Accounts Payable voucher to PAID (DISBURSED)
      const linkedVoucher = check.paymentVoucherId
        ? await tx.paymentVoucher.findUnique({ where: { id: check.paymentVoucherId } })
        : check.voucherNo
        ? await tx.paymentVoucher.findFirst({ where: { voucherNo: check.voucherNo } })
        : null;

      if (linkedVoucher) {
        const disbursedAt = new Date();
        const glJournalRef = linkedVoucher.glJournalRef || `JV-${linkedVoucher.voucherNo}`;

        // Ensure GL accounts exist and post balanced journal if not already posted
        if (!linkedVoucher.glJournalPosted) {
          const gross = Number(linkedVoucher.grossAmount);
          const vat = Number(linkedVoucher.vatAmount);
          const wht = Number(linkedVoucher.whtAmount);
          const advance = Number(linkedVoucher.advanceRecovery);
          const otherDeductions = Number(linkedVoucher.otherDeductions);
          const retention = Number(linkedVoucher.retentionAmount);
          const netPayable = Number(linkedVoucher.netPayable);

          const isEquipmentRental = linkedVoucher.category === "EQUIPMENT_RENTAL";
          const costCode = isEquipmentRental ? "5200" : "5000";
          const costName = isEquipmentRental
            ? "Heavy Plant & Equipment Commercial Rental Charges"
            : "Direct Construction Materials & Subcontract Cost";

          await Promise.all([
            tx.account.upsert({
              where: { accountCode: costCode },
              update: {},
              create: { accountCode: costCode, accountName: costName, type: "EXPENSE" },
            }),
            tx.account.upsert({
              where: { accountCode: "1150" },
              update: {},
              create: { accountCode: "1150", accountName: "Input Value Added Tax (VAT 15%) Recoverable", type: "ASSET" },
            }),
            tx.account.upsert({
              where: { accountCode: "1300" },
              update: {},
              create: { accountCode: "1300", accountName: "Advance Payments to Suppliers, Lessors & Subcontractors", type: "ASSET" },
            }),
            tx.account.upsert({
              where: { accountCode: "2120" },
              update: {},
              create: { accountCode: "2120", accountName: "Statutory Withholding Tax Payable (MoREV)", type: "LIABILITY" },
            }),
            tx.account.upsert({
              where: { accountCode: "2130" },
              update: {},
              create: { accountCode: "2130", accountName: "Contractual Defect Retention Payable", type: "LIABILITY" },
            }),
            tx.account.upsert({
              where: { accountCode: "1000" },
              update: {},
              create: { accountCode: "1000", accountName: "Cash in Bank (Commercial Bank of Ethiopia)", type: "ASSET" },
            }),
          ]);

          const costAccount = await tx.account.findUnique({ where: { accountCode: costCode } });
          const vatAccount = await tx.account.findUnique({ where: { accountCode: "1150" } });
          const advanceAccount = await tx.account.findUnique({ where: { accountCode: "1300" } });
          const whtAccount = await tx.account.findUnique({ where: { accountCode: "2120" } });
          const retentionAccount = await tx.account.findUnique({ where: { accountCode: "2130" } });
          const bankAccount = await tx.account.findUnique({ where: { accountCode: "1000" } });

          await tx.transaction.deleteMany({ where: { reference: glJournalRef } });

          if (costAccount && gross > 0) {
            await tx.transaction.create({
              data: {
                accountId: costAccount.id,
                projectId: linkedVoucher.projectId || undefined,
                transactionDate: disbursedAt,
                type: "DEBIT",
                amount: gross,
                description: `Voucher ${linkedVoucher.voucherNo}: ${linkedVoucher.payeeName} - Cheque № ${check.checkNumber}`,
                reference: glJournalRef,
              },
            });
          }

          if (vatAccount && vat > 0) {
            await tx.transaction.create({
              data: {
                accountId: vatAccount.id,
                projectId: linkedVoucher.projectId || undefined,
                transactionDate: disbursedAt,
                type: "DEBIT",
                amount: vat,
                description: `VAT 15% on ${linkedVoucher.voucherNo} (${linkedVoucher.payeeName})`,
                reference: glJournalRef,
              },
            });
          }

          if (advanceAccount && advance > 0) {
            await tx.transaction.create({
              data: {
                accountId: advanceAccount.id,
                projectId: linkedVoucher.projectId || undefined,
                transactionDate: disbursedAt,
                type: "CREDIT",
                amount: advance,
                description: `Advance Recovery on ${linkedVoucher.voucherNo}`,
                reference: glJournalRef,
              },
            });
          }

          if (whtAccount && wht > 0) {
            await tx.transaction.create({
              data: {
                accountId: whtAccount.id,
                projectId: linkedVoucher.projectId || undefined,
                transactionDate: disbursedAt,
                type: "CREDIT",
                amount: wht,
                description: `Withholding Tax on ${linkedVoucher.voucherNo}`,
                reference: glJournalRef,
              },
            });
          }

          if (retentionAccount && retention > 0) {
            await tx.transaction.create({
              data: {
                accountId: retentionAccount.id,
                projectId: linkedVoucher.projectId || undefined,
                transactionDate: disbursedAt,
                type: "CREDIT",
                amount: retention,
                description: `Contract Retention on ${linkedVoucher.voucherNo}`,
                reference: glJournalRef,
              },
            });
          }

          if (bankAccount && netPayable > 0) {
            await tx.transaction.create({
              data: {
                accountId: bankAccount.id,
                projectId: linkedVoucher.projectId || undefined,
                transactionDate: disbursedAt,
                type: "CREDIT",
                amount: netPayable,
                description: `Cheque Payment № ${check.checkNumber} for ${linkedVoucher.voucherNo} (${linkedVoucher.payeeName})`,
                reference: glJournalRef,
              },
            });
          }
        }

        await tx.paymentVoucher.update({
          where: { id: linkedVoucher.id },
          data: {
            status: "DISBURSED",
            paymentMethod: "CHECK",
            checkOrReferenceNo: check.checkNumber,
            disbursedBy: user.username || check.firstPrintedByName || "Treasury Cashier",
            disbursedAt,
            glJournalPosted: true,
            glJournalRef,
          },
        });

        await tx.equipmentPaymentCertificate.updateMany({
          where: { paymentVoucherId: linkedVoucher.id },
          data: { status: "PAID" },
        });

        await tx.paymentCertificate.updateMany({
          where: { paymentVoucherId: linkedVoucher.id },
          data: { status: "PAID" },
        });
      }

      // Automatically update linked Non-Inventory Payment request to PAID (DISBURSED)
      const linkedNip = check.voucherNo
        ? await tx.nonInventoryPayment.findFirst({ where: { requestNo: check.voucherNo } })
        : null;

      if (linkedNip) {
        const disbursedAt = new Date();
        const year = new Date().getFullYear();
        const glJournalRef = linkedNip.glJournalRef || `GL-NIP-${year}-${linkedNip.requestNo.split("-")[2] || "0001"}`;

        if (!linkedNip.glJournalPosted) {
          const gross = Number(linkedNip.amount);
          const netPayable = Number(linkedNip.netPayable);

          const categoryAccountMap: Record<string, { code: string; name: string; type: "EXPENSE" | "ASSET" }> = {
            WORK_ADVANCE: { code: "1310", name: "Staff Operational & Site Work Advances Receivable", type: "ASSET" },
            TRANSPORTATION: { code: "5150", name: "Freight, Haulage & Site Transportation Expenses", type: "EXPENSE" },
            FUEL_LUBRICANT: { code: "5050", name: "Site Equipment Fuel & Lubricant Expenses", type: "EXPENSE" },
            TRAVEL_ACCOMMODATION: { code: "6100", name: "Staff Lodging, Travel & Mission Accommodation", type: "EXPENSE" },
            PER_DIEM: { code: "6110", name: "Field Mission Subsistence & Per Diem Allowances", type: "EXPENSE" },
            OFFICE_ADMIN: { code: "6200", name: "Office Stationery, Consumables & Admin Expenses", type: "EXPENSE" },
            UTILITY: { code: "6300", name: "Utility Payments (EEU Power, Ethio Telecom, Water)", type: "EXPENSE" },
            MAINTENANCE_REPAIR: { code: "5300", name: "Site Camp Facilities & Minor Tool Repairs", type: "EXPENSE" },
            OTHER_OPERATIONAL: { code: "6900", name: "Sundry Operating Levies, Permits & Project Incidentals", type: "EXPENSE" },
          };

          const catDef = categoryAccountMap[linkedNip.category] || categoryAccountMap.OTHER_OPERATIONAL;

          await Promise.all([
            tx.account.upsert({
              where: { accountCode: catDef.code },
              update: {},
              create: { accountCode: catDef.code, accountName: catDef.name, type: catDef.type },
            }),
            tx.account.upsert({
              where: { accountCode: "1000" },
              update: {},
              create: { accountCode: "1000", accountName: "Cash in Bank (Commercial Bank of Ethiopia)", type: "ASSET" },
            }),
          ]);

          const expenseAccount = await tx.account.findUnique({ where: { accountCode: catDef.code } });
          const bankAccount = await tx.account.findUnique({ where: { accountCode: "1000" } });

          await tx.transaction.deleteMany({ where: { reference: glJournalRef } });

          if (expenseAccount && gross > 0) {
            await tx.transaction.create({
              data: {
                accountId: expenseAccount.id,
                projectId: linkedNip.projectId || undefined,
                transactionDate: disbursedAt,
                type: "DEBIT",
                amount: gross,
                description: `${linkedNip.requestNo}: ${linkedNip.title} (${linkedNip.payeeName}) - Cheque № ${check.checkNumber}`,
                reference: glJournalRef,
              },
            });
          }

          if (bankAccount && netPayable > 0) {
            await tx.transaction.create({
              data: {
                accountId: bankAccount.id,
                projectId: linkedNip.projectId || undefined,
                transactionDate: disbursedAt,
                type: "CREDIT",
                amount: netPayable,
                description: `Cheque Payment № ${check.checkNumber} for ${linkedNip.requestNo} (${linkedNip.payeeName})`,
                reference: glJournalRef,
              },
            });
          }
        }

        await tx.nonInventoryPayment.update({
          where: { id: linkedNip.id },
          data: {
            status: "DISBURSED",
            paymentMethod: "CHEQUE",
            chequeNo: check.checkNumber,
            disbursedBy: user.username || check.firstPrintedByName || "Treasury Cashier",
            disbursedAt,
            glJournalPosted: true,
            glJournalRef,
          },
        });
      }

      // Automatically update linked Employee Loan to ACTIVE (Disbursed)
      const linkedLoan = check.voucherNo
        ? await tx.employeeLoan.findFirst({
            where: { loanNo: check.voucherNo },
            include: { employee: true, installments: true },
          })
        : null;

      if (linkedLoan) {
        const principal = Number(linkedLoan.principalAmount || 0);
        const glJournalRef = `JV-LN-${linkedLoan.loanNo}`;

        await Promise.all([
          tx.account.upsert({
            where: { accountCode: "1250" },
            update: {},
            create: {
              accountCode: "1250",
              accountName: "Staff Salary Advances & Employee Loans Recoverable",
              type: "ASSET",
            },
          }),
          tx.account.upsert({
            where: { accountCode: "1000" },
            update: {},
            create: {
              accountCode: "1000",
              accountName: "Cash in Bank (Commercial Bank of Ethiopia)",
              type: "ASSET",
            },
          }),
        ]);

        const loanAccount = await tx.account.findUnique({ where: { accountCode: "1250" } });
        const bankAccount = await tx.account.findUnique({ where: { accountCode: "1000" } });

        await tx.transaction.deleteMany({ where: { reference: glJournalRef } });

        if (loanAccount && principal > 0) {
          await tx.transaction.create({
            data: {
              accountId: loanAccount.id,
              projectId: linkedLoan.projectId || undefined,
              transactionDate: new Date(),
              type: "DEBIT",
              amount: principal,
              reference: glJournalRef,
              description: `Staff Loan Disbursement ${linkedLoan.loanNo} for ${
                linkedLoan.employee ? `${linkedLoan.employee.firstName} ${linkedLoan.employee.lastName}` : "Staff"
              } - Cheque № ${check.checkNumber}`,
            },
          });
        }

        if (bankAccount && principal > 0) {
          await tx.transaction.create({
            data: {
              accountId: bankAccount.id,
              projectId: linkedLoan.projectId || undefined,
              transactionDate: new Date(),
              type: "CREDIT",
              amount: principal,
              reference: glJournalRef,
              description: `Cheque Disbursement № ${check.checkNumber} for Loan ${linkedLoan.loanNo}`,
            },
          });
        }

        await tx.employeeLoan.update({
          where: { id: linkedLoan.id },
          data: {
            status: "ACTIVE",
            disbursedAt: new Date(),
            disbursedBy: user.username || check.firstPrintedByName || "Finance Cashier",
            disbursementMode: "CHECK",
            disbursementRef: check.checkNumber,
          },
        });

        // Also update matching payment voucher
        await tx.paymentVoucher.updateMany({
          where: { voucherNo: linkedLoan.loanNo },
          data: {
            status: "DISBURSED",
            paymentMethod: "CHECK",
            checkOrReferenceNo: check.checkNumber,
            disbursedBy: user.username || check.firstPrintedByName || "Finance Cashier",
            disbursedAt: new Date(),
            glJournalPosted: true,
            glJournalRef,
          },
        });
      }
    });

    safeRevalidate("/finance/checks");
    safeRevalidate("/finance/payables");
    safeRevalidate("/finance/non-inventory");
    safeRevalidate("/hr/loans");
    safeRevalidate(`/finance/checks/print/${checkId}`);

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
    const activeChequeBooks = await prisma.chequeBook.count({
      where: { status: "ACTIVE" },
    });
    const voidBlankChecks = await prisma.bankCheck.count({
      where: { status: "VOID_BLANK" },
    });
    const securityChecks = await prisma.bankCheck.count({
      where: { isSecurityCheck: true },
    });
    const bouncedChecks = await prisma.bankCheck.count({
      where: { status: "BOUNCED" },
    });

    return {
      totalChecks,
      printedChecks,
      pendingReprintRequests,
      approvedReprints,
      blockedAttempts,
      activeTemplates,
      activeChequeBooks,
      voidBlankChecks,
      securityChecks,
      bouncedChecks,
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
      activeChequeBooks: 0,
      voidBlankChecks: 0,
      securityChecks: 0,
      bouncedChecks: 0,
    };
  }
}

// ============================================================================
// 6. CHEQUEBOOK & FULL CHEQUE PAYMENTS LIFECYCLE ACTIONS
// ============================================================================

export async function getChequeBooks(bankAccountId?: string) {
  try {
    const where: any = {};
    if (bankAccountId && bankAccountId !== "ALL") where.bankAccountId = bankAccountId;

    const books = await prisma.chequeBook.findMany({
      where,
      include: {
        bankAccount: {
          select: { id: true, bankName: true, accountNumber: true, branchName: true },
        },
        _count: {
          select: { checks: true },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    return books;
  } catch (error: any) {
    console.error("Failed to get cheque books:", error);
    throw new Error(error.message || "Failed to get cheque books");
  }
}

export async function createChequeBook(data: {
  bankAccountId: string;
  bookNumber: string;
  seriesPrefix?: string;
  startCheckNo: string;
  endCheckNo: string;
  totalLeaves: number;
  receivedDate?: string;
  custodian?: string;
  notes?: string;
  autoRegisterLeaves?: boolean;
}) {
  try {
    const user = await getActiveUser();

    // Check duplicate bookNumber for bank account
    const existing = await prisma.chequeBook.findFirst({
      where: {
        bankAccountId: data.bankAccountId,
        bookNumber: data.bookNumber.trim(),
      },
    });

    if (existing) {
      return { success: false, error: `Chequebook number "${data.bookNumber}" already exists for this bank account.` };
    }

    const totalLeaves = Number(data.totalLeaves) || 50;

    const book = await prisma.chequeBook.create({
      data: {
        bankAccountId: data.bankAccountId,
        bookNumber: data.bookNumber.trim(),
        seriesPrefix: data.seriesPrefix?.trim() || null,
        startCheckNo: data.startCheckNo.trim(),
        endCheckNo: data.endCheckNo.trim(),
        totalLeaves,
        usedLeaves: 0,
        voidLeaves: 0,
        availableLeaves: totalLeaves,
        receivedDate: data.receivedDate ? new Date(data.receivedDate) : new Date(),
        status: "ACTIVE",
        custodian: data.custodian?.trim() || user.username,
        notes: data.notes?.trim() || null,
      },
    });

    // Auto-register leaves if selected
    if (data.autoRegisterLeaves) {
      await registerChequebookLeaves(book.id);
    }

    revalidatePath("/finance/checks");
    return { success: true, book };
  } catch (error: any) {
    console.error("Failed to create chequebook:", error);
    return { success: false, error: error.message || "Failed to create chequebook" };
  }
}

export async function registerChequebookLeaves(chequeBookId: string) {
  try {
    const book = await prisma.chequeBook.findUnique({
      where: { id: chequeBookId },
      include: { bankAccount: true },
    });
    if (!book) return { success: false, error: "Chequebook not found" };

    const startNum = parseInt(book.startCheckNo.replace(/\D/g, ""), 10);
    const endNum = parseInt(book.endCheckNo.replace(/\D/g, ""), 10);
    const padLength = book.startCheckNo.length;

    if (isNaN(startNum) || isNaN(endNum) || endNum < startNum) {
      return { success: false, error: "Invalid check number range in chequebook definition." };
    }

    let createdCount = 0;
    for (let num = startNum; num <= endNum; num++) {
      const formattedNum = String(num).padStart(padLength, "0");
      const checkNumber = book.seriesPrefix ? `${book.seriesPrefix}${formattedNum}` : formattedNum;

      // Check if already registered
      const existing = await prisma.bankCheck.findFirst({
        where: {
          bankAccountId: book.bankAccountId,
          checkNumber,
        },
      });

      if (!existing) {
        await prisma.bankCheck.create({
          data: {
            bankAccountId: book.bankAccountId,
            chequeBookId: book.id,
            checkNumber,
            payeeName: "AVAILABLE BLANK LEAF",
            amount: 0,
            currency: "ETB",
            checkDate: new Date(),
            status: "AVAILABLE",
            printCount: 0,
            isLockedForReprint: false,
          },
        });
        createdCount++;
      }
    }

    revalidatePath("/finance/checks");
    return { success: true, createdCount };
  } catch (error: any) {
    console.error("Failed to register chequebook leaves:", error);
    return { success: false, error: error.message || "Failed to register leaves" };
  }
}

export async function voidBlankCheque(data: {
  bankAccountId: string;
  checkNumber: string;
  reason: string;
  chequeBookId?: string;
}) {
  try {
    const user = await getActiveUser();

    let check = await prisma.bankCheck.findFirst({
      where: {
        bankAccountId: data.bankAccountId,
        checkNumber: data.checkNumber.trim(),
      },
    });

    if (check) {
      if (check.status === "CLEARED") {
        return { success: false, error: "Cannot void a check that has already cleared the bank." };
      }
      await prisma.bankCheck.update({
        where: { id: check.id },
        data: {
          status: "VOID_BLANK",
          voidBlankReason: data.reason.trim(),
          voidedAt: new Date(),
          voidedBy: user.username,
          isLockedForReprint: true,
        },
      });
    } else {
      check = await prisma.bankCheck.create({
        data: {
          bankAccountId: data.bankAccountId,
          chequeBookId: data.chequeBookId || null,
          checkNumber: data.checkNumber.trim(),
          payeeName: "VOIDED BLANK LEAF",
          amount: 0,
          currency: "ETB",
          checkDate: new Date(),
          status: "VOID_BLANK",
          voidBlankReason: data.reason.trim(),
          voidedAt: new Date(),
          voidedBy: user.username,
          printCount: 0,
          isLockedForReprint: true,
        },
      });
    }

    // Update chequebook void/available counts
    if (check.chequeBookId || data.chequeBookId) {
      const bookId = check.chequeBookId || data.chequeBookId!;
      await prisma.chequeBook.update({
        where: { id: bookId },
        data: {
          voidLeaves: { increment: 1 },
          availableLeaves: { decrement: 1 },
        },
      });
    }

    // Write audit log
    await prisma.checkPrintLog.create({
      data: {
        checkId: check.id,
        checkNumber: check.checkNumber,
        payeeName: check.payeeName,
        amount: check.amount,
        printType: "BLANK_CHEQUE_VOIDED",
        attemptNumber: 0,
        printedBy: user.userId,
        printedByName: user.username,
        status: "SUCCESS",
        notes: `Blank check leaf spoiled and defaced: ${data.reason.trim()}`,
      },
    });

    revalidatePath("/finance/checks");
    return { success: true };
  } catch (error: any) {
    console.error("Failed to void blank check:", error);
    return { success: false, error: error.message || "Failed to void blank check" };
  }
}

export async function clearIssuedCheque(data: {
  checkId: string;
  clearanceDate: string;
  clearanceRef?: string;
}) {
  try {
    const user = await getActiveUser();
    const check = await prisma.bankCheck.findUnique({ where: { id: data.checkId } });
    if (!check) return { success: false, error: "Check not found" };

    await prisma.bankCheck.update({
      where: { id: data.checkId },
      data: {
        status: "CLEARED",
        clearanceDate: new Date(data.clearanceDate),
        clearanceRef: data.clearanceRef?.trim() || null,
        isLockedForReprint: true,
      },
    });

    await prisma.checkPrintLog.create({
      data: {
        checkId: check.id,
        checkNumber: check.checkNumber,
        payeeName: check.payeeName,
        amount: check.amount,
        printType: "CHEQUE_CLEARED",
        attemptNumber: check.printCount,
        printedBy: user.userId,
        printedByName: user.username,
        status: "SUCCESS",
        notes: `Cheque cleared by bank. Debit Ref: ${data.clearanceRef || "Bank Statement"}`,
      },
    });

    revalidatePath("/finance/checks");
    return { success: true };
  } catch (error: any) {
    console.error("Failed to clear cheque:", error);
    return { success: false, error: error.message || "Failed to clear cheque" };
  }
}

export async function bounceIssuedCheque(data: {
  checkId: string;
  bouncedDate: string;
  bouncedReason: string;
}) {
  try {
    const user = await getActiveUser();
    const check = await prisma.bankCheck.findUnique({ where: { id: data.checkId } });
    if (!check) return { success: false, error: "Check not found" };

    await prisma.bankCheck.update({
      where: { id: data.checkId },
      data: {
        status: "BOUNCED",
        bouncedDate: new Date(data.bouncedDate),
        bouncedReason: data.bouncedReason.trim(),
        isLockedForReprint: true,
      },
    });

    await prisma.checkPrintLog.create({
      data: {
        checkId: check.id,
        checkNumber: check.checkNumber,
        payeeName: check.payeeName,
        amount: check.amount,
        printType: "CHEQUE_BOUNCED",
        attemptNumber: check.printCount,
        printedBy: user.userId,
        printedByName: user.username,
        status: "SUCCESS",
        notes: `Cheque dishonored / returned by bank: ${data.bouncedReason.trim()}`,
      },
    });

    revalidatePath("/finance/checks");
    return { success: true };
  } catch (error: any) {
    console.error("Failed to record bounced cheque:", error);
    return { success: false, error: error.message || "Failed to record bounced cheque" };
  }
}

export async function cancelIssuedCheque(data: {
  checkId: string;
  cancelledDate: string;
  cancelledReason: string;
  stopPaymentNoticeRef?: string;
}) {
  try {
    const user = await getActiveUser();
    const check = await prisma.bankCheck.findUnique({ where: { id: data.checkId } });
    if (!check) return { success: false, error: "Check not found" };

    if (check.status === "CLEARED") {
      return { success: false, error: "Cannot cancel a check that has already been cleared." };
    }

    await prisma.bankCheck.update({
      where: { id: data.checkId },
      data: {
        status: "CANCELLED",
        cancelledDate: new Date(data.cancelledDate),
        cancelledReason: data.cancelledReason.trim(),
        stopPaymentNoticeRef: data.stopPaymentNoticeRef?.trim() || null,
        isLockedForReprint: true,
      },
    });

    await prisma.checkPrintLog.create({
      data: {
        checkId: check.id,
        checkNumber: check.checkNumber,
        payeeName: check.payeeName,
        amount: check.amount,
        printType: "CHEQUE_CANCELLED",
        attemptNumber: check.printCount,
        printedBy: user.userId,
        printedByName: user.username,
        status: "SUCCESS",
        notes: `Cheque cancelled / stop payment placed: ${data.cancelledReason.trim()} (Notice: ${data.stopPaymentNoticeRef || "N/A"})`,
      },
    });

    revalidatePath("/finance/checks");
    return { success: true };
  } catch (error: any) {
    console.error("Failed to cancel cheque:", error);
    return { success: false, error: error.message || "Failed to cancel cheque" };
  }
}

export async function issueSecurityCheque(data: {
  bankAccountId: string;
  checkNumber: string;
  payeeName: string;
  amount: number;
  securityPurpose: string;
  securityBeneficiary?: string;
  securityExpiryDate?: string;
  memo?: string;
}) {
  try {
    const user = await getActiveUser();

    const existing = await prisma.bankCheck.findFirst({
      where: {
        bankAccountId: data.bankAccountId,
        checkNumber: data.checkNumber.trim(),
      },
    });

    if (existing && existing.status !== "AVAILABLE") {
      return {
        success: false,
        error: `Check number "${data.checkNumber}" is already in use (Status: ${existing.status}).`,
      };
    }

    let check;
    if (existing && existing.status === "AVAILABLE") {
      check = await prisma.bankCheck.update({
        where: { id: existing.id },
        data: {
          payeeName: data.payeeName.trim(),
          amount: Number(data.amount),
          checkDate: new Date(),
          memo: data.memo?.trim() || null,
          isSecurityCheck: true,
          securityPurpose: data.securityPurpose.trim(),
          securityBeneficiary: data.securityBeneficiary?.trim() || data.payeeName.trim(),
          securityExpiryDate: data.securityExpiryDate ? new Date(data.securityExpiryDate) : null,
          status: "SECURITY_HELD",
        },
      });
    } else {
      check = await prisma.bankCheck.create({
        data: {
          bankAccountId: data.bankAccountId,
          checkNumber: data.checkNumber.trim(),
          payeeName: data.payeeName.trim(),
          amount: Number(data.amount),
          currency: "ETB",
          checkDate: new Date(),
          memo: data.memo?.trim() || null,
          isSecurityCheck: true,
          securityPurpose: data.securityPurpose.trim(),
          securityBeneficiary: data.securityBeneficiary?.trim() || data.payeeName.trim(),
          securityExpiryDate: data.securityExpiryDate ? new Date(data.securityExpiryDate) : null,
          status: "SECURITY_HELD",
          printCount: 0,
          isLockedForReprint: false,
        },
      });
    }

    await prisma.checkPrintLog.create({
      data: {
        checkId: check.id,
        checkNumber: check.checkNumber,
        payeeName: check.payeeName,
        amount: check.amount,
        printType: "SECURITY_CHEQUE_ISSUED",
        attemptNumber: 0,
        printedBy: user.userId,
        printedByName: user.username,
        status: "SUCCESS",
        notes: `Security / Guarantee Cheque issued for: ${data.securityPurpose}`,
      },
    });

    revalidatePath("/finance/checks");
    return { success: true, check };
  } catch (error: any) {
    console.error("Failed to issue security cheque:", error);
    return { success: false, error: error.message || "Failed to issue security cheque" };
  }
}

export async function returnSecurityCheque(checkId: string, notes?: string) {
  try {
    const user = await getActiveUser();
    const check = await prisma.bankCheck.findUnique({ where: { id: checkId } });
    if (!check) return { success: false, error: "Check not found" };

    await prisma.bankCheck.update({
      where: { id: checkId },
      data: {
        securityReturned: true,
        securityReturnedAt: new Date(),
        status: "SECURITY_RETURNED",
        isLockedForReprint: true,
      },
    });

    await prisma.checkPrintLog.create({
      data: {
        checkId: check.id,
        checkNumber: check.checkNumber,
        payeeName: check.payeeName,
        amount: check.amount,
        printType: "SECURITY_CHEQUE_RETURNED",
        attemptNumber: check.printCount,
        printedBy: user.userId,
        printedByName: user.username,
        status: "SUCCESS",
        notes: `Security / Guarantee Cheque safely returned & retired: ${notes || "Contract fulfilled"}`,
      },
    });

    revalidatePath("/finance/checks");
    return { success: true };
  } catch (error: any) {
    console.error("Failed to return security cheque:", error);
    return { success: false, error: error.message || "Failed to return security cheque" };
  }
}

export async function getNextAvailableCheque(bankAccountId: string) {
  try {
    const available = await prisma.bankCheck.findFirst({
      where: {
        bankAccountId,
        status: "AVAILABLE",
      },
      orderBy: { checkNumber: "asc" },
      include: { chequeBook: true },
    });

    return available;
  } catch (error: any) {
    console.error("Failed to get next available check:", error);
    return null;
  }
}

export async function executeBatchCheckPrint(
  checkIds: string[],
  options?: {
    templateId?: string;
  }
) {
  try {
    const user = await getActiveUser();
    const results = [];

    for (const id of checkIds) {
      const res = await executeCheckPrint(id, {
        templateId: options?.templateId,
      });
      results.push({ id, ...res });
    }

    revalidatePath("/finance/checks");
    return {
      success: true,
      results,
      printedCount: results.filter((r) => r.success).length,
    };
  } catch (error: any) {
    console.error("Batch print failed:", error);
    return { success: false, error: error.message || "Failed to execute batch print" };
  }
}

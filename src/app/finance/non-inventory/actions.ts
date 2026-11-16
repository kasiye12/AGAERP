"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import {
  validateFormData,
  CreateNonInventoryPaymentSchema,
  CreateWorkAdvanceSettlementSchema,
} from "@/lib/validation";
import { requireModulePermission } from "@/lib/permissions";
import { NON_INVENTORY_CATEGORIES } from "./constants";

function safeRevalidate(path: string) {
  try {
    revalidatePath(path);
  } catch (err) {
    // Graceful fallback for non-request contexts
  }
}

export async function createNonInventoryPayment(formData: FormData): Promise<{ success: boolean; message?: string }> {
  try {
    const auth = await requireModulePermission(undefined, "FINANCE", "CREATE");
    if (!auth.allowed) {
      return { success: false, message: auth.message || "Unauthorized: Permission denied to create non-inventory payment." };
    }

    const validation = validateFormData(CreateNonInventoryPaymentSchema, formData);
    if (!validation.success) {
      return { success: false, message: validation.error };
    }

    const {
      category,
      title,
      description,
      payeeType = "EMPLOYEE",
      payeeName,
      payeePhone,
      payeeDepartment,
      projectId,
      department,
      amount,
      vatAmount = 0,
      whtAmount = 0,
      netPayable,
      paymentMethod = "BANK_TRANSFER",
      bankName,
      bankAccountNo,
      chequeNo,
      chequeDate: chequeDateStr,
      referenceNo,
      isWorkAdvance: rawIsWorkAdvance,
      settlementDueDate: settlementDueDateStr,
    } = validation.data;

    const isWorkAdvance = rawIsWorkAdvance || category === "WORK_ADVANCE";

    // Configurable multi-level approval based on payment amount:
    // Level 1: Up to 50,000 ETB (Project / Dept Review)
    // Level 2: 50,001 - 250,000 ETB (Finance Auditor)
    // Level 3: Above 250,000 ETB (General Manager)
    let approvalLevel = "LEVEL_1";
    if (netPayable > 250000) {
      approvalLevel = "LEVEL_3";
    } else if (netPayable > 50000) {
      approvalLevel = "LEVEL_2";
    }

    const count = await prisma.nonInventoryPayment.count();
    const year = new Date().getFullYear();
    const requestNo = `NIP-${year}-${String(count + 1).padStart(4, "0")}`;

    const chequeDate = chequeDateStr ? new Date(chequeDateStr) : null;
    const settlementDueDate = settlementDueDateStr
      ? new Date(settlementDueDateStr)
      : isWorkAdvance
      ? new Date(Date.now() + 14 * 24 * 3600 * 1000) // Default 14 days settlement
      : null;

    const payment = await prisma.nonInventoryPayment.create({
      data: {
        requestNo,
        category,
        title,
        description,
        payeeType,
        payeeName,
        payeePhone,
        payeeDepartment,
        projectId: projectId || null,
        department: department || payeeDepartment || null,
        amount,
        vatAmount: vatAmount ?? 0,
        whtAmount: whtAmount ?? 0,
        netPayable,
        paymentMethod,
        bankName,
        bankAccountNo,
        chequeNo,
        chequeDate,
        referenceNo,
        status: "PENDING_AUDIT",
        approvalLevel,
        requestedBy: auth.username || "System",
        isWorkAdvance,
        advanceSettledAmount: 0,
        advanceBalance: isWorkAdvance ? netPayable : 0,
        settlementStatus: isWorkAdvance ? "UNSETTLED" : "NOT_APPLICABLE",
        settlementDueDate,
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "CREATE_NON_INVENTORY_PAYMENT",
        entity: "NonInventoryPayment",
        entityId: payment.id,
        changes: {
          requestNo,
          category,
          amount,
          netPayable,
          paymentMethod,
          payeeName,
          requestedBy: auth.username || "System",
        },
      },
    });

    safeRevalidate("/finance/non-inventory");
    safeRevalidate("/finance/checks");
    safeRevalidate("/finance/payables");
    return { success: true };
  } catch (error: any) {
    return { success: false, message: error?.message || "Failed to create non-inventory payment." };
  }
}

export async function auditNonInventoryPayment(
  paymentId: string,
  auditorRemarks?: string
): Promise<{ success: boolean; message?: string }> {
  try {
    const auth = await requireModulePermission(undefined, "FINANCE", "APPROVE");
    if (!auth.allowed) {
      return { success: false, message: auth.message || "Unauthorized: Permission denied to audit payment." };
    }

    const existing = await prisma.nonInventoryPayment.findUnique({
      where: { id: paymentId },
    });

    if (!existing) {
      return { success: false, message: "Payment request not found." };
    }

    if (existing.status !== "PENDING_AUDIT" && existing.status !== "DRAFT") {
      return { success: false, message: `Payment is already in status '${existing.status}'.` };
    }

    const updated = await prisma.nonInventoryPayment.update({
      where: { id: paymentId },
      data: {
        status: "PENDING_APPROVAL",
        auditedBy: auth.username || "Internal Auditor",
        auditedAt: new Date(),
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "AUDIT_NON_INVENTORY_PAYMENT",
        entity: "NonInventoryPayment",
        entityId: updated.id,
        changes: {
          requestNo: updated.requestNo,
          auditedBy: auth.username || "Internal Auditor",
          remarks: auditorRemarks,
        },
      },
    });

    safeRevalidate("/finance/non-inventory");
    safeRevalidate("/finance/checks");
    safeRevalidate("/finance/payables");
    return { success: true };
  } catch (error: any) {
    return { success: false, message: error?.message || "Failed to audit non-inventory payment." };
  }
}

export async function approveNonInventoryPayment(
  paymentId: string,
  approvalRemarks?: string
): Promise<{ success: boolean; message?: string }> {
  try {
    const auth = await requireModulePermission(undefined, "FINANCE", "APPROVE");
    if (!auth.allowed) {
      return { success: false, message: auth.message || "Unauthorized: Permission denied to approve payment." };
    }

    const existing = await prisma.nonInventoryPayment.findUnique({
      where: { id: paymentId },
    });

    if (!existing) {
      return { success: false, message: "Payment request not found." };
    }

    if (existing.status !== "PENDING_APPROVAL" && existing.status !== "PENDING_AUDIT") {
      return { success: false, message: `Payment is already in status '${existing.status}'.` };
    }

    const updated = await prisma.nonInventoryPayment.update({
      where: { id: paymentId },
      data: {
        status: "APPROVED",
        approvedBy: auth.username || "Finance Director",
        approvedAt: new Date(),
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "APPROVE_NON_INVENTORY_PAYMENT",
        entity: "NonInventoryPayment",
        entityId: updated.id,
        changes: {
          requestNo: updated.requestNo,
          approvedBy: auth.username || "Finance Director",
          remarks: approvalRemarks,
        },
      },
    });

    safeRevalidate("/finance/non-inventory");
    safeRevalidate("/finance/checks");
    safeRevalidate("/finance/payables");
    return { success: true };
  } catch (error: any) {
    return { success: false, message: error?.message || "Failed to approve non-inventory payment." };
  }
}

export async function disburseNonInventoryPayment(formData: FormData): Promise<{ success: boolean; message?: string }> {
  try {
    const auth = await requireModulePermission(undefined, "FINANCE", "UPDATE");
    if (!auth.allowed) {
      return { success: false, message: auth.message || "Unauthorized: Permission denied to disburse payment." };
    }

    const paymentId = formData.get("paymentId") as string;
    let paymentMethod = (formData.get("paymentMethod") as string) || "BANK_TRANSFER";
    let bankName = (formData.get("bankName") as string) || null;
    let bankAccountNo = (formData.get("bankAccountNo") as string) || null;
    let chequeNo = (formData.get("chequeNo") as string) || null;
    let referenceNo = (formData.get("referenceNo") as string) || null;
    const disbursedBy = (formData.get("disbursedBy") as string) || auth.username || "Disbursing Cashier";

    if (!paymentId) {
      return { success: false, message: "Payment ID is required." };
    }

    const existing = await prisma.nonInventoryPayment.findUnique({
      where: { id: paymentId },
    });

    if (!existing) {
      return { success: false, message: "Payment request not found." };
    }

    if (existing.status !== "APPROVED") {
      return { success: false, message: `Payment must be APPROVED before disbursement. Current status: ${existing.status}` };
    }

    // Auto-generate missing references
    if (paymentMethod === "CASH") {
      if (!referenceNo) {
        referenceNo = `CPV-${existing.requestNo.replace(/^NIP-/, "")}`;
      }
    } else if (paymentMethod === "BANK_TRANSFER" || paymentMethod === "TRANSFER") {
      if (!referenceNo) {
        referenceNo = `FT-${existing.requestNo.replace(/^NIP-/, "")}`;
      }
    } else if (paymentMethod === "CHEQUE" || paymentMethod === "CHECK") {
      if (!chequeNo) {
        const nextCheck = await prisma.bankCheck.findFirst({
          where: { status: "AVAILABLE" },
          orderBy: { checkNumber: "asc" },
        });
        if (nextCheck) {
          chequeNo = nextCheck.checkNumber;
        } else {
          chequeNo = `CHK-${existing.requestNo.replace(/^NIP-/, "")}`;
        }
      }
    }

    const year = new Date().getFullYear();
    const glJournalRef = `GL-NIP-${year}-${existing.requestNo.split("-")[2] || "0001"}`;

    const updated = await prisma.nonInventoryPayment.update({
      where: { id: paymentId },
      data: {
        status: "DISBURSED",
        disbursedBy,
        disbursedAt: new Date(),
        paymentMethod,
        bankName: bankName || existing.bankName,
        bankAccountNo: bankAccountNo || existing.bankAccountNo,
        chequeNo: chequeNo || existing.chequeNo,
        referenceNo: referenceNo || existing.referenceNo,
        glJournalPosted: true,
        glJournalRef,
      },
    });

    // If Cheque Payment and chequeNo provided, check if a matching BankAccount exists to register or update BankCheck
    if (paymentMethod === "CHEQUE" && chequeNo) {
      try {
        const existingCheck = await prisma.bankCheck.findFirst({
          where: { checkNumber: chequeNo },
        });

        if (existingCheck) {
          await prisma.bankCheck.update({
            where: { id: existingCheck.id },
            data: {
              status: "ISSUED",
              voucherNo: existing.requestNo,
              payeeName: existing.payeeName,
              amount: existing.netPayable,
              checkDate: new Date(),
              memo: `${existing.category}: ${existing.title}`,
            },
          });
        } else {
          const bankAccount = bankName
            ? await prisma.bankAccount.findFirst({
                where: { bankName: { contains: bankName, mode: "insensitive" } },
              })
            : await prisma.bankAccount.findFirst();

          if (bankAccount) {
            await prisma.bankCheck.create({
              data: {
                checkNumber: chequeNo,
                amount: existing.netPayable,
                payeeName: existing.payeeName,
                checkDate: new Date(),
                bankAccountId: bankAccount.id,
                memo: `${existing.category}: ${existing.title}`,
                voucherNo: existing.requestNo,
                status: "ISSUED",
              },
            });
          }
        }
      } catch (checkErr) {
        console.warn("Could not register or update BankCheck record:", checkErr);
      }
    }

    // Automated Balanced General Ledger Posting
    try {
      const gross = Number(existing.amount);
      const vat = Number(existing.vatAmount || 0);
      const wht = Number(existing.whtAmount || 0);
      const netPayable = Number(existing.netPayable);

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

      const catDef = categoryAccountMap[existing.category] || categoryAccountMap.OTHER_OPERATIONAL;
      const paymentAccountCode = paymentMethod === "CASH" ? "1010" : "1000";
      const paymentAccountName = paymentMethod === "CASH"
        ? "Cash on Hand / Site Petty Cash Float"
        : "Cash in Bank (Commercial Bank of Ethiopia)";

      await Promise.all([
        prisma.account.upsert({
          where: { accountCode: catDef.code },
          update: {},
          create: {
            accountCode: catDef.code,
            accountName: catDef.name,
            type: catDef.type,
          },
        }),
        prisma.account.upsert({
          where: { accountCode: paymentAccountCode },
          update: {},
          create: {
            accountCode: paymentAccountCode,
            accountName: paymentAccountName,
            type: "ASSET",
          },
        }),
        vat > 0 ? prisma.account.upsert({
          where: { accountCode: "1150" },
          update: {},
          create: {
            accountCode: "1150",
            accountName: "Input Value Added Tax (VAT 15%) Recoverable",
            type: "ASSET",
          },
        }) : Promise.resolve(),
        wht > 0 ? prisma.account.upsert({
          where: { accountCode: "2120" },
          update: {},
          create: {
            accountCode: "2120",
            accountName: "Statutory Withholding Tax Payable (MoREV)",
            type: "LIABILITY",
          },
        }) : Promise.resolve(),
      ]);

      const [catAcc, payAcc, vatAcc, whtAcc] = await Promise.all([
        prisma.account.findUnique({ where: { accountCode: catDef.code } }),
        prisma.account.findUnique({ where: { accountCode: paymentAccountCode } }),
        prisma.account.findUnique({ where: { accountCode: "1150" } }),
        prisma.account.findUnique({ where: { accountCode: "2120" } }),
      ]);

      // Idempotency: clear previous entries with this reference
      await prisma.transaction.deleteMany({
        where: { reference: glJournalRef },
      });

      const journalTxns: any[] = [];

      // DR: Expense or Work Advance Asset (Gross)
      if (catAcc && gross > 0) {
        journalTxns.push(
          prisma.transaction.create({
            data: {
              accountId: catAcc.id,
              projectId: existing.projectId || undefined,
              transactionDate: new Date(),
              type: "DEBIT",
              amount: gross,
              description: `NIP ${existing.requestNo}: ${existing.payeeName} - ${existing.title}`,
              reference: glJournalRef,
            },
          })
        );
      }

      // DR: Input VAT Recoverable (if VAT > 0)
      if (vatAcc && vat > 0) {
        journalTxns.push(
          prisma.transaction.create({
            data: {
              accountId: vatAcc.id,
              projectId: existing.projectId || undefined,
              transactionDate: new Date(),
              type: "DEBIT",
              amount: vat,
              description: `NIP ${existing.requestNo} - VAT 15% Recoverable`,
              reference: glJournalRef,
            },
          })
        );
      }

      // CR: Withholding Tax Payable (if WHT > 0)
      if (whtAcc && wht > 0) {
        journalTxns.push(
          prisma.transaction.create({
            data: {
              accountId: whtAcc.id,
              projectId: existing.projectId || undefined,
              transactionDate: new Date(),
              type: "CREDIT",
              amount: wht,
              description: `NIP ${existing.requestNo} - Statutory MoREV 2% WHT Deducted`,
              reference: glJournalRef,
            },
          })
        );
      }

      // CR: Cash on Hand or Bank Account (Net Payable)
      if (payAcc && netPayable > 0) {
        journalTxns.push(
          prisma.transaction.create({
            data: {
              accountId: payAcc.id,
              projectId: existing.projectId || undefined,
              transactionDate: new Date(),
              type: "CREDIT",
              amount: netPayable,
              description: `NIP ${existing.requestNo} Disbursed via ${paymentMethod} to ${existing.payeeName}`,
              reference: glJournalRef,
            },
          })
        );
      }

      await Promise.all(journalTxns);
    } catch (glErr) {
      console.warn("Could not post GL transactions for non-inventory payment:", glErr);
    }

    await prisma.auditLog.create({
      data: {
        action: "DISBURSE_NON_INVENTORY_PAYMENT",
        entity: "NonInventoryPayment",
        entityId: updated.id,
        changes: {
          requestNo: updated.requestNo,
          disbursedBy,
          paymentMethod,
          chequeNo,
          referenceNo,
          glJournalRef,
        },
      },
    });

    safeRevalidate("/finance/non-inventory");
    safeRevalidate("/finance/checks");
    safeRevalidate("/finance/payables");
    return { success: true };
  } catch (error: any) {
    return { success: false, message: error?.message || "Failed to disburse non-inventory payment." };
  }
}

export async function settleWorkAdvance(formData: FormData): Promise<{ success: boolean; message?: string }> {
  try {
    const auth = await requireModulePermission(undefined, "FINANCE", "UPDATE");
    if (!auth.allowed) {
      return { success: false, message: auth.message || "Unauthorized: Permission denied to record advance settlement." };
    }

    const validation = validateFormData(CreateWorkAdvanceSettlementSchema, formData);
    if (!validation.success) {
      return { success: false, message: validation.error };
    }

    const {
      paymentId,
      settlementDate: settlementDateStr,
      spentAmount,
      returnedAmount = 0,
      receiptNumbers,
      expenseDetails,
      verifiedBy,
    } = validation.data;

    const payment = await prisma.nonInventoryPayment.findUnique({
      where: { id: paymentId },
    });

    if (!payment) {
      return { success: false, message: "Work advance payment not found." };
    }

    if (!payment.isWorkAdvance) {
      return { success: false, message: "The selected payment is not categorized as a Work Advance." };
    }

    const currentSettled = Number(payment.advanceSettledAmount || 0);
    const totalAmount = Number(payment.netPayable);
    const ret = returnedAmount ?? 0;
    const newTotalSettled = currentSettled + spentAmount + ret;
    const remainingBalance = Math.max(0, totalAmount - newTotalSettled);

    const settlementStatus = remainingBalance === 0 ? "FULLY_SETTLED" : "PARTIALLY_SETTLED";

    const count = await prisma.workAdvanceSettlement.count();
    const year = new Date().getFullYear();
    const settlementNo = `WAS-${year}-${String(count + 1).padStart(4, "0")}`;

    await prisma.$transaction([
      prisma.workAdvanceSettlement.create({
        data: {
          settlementNo,
          nonInventoryPaymentId: paymentId,
          settlementDate: new Date(settlementDateStr),
          spentAmount,
          returnedAmount: ret,
          receiptNumbers,
          expenseDetails,
          verifiedBy: verifiedBy || auth.username || "Finance Officer",
          status: "VERIFIED",
        },
      }),
      prisma.nonInventoryPayment.update({
        where: { id: paymentId },
        data: {
          advanceSettledAmount: newTotalSettled,
          advanceBalance: remainingBalance,
          settlementStatus,
        },
      }),
      prisma.auditLog.create({
        data: {
          action: "SETTLE_WORK_ADVANCE",
          entity: "NonInventoryPayment",
          entityId: paymentId,
          changes: {
            settlementNo,
            spentAmount,
            returnedAmount,
            newSettledTotal: newTotalSettled,
            remainingBalance,
            settlementStatus,
            verifiedBy,
          },
        },
      }),
    ]);

    // Automated General Ledger Posting for Settlement
    try {
      const glSettleRef = `GL-SETTLE-${settlementNo}`;

      await Promise.all([
        prisma.account.upsert({
          where: { accountCode: "6900" },
          update: {},
          create: {
            accountCode: "6900",
            accountName: "Sundry Operating Levies, Permits & Project Incidentals",
            type: "EXPENSE",
          },
        }),
        prisma.account.upsert({
          where: { accountCode: "1010" },
          update: {},
          create: {
            accountCode: "1010",
            accountName: "Cash on Hand / Site Petty Cash Float",
            type: "ASSET",
          },
        }),
        prisma.account.upsert({
          where: { accountCode: "1310" },
          update: {},
          create: {
            accountCode: "1310",
            accountName: "Staff Operational & Site Work Advances Receivable",
            type: "ASSET",
          },
        }),
      ]);

      const [expAcc, cashAcc, advAcc] = await Promise.all([
        prisma.account.findUnique({ where: { accountCode: "6900" } }),
        prisma.account.findUnique({ where: { accountCode: "1010" } }),
        prisma.account.findUnique({ where: { accountCode: "1310" } }),
      ]);

      const settleTxns: any[] = [];

      // DR: Expense for actual spent amount
      if (expAcc && spentAmount > 0) {
        settleTxns.push(
          prisma.transaction.create({
            data: {
              accountId: expAcc.id,
              projectId: payment.projectId || undefined,
              transactionDate: new Date(settlementDateStr),
              type: "DEBIT",
              amount: spentAmount,
              description: `Settlement ${settlementNo} on ${payment.requestNo}: Audited Site Expenses`,
              reference: glSettleRef,
            },
          })
        );
      }

      // DR: Cash refund to float (if any)
      if (cashAcc && ret > 0) {
        settleTxns.push(
          prisma.transaction.create({
            data: {
              accountId: cashAcc.id,
              projectId: payment.projectId || undefined,
              transactionDate: new Date(settlementDateStr),
              type: "DEBIT",
              amount: ret,
              description: `Settlement ${settlementNo} on ${payment.requestNo}: Cash Balance Refunded`,
              reference: glSettleRef,
            },
          })
        );
      }

      // CR: Work Advance Receivable
      const totalSettledInBatch = spentAmount + ret;
      if (advAcc && totalSettledInBatch > 0) {
        settleTxns.push(
          prisma.transaction.create({
            data: {
              accountId: advAcc.id,
              projectId: payment.projectId || undefined,
              transactionDate: new Date(settlementDateStr),
              type: "CREDIT",
              amount: totalSettledInBatch,
              description: `Settlement ${settlementNo} on ${payment.requestNo}: Advance Cleared`,
              reference: glSettleRef,
            },
          })
        );
      }

      await Promise.all(settleTxns);
    } catch (settleGlErr) {
      console.warn("Could not post GL transactions for work advance settlement:", settleGlErr);
    }

    safeRevalidate("/finance/non-inventory");
    safeRevalidate("/finance/checks");
    safeRevalidate("/finance/payables");
    return { success: true };
  } catch (error: any) {
    return { success: false, message: error?.message || "Failed to settle work advance." };
  }
}

export async function cancelNonInventoryPayment(
  paymentId: string,
  reason: string
): Promise<{ success: boolean; message?: string }> {
  try {
    const auth = await requireModulePermission(undefined, "FINANCE", "DELETE");
    if (!auth.allowed) {
      return { success: false, message: auth.message || "Unauthorized: Permission denied to cancel payment." };
    }

    const payment = await prisma.nonInventoryPayment.findUnique({
      where: { id: paymentId },
    });

    if (!payment) {
      return { success: false, message: "Payment request not found." };
    }

    if (payment.status === "DISBURSED") {
      return { success: false, message: "Cannot cancel a payment request that has already been disbursed." };
    }

    await prisma.nonInventoryPayment.update({
      where: { id: paymentId },
      data: {
        status: "CANCELLED",
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "CANCEL_NON_INVENTORY_PAYMENT",
        entity: "NonInventoryPayment",
        entityId: paymentId,
        changes: {
          requestNo: payment.requestNo,
          reason,
          cancelledBy: auth.username || "System",
        },
      },
    });

    safeRevalidate("/finance/non-inventory");
    safeRevalidate("/finance/checks");
    safeRevalidate("/finance/payables");
    return { success: true };
  } catch (error: any) {
    return { success: false, message: error?.message || "Failed to cancel non-inventory payment." };
  }
}

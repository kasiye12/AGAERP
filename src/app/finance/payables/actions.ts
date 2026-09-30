"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import {
  calculatePaymentVoucherFinancials,
  generatePaymentVoucherNumber,
  generateWithholdingReceiptNumber,
} from "@/lib/statutoryPayables";

function safeRevalidate(path: string) {
  try {
    revalidatePath(path);
  } catch (err) {
    console.warn(`[SafeRevalidate] Skipping revalidation for ${path}:`, err);
  }
}

export async function createPaymentVoucher(formData: FormData) {
  try {
    const payeeType = (formData.get("payeeType") as string) || "SUPPLIER";
    const payeeName = (formData.get("payeeName") as string)?.trim();
    const payeeNameAmharic = (formData.get("payeeNameAmharic") as string)?.trim() || null;
    const payeeTin = (formData.get("payeeTin") as string)?.trim() || null;
    const payeeVatNo = (formData.get("payeeVatNo") as string)?.trim() || null;
    const bankName = (formData.get("bankName") as string)?.trim() || "Commercial Bank of Ethiopia";
    const bankAccountNo = (formData.get("bankAccountNo") as string)?.trim() || null;
    const paymentMethod = (formData.get("paymentMethod") as string) || "BANK_TRANSFER";
    const checkOrReferenceNo = (formData.get("checkOrReferenceNo") as string)?.trim() || null;

    const projectId = (formData.get("projectId") as string) || null;
    const supplierId = (formData.get("supplierId") as string) || null;
    const subContractorId = (formData.get("subContractorId") as string) || null;

    const invoiceRef = (formData.get("invoiceRef") as string)?.trim() || null;
    const poNumber = (formData.get("poNumber") as string)?.trim() || null;
    const ipcNumber = (formData.get("ipcNumber") as string)?.trim() || null;
    const description = (formData.get("description") as string)?.trim();
    const category = (formData.get("category") as string) || "MATERIAL_SUPPLY";

    const grossAmount = parseFloat(formData.get("grossAmount") as string) || 0;
    const applyVat = formData.get("applyVat") === "true" || formData.get("applyVat") === "on";
    const hasExemptionCert = formData.get("hasExemptionCert") === "true";
    const retentionRate = parseFloat(formData.get("retentionRate") as string) || 0;
    const advanceRecovery = parseFloat(formData.get("advanceRecovery") as string) || 0;
    const otherDeductions = parseFloat(formData.get("otherDeductions") as string) || 0;

    const voucherDateStr = formData.get("voucherDate") as string;
    const voucherDateEth = (formData.get("voucherDateEth") as string)?.trim() || "12/04/2016 ዓ.ም";
    const preparedBy = (formData.get("preparedBy") as string)?.trim() || "Finance Officer";
    const remarks = (formData.get("remarks") as string)?.trim() || null;

    if (!payeeName || grossAmount <= 0 || !description) {
      return {
        success: false,
        error: "Payee Name, Description and a positive Gross Amount are mandatory.",
      };
    }

    const voucherDate = voucherDateStr ? new Date(voucherDateStr) : new Date();

    // Financial breakdown computation
    const calc = calculatePaymentVoucherFinancials({
      grossAmount,
      category,
      applyVat,
      payeeTin,
      hasExemptionCert,
      retentionRate,
      advanceRecovery,
      otherDeductions,
    });

    const totalVouchers = await prisma.paymentVoucher.count();
    const voucherNo = generatePaymentVoucherNumber(totalVouchers + 1);

    let whtReceiptNo: string | null = null;
    if (calc.whtAmount > 0) {
      const totalReceipts = await prisma.withholdingTaxReceipt.count();
      whtReceiptNo = generateWithholdingReceiptNumber(totalReceipts + 1);
    }

    const voucher = await prisma.paymentVoucher.create({
      data: {
        voucherNo,
        voucherDate,
        voucherDateEth,
        payeeType,
        payeeName,
        payeeNameAmharic,
        payeeTin,
        payeeVatNo,
        bankName,
        bankAccountNo,
        paymentMethod,
        checkOrReferenceNo,
        projectId: projectId || undefined,
        supplierId: supplierId || undefined,
        subContractorId: subContractorId || undefined,
        invoiceRef,
        poNumber,
        ipcNumber,
        description,
        category,
        grossAmount: calc.grossAmount,
        vatRate: calc.vatRate,
        vatAmount: calc.vatAmount,
        totalInvoiceAmount: calc.totalInvoiceAmount,
        whtRate: calc.whtRate,
        whtAmount: calc.whtAmount,
        whtReceiptNo,
        retentionRate: calc.retentionRate,
        retentionAmount: calc.retentionAmount,
        advanceRecovery: calc.advanceRecovery,
        otherDeductions: calc.otherDeductions,
        netPayable: calc.netPayable,
        currency: "ETB",
        status: "DRAFT",
        preparedBy,
        remarks,
        ...(whtReceiptNo && calc.whtAmount > 0
          ? {
              withholdingReceipt: {
                create: {
                  receiptNo: whtReceiptNo,
                  receiptDate: voucherDate,
                  receiptDateEth: voucherDateEth,
                  withholdingAgentName: "TNT Construction & Trading",
                  withholdingAgentTin: "0004589211",
                  payeeName,
                  payeeNameAmharic,
                  payeeTin,
                  taxReason:
                    calc.whtRate === 30
                      ? "NON_TIN_PENALTY"
                      : category === "SUBCONTRACT_WORK" || category === "EQUIPMENT_RENTAL"
                      ? "SUPPLY_OF_SERVICES"
                      : "SUPPLY_OF_GOODS",
                  statutoryArticle:
                    calc.whtRate === 30
                      ? "Proclamation No. 979/2016 Art. 92(3)"
                      : "Proclamation No. 979/2016 Art. 92(1)",
                  grossBase: calc.grossAmount,
                  taxRate: calc.whtRate,
                  taxWithheld: calc.whtAmount,
                  certifiedBy: preparedBy,
                },
              },
            }
          : {}),
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "CREATE_PAYMENT_VOUCHER",
        entity: "PaymentVoucher",
        entityId: voucher.id,
        changes: {
          voucherNo,
          payeeName,
          grossAmount: calc.grossAmount,
          netPayable: calc.netPayable,
          whtAmount: calc.whtAmount,
          whtReceiptNo,
        },
      },
    });

    safeRevalidate("/finance/payables");
    safeRevalidate("/finance");
    safeRevalidate("/approvals");

    return {
      success: true,
      voucherId: voucher.id,
      voucherNo: voucher.voucherNo,
      whtReceiptNo,
    };
  } catch (error: any) {
    console.error("Error creating payment voucher:", error);
    return {
      success: false,
      error: error.message || "Failed to create payment voucher.",
    };
  }
}

export async function auditPaymentVoucher(formData: FormData) {
  try {
    const voucherId = formData.get("voucherId") as string;
    const auditedBy = (formData.get("auditedBy") as string)?.trim() || "Internal Auditor";
    const auditRemarks = (formData.get("auditRemarks") as string)?.trim();

    const voucher = await prisma.paymentVoucher.findUnique({
      where: { id: voucherId },
    });

    if (!voucher) {
      return { success: false, error: "Payment voucher not found." };
    }

    await prisma.paymentVoucher.update({
      where: { id: voucherId },
      data: {
        status: "AUDITED",
        auditedBy,
        remarks: auditRemarks
          ? `${voucher.remarks ? voucher.remarks + " | " : ""}Audit: ${auditRemarks}`
          : voucher.remarks,
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "AUDIT_PAYMENT_VOUCHER",
        entity: "PaymentVoucher",
        entityId: voucherId,
        changes: { status: "AUDITED", auditedBy, auditRemarks },
      },
    });

    safeRevalidate("/finance/payables");
    safeRevalidate("/finance");
    safeRevalidate("/approvals");

    return { success: true };
  } catch (error: any) {
    console.error("Error auditing payment voucher:", error);
    return { success: false, error: error.message || "Failed to audit voucher." };
  }
}

export async function approvePaymentVoucher(formData: FormData) {
  try {
    const voucherId = formData.get("voucherId") as string;
    const approvedBy = (formData.get("approvedBy") as string)?.trim() || "General Manager";

    const voucher = await prisma.paymentVoucher.findUnique({
      where: { id: voucherId },
    });

    if (!voucher) {
      return { success: false, error: "Payment voucher not found." };
    }

    await prisma.paymentVoucher.update({
      where: { id: voucherId },
      data: {
        status: "APPROVED",
        approvedBy,
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "APPROVE_PAYMENT_VOUCHER",
        entity: "PaymentVoucher",
        entityId: voucherId,
        changes: { status: "APPROVED", approvedBy },
      },
    });

    safeRevalidate("/finance/payables");
    safeRevalidate("/finance");
    safeRevalidate("/approvals");

    return { success: true };
  } catch (error: any) {
    console.error("Error approving payment voucher:", error);
    return { success: false, error: error.message || "Failed to approve voucher." };
  }
}

export async function disbursePaymentVoucher(formData: FormData) {
  try {
    const voucherId = formData.get("voucherId") as string;
    const disbursedBy = (formData.get("disbursedBy") as string)?.trim() || "Disbursing Cashier";
    const paymentMethod = (formData.get("paymentMethod") as string) || "BANK_TRANSFER";
    const checkOrReferenceNo = (formData.get("checkOrReferenceNo") as string)?.trim() || null;
    const postGl = formData.get("postGeneralLedger") !== "false";

    const voucher = await prisma.paymentVoucher.findUnique({
      where: { id: voucherId },
      include: { project: true },
    });

    if (!voucher) {
      return { success: false, error: "Payment voucher not found." };
    }

    const disbursedAt = new Date();
    let glJournalRef: string | null = null;

    // Automated Balanced General Ledger Posting
    if (postGl) {
      const gross = Number(voucher.grossAmount);
      const vat = Number(voucher.vatAmount);
      const wht = Number(voucher.whtAmount);
      const retention = Number(voucher.retentionAmount);
      const advance = Number(voucher.advanceRecovery);
      const netPayable = Number(voucher.netPayable);

      // Ensure standard Chart of Accounts exist
      await Promise.all([
        prisma.account.upsert({
          where: { accountCode: "5000" },
          update: {},
          create: {
            accountCode: "5000",
            accountName: "Direct Construction Materials & Subcontract Cost",
            type: "EXPENSE",
          },
        }),
        prisma.account.upsert({
          where: { accountCode: "1150" },
          update: {},
          create: {
            accountCode: "1150",
            accountName: "Input Value Added Tax (VAT 15%) Recoverable",
            type: "ASSET",
          },
        }),
        prisma.account.upsert({
          where: { accountCode: "2120" },
          update: {},
          create: {
            accountCode: "2120",
            accountName: "Statutory Withholding Tax Payable (MoREV)",
            type: "LIABILITY",
          },
        }),
        prisma.account.upsert({
          where: { accountCode: "2130" },
          update: {},
          create: {
            accountCode: "2130",
            accountName: "Contractual Defect Retention Payable",
            type: "LIABILITY",
          },
        }),
        prisma.account.upsert({
          where: { accountCode: "1000" },
          update: {},
          create: {
            accountCode: "1000",
            accountName: "Cash in Bank (Commercial Bank of Ethiopia)",
            type: "ASSET",
          },
        }),
      ]);

      const costAccount = await prisma.account.findUnique({ where: { accountCode: "5000" } });
      const vatAccount = await prisma.account.findUnique({ where: { accountCode: "1150" } });
      const whtAccount = await prisma.account.findUnique({ where: { accountCode: "2120" } });
      const retentionAccount = await prisma.account.findUnique({ where: { accountCode: "2130" } });
      const bankAccount = await prisma.account.findUnique({ where: { accountCode: "1000" } });

      glJournalRef = `JV-${voucher.voucherNo}`;

      // Clean existing idempotency
      await prisma.transaction.deleteMany({
        where: { reference: glJournalRef },
      });

      const journalTransactions: any[] = [];

      // DR: Direct Project Cost (Gross Amount)
      if (costAccount && gross > 0) {
        journalTransactions.push(
          prisma.transaction.create({
            data: {
              accountId: costAccount.id,
              projectId: voucher.projectId || undefined,
              transactionDate: disbursedAt,
              type: "DEBIT",
              amount: gross,
              description: `Voucher ${voucher.voucherNo}: ${voucher.payeeName} - ${voucher.description.substring(0, 100)}`,
              reference: glJournalRef,
            },
          })
        );
      }

      // DR: Input VAT (15%)
      if (vatAccount && vat > 0) {
        journalTransactions.push(
          prisma.transaction.create({
            data: {
              accountId: vatAccount.id,
              projectId: voucher.projectId || undefined,
              transactionDate: disbursedAt,
              type: "DEBIT",
              amount: vat,
              description: `VAT 15% on ${voucher.voucherNo} (${voucher.payeeName})`,
              reference: glJournalRef,
            },
          })
        );
      }

      // CR: Withholding Tax Payable (MoREV)
      if (whtAccount && wht > 0) {
        journalTransactions.push(
          prisma.transaction.create({
            data: {
              accountId: whtAccount.id,
              projectId: voucher.projectId || undefined,
              transactionDate: disbursedAt,
              type: "CREDIT",
              amount: wht,
              description: `Withholding Tax on ${voucher.voucherNo} (TIN: ${voucher.payeeTin || "N/A"})`,
              reference: glJournalRef,
            },
          })
        );
      }

      // CR: Retention Payable
      if (retentionAccount && retention > 0) {
        journalTransactions.push(
          prisma.transaction.create({
            data: {
              accountId: retentionAccount.id,
              projectId: voucher.projectId || undefined,
              transactionDate: disbursedAt,
              type: "CREDIT",
              amount: retention,
              description: `Contract Retention on ${voucher.voucherNo}`,
              reference: glJournalRef,
            },
          })
        );
      }

      // CR: Bank Disbursement (Net Payable)
      if (bankAccount && netPayable > 0) {
        journalTransactions.push(
          prisma.transaction.create({
            data: {
              accountId: bankAccount.id,
              projectId: voucher.projectId || undefined,
              transactionDate: disbursedAt,
              type: "CREDIT",
              amount: netPayable + advance, // Net + advance recovery balances total
              description: `Payment Disbursement for ${voucher.voucherNo} (${voucher.payeeName})`,
              reference: glJournalRef,
            },
          })
        );
      }

      if (journalTransactions.length > 0) {
        await prisma.$transaction(journalTransactions);
      }
    }

    await prisma.paymentVoucher.update({
      where: { id: voucherId },
      data: {
        status: "DISBURSED",
        disbursedBy,
        disbursedAt,
        paymentMethod,
        checkOrReferenceNo: checkOrReferenceNo || voucher.checkOrReferenceNo,
        glJournalPosted: Boolean(glJournalRef),
        glJournalRef,
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "DISBURSE_PAYMENT_VOUCHER",
        entity: "PaymentVoucher",
        entityId: voucherId,
        changes: {
          status: "DISBURSED",
          disbursedBy,
          disbursedAt,
          glJournalRef,
        },
      },
    });

    safeRevalidate("/finance/payables");
    safeRevalidate("/finance/ledger");
    safeRevalidate("/finance/statements");
    safeRevalidate("/finance");
    safeRevalidate("/approvals");

    return {
      success: true,
      glJournalRef,
      message: `Voucher ${voucher.voucherNo} disbursed successfully and posted to General Ledger (${glJournalRef}).`,
    };
  } catch (error: any) {
    console.error("Error disbursing payment voucher:", error);
    return { success: false, error: error.message || "Failed to disburse voucher." };
  }
}

export async function markWithholdingRemitted(formData: FormData) {
  try {
    const receiptId = formData.get("receiptId") as string;
    const morevBatchRef = (formData.get("morevBatchRef") as string)?.trim() || "MoREV-MONTHLY-DECLARATION";

    const receipt = await prisma.withholdingTaxReceipt.findUnique({
      where: { id: receiptId },
    });

    if (!receipt) {
      return { success: false, error: "Withholding tax receipt not found." };
    }

    await prisma.withholdingTaxReceipt.update({
      where: { id: receiptId },
      data: {
        remittedToMoREV: true,
        remittanceDate: new Date(),
        morevBatchRef,
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "REMIT_WITHHOLDING_TAX",
        entity: "WithholdingTaxReceipt",
        entityId: receiptId,
        changes: { remittedToMoREV: true, morevBatchRef },
      },
    });

    safeRevalidate("/finance/payables");
    safeRevalidate("/finance");

    return { success: true };
  } catch (error: any) {
    console.error("Error marking withholding remitted:", error);
    return { success: false, error: error.message || "Failed to mark remitted." };
  }
}

export async function deletePaymentVoucher(formData: FormData) {
  try {
    const voucherId = formData.get("voucherId") as string;

    const voucher = await prisma.paymentVoucher.findUnique({
      where: { id: voucherId },
    });

    if (!voucher) {
      return { success: false, error: "Voucher not found." };
    }

    if (voucher.status === "DISBURSED") {
      return {
        success: false,
        error: "Disbursed payment vouchers cannot be deleted as they have posted GL entries. Please reverse the voucher instead.",
      };
    }

    await prisma.paymentVoucher.delete({
      where: { id: voucherId },
    });

    await prisma.auditLog.create({
      data: {
        action: "DELETE_PAYMENT_VOUCHER",
        entity: "PaymentVoucher",
        entityId: voucherId,
        changes: { voucherNo: voucher.voucherNo, payeeName: voucher.payeeName },
      },
    });

    safeRevalidate("/finance/payables");
    safeRevalidate("/finance");

    return { success: true };
  } catch (error: any) {
    console.error("Error deleting payment voucher:", error);
    return { success: false, error: error.message || "Failed to delete payment voucher." };
  }
}
